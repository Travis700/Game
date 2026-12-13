# mc-dupe-harness

A small automation harness for **regression-testing your own server's anti-dupe**
on an **offline (cracked) staging box**. It logs two bot accounts in via
[mineflayer](https://github.com/PrismarineJS/mineflayer) and fires paired or
timed actions tighter than a human can, which is what surfaces the
race-condition dupes custom plugins tend to hide. Every run counts a marked
test item before and after; a net gain beyond what a correct system should
produce is flagged as a possible dupe and written to `results/`.

> Use only against a server you own and run, in offline mode, isolated from
> production. That is the whole point of the design — it needs no account
> password and should never be pointed at a live economy.

## Install

```bash
cd mc-dupe-harness
npm install
```

Node 18+ recommended. Make sure your staging server has `online-mode=false`
and allows the two usernames in `config.js` (op them so the admin seed/reset
commands work).

## Configure

1. **`config.js`** — host, port, MC version, the two usernames, pacing.
   - For **shared** storage (island/team vault): two different usernames.
   - For **per-player** storage: try the same username twice to probe
     dual-session caching (some servers reject this; if so, that vector isn't
     reachable this way).
   - If nothing flags, raise `MC_LATENCY` (200–400) — most races only
     reproduce under lag.
2. **`scenarios.js`** — the important one. Plug in *your* plugin's real command
   names, GUI slot indices, and admin seed/reset commands. The harness only
   tests what you describe here.

## Run

```bash
node index.js concurrent-withdraw          # one attack, default iterations
node index.js deposit-disconnect 50        # one attack, 50 iterations
node index.js all                          # every attack in sequence
```

Exit code is `2` if anything was flagged, `0` if clean — handy for CI.

## Attacks included

| name                  | vector it probes |
|-----------------------|------------------|
| `concurrent-withdraw` | two sessions withdraw the same single item from shared storage in the same tick (async / last-write-wins) |
| `deposit-disconnect`  | deposit then hard-kill the TCP socket across the save window, reconnect, check the item on both sides (relog / crash dupe) |
| `double-claim`        | burst-fire a reward inside its cooldown (check-then-act / per-session cooldown) |
| `shop-race`           | two buyers hit the last unit of stock simultaneously (payment-vs-delivery atomicity) |

Each attack file is small and self-contained — copy one as a template to probe
another custom path (trade confirm desync, crate open, `/sell` all, island
reset with items in hoppers, etc.). The shared plumbing (`lib/bot.js`,
`lib/sync.js`, `lib/logger.js`) is what you reuse.

## Reading results

- Console prints each iteration's `before`/`after`/`delta` and flags dupes
  inline.
- `results/<attack>-<timestamp>.json` has the full record for diffing runs
  after a fix.

## The stronger, permanent defense

Black-box counting catches dupes you thought to script. The durable protection
is **server-side**: stamp every tracked item with a persistent unique ID (NBT /
PDC) at creation, and run a reconciliation job that flags the same ID existing
twice anywhere (inventories, vaults, shops, dropped entities). Then *any* dupe —
including ones no one tested — shows up as a duplicate ID. This harness is for
finding the holes; item-UUID tracking is for making sure none reopen. If you
want, I can sketch that detection side too.
