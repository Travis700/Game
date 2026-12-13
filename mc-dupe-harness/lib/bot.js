'use strict';
const mineflayer = require('mineflayer');

// Connect one offline-mode tester and resolve once it has spawned in-world.
function createTester(username, cfg) {
  return new Promise((resolve, reject) => {
    const bot = mineflayer.createBot({
      host: cfg.host,
      port: cfg.port,
      username,
      auth: 'offline',
      version: cfg.version || false,
      checkTimeoutInterval: 60 * 1000,
    });
    const onErr = (e) => reject(e);
    bot.once('error', onErr);
    bot.once('kicked', (reason) => reject(new Error(`kicked: ${reason}`)));
    bot.once('spawn', () => {
      bot.removeListener('error', onErr);
      resolve(bot);
    });
  });
}

// Run a slash command, substituting {user} (and any extra vars) in the string.
function cmd(bot, template, vars = {}) {
  let line = String(template);
  const all = { user: bot.username, ...vars };
  for (const [k, v] of Object.entries(all)) {
    line = line.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  }
  bot.chat('/' + line.replace(/^\//, ''));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Abrupt TCP teardown -- simulates a crash / Alt-F4, NOT a clean /quit. This
// is what the save-window relog dupe needs: the server never gets a tidy
// disconnect, so any non-atomic save can leave the item on both sides.
function hardKill(bot) {
  try { bot._client.socket.destroy(); } catch (_) {}
  try { bot.end('hard-kill'); } catch (_) {}
}

// Total count of an item (by name) currently in the bot's own inventory.
function countByName(bot, name) {
  return bot.inventory.items()
    .filter((i) => i.name === name)
    .reduce((n, i) => n + i.count, 0);
}

// Trigger something that pops a GUI window and resolve with that window.
function openWindowAfter(bot, triggerFn, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const to = setTimeout(() => {
      bot.removeListener('windowOpen', onOpen);
      reject(new Error('window did not open'));
    }, timeoutMs);
    function onOpen(win) {
      clearTimeout(to);
      resolve(win);
    }
    bot.once('windowOpen', onOpen);
    try { triggerFn(); } catch (e) { clearTimeout(to); reject(e); }
  });
}

module.exports = { createTester, cmd, sleep, hardKill, countByName, openWindowAfter };
