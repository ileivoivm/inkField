// 10 筆刷、壓力、速度：BrushNet 的 JavaScript 推論，和「用預測的筆刷、壓力、速度」轉成 inkField 錄影檔。
// 和 train/brush_train.py 的 BrushNet、sample_step 一樣：
//   輸入：這一筆的情境 10 個數（起點、log 筆長、log 外框寬高、第幾筆、墨佔紙的比例、最大空白圓、長寬比、是不是構圖期）、
//        上一筆的 13 個面板欄位（one-hot；第一筆全 0 加旗標）、上一筆的平均壓力與 log 速度。
//   → 64 → 64（tanh）→ 抽筆刷種類 → 抽其他 12 個面板欄位 → 壓力 8 段、速度（log 平均＋8 段起伏）。
// 引擎每一筆自己亂數的欄位（shapeType、色偏、initialSize…）從我同一種筆刷（盡量同大小）的筆裡抽一筆來用；
// 整件不變的欄位（forceMapParams 等）照 09 借第一筆的那件作品。
(function (root) {
  'use strict';
  function f32(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); }
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const rint = () => Math.floor(Math.random() * 2147483647);

  function make(B) {
    const PANEL = B.panel, SZ = B.sizes, NB = B.NB, NCTX = B.NCTX, OFF = [0]; for (const s of SZ) OFF.push(OFF[OFF.length - 1] + s);
    const Ls = {}; for (const [k, l] of Object.entries(B.layers)) Ls[k] = { W: f32(l.W), b: f32(l.b), o: l.out, i: l.in };
    const lin = (L, x, act) => { const y = new Float32Array(L.o); for (let j = 0; j < L.o; j++) { let s = L.b[j]; const r = j * L.i; for (let k = 0; k < L.i; k++) s += L.W[r + k] * x[k]; y[j] = act ? Math.tanh(s) : s; } return y; };
    const cat = (...a) => { const n = a.reduce((s, v) => s + v.length, 0), o = new Float32Array(n); let p = 0; for (const v of a) { o.set(v, p); p += v.length; } return o; };
    const onehot = (i, n) => { const o = new Float32Array(n); if (i >= 0) o[i] = 1; return o; };
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const softmaxSample = lo => { let m = -Infinity; for (const v of lo) m = Math.max(m, v); const e = lo.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); let u = Math.random() * s; for (let k = 0; k < e.length; k++) { u -= e[k]; if (u <= 0) return k; } return e.length - 1; };
    const corr = (n, rho) => { const e0 = gauss(); return Array.from({ length: n }, () => rho * e0 + Math.sqrt(1 - rho * rho) * gauss()); };

    function buildX(ctx, prev, pp) {      // prev：13 個類別編號或 null
      const oh = PANEL.map((_, j) => onehot(prev ? prev[j] : -1, SZ[j]));
      return cat(Float32Array.from(ctx), ...oh, [prev ? 0 : 1], Float32Array.from(pp));
    }
    function keepBonus(prev) {
      const kb = new Float32Array(OFF[OFF.length - 1]); if (!prev) return kb;
      PANEL.forEach((_, j) => { kb[OFF[j] + prev[j]] = B.keep[j]; }); return kb;
    }
    function heads(x, prev, mode, base) {
      const h = lin(Ls.l2, lin(Ls.l1, x, true), true), kb = keepBonus(prev);
      const lm = lin(Ls.mode, h, false).map((v, k) => v + kb[k]);
      const out = { h, kb, lm };
      if (mode != null) {
        out.lr = lin(Ls.rest, cat(h, onehot(mode, SZ[0])), false).map((v, k) => v + kb[SZ[0] + k]);
        if (base != null) out.o = lin(Ls.ps, cat(h, onehot(mode, SZ[0]), onehot(base, SZ[1])), false);
      }
      return out;
    }
    // 網頁載入時，用 Python 算好的幾筆重算一次，確認權重讀對
    function goldCheck() {
      let err = 0;
      for (const g of B.golden) {
        const prev = null, x = Float32Array.from(g.x);
        const h = lin(Ls.l2, lin(Ls.l1, x, true), true);
        const oh = g.x.slice(NCTX, NCTX + OFF[OFF.length - 1]), kb = oh.map((v, k) => { let j = 0; while (k >= OFF[j + 1]) j++; return v * B.keep[j]; });
        const lm = lin(Ls.mode, h, false).map((v, k) => v + kb[k]);
        const lr = lin(Ls.rest, cat(h, onehot(g.mode, SZ[0])), false).map((v, k) => v + kb[SZ[0] + k]);
        const o = lin(Ls.ps, cat(h, onehot(g.mode, SZ[0]), onehot(g.base, SZ[1])), false);
        [[lm, g.lm], [lr, g.lr], [o, g.o]].forEach(([a, b]) => b.forEach((v, k) => { err = Math.max(err, Math.abs(a[k] - v)); }));
      }
      return err;
    }
    // 一筆：抽筆刷種類 → 其他面板欄位 → 壓力 8 段、速度
    function sample(ctx, prev, pp) {
      const x = buildX(ctx, prev, pp);
      const r0 = heads(x, prev), mode = softmaxSample(Array.from(r0.lm));
      const r1 = heads(x, prev, mode), vals = [mode];
      for (let j = 1; j < PANEL.length; j++) vals.push(softmaxSample(Array.from(r1.lr.slice(OFF[j] - SZ[0], OFF[j + 1] - SZ[0]))));
      const o = heads(x, prev, mode, vals[1]).o;
      const pe = corr(NB, B.rho_p), he = corr(NB, B.rho_s);
      const p = [], hs = [];
      for (let k = 0; k < NB; k++) {
        p.push(clamp(o[k] + Math.exp(clamp(o[NB + k], -5, 1)) * pe[k], 0, 1));
        hs.push(o[2 * NB + 2 + k] + Math.exp(clamp(o[3 * NB + 2 + k], -5, 1)) * he[k]);
      }
      const s = o[2 * NB] + Math.exp(clamp(o[2 * NB + 1], -4, 2)) * gauss();
      const hm = hs.reduce((a, b) => a + b, 0) / NB;
      return { vals, panel: vals.map((v, j) => B.vocab[PANEL[j]][v]), p, lmean: s, lshape: hs.map(v => v - hm) };
    }

    // 給 09 生成的一整張配上筆刷、壓力、速度（每一筆看當時的紙面和上一筆）
    function annotate(work, A, makeHoles) {
      const { w, h } = work, GG = A.GG, occ = new Float32Array(GG), holes = makeHoles(w, h);
      let prev = null, pp = [0, 0, 0, 0];
      work.strokes.forEach((st, k) => {
        const P = st.pts; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, L = 0;
        P.forEach((q, i) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); if (i) L += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]); });
        const ink = occ.reduce((a, b) => a + b, 0) / GG;
        const ctx = [P[0][0], P[0][1], Math.log(L + .01), Math.log(x1 - x0 + .01), Math.log(y1 - y0 + .01), Math.log1p(k) / Math.log(100), ink, holes.r().r, Math.log(w / h), st.phase === 0 ? 1 : 0];
        const b = sample(ctx, prev, pp);
        st.brush = b; st.len = L;
        prev = b.vals; pp = [b.p.reduce((a, c) => a + c, 0) / NB, 1, b.lmean, 1];
        A.markCells(occ, P); holes.add(P);
      });
      return work;
    }

    // 引擎每一筆亂數的欄位：從同一種筆刷、盡量同 baseBrushSize 的我的筆裡抽一筆
    function donor(mode, base, want) {
      const D = B.donors[String(mode)] || B.donors['1'];
      if (want) {      // 17：粗細照模型猜的（initialSize 最接近的 5 筆裡抽一筆），不再只看 baseBrushSize
        const o = D.map(d => [Math.abs(Math.log(Math.max(d.initialSize || 10, .1) / want)), d]).sort((a, b) => a[0] - b[0]).slice(0, 5);
        return o[Math.floor(Math.random() * o.length)][1];
      }
      const same = D.filter(d => d._base === base);
      return (same.length ? same : D)[Math.floor(Math.random() * (same.length ? same.length : D.length))];
    }

    // 轉成 inkField 錄影檔：位置照 09，筆刷、壓力、速度用預測的
    function toInkField(work, BR, opt = {}) {
      const W = work.w, H = work.h, half = Math.max(W, H) / 2;
      const src = BR.works[work.src] || Object.values(BR.works)[0], wf = B.works[work.src] || Object.values(B.works)[0];
      const DT = Math.round(BR.rhythm.md_dt_ms || 17), GAP = opt.gap || 600;
      const ev = []; let t = 0, mc = 0;
      for (const st of work.strokes) {
        const b = st.brush;
        // 筆跡換成畫布像素，出界的點照樣留著（我的錄影也有畫到紙外的點，inkField 畫的時候自己裁掉）；以前夾在離邊 10 像素內，出界的筆會貼著邊框走
        const px = q => [q[0] * half + W / 2, q[1] * half + H / 2];
        const P = (st.pts.length > 1 ? st.pts : [st.pts[0], st.pts[0]]).map(px), S = [0];
        for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
        const L = S[S.length - 1] / half;      // 長邊 = 2 的單位，和模型的速度一樣
        // 速度：每 17 毫秒走 exp(log 平均 + 這一段的起伏)；先估點數，再讓總長剛好等於筆長
        const mean = Math.exp(b.lmean) * b.lshape.reduce((a, v) => a + Math.exp(v), 0) / NB;
        let n = Math.max(4, Math.min(400, Math.round(L / Math.max(mean, 1e-4))));
        const SQ = work.sq18 && window.INK_C18 && INK_C18.spd_q;     // 18：一筆的平均步長（速度）照分位數對到我的分布，筆長不變、改點數
        if (SQ && L > 0) { const ls = Math.log(L / n), g = SQ.gen, r = SQ.real; let j = 0; while (j < g.length - 2 && ls > g[j + 1]) j++;
          const f = g[j + 1] > g[j] ? clamp((ls - g[j]) / (g[j + 1] - g[j]), 0, 1) : 0, lt = r[j] + f * (r[j + 1] - r[j]) + (ls < g[0] ? ls - g[0] : ls > g[g.length - 1] ? ls - g[g.length - 1] : 0);
          n = Math.max(4, Math.min(400, Math.round(L / Math.exp(lt)))); }
        const steps = []; for (let k = 0; k <= n; k++) steps.push(Math.exp(b.lmean + b.lshape[Math.min(NB - 1, Math.floor(k * NB / (n + 1)))]));   // n 個 md ＋ 放開的 mr（我放開時筆還在動）
        const SL = work.still17 && window.INK_C17 && INK_C17.still;     // 17：照我的筆，一筆之內有時停住（同一點連續出現）
        if (SL) {
          const b_ = SL.edges.filter(e => n + 1 >= e).length - 1;
          if (Math.random() < SL.p[b_] && SL.masks[b_].length) for (const f of SL.masks[b_][Math.floor(Math.random() * SL.masks[b_].length)]) steps[Math.min(n - 1, Math.round(f * n))] = 0;
        }
        const tot = steps.reduce((a, v) => a + v, 0) || 1;
        const at = d => { let j = 0; while (j < S.length - 2 && S[j + 1] < d) j++; const f = S[j + 1] > S[j] ? clamp((d - S[j]) / (S[j + 1] - S[j]), 0, 1) : 0; return [P[j][0] + f * (P[j + 1][0] - P[j][0]), P[j][1] + f * (P[j + 1][1] - P[j][1])]; };
        // 壓力：8 段之間線性內插
        const pAt0 = u => { const z = clamp(u * NB - .5, 0, NB - 1), i = Math.floor(z), f = z - i; return b.p[i] * (1 - f) + b.p[Math.min(NB - 1, i + 1)] * f; };
        // 15：有借來的細起伏（128 點，×1000）就疊上去
        const pAt1 = !b.ptex ? pAt0 : u => { const M = b.ptex.length, z = clamp(u * M - .5, 0, M - 1), i = Math.floor(z), f = z - i; return clamp(pAt0(u) + (b.ptex[i] * (1 - f) + b.ptex[Math.min(M - 1, i + 1)] * f) / 1000, 0, 1); };
        // 18：這一筆壓力的起伏大小（標準差）對到我訓練作品的分布（分位數對分位數），平均不變；只有打開 pstd18 時
        let pAt = pAt1; const PQ = work.pq18 && window.INK_C18 && INK_C18.pstd_q;
        if (PQ && !work.nop18) {
          const vs = []; for (let k = 0; k < n; k++) vs.push(pAt1((k + .5) / n));
          const m = vs.reduce((a, v) => a + v, 0) / n, sd = Math.sqrt(vs.reduce((a, v) => a + (v - m) * (v - m), 0) / n);
          if (sd > 1e-4) {
            const x = Math.log(sd), G_ = PQ.gen, R_ = PQ.real, M_ = G_.length - 1; let y;
            if (x <= G_[0]) y = R_[0] + x - G_[0]; else if (x >= G_[M_]) y = R_[M_] + x - G_[M_];
            else { let j = 0; while (G_[j + 1] < x) j++; const f = (x - G_[j]) / Math.max(1e-9, G_[j + 1] - G_[j]); y = R_[j] + f * (R_[j + 1] - R_[j]); }
            const g = Math.exp(y - x); pAt = u => clamp(m + (pAt1(u) - m) * g, 0, 1);
          }
        }
        const dn = donor(work.fix17 ? b.panel[0] : b.vals[0], b.panel[1], st.szm ? st.size * half : 0);   // 10–16 用的是筆刷的詞表位置（只有 standard 對得上）；17 改用筆刷編號
        const sd = {};
        for (const [k, v] of Object.entries(dn)) if (k !== '_base') sd[k] = JSON.parse(JSON.stringify(v));
        PANEL.forEach((f, j) => { if (b.panel[j] === null) delete sd[f]; else sd[f] = b.panel[j]; });
        for (const f of B.work_fields) if (wf && wf[f] != null) sd[f] = JSON.parse(JSON.stringify(wf[f]));
        const p0 = P[0];
        Object.assign(sd, { hasPressure: !work.nop18, mouseX: Math.round(p0[0]), mouseY: Math.round(p0[1]), mouseCountStart: mc, strokeSeed: rint(), drawingSeed: rint() });
        ev.push({ m: 'mp', t, x: Math.round(p0[0]), y: Math.round(p0[1]), strokeData: sd });
        let d = 0, last = p0;
        for (let k = 0; k < n; k++) {
          d += steps[k] / tot * S[S.length - 1]; t += DT; last = at(d);
          ev.push(work.nop18 ? { m: 'md', t, x: Math.round(last[0] * 10) / 10, y: Math.round(last[1] * 10) / 10 } : { m: 'md', t, x: Math.round(last[0] * 10) / 10, y: Math.round(last[1] * 10) / 10, p: Math.round(pAt((k + .5) / n) * 1000) / 1000 });
        }
        // 放開的位置夾在紙內（inkField 錄影的 mr 就是這樣：最後一點在紙外時，mr 記在紙邊）
        t += DT; last = P[P.length - 1]; ev.push({ m: 'mr', t, x: Math.round(clamp(last[0], 0, W) * 10) / 10, y: Math.round(clamp(last[1], 0, H) * 10) / 10 });
        if (st.flow && st.flow.n > 0) {     // 14：放開之後馬上 flow（和我的錄影一樣：外框是這一筆的像素範圍 ÷ 畫布，略放大一點；一次約 52 毫秒 × 次數）
          let x0 = W, x1 = 0, y0 = H, y1 = 0; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
          const pad = .015, sb = { minX: clamp(x0 / W - pad, 0, 1), minY: clamp(y0 / H - pad, 0, 1), maxX: clamp(x1 / W + pad, 0, 1), maxY: clamp(y1 / H + pad, 0, 1) };
          for (let k = 0; k < st.flow.n; k++) {
            const it = st.flow.iterations, bt = st.flow.blendType, seed = rint(), dur = Math.round(52.2 * it);
            ev.push({ m: 'flow', t, action: 'start', blendType: bt, flowSeed: seed, strokeBounds: Object.assign({}, sb), strength: 100, lastStrokeOnly: !!st.flow.last });
            t += dur; ev.push({ m: 'flow', t, action: 'end', blendType: bt, flowSeed: seed, duration: dur, iterations: it, totalFrames: Math.round(3.125 * it) });
          }
        }
        mc += 1 + n; t += GAP;
      }
      const toggles = Object.assign({}, src.top.initialPanelToggles || {}, { showFuturePathPreview: false, showGridOverlay: false });
      const top17 = {};
      if (work.bg) {   // 17：背景色每一張自己抽；一開始的顏色模式和白色照第一筆
        const f = work.strokes[0].brush.panel, ci = PANEL.indexOf('brushColorMode');
        Object.assign(top17, { canvasBackgroundColor: work.bg.slice(), initialBrushColorMode: f[ci], initialWhiteBrushMode: f[ci] === 1 });
      }
      return Object.assign({}, src.top, top17, { initialPanelToggles: toggles, initialPathToggle: false, version: '1.0', startTime: 0, canvasSize: { width: W, height: H }, events: ev, strokes: [], timeOffset: 0,
        savedAt: new Date().toISOString(), originalFileName: 'webgpu-inkfield-10-brush.json' });
    }
    return { goldCheck, sample, annotate, toInkField, PANEL };
  }
  root.BrushNet10 = { make };
})(window);
