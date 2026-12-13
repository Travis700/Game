'use strict';
const fs = require('fs');
const path = require('path');

const ts = () => new Date().toISOString();

// Per-attack logger. result() does the black-box dupe call: if the net item
// gain exceeds what a correct system should have produced, it flags the run.
class Logger {
  constructor(attack) {
    this.attack = attack;
    this.records = [];
    this.outDir = path.join(__dirname, '..', 'results');
    fs.mkdirSync(this.outDir, { recursive: true });
  }

  info(msg) {
    console.log(`[${ts()}] ${msg}`);
  }

  // before/after: total marked-item count across the system for this run.
  // expectedDelta: the most the count may legitimately rise. Anything more is
  // a suspected dupe.
  result(iter, before, after, expectedDelta) {
    const delta = after - before;
    const duped = delta > expectedDelta;
    this.records.push({ iter, before, after, delta, expectedDelta, duped });
    const flag = duped ? '   <<< POSSIBLE DUPE' : '';
    console.log(
      `[${ts()}] iter=${iter} before=${before} after=${after} ` +
      `delta=${delta} (allowed<=${expectedDelta})${flag}`,
    );
    return duped;
  }

  summary() {
    const dupes = this.records.filter((r) => r.duped);
    const file = path.join(this.outDir, `${this.attack}-${Date.now()}.json`);
    fs.writeFileSync(file, JSON.stringify(this.records, null, 2));
    console.log(`\n===== ${this.attack} =====`);
    console.log(`iterations:      ${this.records.length}`);
    console.log(`possible dupes:  ${dupes.length}`);
    if (dupes.length) console.log(`flagged iters:   ${dupes.map((d) => d.iter).join(', ')}`);
    console.log(`full log:        ${file}\n`);
    return dupes.length;
  }
}

module.exports = Logger;
