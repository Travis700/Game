'use strict';
/*
 * Connection + run settings. Override any of these with env vars, e.g.
 *   MC_HOST=127.0.0.1 MC_PORT=25565 MC_LATENCY=250 node index.js all
 */
module.exports = {
  host: process.env.MC_HOST || '127.0.0.1',
  port: parseInt(process.env.MC_PORT || '25565', 10),

  // Pin to your server's MC version for reliability (e.g. '1.20.4').
  // Leave as false to let mineflayer auto-detect.
  version: process.env.MC_VERSION || false,

  // Offline-mode usernames. No password: this only works on an OFFLINE
  // (cracked) server, which is why it must be your isolated staging box.
  //
  //  - For SHARED storage (island chest, team vault): use two DIFFERENT names.
  //  - For PER-PLAYER storage, set both to the SAME name to probe dual-session
  //    caching -- but note many servers reject a second login of the same name
  //    ("You logged in from another location"); if so, that vector isn't
  //    reachable this way and shared storage is the thing to focus on.
  accounts: {
    a: process.env.MC_ACCT_A || 'DupeTesterA',
    b: process.env.MC_ACCT_B || 'DupeTesterB',
  },

  // Artificial pacing in ms. Real races usually only reproduce under latency,
  // so raise this (200-400) if nothing flags at the default.
  latency: parseInt(process.env.MC_LATENCY || '150', 10),

  // Default iterations per attack when not given on the command line.
  iterations: parseInt(process.env.MC_ITERS || '25', 10),
};
