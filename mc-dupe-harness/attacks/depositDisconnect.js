'use strict';
const { cmd, sleep, countByName, hardKill, openWindowAfter, createTester } = require('../lib/bot');
const { fireOffset } = require('../lib/sync');

/*
 * Deposit-then-disconnect (save-window relog dupe).
 * Deposit an item into storage, then hard-kill the TCP connection a jittered
 * number of ms later so we sweep across the server's async-save window.
 * Reconnect and check whether the item survived in BOTH the storage and the
 * restored player inventory. One seeded item should total one afterward.
 */
module.exports = async function depositDisconnect(ctx) {
  const { cfg, scenarios, logger, iterations } = ctx;
  let botA = ctx.botA;
  const item = scenarios.testItemName;
  const s = scenarios.storage;

  for (let i = 1; i <= iterations; i++) {
    if (scenarios.reset) { cmd(botA, scenarios.reset); await sleep(cfg.latency); }
    cmd(botA, scenarios.seedItem);
    await sleep(cfg.latency);

    const win = await openWindowAfter(botA, () => cmd(botA, s.openCommand)).catch(() => null);
    if (!win) { logger.info(`iter ${i}: storage GUI failed to open`); continue; }

    // Deposit, then hard-kill after a per-iteration offset (0..225ms).
    const offset = (i % 10) * 25;
    await fireOffset(
      () => {
        try {
          botA.clickWindow(win.inventoryStart, 0, 0);
          botA.clickWindow(s.depositSlot, 0, 0);
        } catch (_) {}
      },
      () => hardKill(botA),
      offset,
    );

    await sleep(1500); // let the server digest the dirty disconnect

    // Reconnect the same account and read both sides of the ledger.
    botA = await createTester(cfg.accounts.a, cfg);
    ctx.botA = botA;
    await sleep(cfg.latency);

    const inInv = countByName(botA, item);
    let inStore = 0;
    const win2 = await openWindowAfter(botA, () => cmd(botA, s.openCommand)).catch(() => null);
    if (win2) {
      inStore = win2.containerItems()
        .filter((it) => it.name === item)
        .reduce((n, it) => n + it.count, 0);
      try { botA.closeWindow(win2); } catch (_) {}
    }

    const total = inInv + inStore;
    logger.info(`  offset=${offset}ms inInventory=${inInv} inStorage=${inStore}`);
    logger.result(i, 1, total, 1); // one seeded; total > 1 == dupe
  }

  return logger.summary();
};
