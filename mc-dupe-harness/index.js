#!/usr/bin/env node
'use strict';
const cfg = require('./config');
const scenarios = require('./scenarios');
const Logger = require('./lib/logger');
const { createTester, cmd, sleep } = require('./lib/bot');

const ATTACKS = {
  'concurrent-withdraw': require('./attacks/concurrentWithdraw'),
  'deposit-disconnect': require('./attacks/depositDisconnect'),
  'double-claim': require('./attacks/doubleClaim'),
  'shop-race': require('./attacks/shopRace'),
};

function usage() {
  console.log('Usage: node index.js <attack> [iterations]');
  console.log('Attacks: ' + Object.keys(ATTACKS).join(', ') + ', all');
}

async function main() {
  const name = process.argv[2];
  const iterations = parseInt(process.argv[3] || cfg.iterations, 10);

  if (!name || (!ATTACKS[name] && name !== 'all')) {
    usage();
    process.exit(1);
  }

  console.log(`Connecting testers to ${cfg.host}:${cfg.port} (offline mode)...`);
  const botA = await createTester(cfg.accounts.a, cfg);
  const botB = await createTester(cfg.accounts.b, cfg);
  console.log(`Spawned: ${botA.username} + ${botB.username}`);
  await sleep(cfg.latency);

  const toRun = name === 'all' ? Object.keys(ATTACKS) : [name];
  let totalDupes = 0;

  for (const attack of toRun) {
    const logger = new Logger(attack);
    logger.info(`starting attack: ${attack} x${iterations}`);
    const ctx = { botA, botB, cfg, scenarios, logger, iterations, cmd, sleep };
    try {
      totalDupes += await ATTACKS[attack](ctx);
    } catch (e) {
      logger.info(`attack ${attack} errored: ${e.message}`);
    }
  }

  console.log(`ALL DONE. total runs flagged as possible dupes: ${totalDupes}`);
  try { ctx_quit(botA, botB); } catch (_) {}
  process.exit(totalDupes > 0 ? 2 : 0);
}

function ctx_quit(a, b) {
  try { a.quit(); } catch (_) {}
  try { b.quit(); } catch (_) {}
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
