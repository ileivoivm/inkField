#!/usr/bin/env node
/**
 * render-localdata.js — batch render gallery works to localData/
 *
 * For every artwork in gallery/recordings/index.json:
 *   1. Copy gallery/recordings/{id}.json  -> localData/{id}.json
 *   2. Render snapshot                    -> localData/{id}.jpg
 *      (delegates to tools/snapshot.js with --pix 2.0 --format jpg)
 *
 * The output folder is intentionally gitignored; it's the artist's
 * personal high-resolution archive, not for publication.
 *
 * Usage:
 *   node tools/render-localdata.js                    # all, skip existing
 *   node tools/render-localdata.js --force            # all, re-render existing
 *   node tools/render-localdata.js 54 55 56           # only these ids
 *   node tools/render-localdata.js --pix 1.0          # change density (default 2.0)
 *   node tools/render-localdata.js --quality 0.9      # JPG quality (default 0.95)
 *   node tools/render-localdata.js --port 3001        # dev server port (default 3000)
 *
 * Requires a dev server running locally (`python3 -m http.server 3000`)
 * because tools/snapshot.js loads the live inkField page in a headful
 * Chromium and replays the recording before reading the canvas.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');

const REPO_ROOT = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(REPO_ROOT, 'gallery/recordings/index.json');
const RECORDINGS_DIR = path.join(REPO_ROOT, 'gallery/recordings');
const OUT_DIR = path.join(REPO_ROOT, 'localData');
const SNAPSHOT_JS = path.join(__dirname, 'snapshot.js');

function parseArgs(argv) {
  const args = { ids: [], force: false, pix: 2.0, quality: 0.95, port: '3000' };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--force') args.force = true;
    else if (a === '--pix') args.pix = parseFloat(argv[++i]);
    else if (a === '--quality') args.quality = parseFloat(argv[++i]);
    else if (a === '--port') args.port = String(argv[++i]);
    else if (a === '-h' || a === '--help') { printHelpAndExit(0); }
    else if (/^\d+$/.test(a)) args.ids.push(a);
    else { console.error(`unknown arg: ${a}`); printHelpAndExit(2); }
  }
  return args;
}

function printHelpAndExit(code) {
  console.error('usage: node tools/render-localdata.js [--force] [--pix 2.0] [--quality 0.95] [--port 3000] [id ...]');
  process.exit(code);
}

function checkDevServer(port) {
  return new Promise((resolve) => {
    const req = http.get({ host: 'localhost', port, path: '/index.html', timeout: 1500 }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

function fmtDuration(ms) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60), rs = s % 60;
  return `${m}m${rs.toString().padStart(2, '0')}s`;
}

async function main() {
  const args = parseArgs(process.argv);

  if (!fs.existsSync(INDEX_PATH)) {
    console.error(`[render-localdata] missing ${INDEX_PATH}`);
    process.exit(2);
  }

  const indexJson = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  const items = Array.isArray(indexJson.items) ? indexJson.items : [];
  const filter = args.ids.length ? new Set(args.ids) : null;
  const work = items.filter(it => it && it.id && (!filter || filter.has(String(it.id))));

  if (!work.length) {
    console.error('[render-localdata] no matching items');
    process.exit(1);
  }

  const serverUp = await checkDevServer(args.port);
  if (!serverUp) {
    console.error(`[render-localdata] dev server not reachable at http://localhost:${args.port}/`);
    console.error(`  start one first:  python3 -m http.server ${args.port}`);
    process.exit(3);
  }

  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  const t0 = Date.now();
  const stats = { written: 0, skipped: 0, failed: 0 };
  const failures = [];

  for (const item of work) {
    const id = String(item.id);
    const srcJson = path.join(RECORDINGS_DIR, `${id}.json`);
    const outJpg = path.join(OUT_DIR, `${id}.jpg`);
    const outJson = path.join(OUT_DIR, `${id}.json`);

    if (!fs.existsSync(srcJson)) {
      console.warn(`#${id} skip (source JSON missing: ${path.relative(REPO_ROOT, srcJson)})`);
      stats.failed++;
      failures.push({ id, reason: 'source-json-missing' });
      continue;
    }

    // Always sync the JSON copy (cheap, keeps localData/ in step with the source).
    fs.copyFileSync(srcJson, outJson);

    if (fs.existsSync(outJpg) && !args.force) {
      console.log(`#${id} skip (${path.relative(REPO_ROOT, outJpg)} exists; pass --force to re-render)`);
      stats.skipped++;
      continue;
    }

    const tStart = Date.now();
    process.stdout.write(`#${id} rendering... `);
    const res = spawnSync('node', [
      SNAPSHOT_JS,
      srcJson,
      outJpg,
      '--pix', String(args.pix),
      '--format', 'jpg',
      '--quality', String(args.quality),
      '--port', args.port,
    ], { stdio: ['ignore', 'inherit', 'inherit'] });

    if (res.status === 0) {
      console.log(`  ✓ ${fmtDuration(Date.now() - tStart)}`);
      stats.written++;
    } else {
      console.error(`  ✗ #${id} failed (exit ${res.status})`);
      stats.failed++;
      failures.push({ id, reason: `snapshot-exit-${res.status}` });
    }
  }

  const dur = fmtDuration(Date.now() - t0);
  console.log(`\ndone in ${dur}: ${stats.written} rendered, ${stats.skipped} skipped, ${stats.failed} failed (of ${work.length})`);
  if (failures.length) {
    console.log('failures:');
    for (const f of failures) console.log(`  #${f.id}  ${f.reason}`);
    process.exit(1);
  }
}

main().catch(err => {
  console.error(`[render-localdata] crashed: ${err.stack || err.message}`);
  process.exit(1);
});
