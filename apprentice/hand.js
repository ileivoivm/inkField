// 11 同一隻手：位置、筆形、筆刷、壓力、速度用同一個網路（train/hand_train.py 的 Hand）一起決定。
// 權重在 11/hand-weights.js（train/hand_export.py 產生；13 的計畫版在 13/hand-weights.js，HW.plan = true 時多兩個紙面通道和兩個數；
// 14 在 14/hand-weights.js，HW.long = true 時多猜「繞多少」、用 05 的筆形一段一段接成長筆，HW.flow = true 時每一筆之後決定要不要 flow）；筆形的解碼器用 05/duet.js；紙面的量法用 08/apprentice.js。
// 一筆的順序：看紙面與最近 8 筆（含它們的筆刷）→ 抽階段 → 起點熱度圖、粗細與外框 → 筆形碼 → 05 解碼成 32 點、放到起點、縮成外框
//            → 看這一筆的位置、粗細、外框、筆長與上一筆的筆刷 → 筆刷種類 → 其他 12 欄 → 壓力 8 段、速度。
(function (root) {
  'use strict';
  function f32(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); }
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const lin = (L, x, act) => { const y = new Float32Array(L.o); for (let j = 0; j < L.o; j++) { let s = L.b[j]; const r = j * L.i; for (let k = 0; k < L.i; k++) s += L.w[r + k] * x[k]; y[j] = act ? Math.tanh(s) : s; } return y; };
  const sig = v => 1 / (1 + Math.exp(-v));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const cat = (...a) => { const n = a.reduce((s, v) => s + v.length, 0), o = new Float32Array(n); let p = 0; for (const v of a) { o.set(v, p); p += v.length; } return o; };
  const onehot = (i, n) => { const o = new Float32Array(n); if (i >= 0) o[i] = 1; return o; };
  // inkField 觀賞頁的「瘋狂」滑桿：window.INK_WILD = { temp, ztemp, bg }；沒設時下面三處都和原本一樣
  const WILD = k => (root.INK_WILD && root.INK_WILD[k]) || 1;
  const pickCat = lo => { const T = WILD('temp'); let m = -Infinity; for (const v of lo) m = Math.max(m, v); let s = 0; const e = Array.from(lo, v => { const x = Math.exp((v - m) / T); s += x; return x; }); let u = Math.random() * s; for (let k = 0; k < e.length; k++) { u -= e[k]; if (u <= 0) return k; } return e.length - 1; };
  // 停筆的文字：中文在這裡，英文在 i18n/i18n.js 的 COMMON.en（hand.*、auto.*）。
  const ZH = { 'hand.learned': '第 {n} 筆畫完，覺得可以停了（停的機率 {p}%）', 'auto.enough': '畫面夠了', 'auto.maxed': '畫到 {n} 筆，收尾' };
  const T = (k, v = {}) => root.I18N && root.I18N.lang === 'en' ? root.I18N.t(k, v) : ZH[k].replace(/\{(\w+)\}/g, (m, x) => v[x]);
  const corr = (n, rho) => { const e0 = gauss(); return Array.from({ length: n }, () => rho * e0 + Math.sqrt(1 - rho * rho) * gauss()); };

  function make(HW, W5, A, PT) {       // PT：15 的壓力細節庫（15/ptex.js），沒有就和 14 一樣
    const G = HW.G, GG = G * G, L = HW.L, NB = HW.NB, SZ = HW.sizes, PANEL = HW.panel, FB = HW.FB, ZD = HW.zdim;
    const TD = HW.td || 3, LONG = !!HW.long, SEGS = HW.segs || 5, FLOW = !!HW.flow, KN = Object.assign({ vrho: 0, flowb: 0, stemp: 1, spdv: 1, boxb: 0 }, HW.knobs || {});
    const OFF = [0]; for (const s of SZ) OFF.push(OFF[OFF.length - 1] + s);
    const NP = OFF[OFF.length - 1];
    const Ls = {};
    for (const [k, l] of Object.entries(HW.layers)) Ls[k] = { w: f32(l.w), b: f32(l.b), sh: l.sh, o: l.sh[0], i: l.sh.length === 2 ? l.sh[1] : 0 };
    const GR = { wi: f32(HW.gru.wi), wh: f32(HW.gru.wh), bi: f32(HW.gru.bi), bh: f32(HW.gru.bh), Hs: HW.gru.Hs, Fi: HW.gru.Fi };
    // 05 的解碼器（不用 05 的先驗：筆形碼由這個網路給）
    const K = W5.K, H5 = W5.H, IN = 2 * K, dd = f32(W5.nets.trained.dec);
    let o = 0;
    const D1 = { w: dd.subarray(o, o += H5 * (IN + ZD)), b: dd.subarray(o, o += H5), o: H5, i: IN + ZD }, D2 = { w: dd.subarray(o, o += H5 * H5), b: dd.subarray(o, o += H5), o: H5, i: H5 },
          D3 = { w: dd.subarray(o, o += IN * H5), b: dd.subarray(o, o += IN), o: IN, i: H5 };
    function decode(q, z) { const a = lin(D3, lin(D2, lin(D1, cat(q, z), true), true), false); for (let k = 0; k < K; k++) { a[2 * k] += q[IN - 2]; a[2 * k + 1] += q[IN - 1]; } return a; }

    function conv(x, L, dil, relu) {
      const [cout, cin, kh] = L.sh, r = kh >> 1, y = new Float32Array(cout * GG);
      for (let o = 0; o < cout; o++) {
        const yo = o * GG; y.fill(L.b[o], yo, yo + GG);
        for (let i = 0; i < cin; i++) {
          const xi = i * GG;
          for (let ky = -r; ky <= r; ky++) for (let kx = -r; kx <= r; kx++) {
            const w = L.w[((o * cin + i) * kh + ky + r) * kh + kx + r], dy = ky * dil, dx = kx * dil;
            for (let yy = Math.max(0, -dy); yy < Math.min(G, G - dy); yy++) { const src = xi + (yy + dy) * G + dx, dst = yo + yy * G; for (let xx = Math.max(0, -dx); xx < Math.min(G, G - dx); xx++) y[dst + xx] += w * x[src + xx]; }
          }
        }
        if (relu) for (let k = yo; k < yo + GG; k++) if (y[k] < 0) y[k] = 0;
      }
      return y;
    }
    function gruLast(seq) {
      const { Hs, Fi } = GR; let h = new Float32Array(Hs);
      const Wi = { w: GR.wi, b: GR.bi, o: 3 * Hs, i: Fi }, Wh = { w: GR.wh, b: GR.bh, o: 3 * Hs, i: Hs };
      for (const x of seq) {
        const gi = lin(Wi, x, false), gh = lin(Wh, h, false), nh = new Float32Array(Hs);
        for (let j = 0; j < Hs; j++) { const r = sig(gi[j] + gh[j]), z = sig(gi[Hs + j] + gh[Hs + j]), n = Math.tanh(gi[2 * Hs + j] + r * gh[2 * Hs + j]); nh[j] = (1 - z) * n + z * h[j]; }
        h = nh;
      }
      return h;
    }
    // 和 seq_prep.feat 一樣
    function feat(pts, size) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, ln = 0;
      pts.forEach((p, i) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (i) ln += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); });
      const a = pts[0], e = pts[pts.length - 1];
      return [a[0], a[1], e[0], e[1], (x0 + x1) / 2, (y0 + y1) / 2, Math.log(x1 - x0 + .01), Math.log(y1 - y0 + .01), Math.log(ln + .01), Math.log(Math.max(size, 1e-4)), 0];
    }
    function bfeat(s) { const v = new Float32Array(FB); v[s.vals[0]] = 1; v[SZ[0]] = s.vals[1] / 7; v[SZ[0] + 1] = s.has_p ? 1 : 0; v[SZ[0] + 2] = s.pmean; v[SZ[0] + 3] = (s.lmean + 4.2) / 0.8; if (FB > SZ[0] + 4) v[SZ[0] + 4] = s.flow && s.flow.n > 0 ? 1 : 0; return v; }

    // 一張紙的狀態
    function canvas(w, h) { return { w, h, hx: w / Math.max(w, h), hy: h / Math.max(w, h), mask: A.paperMask(w, h), occ: new Float32Array(GG), last: new Float32Array(GG), cnt: new Float32Array(GG), ink: new Float32Array(GG), bgdark: 0, plan: null, pmax: 1, hist: [] }; }
    // 19（權重有 wink 才用）：選筆刷時多看「這一筆經過的格子有多少已經有墨（不算白筆、BG 筆）」和「紙是不是深色底」
    const WINK = !!HW.wink, BGM = HW.bg_mode || 29;
    const isInk = s => { const v = HW.vocab, ci = PANEL.indexOf('brushColorMode'), wi = PANEL.indexOf('whiteBrushMode'), cm = v.brushColorMode[s.vals[ci]]; return cm !== 1 && cm !== BGM && !(wi >= 0 && v.whiteBrushMode[s.vals[wi]]); };
    const under = (c, pts) => { const t = new Float32Array(GG); A.markCells(t, pts); let n = 0, k = 0; for (let i = 0; i < GG; i++) if (t[i] > 0) { n++; if (c.ink[i] > 0) k++; } return n ? k / n : 0; };
    function add(c, s) { c.last = new Float32Array(GG); A.markCells(c.last, s.pts); A.markCells(c.occ, s.pts); for (let k = 0; k < GG; k++) c.cnt[k] += c.last[k]; if (WINK && isInk(s)) A.markCells(c.ink, s.pts); c.hist.push(s); }
    // 13 的計畫：整件作品畫完時的墨量地圖（PB×PB，每格 = 被幾筆經過的 log1p 平均，最大 = 1）
    const PB = HW.pb || 8, BK = G / PB, PLAN = !!HW.plan;
    function dens8(cnt) { const d = new Float32Array(PB * PB); for (let r = 0; r < G; r++) for (let q = 0; q < G; q++) d[Math.floor(r / BK) * PB + Math.floor(q / BK)] += Math.log1p(cnt[r * G + q]) / (BK * BK); return d; }
    function setPlan(c, plan, pmax, flip) { const p = new Float32Array(PB * PB); for (let r = 0; r < PB; r++) for (let q = 0; q < PB; q++) p[r * PB + q] = plan[r * PB + (flip < 0 ? PB - 1 - q : q)]; c.plan = p; c.pmax = pmax; }

    // 網路的前半：紙面 → z
    function trunk(c) {
      const NX = PLAN ? 5 : 3, x = new Float32Array((NX + 2) * GG); x.set(c.occ, 0); x.set(c.last, GG); x.set(c.mask, 2 * GG);
      let comp = 0, pmean = 0;
      if (PLAN) {
        const now = dens8(c.cnt); let a = 0, b = 0;
        for (let k = 0; k < PB * PB; k++) { const nw = now[k] / c.pmax, pl = c.plan[k]; a += Math.min(nw, pl); b += pl; now[k] = clamp(pl - nw, 0, 1); }
        comp = a / Math.max(b, 1e-6); pmean = b / (PB * PB);
        for (let r = 0; r < G; r++) for (let q = 0; q < G; q++) { const j = Math.floor(r / BK) * PB + Math.floor(q / BK); x[3 * GG + r * G + q] = c.plan[j]; x[4 * GG + r * G + q] = now[j]; }
      }
      for (let r = 0; r < G; r++) for (let q = 0; q < G; q++) { x[NX * GG + r * G + q] = (q + .5) / G * 2 - 1; x[(NX + 1) * GG + r * G + q] = (r + .5) / G * 2 - 1; }
      let h = conv(x, Ls.c1, 1, true); h = conv(h, Ls.c2, 2, true); h = conv(h, Ls.c3, 4, true); h = conv(h, Ls.c4, 8, true);
      let so = 0, sm = 0; for (let k = 0; k < GG; k++) { so += c.occ[k]; sm += c.mask[k]; }
      const n = c.hist.length, rec = c.hist.slice(-L), seq = [];
      for (let j = 0; j < L; j++) seq.push(new Float32Array(11 + FB));
      rec.forEach((s, k) => {
        const j = L - rec.length + k, f = feat(s.pts, s.size); f[10] = (rec.length - 1 - k) / L;
        for (let i = 0; i < 11; i++) seq[j][i] = (f[i] - HW.feat_mu[i]) / HW.feat_sd[i];
        seq[j].set(bfeat(s), 11);
      });
      const C = Ls.c1.o, NS = PLAN ? 5 : 3, z = new Float32Array(C + NS + GR.Hs);
      for (let q = 0; q < C; q++) { let s = 0; for (let k = q * GG; k < (q + 1) * GG; k++) s += h[k]; z[q] = s / GG; }
      z[C] = Math.log1p(n) / Math.log(100); z[C + 1] = so / sm; z[C + 2] = Math.log(c.w / c.h);
      if (PLAN) { z[C + 3] = comp; z[C + 4] = pmean; }
      z.set(gruLast(seq), C + NS);
      return { h, z };
    }
    function place(c, t) {
      const pl = lin(Ls.p2, lin(Ls.p1, t.z, true), false)[0];
      const g = lin(Ls.g, t.z, false), C = Ls.c1.o, h = Float32Array.from(t.h);
      for (let q = 0; q < C; q++) for (let k = q * GG; k < (q + 1) * GG; k++) h[k] += g[q];
      const hh = conv(h, Ls.c5, 1, true), o = conv(hh, Ls.out, 1, false);
      const v = lin(Ls.h2, lin(Ls.h1, t.z, true), false);
      const P = [0, 1].map(hd => { const p = new Float32Array(GG); let m = -Infinity; for (let k = 0; k < GG; k++) { p[k] = c.mask[k] < .5 ? -1e4 : o[hd * GG + k] * KN.stemp / WILD('temp'); m = Math.max(m, p[k]); } let s = 0; for (let k = 0; k < GG; k++) { p[k] = Math.exp(p[k] - m); s += p[k]; } for (let k = 0; k < GG; k++) p[k] /= s; return p; });
      return { pc: sig(pl), o, hh, P, mu: [0, 1].map(hd => Array.from({ length: TD }, (_, j) => v[2 * TD * hd + j])), ls: [0, 1].map(hd => Array.from({ length: TD }, (_, j) => clamp(v[2 * TD * hd + TD + j], -4, 1))) };
    }
    // 19（權重有 cfirst 才用）：先抽這一筆是墨（0）、白筆（1）還是 BG 筆（2），起點加上這一種的加分圖（看紙面特徵、哪裡有墨、深色底）
    const CFIRST = !!HW.cfirst;
    const grpHead = (z, hd, bgd) => lin(Ls.q2, lin(Ls.q1, cat(z, onehot(hd, 2), [bgd]), true), false);
    function grpMap(c, r) { const C = Ls.c1.o, x = new Float32Array((C + 2) * GG); x.set(r.hh, 0); x.set(c.ink, C * GG); x.fill(c.bgdark, (C + 1) * GG); const g = conv(x, Ls.og, 1, false); if (Ls.n1) { const nb = conv(conv(c.ink, Ls.n1, 1, true), Ls.n2, 2, false); for (let k = 0; k < g.length; k++) g[k] += nb[k]; }     /* 19n：周圍幾格的墨 */ if (HW.gink0) g.fill(0, 0, GG); return g; }     // 19c3：墨筆不加分
    function grpP(c, r, hd, grp) {
      const gm = grpMap(c, r), p = new Float32Array(GG); let m = -Infinity;
      for (let k = 0; k < GG; k++) { p[k] = c.mask[k] < .5 ? -1e4 : (r.o[hd * GG + k] + gm[grp * GG + k]) * KN.stemp / WILD('temp'); m = Math.max(m, p[k]); }
      const K19 = grp && c.x17 && c.x17.on.ink19 && root.C19K ? root.C19K[grp - 1] : 0;     // 19r：白筆、BG 筆的起點偏向看得見的地方（有墨；白筆另外算深色底），強度在調整批（種子 7）對訓練作品調
      if (K19) for (let k = 0; k < GG; k++) if (!(c.ink[k] > 0 || (grp === 1 && c.bgdark > .5))) p[k] -= K19;
      const B20 = !grp && c.x17 && c.x17.on.blank20 && root.C20B ? root.C20B : 0;     // 20：起點不再弄集中（stemp 1）時，墨筆起在空白處會變多；沒有筆走過的格子扣一點（預設關）
      if (B20) for (let k = 0; k < GG; k++) if (!(c.occ[k] > 0)) p[k] -= B20;
      let s = 0; for (let k = 0; k < GG; k++) { p[k] = Math.exp(p[k] - m); s += p[k]; } for (let k = 0; k < GG; k++) p[k] /= s; return p;
    }
    const shapeHead = (z, hd, tg) => { const o = lin(Ls.s2, lin(Ls.s1, cat(z, onehot(hd, 2), Float32Array.from(tg)), true), false); return { m: o.slice(0, ZD), l: o.slice(ZD).map(v => clamp(v, -5, 2)) }; };
    function prevB(p) { const v = new Float32Array(NP + 5); p.vals.forEach((x, j) => { v[OFF[j] + x] = 1; }); v.set([p.pmean, p.has_p ? 1 : 0, p.lmean, 1], NP + 1); return v; }
    function keepB(p) { const kb = new Float32Array(NP); p.vals.forEach((x, j) => { kb[OFF[j] + x] = HW.keep[j]; }); return kb; }
    function brushHeads(z, hd, geo, p, mode, base) {
      const hb = lin(Ls.b2, lin(Ls.b1, cat(z, onehot(hd, 2), Float32Array.from(geo), prevB(p)), true), true), kb = keepB(p);
      const r = { hb, lm: lin(Ls.bm, hb, false).map((v, k) => v + kb[k]) };
      if (mode != null) r.lr = lin(Ls.br, cat(hb, onehot(mode, SZ[0])), false).map((v, k) => v + kb[SZ[0] + k]);
      if (base != null) r.ob = lin(Ls.bp, cat(hb, onehot(mode, SZ[0]), onehot(base, SZ[1])), false);
      return r;
    }
    const k32 = pts => { const q = A.resampleK(pts, true); const out = []; for (let k = 0; k < K; k++) out.push([q[2 * k], q[2 * k + 1]]); return { q, out }; };

    // 畫一筆
    // 12：畫完這一筆之後，我會不會就停在這裡（看 11 的畫面摘要＋最大空白圓半徑＋構圖期機率）
    const SL = HW.stop && { l1: { w: f32(HW.stop.l1.w), b: f32(HW.stop.l1.b), o: HW.stop.l1.sh[0], i: HW.stop.l1.sh[1] }, l2: { w: f32(HW.stop.l2.w), b: f32(HW.stop.l2.b), o: 1, i: HW.stop.l2.sh[1] } };
    const stopP = (t, r, hole, bias) => sig(lin(SL.l2, lin(SL.l1, cat(t.z, [hole / 0.3, r.pc]), true), false)[0] + (bias == null ? HW.stop.bias : bias));
    function step(c, opt = {}) {
      const t = opt.t || trunk(c), r = opt.r || place(c, t), prev = c.hist[c.hist.length - 1];
      let hd = Math.random() < r.pc ? 0 : 1;                       // 0 = 構圖期
      if (opt.forceDetail) hd = 1;
      const grp = CFIRST ? pickCat(grpHead(t.z, hd, c.bgdark).map((v, i) => v + (HW.gb ? HW.gb[i] : 0))) : 0, PS = CFIRST ? grpP(c, r, hd, grp) : r.P[hd];
      const GVO = CFIRST && Ls.gv ? lin(Ls.gv, onehot(grp, 3), false) : new Float32Array(2 * TD);     // 19c2：粗細、外框照種類平移
      const lastLog = Math.log(prev.size), q = k32(prev.pts).q;
      let best = null; const VIS19 = grp > 0 && c.x17 && c.x17.on.vis19;
      for (let tr = 0; tr < 8; tr++) {
        let u = Math.random(), k = 0; for (; k < GG - 1; k++) { u -= PS[k]; if (u <= 0) break; }
        const st = [((k % G) + Math.random()) / G * 2 - 1, (Math.floor(k / G) + Math.random()) / G * 2 - 1];
        const nv = KN.vrho ? corr(TD, Math.sqrt(KN.vrho)) : Array.from({ length: TD }, gauss), v = Array.from({ length: TD }, (_, j) => (j ? 0 : lastLog) + r.mu[hd][j] + GVO[j] + Math.exp(clamp(r.ls[hd][j] + GVO[TD + j], -4, 1)) * nv[j]); v[0] = clamp(v[0], -5.6, -2);
        if (KN.boxb) { v[1] += KN.boxb; v[2] += KN.boxb; }
        const sh = shapeHead(t.z, hd, v), zs = () => Float32Array.from(sh.m, (m, i) => m + Math.exp(sh.l[i]) * gauss() * (opt.ztemp || WILD('ztemp')));
        let a = decode(q, zs()), rel = []; for (let j = 0; j < K; j++) rel.push([a[2 * j] - a[0], a[2 * j + 1] - a[1]]);
        if (LONG) {    // 14：照「繞多少」接上幾段（每一段用前一段當上一筆，從前一段的終點接下去），取第一個繞夠的長度
          const full = rel.slice(), ends = [K];
          for (let s_ = 1; s_ < SEGS; s_++) {
            const nx = decode(a, zs()), e = full[full.length - 1];
            for (let j = 1; j < K; j++) full.push([nx[2 * j] - nx[0] + e[0], nx[2 * j + 1] - nx[1] + e[1]]);
            ends.push(full.length); a = nx;
          }
          const want = Math.exp(v[3]); let npts = ends[SEGS - 1];
          for (let mm = SEGS; mm >= 1; mm--) {
            const n_ = ends[mm - 1]; let ln = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
            for (let j = 0; j < n_; j++) { const p = full[j]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (j) ln += Math.hypot(p[0] - full[j - 1][0], p[1] - full[j - 1][1]); }
            if ((ln + .01) / (Math.hypot(x1 - x0, y1 - y0) + .01) >= want) npts = n_;
          }
          rel = full.slice(0, npts);
          const LN = c.x17 && c.x17.on.long18 && root.INK_LONG_NET;
          if (LN && npts > K) {     // 18c：要接兩段以上的長筆，改用學我長筆的網路一次畫整條（起始方向照第一段）
            const a0 = Math.atan2(rel[1][1] - rel[0][1], rel[1][0] - rel[0][0]), P = LN.shape(Math.log(Math.max(want, 1.01)), a0);
            let m = 1e-6; for (const q of P) m = Math.max(m, Math.abs(q[0]), Math.abs(q[1]));
            rel = P.map(q => [q[0] / m, q[1] / m]);
          }
        }
        let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity; for (const p of rel) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); }
        const tw = Math.max(.003, Math.exp(v[1]) - .01), th = Math.max(.003, Math.exp(v[2]) - .01);
        const SC = opt.stretch || 4, LO = c.x17 && c.x17.on.len ? .02 : .25, sx = clamp(tw / Math.max(.01, bx1 - bx0), LO, SC), sy = clamp(th / Math.max(.01, by1 - by0), LO, SC);   // 17：短筆可以縮到 1/50（原本最多縮到 1/4，畫不出短筆）
        const pts = rel.map(p => [p[0] * sx + st[0], p[1] * sy + st[1]]);
        const inside = pts.filter(p => Math.abs(p[0]) < c.hx * .98 && Math.abs(p[1]) < c.hy * .98).length / pts.length;
        if (VIS19) { const sc = (inside >= .8 ? 1 : 0) + (grp === 1 && c.bgdark > .5 ? 1 : under(c, pts)); if (!best || sc > best.sc) best = { pts, v, st, sc }; continue; }     // 19v：白筆、BG 筆在 8 個候選裡挑筆身留在看得見的地方（有墨；白筆在深色底）最多的
        best = { pts, v, st }; if (inside >= .8) break;
      }
      const { pts, v } = best;
      const LQ = c.x17 && c.x17.on.len18 && root.INK_C18 && root.INK_C18.len_q;
      if (LQ) {     // 18：筆長對到我訓練作品的筆長分布（分位數對分位數；短筆要夠短、長筆不要太長），在筆刷和速度看筆長之前
        let l0 = 0; for (let i = 1; i < pts.length; i++) l0 += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        const x = Math.log(Math.max(l0, 1e-4)), G_ = LQ.gen, R_ = LQ.real, m = G_.length - 1;
        let y; if (x <= G_[0]) y = R_[0] + x - G_[0]; else if (x >= G_[m]) y = R_[m] + x - G_[m];
        else { let j = 0; while (G_[j + 1] < x) j++; const f = (x - G_[j]) / Math.max(1e-9, G_[j + 1] - G_[j]); y = R_[j] + f * (R_[j + 1] - R_[j]); }
        const k = Math.exp(y - x), o = pts[0].slice(); for (const q of pts) { q[0] = o[0] + (q[0] - o[0]) * k; q[1] = o[1] + (q[1] - o[1]) * k; }
      }
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, ln = 0;
      pts.forEach((p, i) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (i) ln += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); });
      const geo = [pts[0][0], pts[0][1], v[0], Math.log(x1 - x0 + .01), Math.log(y1 - y0 + .01), Math.log(ln + .01)];
      if (WINK) geo.push(under(c, pts), c.bgdark);
      if (CFIRST) geo.push(grp === 0 ? 1 : 0, grp === 1 ? 1 : 0, grp === 2 ? 1 : 0);
      const b0 = brushHeads(t.z, hd, geo, prev), mode = pickCat(b0.lm);
      const b1 = brushHeads(t.z, hd, geo, prev, mode), vals = [mode];
      const X = c.x17, CI = PANEL.indexOf('brushColorMode'), WI = PANEL.indexOf('whiteBrushMode');
      for (let j = 1; j < PANEL.length; j++) {
        let lo = b1.lr.slice(OFF[j] - SZ[0], OFF[j + 1] - SZ[0]);
        if (X && j === CI && (X.on.pal || X.on.white)) {        // 17：顏色模式只在「黑白灰＋這一張的調色盤」裡選；白色照完成度修正
          const V = HW.vocab.brushColorMode, cp = PLAN ? t.z[Ls.c1.o + 3] : 0, bin = X.D.white.edges.filter(e => cp >= e).length;
          let adj = 0;
          if (X.on.pal) {      // 網路原本給「所有彩色」的總機率，重新分給這一張調色盤裡的彩色（不然選了彩色的畫幾乎畫不出彩色）
            const BWG = new Set([0, 1, ...X.D.pal.gray]), mx = Math.max(...lo); let all = 0, inp = 0;
            lo.forEach((x, k) => { if (!BWG.has(V[k])) { const e = Math.exp(x - mx); all += e; if (X.pal.has(V[k])) inp += e; } });
            if (inp > 0) adj = Math.log(all / inp) - Math.log(1 - X.D.pal.p_bw);   // 網路學的是全部作品的平均（六成只用黑白灰）；選了彩色的作品，彩色的勝算要除以「彩色作品的比例」
          }
          lo = Array.from(lo, (x, k) => (X.on.pal && !X.pal.has(V[k]) ? -1e9 : x) + (X.on.pal && X.pal.has(V[k]) && !X.D.pal.gray.includes(V[k]) && V[k] > 1 ? adj : 0) + (X.on.white && V[k] === 1 ? X.wb[bin] : 0));
        }
        if (CFIRST && j === CI) { const V = HW.vocab.brushColorMode; lo = Array.from(lo, (x, k) => (grp === 0 ? (V[k] === 1 || V[k] === BGM) : grp === 1 ? V[k] !== 1 : V[k] !== BGM) ? -1e9 : x); }     // 19：顏色跟著這一筆的種類
        vals.push(pickCat(lo));
      }
      if (CFIRST && WI >= 0) vals[WI] = HW.vocab.whiteBrushMode.indexOf(grp === 1);
      if (X && (X.on.pal || X.on.white) && WI >= 0) vals[WI] = HW.vocab.whiteBrushMode.indexOf(HW.vocab.brushColorMode[vals[CI]] === 1);   // 白色筆刷和顏色模式一致
      const ob = brushHeads(t.z, hd, geo, prev, mode, vals[1]).ob, pe = corr(NB, .8), he = corr(NB, .4).map(x => x * KN.spdv), p = [], hs = [];
      for (let k = 0; k < NB; k++) { p.push(clamp(ob[k] + Math.exp(clamp(ob[NB + k], -5, 1)) * pe[k], 0, 1)); hs.push(ob[2 * NB + 2 + k] + Math.exp(clamp(ob[3 * NB + 2 + k], -5, 1)) * he[k]); }
      const lmean = ob[2 * NB] + Math.exp(clamp(ob[2 * NB + 1], -4, 2)) * gauss(), hm = hs.reduce((a, b) => a + b, 0) / NB;
      const brush = { vals, panel: vals.map((x, j) => HW.vocab[PANEL[j]][x]), p, lmean, lshape: hs.map(x => x - hm) };
      if (X && X.on.spd) {     // 17：一筆之內的速度起伏借我的訓練作品裡平均速度、筆長相近的一條（8 段 log 速度的形狀）
        const S = X.D.stex, lln = Math.log(ln + .01); let cand = [];
        for (let w = 1; !cand.length && w < 6; w++) for (let k = 0; k < S.lm.length; k++) if (Math.abs(S.lm[k] - lmean) < .15 * w && Math.abs(S.ll[k] - lln) < .3 * w) cand.push(k);
        if (cand.length) brush.lshape = S.sh[cand[Math.floor(Math.random() * cand.length)]].slice();
      }
      if (PT) {        // 15：借一條點數、平均壓力、粗細相近的細起伏（我的訓練作品），疊在 8 段平均上
        const pm = p.reduce((a, b) => a + b, 0) / NB, nEst = Math.max(4, Math.min(400, ln / Math.max(Math.exp(lmean), 1e-4)));
        let cand = [];
        for (let w = 1; !cand.length && w < 6; w++) for (let k = 0; k < PT.n.length; k++) if (Math.abs(Math.log(PT.n[k] / nEst)) < .4 * w && Math.abs(PT.pm[k] - pm) < .08 * w && (!PT.sz || Math.abs(PT.sz[k] - v[0]) < .5 * w)) cand.push(k);
        if (!cand.length) cand = [Math.floor(Math.random() * PT.n.length)];
        brush.ptex = PT.r[cand[Math.floor(Math.random() * cand.length)]];
      }
      const out = { pts, size: Math.exp(v[0]), szm: !!(X && X.on.size), comp: PLAN ? t.z[Ls.c1.o + 3] : 0, phase: hd, pc: r.pc, vals, has_p: !c.nop18, pmean: c.nop18 ? 0 : p.reduce((a, b) => a + b, 0) / NB, lmean, brush };
      if (opt.heat) { out.heat = PS; out.start = best.st; }     // final：留下這一筆的起點機率圖（G×G）和抽中的起點，給頁面畫；平常不留
      if (FLOW) {      // 14：這一筆之後要不要 flow、只流最後一筆還是全部、混色方式、次數、連續幾次
        const fo = flowHead(t.z, hd, geo, mode), nb = HW.blends.length, ni = HW.iters.length;
        const on = Math.random() < sig(fo[0] + KN.flowb), n = pickCat(fo.slice(2 + nb + ni)) + 1;
        out.flow = { n: on ? n : 0, last: Math.random() < sig(fo[1]) ? 1 : 0, blend: pickCat(fo.slice(2, 2 + nb)), it: pickCat(fo.slice(2 + nb, 2 + nb + ni)) };
        out.flow.blendType = HW.blends[out.flow.blend]; out.flow.iterations = HW.iters[out.flow.it];
      }
      return out;
    }
    const flowHead = (z, hd, geo, mode) => lin(Ls.f2, lin(Ls.f1, cat(z, onehot(hd, 2), Float32Array.from(geo), onehot(mode, SZ[0])), true), false);

    // 自己畫一整張：紙、主構圖照 09（借我某件作品的第一筆和它的筆刷），之後每一筆都由這個網路決定；停筆規則照 09
    function generate(D, makeHoles, opt = {}) {
      const minN = opt.min || 20, maxN = opt.max || 30, ST = D.stats, HOLE_OK = ST.holeR_end_pct[3];
      const pick = arr => arr[Math.floor(Math.random() * arr.length)];
      const kk = ST.kinds, tot = kk.land + kk.square + kk.port; let u = Math.random() * tot;
      const kind = opt.kind || (u < kk.land ? 'land' : (u -= kk.land) < kk.square ? 'square' : 'port');
      const C17V = opt.c17 && (opt.c17.on.plan || opt.c17.on.noval) ? opt.c17.data : null, C17P = opt.c17 && opt.c17.on.plan ? opt.c17.data : null;      // 17：不借考卷那 10 件作品的紙、第一筆和計畫
      // inkField：先決定這一張有沒有壓力；有壓力時只借第一筆本來就有壓力的作品（沒有壓力的第一筆在權重檔裡是 8 段都 0.18 的填充值，整筆會畫成固定 0.18）
      const NOP18 = !!(opt.c17 && opt.c17.on.mouse18 && root.INK_C18 && Math.random() >= root.INK_C18.p_has_p);
      const POOL = D.works.filter(w => w.kind === kind && !(C17V && C17V.val.includes(String(w.id)))), POOLP = NOP18 ? POOL : POOL.filter(w => HW.first_brush[w.id] && HW.first_brush[w.id].has_p);
      const src = pick(POOLP.length ? POOLP : POOL), w = opt.size ? opt.size[0] : src.w, h = opt.size ? opt.size[1] : src.h;     // inkField：opt.size = [寬, 高] 時用指定的紙（第一筆照樣借）
      const late = Math.random() < ST.late_frac ? 1 : 0, flip = Math.random() < .5 ? -1 : 1;
      const hx = w / Math.max(w, h), hy = h / Math.max(w, h);
      let first = []; for (let k = 0; k < src.first.length / 2; k++) first.push([src.first[2 * k] * flip, src.first[2 * k + 1]]);
      const jx = (Math.random() - .5) * .15 * hx, jy = (Math.random() - .5) * .15 * hy;
      first = first.map(p => [p[0] + jx, p[1] + jy]);     // 移位後出界的點照樣留著（以前夾在 97% 內，會貼著邊框堆在一起）
      const fb = HW.first_brush[src.id] || { vals: PANEL.map(() => 0), pb: Array(NB).fill(.2), lmean: -4.2, lshape: Array(NB).fill(0), has_p: false };
      const s0 = { pts: first, size: src.firstSize, phase: 0, pc: 1, from: 'first', vals: fb.vals, flow: { n: 0 }, has_p: true, pmean: fb.pb.reduce((a, b) => a + b, 0) / NB, lmean: fb.lmean,
        brush: { vals: fb.vals, panel: fb.vals.map((x, j) => HW.vocab[PANEL[j]][x]), p: fb.pb, lmean: fb.lmean, lshape: fb.lshape } };
      const c = canvas(w, h);
      let bg = null;
      if (opt.c17) {          // 17：這一張的調色盤（只用黑白灰，或抽幾種彩色）和背景色，都從訓練作品的分布抽，不跟著借第一筆的那件作品
        const D17 = opt.c17.data, on = opt.c17.on, P = D17.pal, pal = new Set([0, 1, ...P.gray]);
        if (Math.random() >= P.p_bw) {
          const kt = P.k.reduce((a, b) => a + b, 0); let u = Math.random() * kt, k = 1; for (; k < P.k.length; k++) { u -= P.k[k - 1]; if (u <= 0) break; }
          const F = Object.entries(P.freq);
          for (let i = 0; i < k && F.length; i++) { const tt = F.reduce((a, e) => a + e[1], 0); let v = Math.random() * tt, j = 0; for (; j < F.length - 1; j++) { v -= F[j][1]; if (v <= 0) break; } pal.add(+F[j][0]); F.splice(j, 1); }
        }
        c.x17 = { D: D17, on, pal, wb: opt.c17.wb || D17.white.edges.concat([0]).map(() => 0) };
        if (on.bg) bg = pick(D17.bg);
        if (on.bg && root.INK_WILD && typeof root.INK_WILD.bg === 'function') bg = root.INK_WILD.bg(bg);
        if (bg && bg.length >= 3) c.bgdark = (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) / 255 < .5 ? 1 : 0;
        const ci = PANEL.indexOf('brushColorMode'), V = HW.vocab.brushColorMode;
        if (on.pal && !pal.has(V[s0.vals[ci]])) {     // 第一筆（借來的筆形）的顏色不在調色盤裡就改成黑
          const nv = s0.vals.slice(); nv[ci] = V.indexOf(0); const wi = PANEL.indexOf('whiteBrushMode'); if (wi >= 0) nv[wi] = HW.vocab.whiteBrushMode.indexOf(false);
          s0.vals = nv; s0.brush = Object.assign({}, s0.brush, { vals: nv, panel: nv.map((x, j) => HW.vocab[PANEL[j]][x]) });
        }
      }
      if (PLAN && C17P) {      // 17：計畫從訓練作品的主成分抽一張新的，不借任何一件作品的計畫
        const Q = C17P.plans[kind], gz = () => { let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
        const p = Q.mu.slice(); Q.comp.forEach((cv, i) => { const z = gz() * Q.sd[i]; for (let j = 0; j < p.length; j++) p[j] += z * cv[j]; });
        setPlan(c, p.map(x => clamp(x, 0, 1)), pick(Q.mx), flip);
      } else if (PLAN) { const pp = HW.plans[src.id]; setPlan(c, pp.p, pp.mx, flip); }
      // 18：照訓練作品的比例，有些畫是滑鼠畫的（沒有壓力）；網路看到的上一筆也記成沒有壓力
      if (NOP18) { c.nop18 = true; s0.has_p = false; s0.pmean = 0; }
      add(c, s0);
      const holes = makeHoles(w, h); holes.add(first);
      let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
      const grow = pts => { for (const p of pts) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); } };
      grow(first);
      let composedAt = null, stop = null; const pstop = [];
      const learned = opt.stop === 'learned' && SL;
      for (let n = 1; n < maxN; n++) {
        let t = null, r = null;
        if (learned) {
          t = trunk(c); r = place(c, t);
          const ps = stopP(t, r, holes.r().r, opt.bias); pstop.push(ps);
          if (n >= (opt.minLearned || 2) && Math.random() < ps) { stop = T('hand.learned', { n, p: (ps * 100).toFixed(0) }); break; }
        }
        const s = step(c, { forceDetail: !late && composedAt !== null, stretch: opt.stretch, t, r, heat: opt.heat });
        add(c, s); holes.add(s.pts); grow(s.pts);
        const recent = c.hist.slice(-3).map(x => x.pc), pcAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const span = Math.min((bx1 - bx0) / (2 * hx), (by1 - by0) / (2 * hy));
        if (composedAt === null && n >= 3 && pcAvg < .35 && span >= .55) composedAt = n + 1;
        if (!learned && composedAt !== null && holes.r().r <= HOLE_OK && n + 1 >= minN) { stop = T('auto.enough'); break; }
      }
      if (!stop) stop = T('auto.maxed', { n: maxN });
      return { nop18: !!c.nop18, pq18: !!(opt.c17 && opt.c17.on.pstd18), sq18: !!(opt.c17 && opt.c17.on.spd18), w, h, kind, late, flip, src: src.id, strokes: c.hist, composedAt, stop, pstop, plan: c.plan, comp: PLAN ? trunk(c).z[Ls.c1.o + 3] : null, bg, pal: c.x17 ? [...c.x17.pal] : null, fix17: !!opt.c17, still17: !!(opt.c17 && opt.c17.on.still) };
    }

    function goldCheck(detail) {
      let e = 0; const D = { pc: 0, o: 0, zm: 0, lm: 0, ob: 0, fo: 0, gl: 0, gm: 0, stop: 0 }; const up = (k, v) => { D[k] = Math.max(D[k], v); e = Math.max(e, v); };
      for (const g of HW.golden) {
        const c = canvas(g.w, g.h); c.hist = g.hist; c.occ = Float32Array.from(g.occ); c.last = Float32Array.from(g.last);
        if (g.ink) { c.ink = Float32Array.from(g.ink); c.bgdark = g.bgdark; }
        if (PLAN) { c.cnt = Float32Array.from(g.cnt); setPlan(c, g.plan, g.pmax, 1); }
        const t = trunk(c), r = place(c, t);
        up('pc', Math.abs(r.pc - g.pc));
        for (let k = 0; k < 2 * GG; k++) if (g.o[k] > -1e3) up('o', Math.abs(r.o[k] - g.o[k]) / (1 + Math.abs(g.o[k])) * (c.mask[k % GG] > .5 ? 1 : 0));   // 熱度圖分數很大，用相對誤差（float32 累加順序不同）
        const sh = shapeHead(t.z, g.hd, g.tg); sh.m.forEach((v, i) => up('zm', Math.abs(v - g.zm[i])));
        const b = brushHeads(t.z, g.hd, g.geo, c.hist[c.hist.length - 1], g.mode, g.base);
        b.lm.forEach((v, i) => up('lm', Math.abs(v - g.lm[i]))); b.ob.forEach((v, i) => up('ob', Math.abs(v - g.ob[i])));
        if (FLOW && g.fo) flowHead(t.z, g.hd, g.geo, g.mode).forEach((v, i) => up('fo', Math.abs(v - g.fo[i])));
        if (CFIRST && g.gl) { grpHead(t.z, g.hd, c.bgdark).forEach((v, i) => up('gl', Math.abs(v - g.gl[i]))); const gm = grpMap(c, r); for (let k = 0; k < GG; k++) up('gm', Math.abs(gm[g.grp * GG + k] - g.gm[k]) / (1 + Math.abs(g.gm[k]))); }
      }
      if (SL && HW.stop.golden) {
        const W0 = HW.golden[0], c = canvas(W0.w, W0.h); c.hist = W0.hist; c.occ = Float32Array.from(W0.occ); c.last = Float32Array.from(W0.last);
        if (PLAN) { c.cnt = Float32Array.from(W0.cnt); setPlan(c, W0.plan, W0.pmax, 1); }
        const t = trunk(c), r = place(c, t); up('stop', Math.abs(stopP(t, r, HW.stop.golden.hole, 0) - HW.stop.golden.p));
      }
      return detail ? D : e;
    }
    return { step, generate, goldCheck, canvas, add, trunk, place, stopP, setPlan, dens8 };
  }
  root.HandNet11 = { make };
})(window);
