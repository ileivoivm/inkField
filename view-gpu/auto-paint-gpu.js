// inkField — Auto Paint 自動繪畫，view-gpu/ 測試頁用的版本（apprentice/auto-paint.js 沒有改）。
// Test variant for view-gpu/: the same apprentice and settings; inference runs on WebGPU (view-gpu/hand-gpu.js) or on the CPU
// (apprentice/hand.js), chosen by window.INK_INFER = 'gpu' | 'cpu'. Without WebGPU it uses the CPU.
// The same seed gives the same strokes on both. After each picture it fires 'inkfield:inferTime' with { mode, strokes, ms (per stroke), seed, fallback, exact }.
// 推論用 WebGPU 或 CPU，由 window.INK_INFER 決定；沒有 WebGPU 就用 CPU。每畫完一張發出 inkfield:inferTime。
//
// The apprentice (model 20j, trained on Aluan's inkField recordings) composes a whole picture stroke by stroke:
// where each stroke starts, its shape, brush, pressure and speed, and when to stop. The result is an ordinary
// inkField recording, handed to window.loadRecordingFromText() so the engine paints it with ink.
// 學徒（20j，用阿亂的 inkField 錄影訓練）自己想好一整張：每一筆從哪裡開始、形狀、筆刷、壓力、速度，還有什麼時候停。
// 結果是一份一般的 inkField 錄影，交給 window.loadRecordingFromText()，由引擎用墨畫出來。
//
// The model files (about 3.4 MB) are loaded only when the button is first pressed.
// If the canvas already has strokes you drew, the button asks first and keeps the current paper size (no page reload).
// On an empty canvas the apprentice picks the paper; a different size reloads the page before painting.
// API: window.inkfieldAutoPaint({ keepSize?, confirm? }) → Promise<{ ok, strokes, canvasSize, reloading?, cancelled?, error? }>
(function () {
  'use strict';
  const HERE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, ''), BASE = new URL('../apprentice/', HERE).href;
  const VER = '5';
  const MODEL = '20j-s1';     // 模型＋設定的名字，和 seed 一起寫進錄影檔；換模型或改設定時要改，因為同一個 seed 會變成另一張
  const FILES = ['duet.js', 'scene.js', 'seq.js', 'phase.js', 'apprentice.js', 'auto-data.js', 'auto.js', 'brush-lib.js', 'brush.js', 'brush-net.js',
    'hand-weights.js', 'hand.js', 'ptex.js', 'c17.js', 'c18.js', 'long-weights.js', 'long.js'];
  // 20j (2026-12-16, replaces 19v): the 20j weights, drawn with the same settings as 19v — the way 18 does, plus two rules for white and BG strokes
  // (ink19: start points where the stroke would not show are penalized; vis19: of 8 tries keep the one whose body shows most).
  // 2026-12-16 起點修正（和跟畫頁相同的設定）：起點機率的旋鈕 stemp 2 → 1（下一筆不再貼著上一筆），加 blank20（墨筆起點少落在沒有筆走過的格子，C20B 0.5）。
  // Start-point fix: the start-point knob goes from 2 to 1 (the next stroke no longer hugs the last one), plus blank20 (ink strokes start less often on untouched cells).
  const ON = { pal: true, white: true, bg: true, size: false, spd: true, knob: true, plan: false, len: true, still: true, noval: true,
    long18: true, mouse18: true, len18: true, pstd18: true, spd18: true, ink19: true, vis19: true, blank20: true };
  const WB = [0.337, -0.138, -0.421, -0.556, 0.635], C19K = [2, 2], STEMP = 1, C20B = 0.5, STOP_BIAS = 0.75;
  const LABEL = 'Auto Paint 自動繪畫';
  let model = null, loading = null, busy = false;

  const btn = () => document.getElementById('auto-paint-btn');
  function label(t, off) { const b = btn(); if (b) { b.textContent = t; b.disabled = !!off; } }
  // 載入進度：給想顯示進度的頁面聽（例如 view/）。Loading progress for pages that want to show it.
  function progress(i, n) { try { window.dispatchEvent(new CustomEvent('inkfield:autoPaintProgress', { detail: { loaded: i, total: n } })); } catch (e) {} }
  function loadOne(f) {
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = BASE + f + '?v=' + VER; s.async = false;
      s.onload = res; s.onerror = () => rej(new Error('cannot load ' + f)); document.head.appendChild(s);
    });
  }
  async function load() {
    if (model) return model;
    if (!loading) loading = (async () => {
      for (let i = 0; i < FILES.length; i++) { label('Loading model 載入模型 ' + (i + 1) + '/' + FILES.length, true); await loadOne(FILES[i]); progress(i + 1, FILES.length); }
      const W = window;
      W.INK_HAND.knobs.flowb = 0;
      W.INK_HAND.knobs.stemp = STEMP;       // 要在建立網路之前
      const A = W.Apprentice.make(W.INK_DUET, W.INK_SCENE, W.INK_SEQ, W.INK_PHASE), AUTO = W.AutoAluan.make(A, W.INK_AUTO);
      const BN = W.BrushNet10.make(W.INK_BRUSHNET), H = W.HandNet11.make(W.INK_HAND, W.INK_DUET, A, W.INK_PTEX);
      W.INK_LONG_NET = W.InkLong.make(W.INK_LONG);
      W.C19K = C19K; W.C20B = C20B;
      model = { A, AUTO, BN, H, HG: null };
      if (navigator.gpu) {      // WebGPU 版：建不起來（沒有顯示卡、被停用）就留 null，之後用 CPU
        try {
          await new Promise((res, rej) => { const s = document.createElement('script'); s.src = HERE + 'hand-gpu.js?v=2'; s.onload = res; s.onerror = () => rej(new Error('cannot load hand-gpu.js')); document.head.appendChild(s); });
          model.HG = await W.HandNetGPU.make(W.INK_HAND, W.INK_DUET, A, W.INK_PTEX, W.INK_LONG, H);
          model.exactOK = await model.HG.selfCheck();     // 這張顯示卡算的卷積和 CPU 是不是逐位元相同
        } catch (e) { console.warn('[auto-paint-gpu] WebGPU unavailable, using CPU', e); model.HG = null; }
      }
      label(LABEL, false);
      return model;
    })().catch(e => { loading = null; throw e; });
    return loading;
  }
  // ── 瘋狂 Wild（0–1；觀賞頁按 H 出現的滑桿）。0 = 和平常完全一樣。
  // 越往 1：每個選擇的亂數越大（抽樣溫度）、紙的顏色偏離我的紙、每一筆的粗細和大小亂跳；
  // 另外每一筆有 wild × 1/10 的機會「完全不像我」：筆刷、顏色、粗細都從所有選項裡亂抽。紙也一樣是 wild × 1/10。
  // 超過 0.5 時每十筆至少一筆用金或銀（wildMetal）。
  // Wild (0–1): 0 is exactly the normal apprentice. Toward 1 every choice is sampled hotter, the paper colour drifts, brush size and
  // stroke size jump around; and each stroke (and the paper) has a wild × 1-in-10 chance of something Aluan would not do at all.
  const OFF_STYLE = 0.1;
  const gs = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function hsl(h, s, l) { const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }
  function wildPaper(w, log) {
    return bg => {
      if (!bg || bg.length < 3) return bg;
      if (Math.random() < OFF_STYLE * w) { log.paper = 'off'; return [0, 1, 2].map(() => Math.floor(Math.random() * 256)); }
      const lum = (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) / 255;
      const tint = hsl(Math.random(), 0.25 + 0.6 * Math.random(), cl(lum + gs() * 0.12 * w, 0.04, 0.96)), k = Math.random() * 0.75 * w;
      log.paper = 'tint';
      return bg.map((v, i) => Math.round(cl(v + (tint[i] - v) * k, 0, 255)));
    };
  }
  function wildStrokes(work, w, log) {
    const HW = window.INK_HAND, PANEL = HW.panel, V = HW.vocab, idx = f => PANEL.indexOf(f);
    const iSize = idx('baseBrushSize'), iSpray = idx('spraySize'), iCol = idx('brushColorMode'), iWhite = idx('whiteBrushMode');
    const scale = (st, k) => { const o = st.pts[0]; st.pts = st.pts.map(q => [o[0] + (q[0] - o[0]) * k, o[1] + (q[1] - o[1]) * k]); };
    work.strokes.forEach(st => {
      const b = st.brush; if (!b || !b.panel) return;
      const panel = b.panel.slice(), off = Math.random() < OFF_STYLE * w;
      if (off) {       // 完全不像我：每個面板設定從所有選項裡亂抽，粗細和大小也放開
        log.off++;
        ['brushMode', 'brushColorMode', 'useSharpen', 'maxUpdates', 'step', 'step2', 'spring', 'explodeStart', 'explodeEnd'].forEach(f => { const j = idx(f); if (j >= 0) panel[j] = V[f][Math.floor(Math.random() * V[f].length)]; });
        if (iSize >= 0) panel[iSize] = +cl(Math.exp(Math.log(0.1) + Math.random() * Math.log(100)), 0.1, 10).toFixed(2);
        if (iSpray >= 0) panel[iSpray] = +cl(Math.exp(Math.log(0.1) + Math.random() * Math.log(300)), 0.1, 30).toFixed(2);
        if (iWhite >= 0 && iCol >= 0) panel[iWhite] = panel[iCol] === 1;
        scale(st, cl(Math.exp(gs() * 0.9), 0.2, 4));
      } else {         // 在我的風格裡放大：粗細、噴點大小、這一筆的大小各自亂跳
        if (iSize >= 0 && typeof panel[iSize] === 'number') panel[iSize] = +cl(panel[iSize] * Math.exp(gs() * 0.7 * w), 0.1, 10).toFixed(2);
        if (iSpray >= 0 && typeof panel[iSpray] === 'number') panel[iSpray] = +cl(panel[iSpray] * Math.exp(gs() * 0.5 * w), 0.1, 100).toFixed(2);
        scale(st, cl(Math.exp(gs() * 0.45 * w), 0.3, 3));
      }
      const vals = panel.map((x, j) => { const k = V[PANEL[j]].indexOf(x); return k >= 0 ? k : b.vals[j]; });
      st.brush = Object.assign({}, b, { panel, vals });
    });
  }
  // 金、銀筆：瘋狂值超過 0.5 才有。每十筆裡至少一筆改用金或銀（隨機挑），越瘋狂另外再多一點。0.5 以下完全不出現。
  // Gold / silver ink: only above wild 0.5. In every ten strokes at least one becomes gold or silver (picked at random).
  const METAL_FROM = 0.5;
  function wildMetal(rec, w, log) {
    if (!(w > METAL_FROM)) return;
    const sds = rec.events.filter(e => e.m === 'mp' && e.strokeData).map(e => e.strokeData), extra = (w - METAL_FROM) * 0.1;
    for (let a = 0; a < sds.length; a += 10) {
      const n = Math.min(10, sds.length - a), must = a + Math.floor(Math.random() * n);
      for (let i = a; i < a + n; i++) {
        if (i !== must && Math.random() >= extra) continue;
        const kind = Math.random() < 0.5 ? 1 : 2, sd = sds[i];
        sd.brushColorMode = 1; sd.whiteBrushMode = true; sd.metalInk = kind;
        log[kind === 1 ? 'gold' : 'silver']++;
        if (i === 0) { rec.initialBrushColorMode = 1; rec.initialWhiteBrushMode = true; rec.initialMetalInk = kind; }
      }
    }
  }
  // One whole picture as an inkField recording (does not touch the canvas).
  // size = [width, height] keeps that paper; without it the apprentice picks a paper size itself.
  // go = { wild: 0–1, seed: 0–4294967295 }（都可省略）
  // seed：同一個 seed（加上同樣的 wild、紙的大小、模型版本）會得到同一組筆畫。沒給就抽一個。產生期間 apprentice/ 裡所有的 Math.random 都改走這個種子，產生完還原。
  // 只保證筆畫相同（錄影檔的 events）；引擎畫出來的墨，顆粒細節每次播放會略有不同。
  // seed: the same seed (with the same wild, paper size and model version) gives the same strokes. During generation every Math.random in apprentice/ draws from it.
  const newSeed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return Math.floor(Math.random() * 4294967296) >>> 0; } };
  const seedOf = v => (v != null && v !== '' && isFinite(+v) && +v >= 0) ? (Math.floor(+v) >>> 0) : null;
  function seeded(seed, fn) {
    const orig = Math.random; let a = seed >>> 0;
    Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // mulberry32
    try { return fn(); } finally { Math.random = orig; }
  }
  async function generate(size, go) {
    const given = seedOf(go && go.seed), seed = given != null ? given : newSeed();
    const wild = cl(+(go && go.wild) || 0, 0, 1), log = { wild, off: 0, paper: 'mine', gold: 0, silver: 0 };
    const m = await load(), W = window, opt = { max: 200, stretch: 4, stop: 'learned', bias: STOP_BIAS, c17: { data: W.INK_C17, on: ON, wb: WB } };
    if (size && size[0] > 0 && size[1] > 0) { const r = size[0] / size[1]; opt.size = [Math.round(size[0]), Math.round(size[1])]; opt.kind = r > 1.1 ? 'land' : r < 0.9 ? 'port' : 'square'; }
    // 和 apprentice/auto-paint.js 同一段，改成可以等顯示卡：同步的段落才把 Math.random 換成種子，等顯示卡的時候先換回去（pause／resume），
    // 這段時間別的程式抽不到種子的亂數。WebGPU 版用 'gpux'：同一個 seed 和 CPU 版得到同一組筆畫。
    const want = W.INK_INFER === 'cpu' ? 'cpu' : 'gpu'; let mode = want === 'gpu' && m.HG ? 'gpu' : 'cpu', tInfer = 0;
    const run = async useGPU => {
      const orig = Math.random; let a = seed >>> 0, cur = null;
      Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // mulberry32
      Object.assign(log, { off: 0, paper: 'mine', gold: 0, silver: 0 });
      try {
        let work;
        if (wild > 0) W.INK_WILD = { temp: 1 + 0.9 * wild, ztemp: 1 + 0.7 * wild, bg: wildPaper(wild, log) };
        const t0 = performance.now();
        try {
          work = useGPU ? await m.HG.generate(W.INK_AUTO, m.AUTO.makeHoles, Object.assign({}, opt, { backend: 'gpux', order: 'batch', pause: () => { cur = Math.random; Math.random = orig; }, resume: () => { Math.random = cur; } }))
                        : m.H.generate(W.INK_AUTO, m.AUTO.makeHoles, opt);
        } finally { delete W.INK_WILD; }
        tInfer = performance.now() - t0;
        if (wild > 0) wildStrokes(work, wild, log);
        const rec = m.BN.toInkField(work, W.INK_BRUSH);
        if (wild > 0) { wildMetal(rec, wild, log); rec.wild = log; }
        return { work, rec };
      } finally { Math.random = orig; }
    };
    let out = null;
    if (mode === 'gpu') { try { out = await run(true); } catch (e) { console.warn('[auto-paint-gpu] WebGPU failed, using CPU', e); m.HG = null; mode = 'cpu'; } }
    if (mode === 'cpu') out = await run(false);
    const { work, rec } = out;
    { const n = Math.max(1, work.strokes.length - 1); try { W.dispatchEvent(new CustomEvent('inkfield:inferTime', { detail: { mode, strokes: n, ms: tInfer / n, seed, fallback: want === 'gpu' && mode === 'cpu', exact: m.exactOK } })); } catch (e) {} }
    rec.originalFileName = 'inkfield-auto-paint.json';
    rec.generatedBy = 'inkField apprentice ' + MODEL;
    // 叫回這一張需要的全部東西 Everything needed to get this picture back
    rec.autoPaint = { seed, wild, size: opt.size || null, model: MODEL, codeVersion: VER, settings: { weights: '20j', on: ON, wb: WB, c19k: C19K, stemp: STEMP, c20b: C20B, stopBias: STOP_BIAS } };
    try { console.log('[auto-paint] seed ' + seed + (wild ? ' wild ' + wild : '') + ' model ' + MODEL); } catch (e) {}
    return { work, rec };
  }
  // Hand the recording to the engine. Same paper size: play it right here. Another paper size: the canvas can only be
  // resized by reloading the page, so the recording is left where inkField picks it up after the reload and plays it.
  // 交給引擎。紙一樣大就直接播；紙的大小不同時，畫布要重新載入頁面才能換，所以把錄影放在 inkField 重新載入後會讀的地方。
  function play(rec, json) {
    const cs = rec.canvasSize, same = typeof width !== 'undefined' && width === cs.width && height === cs.height;
    if (same) return window.loadRecordingFromText(json) || { ok: false, error: 'no result' };
    if (location.search.indexOf('_artist:1') !== -1) {      // artist mode: inkField's own "restore canvas size" reload
      sessionStorage.setItem('pendingCanvasWidth', String(cs.width)); sessionStorage.setItem('pendingCanvasHeight', String(cs.height));
      if (Array.isArray(rec.canvasBackgroundColor)) sessionStorage.setItem('pendingCanvasBackgroundColor', JSON.stringify(rec.canvasBackgroundColor));
      sessionStorage.setItem('pendingRecordingData', json); sessionStorage.setItem('shouldAutoPlay', 'true'); sessionStorage.setItem('pendingSkipContinueDialog', '1');
      location.reload();
    } else {                                                  // viewer mode: the ?recording=local:<key> entry the gallery uses
      const key = 'inkfield-auto-paint-' + Date.now();
      localStorage.setItem(key, json);
      location.href = location.pathname + '?recording=local:' + key;
    }
    return { ok: true, reloading: true };
  }
  // Is there something of yours on the canvas? Strokes that Auto Paint itself painted do not count, until you draw on them.
  // 畫布上有沒有你的東西？自動繪畫自己畫的不算，直到你在上面動筆。
  const OWN = 'inkfieldAutoPaintOwned';
  const artist = () => location.search.indexOf('_artist:1') !== -1;
  const strokeCount = () => { try { return (typeof allBrushStrokes !== 'undefined' && allBrushStrokes) ? allBrushStrokes.length : 0; } catch (e) { return 0; } };
  const hasYours = () => artist() && strokeCount() > 0 && sessionStorage.getItem(OWN) !== '1';
  document.addEventListener('pointerdown', e => { if (e.target && e.target.tagName === 'CANVAS') { try { sessionStorage.removeItem(OWN); } catch (err) {} } }, true);

  // opt.keepSize: true = keep the current paper, false = let the apprentice pick; default: keep it when the canvas has your strokes.
  // opt.confirm: false = do not ask before clearing your strokes (the button asks).
  // opt.seed, opt.wild: see generate(). The seed that was used comes back in the result and is printed in the console.
  // 主頁網址帶 &seed=123 時，按鈕第一次按下會用它（之後每按一次是新的 seed）。
  async function autoPaint(opt) {
    opt = opt || {};
    if (busy) return { ok: false, error: 'busy' };
    busy = true;
    try {
      if (typeof window.loadRecordingFromText !== 'function') throw new Error('loadRecordingFromText is not available');
      const yours = hasYours();
      if (yours && opt.confirm !== false && !window.confirm('Auto Paint clears the strokes on the canvas and paints a new picture on the same paper.\n自動繪畫會清掉畫布上的筆，在同一張紙上畫新的一張。\n\nOK — paint 開始畫\nCancel — keep my picture 留著我的畫')) return { ok: false, cancelled: true, error: 'cancelled' };
      const keep = opt.keepSize != null ? !!opt.keepSize : yours;
      let seed = seedOf(opt.seed);
      if (seed == null && !urlSeedUsed) { urlSeedUsed = true; try { const mm = /[?&]seed=(\d+)/.exec(location.search); if (mm) seed = seedOf(mm[1]); } catch (e) {} }
      const { work, rec } = await generate(keep && typeof width !== 'undefined' ? [width, height] : null, { seed, wild: opt.wild });
      try { sessionStorage.setItem(OWN, '1'); } catch (e) {}
      label('Painting 畫圖中…', true);
      const out = { canvasSize: rec.canvasSize, strokes: work.strokes.length, seed: rec.autoPaint.seed }, json = JSON.stringify(rec);
      return Object.assign(out, play(rec, json));
    } catch (e) {
      console.error('[auto-paint]', e);
      return { ok: false, error: String(e && e.message || e) };
    } finally {
      busy = false;
      setTimeout(() => label(LABEL, false), 1500);
    }
  }
  let urlSeedUsed = false;
  window.inkfieldAutoPaint = autoPaint;
  window.inkfieldAutoPaintModel = load;     // 測試用：拿到 { H, HG, AUTO, … }
  window.inkfieldAutoPaintGenerate = (size, go) => generate(size, go).then(x => x.rec);
  function wire() { const b = btn(); if (b && !b.__wired) { b.__wired = true; b.addEventListener('click', async () => { const r = await autoPaint(); if (!r.ok && !r.cancelled) label('Auto Paint failed 失敗：' + r.error, false); }); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
