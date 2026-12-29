#!/usr/bin/env node
/**
 * snapshot.js — headless InkField thumbnail generator
 *
 * 給定一份 recording JSON，啟動 headless Chromium 載入 inkField，
 * 注入 recording、等播放結束（聽 `inkfield:playbackEnded` event）、
 * 截 canvas 存成 PNG。
 *
 * 用法：
 *   node tools/snapshot.js <recording.json> <output.png> [options]
 *
 * options:
 *   --port <n>       dev server 已監聽的 port（預設 3000）
 *   --base <url>     inkField base URL（預設 http://localhost:<port>/）
 *   --max-size <n>   輸出最長邊上限 (px)；超過時等比縮放（預設不縮放）
 *   --timeout <n>    整體 timeout 秒數（預設依 recording 長度自動推算，最少 120）
 *   --pix <n>        pixel density（預設 0.5，加速渲染；2.0 = retina 級）
 *   --format <fmt>   png 或 jpg（預設依 output 副檔名推斷，否則 png）
 *   --quality <0-1>  JPG 品質（預設 0.95；PNG 模式忽略）
 *   --headless       使用 headless 模式（預設 headful，用 GPU 加速）
 *
 * 預設假設 dev server 已經跑在 :3000。要自動起 server 的話用 wrapper script。
 *
 * 依賴：puppeteer (`cd tools && npm install`)
 */

const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--headless') args.headless = true;
    else if (a === '--port') args.port = argv[++i];
    else if (a === '--base') args.base = argv[++i];
    else if (a === '--max-size') args.maxSize = parseInt(argv[++i], 10);
    else if (a === '--timeout') args.timeout = parseInt(argv[++i], 10);
    else if (a === '--pix') args.pix = parseFloat(argv[++i]);
    else if (a === '--format') args.format = String(argv[++i]).toLowerCase();
    else if (a === '--quality') args.quality = parseFloat(argv[++i]);
    else args._.push(a);
  }
  return args;
}

