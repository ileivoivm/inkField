// inkField — Draw Along 陪畫
// You draw a stroke; the apprentice reads the strokes on the paper and answers with a stroke of its own.
// 你畫一筆，學徒讀進紙上已經有的筆，再接著畫一筆。
//
// The apprentice is the one behind Auto Paint (model 20j, the files in this folder), asked one stroke at a time
// instead of a whole picture. It sees the strokes that are in the recording and still on the paper (Clear wipes them
// from its view), and it keeps one palette and one plan per sheet. Its strokes are played onto the canvas with
// window.loadRecordingFromText(…, { append: true }) and recording carries on, so Stop saves one recording that holds
// both your strokes and the apprentice's. The apprentice's strokes have author: 'ghost' and model on their mp event.
// 學徒就是 Auto Paint 那一個（20j，這個資料夾裡的檔案），只是一次只叫它畫一筆。它看得到「錄影裡、而且還在紙上」的筆
// （按 Clear 之後，清掉的筆它就看不到），每一張紙定一次調色盤和計畫。學徒的筆用 loadRecordingFromText 的 append 播到畫布上，
// 播完接著錄，所以按 Stop 存下的是同一份錄影，你的筆和學徒的筆都在裡面。學徒的筆在 mp 事件上記 author: 'ghost' 和 model。
//
// Buttons (Art System Log panel): #draw-along-btn turns Draw Along on and off (on: every stroke you draw gets an answer);
// #draw-along-turn-btn lets the apprentice draw one stroke now, also on empty paper. Both start recording if it is off;
// a picture that was just played (Auto Paint, Play, Load Json) is picked up as the start of the recording.
// After the apprentice draws (here, or a whole Auto Paint picture), the Brush Control panel shows the brush of its last stroke.
// 學徒畫完（陪畫、或 Auto Paint 一整張）之後，Brush Control 面板會顯示它最後一筆用的筆刷、大小、墨效、混色、顏色。
// API: window.inkfieldDrawAlong.on() / .off() / .turn(n = 1) / .state()
(function () {
  'use strict';
  const BASE = (document.currentScript && document.currentScript.src || 'apprentice/draw-along.js').replace(/[^/]*$/, '');
  const VER = '5';            // the model files' query string: the same as auto-paint.js, so both buttons share one download
  const MODEL = '20j-s1';
  // [file, the global it defines]. Files that Auto Paint has already loaded are not loaded again.
  const FILES = [['duet.js', 'INK_DUET'], ['scene.js', 'INK_SCENE'], ['seq.js', 'INK_SEQ'], ['phase.js', 'INK_PHASE'], ['apprentice.js', 'Apprentice'],
    ['auto-data.js', 'INK_AUTO'], ['auto.js', 'AutoAluan'], ['brush-lib.js', 'INK_BRUSH'], ['brush.js', 'INK_BRUSHNET'], ['brush-net.js', 'BrushNet10'],
    ['hand-weights.js', 'INK_HAND'], ['hand.js', 'HandNet11'], ['ptex.js', 'INK_PTEX'], ['c17.js', 'INK_C17'], ['c18.js', 'INK_C18'],
    ['long-weights.js', 'INK_LONG'], ['long.js', 'InkLong']];
  // The same settings as Auto Paint, except one: after a stroke the apprentice may run inkField's Flow effect. Auto Paint
  // makes that rarer for whole pictures (flowb 0); Draw Along keeps the weights' own value (0.7).
  // 設定和 Auto Paint 相同，只差一個：學徒畫完一筆後可能接一次 Flow 效果。Auto Paint 畫整張時讓它少一點（flowb 0），陪畫照權重檔原本的值（0.7）。
  const ON = { pal: true, white: true, bg: true, size: false, spd: true, knob: true, plan: false, len: true, still: true, noval: true,
    long18: true, mouse18: true, len18: true, pstd18: true, spd18: true, ink19: true, vis19: true, blank20: true };
  const WB = [0.337, -0.138, -0.421, -0.556, 0.635], C19K = [2, 2], STEMP = 1, C20B = 0.5, STOP_BIAS = 0.75, FLOWB = 0.7;
  const GAP = 600;            // ms between your last event and the apprentice's first one in the recording

  const MSG = {
    load: (i, n) => 'Loading model 載入模型 ' + i + '/' + n,
    ready: 'Your turn — draw a stroke 輪到你，畫一筆',
    think: 'The apprentice is thinking 學徒在想…',
    draw: 'The apprentice is drawing 學徒在畫…',
    yours: 'Your turn 輪到你了',
    stopped: 'The apprentice stopped early 學徒提早停筆了',
    unseen: 'Some strokes on the paper were drawn while nothing was recording; the apprentice cannot see those 紙上有些筆是沒在錄影時畫的，學徒看不到',
    recOff: 'Recording stopped — Draw Along is off 錄影停了，陪畫關了',
    noRec: 'Cannot start recording now 現在無法開始錄影',
    lift: 'Lift the pen first 先把筆抬起來',
    test: 'Draw Along does not work in test mode 測試模式中不能陪畫',
    fail: e => 'Draw Along failed 陪畫失敗：' + e,
  };

  const clone = o => JSON.parse(JSON.stringify(o));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = id => document.getElementById(id);
  // The engine's state lives in script-level `let` bindings (recordingData, brushMode, …): an indirect eval reaches them.
  const ev = expr => (0, eval)(expr);
  const live = () => { try { const R = ev('recordingData'); return R && Array.isArray(R.events) ? R : null; } catch (e) { return null; } };
  const paperCount = () => { try { return ev('typeof allBrushStrokes !== "undefined" && allBrushStrokes ? allBrushStrokes.length : 0'); } catch (e) { return 0; } };
  const recording = () => { const b = $('record-btn'); return !!(b && b.disabled); };      // Rec stays disabled while the engine records
  const lastT = E => { for (let i = E.length - 1; i >= 0; i--) if (E[i].t != null) return E[i].t; return 0; };

  // After a recording is continued, inkField gives the next strokes times that are too small (even negative).
  // Keep the time differences inside each stroke and put each stroke after the event before it.
  // 播完接著錄之後，inkField 給下一筆的時間會太小（甚至是負的）。每一筆之內的時間差照舊，筆和筆之間接在前一個事件後面。
  function fixT(E) {
    let prev = null, off = 0;
    for (const e of E) {
      if (e.t == null) continue;
      if (e.m === 'mp' || e.m === 'flow' || e.m === 'ec') off = 0;
      let t = e.t + off;
      if (prev != null && t < prev) { off += prev + (e.m === 'mp' ? 17 : 0) - t; t = e.t + off; }
      e.t = t; prev = t;
    }
  }
  // md events outside any stroke (mp … mr) belong to no stroke; remove those at index ≥ from
  function dropOrphans(E, from) {
    let inStroke = false;
    for (let i = 0; i < E.length; i++) { const m = E[i].m; if (m === 'mp') inStroke = true; else if (m === 'mr') inStroke = false; else if (m === 'md' && !inStroke && i >= (from || 0)) { E.splice(i, 1); i--; } }
  }
  // recording → strokes (a flow is counted on the stroke before it); each keeps its mp event and its index
  function strokesOf(E) {
    const out = []; let cur = null;
    E.forEach((e, i) => {
      if (e.m === 'mp') { if (cur && cur.pts.length > 1) out.push(cur); cur = { i0: i, mp: e, pts: [[e.x, e.y]], p: [], sd: e.strokeData || {}, flow: 0 }; }
      else if ((e.m === 'md' || e.m === 'mr') && cur && e.x != null) {
        cur.pts.push([e.x, e.y]); if (e.m === 'md' && e.p != null) cur.p.push(e.p);
        if (e.m === 'mr') { if (cur.pts.length > 1) out.push(cur); cur = null; }
      } else if (e.m === 'flow' && e.action === 'start' && out.length) out[out.length - 1].flow++;
    });
    if (cur && cur.pts.length > 1) out.push(cur);
    return out;
  }

  // ── the model ──
  let model = null, loading = null;
  function loadOne(f) {
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = BASE + f + '?v=' + VER; s.async = false;
      s.onload = res; s.onerror = () => rej(new Error('cannot load ' + f)); document.head.appendChild(s);
    });
  }
  function load() {
    if (model) return Promise.resolve(model);
    if (!loading) loading = (async () => {
      const W = window, todo = FILES.filter(([, g]) => !W[g]);
      for (let i = 0; i < todo.length; i++) { say(MSG.load(i + 1, todo.length), 'think'); await loadOne(todo[i][0]); }
      const HW = W.INK_HAND;
      // own copy of the knobs: Auto Paint changes them on the shared weights object
      const HWx = Object.assign({}, HW, { knobs: Object.assign({}, HW.knobs, { stemp: STEMP, flowb: FLOWB }) });
      const A = W.Apprentice.make(W.INK_DUET, W.INK_SCENE, W.INK_SEQ, W.INK_PHASE), AUTO = W.AutoAluan.make(A, W.INK_AUTO);
      const BN = W.BrushNet10.make(W.INK_BRUSHNET), H = W.HandNet11.make(HWx, W.INK_DUET, A, W.INK_PTEX);
      if (!W.INK_LONG_NET) W.INK_LONG_NET = W.InkLong.make(W.INK_LONG);
      W.C19K = C19K; W.C20B = C20B;
      model = { HW, H, BN, makeHoles: AUTO.makeHoles, BRUSH: W.INK_BRUSH, AUTO_DATA: W.INK_AUTO, C17: W.INK_C17, C18: W.INK_C18 };
      return model;
    })().catch(e => { loading = null; throw e; });
    return loading;
  }

  // ── state ──
  // What is on the paper: the strokes of recording R from event index `from` on (Clear moves `from` to the end), plus, if
  // `extra`, strokes drawn while nothing was recording (the apprentice cannot see those). lastMine: index of the last event already answered.
  // 紙上有什麼：錄影 R 從第 from 個事件起的筆（Clear 把 from 移到最後），extra = 另外有沒錄到的筆（學徒看不到）。
  const st = { on: false, ready: false, busy: false, used: false, down: false, R: null, from: 0, extra: false, lastMine: -1, sheet: null };

  // The recording object changed without us (Rec pressed, a loaded file continued…). Keep `from` when the new one starts with the same events.
  // fresh = called right after you lifted the pen: then your latest stroke is still to be answered.
  function sync(fresh) {
    const R = live(); if (!R) return null;
    if (R !== st.R) {
      const old = st.R, E = R.events, same = old && E.length >= st.from && (st.from === 0 || (old.events[st.from - 1] && E[st.from - 1] && old.events[st.from - 1].m === E[st.from - 1].m && old.events[st.from - 1].t === E[st.from - 1].t));
      if (!same) { st.from = 0; st.sheet = null; }
      const S = strokesOf(E);
      st.lastMine = fresh && S.length ? S[S.length - 1].i0 - 1 : E.length - 1;
      st.R = R;
    }
    return R;
  }
  // The paper was cleared (the Clear button's second press, or the Space key): only strokes drawn after this count.
  function cleared() { const R = live(); st.R = R; st.from = R ? R.events.length : 0; st.extra = false; st.sheet = null; }
  // A playback that is not ours (Play, Load Json, Auto Paint) cleared the paper and painted that recording on it.
  window.addEventListener('inkfield:playbackEnded', () => {
    if (st.busy) return;
    const R = live(); st.R = R; st.from = 0; st.extra = false; st.sheet = null;
    if (R && R.autoPaint) setTimeout(() => showBrush(lastStroke(R.events)), 0);      // an Auto Paint picture: show the brush it ended with
  });
  document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('#clear-canvas'); if (b && b.classList.contains('armed')) setTimeout(cleared, 0); }, true);
  document.addEventListener('touchstart', e => { const b = e.target && e.target.closest && e.target.closest('#clear-canvas'); if (b && b.classList.contains('armed')) setTimeout(cleared, 0); }, true);
  window.addEventListener('keydown', e => { if (e.key === ' ' && !st.busy) setTimeout(() => { if (paperCount() === 0) cleared(); }, 100); }, true);

  // Draw Along needs the engine to record. If it is not recording, press Rec. When the paper shows a recording (one that was
  // played — Auto Paint, Play, Load Json — or stopped), the new recording starts with it, so the apprentice sees those strokes
  // and Stop saves everything. 沒在錄影就按 Rec；紙上是一份錄影（剛播完的、或剛 Stop 的）時，新的錄影從它接著錄。
  async function ensureRecording() {
    if (recording()) { sync(false); return true; }
    const b = $('record-btn');
    if (!b || b.disabled) { say(MSG.noRec, 'bad'); return false; }
    const prev = live(), cs = prev && prev.canvasSize;
    const adopt = !!(prev && prev === st.R && strokesOf(prev.events).length && cs && cs.width === window.width && cs.height === window.height);
    const old = adopt ? clone(prev) : null, from = adopt ? st.from : 0, extra = adopt ? st.extra : (st.extra || paperCount() > 0);
    b.click();
    for (let k = 0; k < 20 && !recording(); k++) await sleep(50);
    const R = live();
    if (!recording() || !R) { say(MSG.noRec, 'bad'); return false; }
    const base = R.events.length;
    if (old) {
      old.events = old.events.slice(from);               // only what is on the paper (a Clear is not recorded)
      fixT(old.events); dropOrphans(old.events, 0);
      R.events.push(...old.events);
      R.timeOffset = lastT(old.events) + GAP;           // your next stroke is timed after the picture
      if (old.randomSeed != null) R.randomSeed = old.randomSeed;
      if (old.originalFileName) R.originalFileName = old.originalFileName;
    }
    st.R = R; st.from = base; st.extra = extra; st.sheet = null; st.lastMine = R.events.length - 1;
    return true;
  }

  // ── what the apprentice reads ──
  function histOf(s, W, Hh, HW) {
    const half = Math.max(W, Hh) / 2, pts = s.pts.map(([x, y]) => [(x - W / 2) / half, (y - Hh / 2) / half]);
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const vals = HW.panel.map(f => { const v = s.sd[f] === undefined ? null : s.sd[f]; const k = HW.vocab[f].findIndex(x => JSON.stringify(x) === JSON.stringify(v)); return Math.max(0, k); });
    const has_p = s.p.length >= 2, pmean = has_p ? s.p.reduce((a, b) => a + b, 0) / s.p.length : 0;
    return { pts, size: (s.sd.initialSize || 10) / half, vals, has_p, pmean, lmean: Math.log(Math.max(L / Math.max(1, pts.length - 1), 1e-4)), flow: { n: s.flow }, phase: 0, pc: 0 };
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function bgDark(c) {
    if (typeof c === 'string') { const m = /^#?([0-9a-f]{6})$/i.exec(c.trim()); if (m) c = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)); else { const n = c.match(/[\d.]+/g); c = n && n.length >= 3 ? n.slice(0, 3).map(Number) : null; } }
    if (typeof c === 'number') c = [c, c, c];
    if (c && !Array.isArray(c) && c.r != null) c = [c.r, c.g, c.b];
    if (!Array.isArray(c) || c.length < 3) return 0;
    return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 < .5 ? 1 : 0;
  }
  const paperColor = () => { try { return ev('typeof canvasBackgroundColor !== "undefined" && canvasBackgroundColor ? [canvasBackgroundColor[0], canvasBackgroundColor[1], canvasBackgroundColor[2]] : null'); } catch (e) { return null; } };

  // One sheet, set once: palette, with or without pen pressure, and a plan. Drawn the same way as a whole picture.
  // 一張紙定一次：調色盤、有沒有筆壓、計畫。抽法和畫整張時一樣。
  function sheetSetup(m, c, W, Hh, blank) {
    if (st.sheet) return st.sheet;
    const { HW, H, C17, C18, AUTO_DATA } = m, P = C17.pal, pal = new Set([0, 1, ...P.gray]);
    if (Math.random() >= P.p_bw) {
      const kt = P.k.reduce((a, b) => a + b, 0); let u = Math.random() * kt, k = 1; for (; k < P.k.length; k++) { u -= P.k[k - 1]; if (u <= 0) break; }
      const F = Object.entries(P.freq);
      for (let i = 0; i < k && F.length; i++) { const tt = F.reduce((a, e) => a + e[1], 0); let v = Math.random() * tt, j = 0; for (; j < F.length - 1; j++) { v -= F[j][1]; if (v <= 0) break; } pal.add(+F[j][0]); F.splice(j, 1); }
    }
    const r = W / Hh, kind = r > 1.12 ? 'land' : r < .89 ? 'port' : 'square';
    const isVal = id => !!(C17.val && C17.val.includes(String(id)));
    const works = (AUTO_DATA.works || []).filter(w => !isVal(w.id) && HW.plans && HW.plans[w.id]);
    const sh = { pal: [...pal], nop: !!(C18 && Math.random() >= C18.p_has_p), kind, flip: 1, plan: null, first: null };
    if (blank) {         // empty paper: borrow a work's first stroke and its plan
      // with pen pressure, only borrow from works whose first stroke had pressure (otherwise it would be drawn at one fixed pressure)
      const fbOf = w => HW.first_brush && HW.first_brush[w.id], hasP = w => !!(fbOf(w) && fbOf(w).has_p);
      let pool = works.filter(w => w.kind === kind); if (!pool.length) pool = works;
      if (!sh.nop) { const pp = pool.filter(hasP).length ? pool.filter(hasP) : works.filter(hasP); if (pp.length) pool = pp; }
      const src = pick(pool);
      sh.flip = Math.random() < .5 ? -1 : 1; sh.first = String(src.id); sh.plan = { id: String(src.id), how: 'first' };
    } else if (HW.plans) {     // strokes already there: the plan most like the paper now (same aspect ratio, one of the 3 most similar)
      const now = Array.from(H.dens8(c.cnt)), nn = Math.hypot(...now) || 1, ar = Math.log(W / Hh);
      let cand = works.filter(w => Math.abs(Math.log(w.w / w.h) - ar) < .2); if (!cand.length) cand = works;
      const sc = cand.map(w => { const p = HW.plans[w.id].p, np = Math.hypot(...p) || 1; return [String(w.id), now.reduce((a, v, k) => a + v * p[k], 0) / (nn * np)]; }).sort((a, b) => b[1] - a[1]);
      const pk = sc[Math.floor(Math.random() * Math.min(3, sc.length))];
      sh.plan = { id: pk[0], how: 'similar' };
    }
    st.sheet = sh; return sh;
  }
  // the first stroke on empty paper: a borrowed stroke shape, mirrored or not and moved a little; a colour outside the palette becomes black
  function firstStroke(m, c, sh, pal) {
    const { HW, AUTO_DATA } = m, src = AUTO_DATA.works.find(w => String(w.id) === sh.first), NB = HW.NB, PANEL = HW.panel;
    let first = []; for (let k = 0; k < src.first.length / 2; k++) first.push([src.first[2 * k] * sh.flip, src.first[2 * k + 1]]);
    const jx = (Math.random() - .5) * .15 * c.hx, jy = (Math.random() - .5) * .15 * c.hy;
    first = first.map(p => [p[0] + jx, p[1] + jy]);
    const fb = (HW.first_brush && HW.first_brush[src.id]) || { vals: PANEL.map(() => 0), pb: Array(NB).fill(.2), lmean: -4.2, lshape: Array(NB).fill(0) };
    const vals = fb.vals.slice(), ci = PANEL.indexOf('brushColorMode'), wi = PANEL.indexOf('whiteBrushMode'), V = HW.vocab.brushColorMode;
    if (!pal.has(V[vals[ci]])) { vals[ci] = V.indexOf(0); if (wi >= 0) vals[wi] = HW.vocab.whiteBrushMode.indexOf(false); }
    return { pts: first, size: src.firstSize, phase: 0, pc: 1, from: 'first', vals, flow: { n: 0 }, has_p: !sh.nop, pmean: sh.nop ? 0 : fb.pb.reduce((a, b) => a + b, 0) / NB, lmean: fb.lmean,
      brush: { vals, panel: vals.map((x, j) => HW.vocab[PANEL[j]][x]), p: fb.pb, lmean: fb.lmean, lshape: fb.lshape } };
  }

  // ── what playback changes and has to be put back ──
  // The apprentice's strokes set the engine's brush globals while they play; your brush comes back afterwards.
  const BRUSH = ['brushMode', 'baseBrushSize', 'brushColorMode', 'customBrushColor', 'whiteBrushMode', 'useSharpen', 'keyBlendMode', 'useSpectralMix'];
  const TOGGLES = { showPaperTexture: false, showGridOverlay: true, showFuturePathPreview: false, screenText: false, doMoving: false };
  const EFFECTS = { distortShaderEnabled: false, cellularEnabled: false, rsEnabled: false, whiteDotEnabled: false, grainEnabled: false, distortShowFbmMask: 0, distortDisplacementB: 20, distortDisplacementC: 100 };
  const CHECKS = ['paper-texture-toggle', 'grid-overlay-toggle', 'future-path-preview-toggle', 'screen-text-toggle', 'camera-moving-toggle', 'loop-toggle'];
  // the stroke fields copied from your last stroke, so the apprentice paints under the same blend, force map and mask
  const WORK_FIELDS = ['keyBlendMode', 'useSpectralMix', 'brushModeSP', 'forceMapParams', 'maskData'];
  const read = (k, d) => { try { return ev('typeof ' + k + ' !== "undefined" ? ' + k + ' : ' + JSON.stringify(d)); } catch (e) { return d; } };
  function saveState() {
    const brush = {}; for (const k of BRUSH) { try { brush[k] = ev('typeof ' + k + ' !== "undefined" ? JSON.stringify(' + k + ') : undefined'); } catch (e) {} }
    const checks = {}; for (const id of CHECKS) { const el = $(id); if (el) checks[id] = el.checked; }
    return { brush, checks, loop: read('loopToggle', 0), divider: window.showStrokeDivider };
  }
  function restoreState(s) {
    for (const [k, v] of Object.entries(s.brush)) if (v !== undefined) { try { ev(k + ' = ' + v); } catch (e) {} }
    try { ev('loopToggle = ' + JSON.stringify(s.loop)); } catch (e) {}
    for (const [id, v] of Object.entries(s.checks)) { const el = $(id); if (el) el.checked = v; }
    window.showStrokeDivider = s.divider;
  }
  function liveToggles() { const o = {}; for (const [k, d] of Object.entries(TOGGLES)) o[k] = read(k, d); o.loopToggle = 0; return o; }      // loop off, or playback never ends
  function liveEffects() {
    const o = {}; for (const [k, d] of Object.entries(EFFECTS)) o[k] = read(k, d);
    const fs = $('flow-strength'); o.flowStrength = fs ? +fs.value : 100;
    return o;
  }

  // ── playing the apprentice's strokes ──
  function waitEnded(timeout) {
    return new Promise(res => {
      let done = false;
      const f = () => { if (!done) { done = true; window.removeEventListener('inkfield:playbackEnded', f); res(true); } };
      window.addEventListener('inkfield:playbackEnded', f);
      setTimeout(() => { if (!done) { done = true; window.removeEventListener('inkfield:playbackEnded', f); res(false); } }, timeout);
    });
  }
  // Play `one` on top of the paper, then let inkField continue recording from `full` (everything before + the apprentice's strokes).
  // When a playback ends inkField asks whether to continue recording; the answer is yes.
  // 把 one 疊播在紙上，再讓 inkField 從 full（之前的全部＋學徒的筆）接著錄。播完 inkField 會問要不要接著錄，這裡答「要」。
  async function playThenContinue(one, full, ms) {
    const W = window, oldConfirm = W.confirm, oldSkip = W.skipContinueRecordingDialog;
    const agentSt = $('agent-json-status'), agentMsg = agentSt && [agentSt.textContent, agentSt.style.color];   // the Agent panel's line: leave it as it was
    W.confirm = () => true;
    try {
      W._appendInitialized = true;
      const r = W.loadRecordingFromText(JSON.stringify(one), { append: true });
      if (!r || !r.ok || r.reloading) throw new Error('load ' + JSON.stringify(r));
      W.skipContinueRecordingDialog = false; W.loadedRecordingData = clone(full); W.loadedRecordingFileName = full.originalFileName || 'draw-along';
      await waitEnded(Math.max(2 * ms, 60000));      // slower than the recording (a busy tablet, another app in front) is fine
      // continued = the recording starts with exactly full's events (inkField may add a few md after them)
      const n0 = full.events.length, F = full.events;
      const isFull = () => { const E = live(); if (!E || E.events.length < n0) return false; for (let i = 0; i < n0; i++) if (E.events[i].m !== F[i].m || E.events[i].t !== F[i].t) return false; return true; };
      for (let k = 0; k < 80 && !isFull(); k++) await sleep(100);
      const R = live();
      if (!isFull()) {     // inkField did not continue: put the full recording back, so the picture does not lose your strokes
        R.events.splice(0, R.events.length, ...clone(F));
        console.warn('[draw-along] recording was not continued; restored ' + n0 + ' events');
      }
      dropOrphans(R.events, n0);
      R.events.forEach((e, i) => { const f = F[i]; if (i < n0 && e.m === 'mp' && f.m === 'mp' && f.author && !e.author) { e.author = f.author; e.model = f.model; } });
    } finally {
      W.confirm = oldConfirm; W.skipContinueRecordingDialog = oldSkip;
      if (agentMsg) { agentSt.textContent = agentMsg[0]; agentSt.style.color = agentMsg[1]; }
    }
  }

  // ── show the apprentice's brush on the Brush Control panel ──
  // After the apprentice draws (a Draw Along turn, or an Auto Paint picture), press the panel buttons that match its last
  // stroke: brush mode, size, ink effect, blend mode, colour. The panel then shows what it painted with, and your next
  // stroke goes on with that brush until you pick another. The engine's own button handlers do the work, so the panel
  // and the brush always agree. A size that is not on the panel lights the nearest size button.
  // 學徒畫完（陪畫一輪、或 Auto Paint 一張）之後，按下和它最後一筆相同的面板按鈕：筆刷、大小、墨效、混色、顏色。
  // 面板就顯示它用什麼畫的，你下一筆也接著用這支筆，想換隨時再按。用的是引擎自己的按鈕處理，所以面板和筆刷一定一致。
  const SIZES = [[0.1, 'ultra-small'], [0.25, 'extra-small'], [0.5, 'small'], [1, 'medium'], [2, 'large'], [3, 'extra-large'], [5, 'extra-extra-large'], [10, 'huge']];
  const COLORS = { 0: 'black', 1: 'white', 2: 'dark_gray', 3: 'medium_gray_new', 4: 'light_gray_new', 5: 'green', 6: 'orange', 7: 'brown', 8: 'green_dark',
    9: 'blue_dark', 10: 'purple', 11: 'lime', 12: 'light_gray', 13: 'blue_gray', 14: 'terra_cotta', 15: 'olive_green', 16: 'pink', 17: 'wine_red',
    18: 'gold_orange', 19: 'gray_brown', 20: 'sage_gray', 21: 'brick_red', 22: 'silver', 23: 'beige', 24: 'gray_green', 25: 'tan', 26: 'khaki',
    27: 'dusty_rose', 28: 'mauve_gray', 29: 'medium_gray', 30: 'red', 31: 'yellow', 32: 'blue', 34: 'coral', 35: 'mint' };
  function press(sel) {
    const b = document.querySelector(sel), W = window; if (!b) return false;
    if (W._elementLastTriggerTime) W._elementLastTriggerTime.delete(b);    // the buttons ignore a second press within 300 ms
    if (W._elementTouchHandled) W._elementTouchHandled.delete(b);
    b.click(); return true;
  }
  const hex = c => '#' + c.slice(0, 3).map(v => Math.max(0, Math.min(255, Math.round(+v || 0))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const lastStroke = E => { for (let i = E.length - 1; i >= 0; i--) if (E[i].m === 'mp' && E[i].strokeData) return E[i].strokeData; return null; };
  function showBrush(sd) {
    const done = {};
    if (!sd) return done;
    try {
      if (sd.brushMode >= 1 && sd.brushMode <= 7) done.mode = press('.brush-mode-btn[data-mode="' + (sd.brushMode | 0) + '"]');
      if (sd.baseBrushSize > 0) {
        let best = SIZES[0]; for (const z of SIZES) if (Math.abs(Math.log(z[0] / sd.baseBrushSize)) < Math.abs(Math.log(best[0] / sd.baseBrushSize))) best = z;
        done.size = press('.brush-size-btn[data-size="' + best[1] + '"]');
      }
      if (sd.useSharpen != null) done.ink = press('.ink-effect-btn[data-effect="' + (sd.useSharpen | 0) + '"]');
      if (sd.useSpectralMix) done.blend = press('.blendmode-btn[data-mode="3"]');
      else if (sd.keyBlendMode != null) done.blend = press('.blendmode-btn[data-mode="' + (sd.keyBlendMode | 0) + '"]');
      const metal = sd.metalInk | 0;
      if (metal === 1 || metal === 2) done.color = press('.color-swatch[data-color="metal_' + (metal === 1 ? 'gold' : 'silver') + '"]');
      else if (sd.brushColorMode === 33 && Array.isArray(sd.customBrushColor)) {
        const i = $('custom-brush-color'), t = $('custom-brush-color-text');
        if (i && t) { i.value = t.value = hex(sd.customBrushColor); i.dispatchEvent(new Event('change')); done.color = true; }
      } else if (COLORS[sd.brushColorMode]) {
        const c = COLORS[sd.brushColorMode];
        done.color = press('.color-swatch[data-color="' + c + '"]') || press('.brush-color-btn[data-color="' + c + '"]');
      }
    } catch (e) { console.warn('[draw-along] could not show the brush on the panel', e); }
    return done;
  }

  // ── one turn: the apprentice draws n strokes (it may hand back early after the first) ──
  async function turn(n) {
    if (st.busy) return { ok: false, error: 'busy' };
    if (window.testMode) { say(MSG.test, 'bad'); return { ok: false, error: 'test mode' }; }
    st.busy = true; render();
    let saved = null, itsBrush = null;
    try {
      const m = await load(), { HW, H, BN, makeHoles, BRUSH: BRUSH_LIB, AUTO_DATA, C17 } = m;
      if (!(await ensureRecording())) return { ok: false, error: 'not recording' };
      sync(false);
      const live0 = live(), lastE = live0.events[live0.events.length - 1];
      if (lastE && lastE.m === 'md') { say(MSG.lift); return { ok: false, error: 'pen down' }; }
      shield.on(); say(MSG.think, 'think');
      saved = saveState();
      await sleep(30);
      const rd = clone(live0); fixT(rd.events);
      const S = strokesOf(rd.events).filter(s => s.i0 >= st.from), N = Math.max(1, n | 0 || 1);
      const W = window.width, Hh = window.height, c = H.canvas(W, Hh), holes = makeHoles(W, Hh);
      const bg = paperColor() || rd.canvasBackgroundColor;
      c.bgdark = bgDark(bg);
      S.forEach(s => { const h = histOf(s, W, Hh, HW); H.add(c, h); holes.add(h.pts); });
      const mine = S.filter(s => s.mp.author !== 'ghost');
      const sh = sheetSetup(m, c, W, Hh, !S.length), CV = HW.vocab.brushColorMode;
      const pal = new Set(sh.pal); for (const s of mine) { const v = s.sd.brushColorMode; if (CV.includes(v)) pal.add(v); }     // your colours join the palette
      c.x17 = { D: C17, on: ON, pal, wb: WB };
      c.nop18 = mine.length ? !mine.some(s => s.p.length >= 2) : sh.nop;      // pen pressure when you draw with pressure
      if (sh.plan && HW.plans && HW.plans[sh.plan.id]) H.setPlan(c, HW.plans[sh.plan.id].p, HW.plans[sh.plan.id].mx, sh.flip);
      const G = []; let stopped = false;
      for (let i = 0; i < N; i++) {
        let g;
        if (!c.hist.length) g = firstStroke(m, c, sh, pal);
        else {
          const t = H.trunk(c), r = H.place(c, t);
          let ps = null; try { if (HW.stop) ps = H.stopP(t, r, holes.r().r, STOP_BIAS); } catch (e) { ps = null; }
          if (i > 0 && ps != null && Math.random() < ps) { stopped = true; break; }       // at least one stroke
          g = H.step(c, { stretch: 4, t, r });
        }
        H.add(c, g); holes.add(g.pts); G.push(g);
      }
      const rec = BN.toInkField({ w: W, h: Hh, src: sh.plan ? sh.plan.id : undefined, strokes: G, fix17: true, still17: true, nop18: !!c.nop18, pq18: true, sq18: true }, BRUSH_LIB);
      const gev = rec.events, lastSd = S.length ? S[S.length - 1].sd : null;
      for (const e of gev) if (e.m === 'mp') {
        if (lastSd) for (const f of WORK_FIELDS) if (lastSd[f] !== undefined) e.strokeData[f] = clone(lastSd[f]);
        e.author = 'ghost'; e.model = MODEL;
      }
      const t0 = lastT(rd.events) + GAP, shifted = gev.map(e => Object.assign({}, e, { t: e.t + t0 }));
      const full = Object.assign({}, rd, { events: rd.events.concat(shifted) });
      const one = { version: rd.version || '1.0', engineVersion: rd.engineVersion, randomSeed: rd.randomSeed, canvasSize: { width: W, height: Hh },
        canvasBackgroundColor: bg, initialBrushColorMode: gev[0].strokeData.brushColorMode, initialPanelToggles: liveToggles(), initialFlowEffect: liveEffects(), events: gev };
      say(MSG.draw, 'think');
      await playThenContinue(one, full, lastT(gev) + 15000);
      itsBrush = lastStroke(gev);
      const R = live(); st.R = R; st.lastMine = R.events.length - 1;
      say(stopped ? MSG.stopped + ' — ' + MSG.yours : MSG.yours, 'ok');
      return { ok: true, strokes: G.length, stopped };
    } catch (e) {
      console.error('[draw-along]', e); say(MSG.fail(String(e && e.message || e)), 'bad');
      return { ok: false, error: String(e && e.message || e) };
    } finally {
      if (saved) restoreState(saved);
      if (itsBrush) showBrush(itsBrush);           // the panel shows the brush it drew with
      st.busy = false; shield.off(); render();
    }
  }

  // ── after you lift the pen ──
  function afterStroke(wasRec) {
    if (st.busy || st.down) return;
    if (!recording()) {
      const mask = $('mask-mode-toggle');
      if (!wasRec && !window.testMode && !(mask && mask.checked)) st.extra = true;      // you drew on the paper while nothing was recording
      if (st.on && st.ready) { st.on = false; st.ready = false; say(MSG.recOff, 'bad'); render(); }
      return;
    }
    const R = live(); if (!R) return;
    if (!st.used) return;
    const E = R.events, last = E[E.length - 1];
    if (last && last.m === 'md') return;                     // a stroke is still going on
    fixT(E);                                                 // keep the recording in time order, so a saved file replays in order
    if (!st.on || !st.ready) return;
    sync(true);
    const fresh = strokesOf(E).some(s => s.i0 > st.lastMine && s.i0 >= st.from && s.mp.author !== 'ghost');
    if (fresh) turn(1);
  }
  let recAtDown = false;
  document.addEventListener('pointerdown', e => { if (e.target && e.target.tagName === 'CANVAS') { st.down = true; recAtDown = recording(); } }, true);
  const up = () => { if (!st.down) return; st.down = false; const r = recAtDown; setTimeout(() => afterStroke(r), 450); };
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);

  // While the apprentice draws, a clear layer over the page keeps pens and clicks off the engine.
  // 學徒在畫的時候，整頁蓋一層透明的擋板，筆和點按不會傳到引擎。
  const shield = (() => {
    let d = null;
    const block = e => { e.stopPropagation(); if (e.cancelable && /down|start/.test(e.type)) e.preventDefault(); };
    const el = () => {
      if (d) return d;
      d = document.createElement('div'); d.className = 'draw-along-shield'; d.setAttribute('aria-hidden', 'true');
      for (const t of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'click', 'dblclick', 'wheel']) d.addEventListener(t, block, { passive: false });
      document.body.appendChild(d); return d;
    };
    return { on() { el().style.display = 'block'; }, off() { if (d) d.style.display = 'none'; } };
  })();

  // ── buttons ──
  function say(text, kind) { const s = $('draw-along-status'); if (!s) return; s.textContent = text || ''; s.hidden = !text; if (kind) s.setAttribute('data-kind', kind); else s.removeAttribute('data-kind'); }
  function render() {
    const b = $('draw-along-btn'), t = $('draw-along-turn-btn');
    if (b) { b.setAttribute('aria-pressed', st.on ? 'true' : 'false'); b.disabled = st.busy; }
    if (t) t.disabled = st.busy;
  }
  async function setOn(v) {
    if (st.busy) return { ok: false, error: 'busy' };
    if (!v) { st.on = false; st.ready = false; render(); say(''); return { ok: true, on: false }; }
    if (st.on) return { ok: true, on: true };
    if (window.testMode) { say(MSG.test, 'bad'); return { ok: false, error: 'test mode' }; }
    st.on = true; st.ready = false; st.used = true; render();
    try {
      await load();
      if (!st.on) return { ok: false, cancelled: true };
      if (!(await ensureRecording())) { st.on = false; render(); return { ok: false, error: 'not recording' }; }
      st.lastMine = live().events.length - 1;       // the strokes already there are not answered; draw a new one (or press Its Turn)
      st.ready = true;
      say((st.extra ? MSG.unseen + '. ' : '') + MSG.ready, 'ok');
      return { ok: true, on: true };
    } catch (e) {
      console.error('[draw-along]', e); st.on = false; say(MSG.fail(String(e && e.message || e)), 'bad');
      return { ok: false, error: String(e && e.message || e) };
    } finally { render(); }
  }
  function css() {
    if ($('draw-along-css')) return;
    const s = document.createElement('style'); s.id = 'draw-along-css';
    s.textContent = '#draw-along-btn,#draw-along-turn-btn{letter-spacing:0;padding-left:5px;padding-right:5px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}' +
      '#draw-along-btn[aria-pressed="true"]{background:#2d8a4e;color:#fff;border-color:#1e6b3a}' +
      '#draw-along-status{font-size:9px;line-height:1.4;letter-spacing:.2px;padding:4px 1px 0;color:inherit;opacity:.85;overflow-wrap:anywhere}' +
      '#draw-along-status[hidden]{display:none}#draw-along-status[data-kind="bad"]{color:#c0392b;opacity:1}' +
      '.draw-along-shield{position:fixed;inset:0;z-index:2147483000;display:none;background:transparent;cursor:progress;touch-action:none}';
    document.head.appendChild(s);
  }
  function wire() {
    const b = $('draw-along-btn'), t = $('draw-along-turn-btn');
    if (!b && !t) return;
    css();
    if (b && !b.__wired) { b.__wired = true; b.addEventListener('click', () => setOn(!st.on)); }
    if (t && !t.__wired) { t.__wired = true; t.addEventListener('click', () => { st.used = true; turn(1); }); }
    render();
  }
  window.inkfieldDrawAlong = {
    on: () => setOn(true),
    off: () => setOn(false),
    turn: n => { st.used = true; return turn(n || 1); },
    showBrush: sd => showBrush(sd || lastStroke((live() || { events: [] }).events)),     // press the panel buttons for a stroke's brush
    // from: event index where the strokes it can see begin; answered: index of the last event already answered
    state: () => ({ on: st.on, ready: st.ready, busy: st.busy, model: MODEL, unseen: st.extra, from: st.from, answered: st.lastMine }),
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
