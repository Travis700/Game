'use strict';
const { cmd, sleep, countByName } = require('../lib/bot');
const { fireTogether } = require('../lib/sync');

/*
 * Shop / auction concurrent buy.
 * Force stock to exactly 1 (if your plugin supports it), then have both buyers
 * hit the last unit in the same tick. A correct shop sells to exactly one; a
 * race sells the same unit twice or drives stock negative. If you can't force
 * stock to 1, this still exercises payment-vs-delivery atomicity under
 * simultaneous buys.
 */
module.exports = async function shopRace(ctx) {
  const { botA, botB, cfg, scenarios, logger, iterations } = ctx;
  const item = scenarios.testItemName;
  const sh = scenarios.shop;

  for (let i = 1; i <= iterations; i++) {
    if (scenarios.reset) {
      cmd(botA, scenarios.reset);
      cmd(botB, scenarios.reset);
      await sleep(cfg.latency);
    }
    if (sh.setStockOne) {
      cmd(botA, sh.setStockOne);
      await sleep(cfg.latency);
    }

    const before = countByName(botA, item) + countByName(botB, item);
    await fireTogether([
      () => cmd(botA, sh.buyCommand),
      () => cmd(botB, sh.buyCommand),
    ]);
    await sleep(cfg.latency * 2);
    const after = countByName(botA, item) + countByName(botB, item);

    // With stock forced to 1, only one unit may be delivered.
    logger.result(i, before, after, sh.setStockOne ? 1 : Infinity);
  }

  return logger.summary();
};
