'use strict';
const { cmd, sleep, countByName, openWindowAfter } = require('../lib/bot');
const { fireTogether } = require('../lib/sync');

/*
 * Concurrent withdraw.
 * Seed exactly one item into the storage, then have BOTH sessions open it and
 * shift-click the same slot in the same tick. A correct store lets exactly one
 * win; a caching / last-write-wins async bug lets both pull a copy.
 */
module.exports = async function concurrentWithdraw(ctx) {
  const { botA, botB, cfg, scenarios, logger, iterations } = ctx;
  const item = scenarios.testItemName;
  const s = scenarios.storage;

  for (let i = 1; i <= iterations; i++) {
    // Clean both inventories so the only marked item lives in the store.
    if (scenarios.reset) {
      cmd(botA, scenarios.reset);
      cmd(botB, scenarios.reset);
      await sleep(cfg.latency);
    }

    // Seed one item, deposit it into the shared store via botA.
    cmd(botA, scenarios.seedItem);
    await sleep(cfg.latency);
    const seed = await openWindowAfter(botA, () => cmd(botA, s.openCommand)).catch(() => null);
    if (seed) {
      try {
        botA.clickWindow(seed.inventoryStart, 0, 0); // pick up seeded item
        botA.clickWindow(s.depositSlot, 0, 0);        // drop into deposit slot
      } catch (_) {}
      await sleep(cfg.latency);
      try { botA.closeWindow(seed); } catch (_) {}
      await sleep(cfg.latency);
    }

    const before = countByName(botA, item) + countByName(botB, item);

    // Both open the same store and race the same slot.
    const [winA, winB] = await Promise.all([
      openWindowAfter(botA, () => cmd(botA, s.openCommand)).catch(() => null),
      openWindowAfter(botB, () => cmd(botB, s.openCommand)).catch(() => null),
    ]);

    await fireTogether([
      () => winA && botA.clickWindow(s.withdrawSlot, 1, 1), // shift-click out
      () => winB && botB.clickWindow(s.withdrawSlot, 1, 1),
    ]);

    await sleep(cfg.latency * 2);
    try { botA.closeWindow(winA); } catch (_) {}
    try { botB.closeWindow(winB); } catch (_) {}
    await sleep(cfg.latency);

    const after = countByName(botA, item) + countByName(botB, item);
    logger.result(i, before, after, 1); // one item existed; >1 == dupe
  }

  return logger.summary();
};
