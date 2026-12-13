'use strict';
const { cmd, sleep, countByName } = require('../lib/bot');
const { fireTogether } = require('../lib/sync');

/*
 * Double / burst claim (cooldown bypass).
 * Calibrate one honest claim's yield, then -- WITHIN the cooldown window --
 * burst-fire the claim several times per iteration. A cooldown that is checked
 * and written atomically grants nothing more; a per-session or check-then-act
 * cooldown lets extra grants slip through.
 *
 * IMPORTANT: your scenarios.reset must NOT reset the reward cooldown, or the
 * bug is masked. If your only reset also clears cooldowns, run this attack on
 * an account that has already consumed its first claim.
 */
module.exports = async function doubleClaim(ctx) {
  const { botA, cfg, scenarios, logger, iterations } = ctx;
  const item = scenarios.testItemName;
  const c = scenarios.claim;

  if (scenarios.reset) { cmd(botA, scenarios.reset); await sleep(cfg.latency * 2); }

  // Calibrate: one clean claim to learn the legitimate per-claim yield.
  const base = countByName(botA, item);
  cmd(botA, c.command);
  await sleep(cfg.latency * 4);
  const perClaim = Math.max(1, countByName(botA, item) - base);
  logger.info(`single-claim yield ~= ${perClaim} ${item}; declared cooldown ${c.expectedCooldownSec}s`);
  logger.info('within the cooldown, every extra item is a bypass.');

  // Now burst-fire inside the cooldown. Expected additional gain: zero.
  for (let i = 1; i <= iterations; i++) {
    const before = countByName(botA, item);
    await fireTogether([
      () => cmd(botA, c.command),
      () => cmd(botA, c.command),
      () => cmd(botA, c.command),
    ]);
    await sleep(cfg.latency * 2);
    const after = countByName(botA, item);
    logger.result(i, before, after, 0);
  }

  return logger.summary();
};
