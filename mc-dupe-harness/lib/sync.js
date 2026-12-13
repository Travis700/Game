'use strict';
/*
 * Timing primitives. True server-tick alignment can't be guaranteed from a
 * client, so the attacks also sweep jittered offsets across many iterations to
 * land inside the vulnerable window eventually.
 */

// Kick off several actions within the same event-loop turn (as near the same
// tick as the network allows). allSettled so one failing action never aborts
// the paired one.
async function fireTogether(actions) {
  return Promise.allSettled(actions.map((fn) => Promise.resolve().then(fn)));
}

// Fire B a fixed number of ms after A -- used to sweep the async-save window.
async function fireOffset(aFn, bFn, offsetMs) {
  const aP = Promise.resolve().then(aFn);
  await new Promise((r) => setTimeout(r, offsetMs));
  const bP = Promise.resolve().then(bFn);
  return Promise.allSettled([aP, bP]);
}

module.exports = { fireTogether, fireOffset };