// Decide output format from explicit --format or output filename extension.
function pickFormat(args, outPath) {
  if (args.format) {
    if (args.format === 'jpeg') return 'jpg';
    if (args.format === 'png' || args.format === 'jpg') return args.format;
    throw new Error(`unsupported --format ${args.format} (png|jpg)`);
  }
  const ext = path.extname(outPath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'jpg';
  return 'png';
}

async function main() {
  const args = parseArgs(process.argv);
  if (args._.length < 2) {
    console.error('usage: node tools/snapshot.js <recording.json> <output.png> [--port 3000] [--max-size 512] [--headful]');
    process.exit(2);
  }
  const [jsonPath, outPath] = args._;
  const port = args.port || '3000';
  const base = args.base || `http://localhost:${port}/`;
  const timeoutSec = args.timeout || 120;

  if (!fs.existsSync(jsonPath)) {
    console.error(`[snapshot] recording not found: ${jsonPath}`);
    process.exit(2);
  }
  const recordingText = fs.readFileSync(jsonPath, 'utf-8');
  let recording;
  try { recording = JSON.parse(recordingText); }
  catch (e) { console.error(`[snapshot] invalid JSON: ${e.message}`); process.exit(2); }

  const canvasW = (recording.canvasSize && recording.canvasSize.width) || 1200;
  const canvasH = (recording.canvasSize && recording.canvasSize.height) || 800;

  // 從 recording 推算實際播放時長（秒），headless WebGL 通常慢 3-5 倍
  const recDurationSec = (() => {
    try {
      // inkField recording 的時間軸存在 events 陣列的 .t 欄位（毫秒）
      const events = recording.events || [];
      if (!events.length) return 60;
      const lastT = events[events.length - 1].t || 0;
      return Math.ceil(lastT / 1000) || 60;
    } catch (_) { return 60; }
  })();
  // 安全倍率：headless 至少給 5 倍時間，最低 120 秒
  const autoTimeout = Math.max(recDurationSec * 5, 120);
  // 若用戶有指定 --timeout 就用較大的那個
  const effectiveTimeout = args.timeout ? Math.max(args.timeout, autoTimeout) : autoTimeout;
  console.error(`[snapshot] recording: ${recDurationSec}s, timeout: ${effectiveTimeout}s (${(effectiveTimeout / recDurationSec).toFixed(1)}x)`);

  let puppeteer;
  try { puppeteer = require('puppeteer'); }
  catch (e) {
    console.error('[snapshot] puppeteer not installed. Run: cd tools && npm install');
    process.exit(3);
  }

  const browser = await puppeteer.launch({
    headless: args.headless ? 'new' : false,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      // headless 預設 GL stack 很慢，且背景頁面 rAF 會被 throttle，
      // 必須整套關掉才不會把 1 分鐘的 playback 拉到 5 分鐘
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-features=CalculateNativeWinOcclusion',
      '--use-gl=angle',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
    // 預設 180s 對長 recording 不夠（playback + composite 可能 >2 分鐘）
    protocolTimeout: Math.max(effectiveTimeout + 30, 600) * 1000,
  });

  const exitWith = async (code, msg) => {
    if (msg) console.error(msg);
    try { await browser.close(); } catch (_) {}
    process.exit(code);
  };

  // 全域 timeout 保險絲
  const killer = setTimeout(() => {
    exitWith(4, `[snapshot] global timeout after ${effectiveTimeout}s`);
  }, effectiveTimeout * 1000);

  try {
    const page = await browser.newPage();

    // 關閉 service worker 與 HTTP cache，避免 SW 餵舊版 script.js
    // (正式 PWA 的 SW v7 只 bypass /gallery/，不 bypass /script.js)
    const client = await page.target().createCDPSession();
    try {
      await client.send('Network.setBypassServiceWorker', { bypass: true });
      await client.send('Network.setCacheDisabled', { cacheDisabled: true });
    } catch (_) {}

    await page.setViewport({
      width: canvasW,
      height: canvasH,
      deviceScaleFactor: 2,
    });

    page.on('console', (msg) => {
      console.error(`[browser:${msg.type()}] ${msg.text()}`);
    });
    page.on('pageerror', (err) => {
      console.error(`[browser:pageerror] ${err.message}`);
    });
    page.on('response', (resp) => {
      const s = resp.status();
      if (s >= 400) console.error(`[browser:http ${s}] ${resp.url()}`);
    });

    // 用 localStorage 把 JSON 餵進去（沿用 upload.html preview 的機制）
    const lsKey = `inkfield-snapshot-${Date.now()}`;
    const pix = args.pix || 0.5;
    const url = `${base}?snapshot=1&recording=${encodeURIComponent('local:' + lsKey)}&_pix:${pix}`;

    // 先 navigate 到 base 才能 setItem 到正確 origin
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.evaluate((k, v) => localStorage.setItem(k, v), lsKey, recordingText);

    // 然後跳到 collector mode + recording=local:<key>
    await page.goto(url, { waitUntil: 'domcontentloaded' });

    // 等播放結束 event；同時聽超時與 ready
    const result = await page.evaluate((maxMs) => {
      return new Promise((resolve) => {
        let done = false;
        const finish = (ok, reason) => { if (!done) { done = true; resolve({ ok, reason }); } };
        const t = setTimeout(() => finish(false, 'wait-timeout'), maxMs);
        window.addEventListener('inkfield:playbackEnded', (e) => {
          clearTimeout(t);
          // 播完後多等幾幀讓 composite buffer 完成。
          // EasyCam 在 snapshot 模式由 script.js _j27() 提早 bail 不啟動，
          // 所以這裡不需要等 camera 歸位動畫（原本的 2100ms force-reset）。
          setTimeout(() => finish(true, 'playback-ended'), 800);
        }, { once: true });
      });
    }, (effectiveTimeout - 5) * 1000);

    if (!result.ok) {
      await exitWith(5, `[snapshot] ${result.reason}`);
      return;
    }

    // Force camera back to home (overcomes the playback-end tween/freeze race).
    // The reset is idempotent and safe; ignored if window.__inkfieldResetCamera
    // isn't defined (older script.js).
    try {
      const reset = await page.evaluate(() => {
        if (typeof window.__inkfieldResetCamera === 'function') {
          return window.__inkfieldResetCamera();
        }
        return null;
      });
      if (reset === false) {
        console.error('[snapshot] camera reset returned false');
      } else if (reset === null) {
        console.error('[snapshot] window.__inkfieldResetCamera not defined (old script.js?)');
      }
      // Let a couple of frames compose with the new camera state.
      await new Promise(r => setTimeout(r, 250));
    } catch (e) {
      console.error('[snapshot] camera reset error:', e.message);
    }

    // Hide UI overlays that inkField draws onto the canvas itself (the
    // bottom "stroke divider" ruler with per-stroke ticks + count). These
    // are useful in the live app but not in archival snapshots.
    try {
      await page.evaluate(() => {
        window.showStrokeDivider = false;
      });
      // Let the overlay buffer redraw without the divider, then composite.
      await new Promise(r => setTimeout(r, 200));
    } catch (e) {
      console.error('[snapshot] hide overlay error:', e.message);
    }

    // 決定輸出格式 + 品質
    const format = pickFormat(args, outPath);
    const quality = typeof args.quality === 'number' ? Math.min(1, Math.max(0.1, args.quality)) : 0.95;
    const maxSize = (typeof args.maxSize === 'number' && args.maxSize > 0) ? args.maxSize : 0;
    const bgColor = (recording.canvasBackgroundColor || '#ffffff');

    // 在頁面端做：（1）取最大 canvas，（2）合成到不透明背景（JPG 必要），
    // （3）若指定 --max-size 則等比 downscale，（4）toDataURL(格式, 品質)。
    const result2 = await page.evaluate(({ format, quality, maxSize, bgColor }) => {
      const cs = Array.from(document.getElementsByTagName('canvas'));
      if (!cs.length) return { err: 'no-canvas' };
      cs.sort((a, b) => (b.width * b.height) - (a.width * a.height));
      const src = cs[0];

      let srcW = src.width;
      let srcH = src.height;

      // downscale 目標尺寸（PNG 也適用）
      let dstW = srcW, dstH = srcH;
      if (maxSize && Math.max(srcW, srcH) > maxSize) {
        const r = maxSize / Math.max(srcW, srcH);
        dstW = Math.round(srcW * r);
        dstH = Math.round(srcH * r);
      }

      // JPG 一定要鋪不透明背景；PNG 若有 maxSize 也要用 2D canvas 重畫
      const needsCompose = (format === 'jpg') || (dstW !== srcW || dstH !== srcH);

      try {
        let outCv = src;
        if (needsCompose) {
          const tmp = document.createElement('canvas');
          tmp.width = dstW;
          tmp.height = dstH;
          const ctx = tmp.getContext('2d');
          if (format === 'jpg') {
            ctx.fillStyle = bgColor;
            ctx.fillRect(0, 0, dstW, dstH);
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(src, 0, 0, dstW, dstH);
          outCv = tmp;
        }

        const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
        const dataUrl = format === 'jpg'
          ? outCv.toDataURL(mime, quality)
          : outCv.toDataURL(mime);
        return { dataUrl, srcW, srcH, dstW, dstH };
      } catch (e) {
        return { err: 'toDataURL: ' + e.message };
      }
    }, { format, quality, maxSize, bgColor });

    if (result2.err) await exitWith(6, '[snapshot] ' + result2.err);

    const b64 = result2.dataUrl.split(',')[1];
    const buf = Buffer.from(b64, 'base64');

    // 確保輸出目錄存在
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, buf);

    const sizeNote = (result2.dstW !== result2.srcW || result2.dstH !== result2.srcH)
      ? `${result2.dstW}x${result2.dstH} (downscaled from ${result2.srcW}x${result2.srcH})`
      : `${result2.dstW}x${result2.dstH}`;
    const fmtNote = format === 'jpg' ? `jpg q=${quality}` : 'png';
    console.log(`[snapshot] ok: ${outPath} (${(buf.length / 1024).toFixed(1)}KB, ${sizeNote}, ${fmtNote})`);

    clearTimeout(killer);
    await browser.close();
    process.exit(0);
  } catch (err) {
    clearTimeout(killer);
    await exitWith(1, `[snapshot] crashed: ${err.stack || err.message}`);
  }
}

main();
