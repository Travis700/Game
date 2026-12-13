'use strict';
/*
 * ====================================================================
 *  EDIT THIS FILE to match YOUR server's custom plugins.
 * ====================================================================
 * The harness has no idea what your custom commands are called or how your
 * GUIs are laid out -- you teach it here. Every attack is driven by these
 * hooks, so the quality of the test is the quality of what you put below.
 *
 * Setup tips:
 *   - Give the test accounts OP on the offline box so the seed/reset admin
 *     commands below actually run.
 *   - GUI "slot" numbers are 0-indexed within the open window, counted
 *     left-to-right, top-to-bottom. Open the GUI by hand once and count.
 *   - Use a test item you can give in bulk and count easily. The name must
 *     match mineflayer's item .name (lowercase, no "minecraft:"), e.g.
 *     'diamond', 'emerald', 'netherite_ingot'.
 */
module.exports = {
  // The item used as the "marked" unit for every test.
  testItemName: 'diamond',

  // Admin command that puts exactly ONE test item into {user}'s inventory.
  // {user} is substituted with the acting bot's username.
  seedItem: 'give {user} diamond 1',

  // Admin command that clears the test account's inventory between runs so
  // counts start from a clean slate. Set to null to skip.
  //   NOTE: for the double-claim test, your reset should NOT also reset the
  //   reward cooldown, or you'll mask the bug. See README.
  reset: 'clear {user}',

  // ---- Storage under test (player vault / backpack / island chest) --------
  storage: {
    openCommand: 'pv 1',   // command that opens the storage GUI
    depositSlot: 0,        // GUI slot to place an item into
    withdrawSlot: 0,       // GUI slot the seeded item sits in to pull out
  },

  // ---- Repeatable reward (kit / crate / quest / vote / sell) --------------
  claim: {
    command: 'kit test',
    expectedCooldownSec: 60, // informational only, printed in the log
  },

  // ---- Shop / auction buy path --------------------------------------------
  shop: {
    // Optional admin command to force stock to exactly 1 before the race.
    // Leave null to just test concurrent buys without a stock limit.
    setStockOne: null,       // e.g. 'shopadmin setstock diamond 1'
    buyCommand: 'buy diamond 1',
  },
};
