// inkField — Auto Paint 自動繪畫
// The apprentice (model 19v, trained on Aluan's inkField recordings) composes a whole picture stroke by stroke:
// where each stroke starts, its shape, brush, pressure and speed, and when to stop. The result is an ordinary
// inkField recording, handed to window.loadRecordingFromText() so the engine paints it with ink.
// 學徒（19v，用阿亂的 inkField 錄影訓練）自己想好一整張：每一筆從哪裡開始、形狀、筆刷、壓力、速度，還有什麼時候停。
// 結果是一份一般的 inkField 錄影，交給 window.loadRecordingFromText()，由引擎用墨畫出來。
//
// The model files (about 3.4 MB) are loaded only when the button is first pressed.
// API: window.inkfieldAutoPaint() → Promise<{ ok, strokes, canvasSize, reloading?, error? }>
(function () {
  'use strict';
  const BASE = (document.currentScript && document.currentScript.src || 'apprentice/auto-paint.js').replace(/[^/]*$/, '');
  const VER = '1';
  const FILES = ['duet.js', 'scene.js', 'seq.js', 'phase.js', 'apprentice.js', 'auto-data.js', 'auto.js', 'brush-lib.js', 'brush.js', 'brush-net.js',
    'hand-weights.js', 'hand.js', 'ptex.js', 'c17.js', 'c18.js', 'long-weights.js', 'long.js'];
  // 19v: the 19n weights, drawing the way 18 does, plus two rules for white and BG strokes
  // (ink19: start points where the stroke would not show are penalized; vis19: of 8 tries keep the one whose body shows most).
  const ON = { pal: true, white: true, bg: true, size: false, spd: true, knob: true, plan: false, len: true, still: true, noval: true,
    long18: true, mouse18: true, len18: true, pstd18: true, spd18: true, ink19: true, vis19: true };
  const WB = [0.337, -0.138, -0.421, -0.556, 0.635], C19K = [2, 2], STOP_BIAS = 0.75;
  const LABEL = 'Auto Paint 自動繪畫';
  let model = null, loading = null, busy = false;

  const btn = () => document.getElementById('auto-paint-btn');
  function label(t, off) { const b = btn(); if (b) { b.textContent = t; b.disabled = !!off; } }
  function loadOne(f) {
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = BASE + f + '?v=' + VER; s.async = false;
      s.onload = res; s.onerror = () => rej(new Error('cannot load ' + f)); document.head.appendChild(s);
    });
  }
  async function load() {
    if (model) return model;
    if (!loading) loading = (async () => {
      for (let i = 0; i < FILES.length; i++) { label('Loading model 載入模型 ' + (i + 1) + '/' + FILES.length, true); await loadOne(FILES[i]); }
      const W = window;
      W.INK_HAND.knobs.flowb = 0;
      const A = W.Apprentice.make(W.INK_DUET, W.INK_SCENE, W.INK_SEQ, W.INK_PHASE), AUTO = W.AutoAluan.make(A, W.INK_AUTO);
      const BN = W.BrushNet10.make(W.INK_BRUSHNET), H = W.HandNet11.make(W.INK_HAND, W.INK_DUET, A, W.INK_PTEX);
      W.INK_LONG_NET = W.InkLong.make(W.INK_LONG);
      W.C19K = C19K;
      model = { A, AUTO, BN, H };
      label(LABEL, false);
      return model;
    })().catch(e => { loading = null; throw e; });
    return loading;
  }
  // One whole picture as an inkField recording (does not touch the canvas).
  async function generate() {
    const m = await load(), W = window;
    const work = m.H.generate(W.INK_AUTO, m.AUTO.makeHoles, { max: 200, stretch: 4, stop: 'learned', bias: STOP_BIAS, c17: { data: W.INK_C17, on: ON, wb: WB } });
    const rec = m.BN.toInkField(work, W.INK_BRUSH);
    rec.originalFileName = 'inkfield-auto-paint.json';
    rec.generatedBy = 'inkField apprentice 19v';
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
  async function autoPaint() {
    if (busy) return { ok: false, error: 'busy' };
    busy = true;
    try {
      if (typeof window.loadRecordingFromText !== 'function') throw new Error('loadRecordingFromText is not available');
      const { work, rec } = await generate();
      label('Painting 畫圖中…', true);
      const out = { canvasSize: rec.canvasSize, strokes: work.strokes.length }, json = JSON.stringify(rec);
      return Object.assign(out, play(rec, json));
    } catch (e) {
      console.error('[auto-paint]', e);
      return { ok: false, error: String(e && e.message || e) };
    } finally {
      busy = false;
      setTimeout(() => label(LABEL, false), 1500);
    }
  }
  window.inkfieldAutoPaint = autoPaint;
  window.inkfieldAutoPaintGenerate = () => generate().then(x => x.rec);
  function wire() { const b = btn(); if (b && !b.__wired) { b.__wired = true; b.addEventListener('click', async () => { const r = await autoPaint(); if (!r.ok) label('Auto Paint failed 失敗：' + r.error, false); }); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
