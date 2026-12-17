// view-gpu/hand-gpu.js — the apprentice's inference on WebGPU (test page only). apprentice/hand.js and apprentice/long.js are untouched.
// 學徒推論的 WebGPU 版（只有這個測試頁用）。apprentice/hand.js、apprentice/long.js 沒有改，這裡另寫一份。
// On the GPU (94% of the CPU version's time):
//   1. reading the canvas: 4 dilated convolutions, the GRU over the last 8 strokes, the heads for phase / size and box / stroke kind,
//      the start heat map and the per-kind bonus maps — one upload, one readback (prep).
//   2. the long-stroke network (apprentice/long.js): 126 autoregressive steps; the candidates of one stroke run together, one readback (long).
// Still in JS: the shape code, the shape decoder and the brush / pressure / speed heads (under 2% of the time). Each needs the value
//   sampled from the one before, so moving them would add round trips.
// step() follows apprentice/hand.js. backend 'js' + order 'cpu' computes everything in JS with the same random-number order as
//   apprentice/hand.js (same seed → identical output; used to check this port).
//   backend 'gpux' + order 'batch' is the one this page uses: the same seed gives the same strokes as the CPU version. Only the four
//   convolutions (same summation order, with fma) and the long-stroke network run on the GPU; a long-stroke step that lands too close to a
//   bin boundary is recomputed in JS; the candidates are drawn up front and the unused random numbers are put back, so the random numbers
//   are consumed in the same order as apprentice/hand.js. backend 'gpu' is faster but only matches to about 1e-5.
(function (root) {
  'use strict';
  function f32(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); }
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const lin = (L, x, act) => { const y = new Float32Array(L.o); for (let j = 0; j < L.o; j++) { let s = L.b[j]; const r = j * L.i; for (let k = 0; k < L.i; k++) s += L.w[r + k] * x[k]; y[j] = act ? Math.tanh(s) : s; } return y; };
  const sig = v => 1 / (1 + Math.exp(-v));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const cat = (...a) => { const n = a.reduce((s, v) => s + v.length, 0), o = new Float32Array(n); let p = 0; for (const v of a) { o.set(v, p); p += v.length; } return o; };
  const onehot = (i, n) => { const o = new Float32Array(n); if (i >= 0) o[i] = 1; return o; };
  const WILD = k => (root.INK_WILD && root.INK_WILD[k]) || 1;     // 觀賞頁的「瘋狂」滑桿（和 apprentice/hand.js 一樣）
  const pickCat = lo => { const T = WILD('temp'); let m = -Infinity; for (const v of lo) m = Math.max(m, v); let s = 0; const e = Array.from(lo, v => { const x = Math.exp((v - m) / T); s += x; return x; }); let u = Math.random() * s; for (let k = 0; k < e.length; k++) { u -= e[k]; if (u <= 0) return k; } return e.length - 1; };
  const ZH = { 'hand.learned': '第 {n} 筆畫完，覺得可以停了（停的機率 {p}%）', 'auto.enough': '畫面夠了', 'auto.maxed': '畫到 {n} 筆，收尾' };
  const T = (k, v = {}) => root.I18N && root.I18N.lang === 'en' ? root.I18N.t(k, v) : ZH[k].replace(/\{(\w+)\}/g, (m, x) => v[x]);
  const corr = (n, rho) => { const e0 = gauss(); return Array.from({ length: n }, () => rho * e0 + Math.sqrt(1 - rho * rho) * gauss()); };
  const now = () => performance.now();

  // HC：HandNet11.make(...) 做出來的 CPU 版（借它的 canvas、add、setPlan、dens8、stopP，和 backend 'js' 的 trunk、place）；LW：INK_LONG（18 的長筆網路權重，可以不給）
  async function make(HW, W5, A, PT, LW, HC, cfg = {}) {
    const G = HW.G, GG = G * G, L = HW.L, NB = HW.NB, SZ = HW.sizes, PANEL = HW.panel, FB = HW.FB, ZD = HW.zdim;
    const TD = HW.td || 3, LONG = !!HW.long, SEGS = HW.segs || 5, FLOW = !!HW.flow, KN = Object.assign({ vrho: 0, flowb: 0, stemp: 1, spdv: 1, boxb: 0 }, HW.knobs || {});
    const OFF = [0]; for (const s of SZ) OFF.push(OFF[OFF.length - 1] + s);
    const NP = OFF[OFF.length - 1];
    const Ls = {};
    for (const [k, l] of Object.entries(HW.layers)) Ls[k] = { w: f32(l.w), b: f32(l.b), sh: l.sh, o: l.sh[0], i: l.sh.length === 2 ? l.sh[1] : 0 };
    const GR = { wi: f32(HW.gru.wi), wh: f32(HW.gru.wh), bi: f32(HW.gru.bi), bh: f32(HW.gru.bh), Hs: HW.gru.Hs, Fi: HW.gru.Fi };
    const K = W5.K, H5 = W5.H, IN = 2 * K, dd = f32(W5.nets.trained.dec);
    let o = 0;
    const D1 = { w: dd.subarray(o, o += H5 * (IN + ZD)), b: dd.subarray(o, o += H5), o: H5, i: IN + ZD }, D2 = { w: dd.subarray(o, o += H5 * H5), b: dd.subarray(o, o += H5), o: H5, i: H5 },
          D3 = { w: dd.subarray(o, o += IN * H5), b: dd.subarray(o, o += IN), o: IN, i: H5 };
    function decode(q, z) { const a = lin(D3, lin(D2, lin(D1, cat(q, z), true), true), false); for (let k = 0; k < K; k++) { a[2 * k] += q[IN - 2]; a[2 * k + 1] += q[IN - 1]; } return a; }
    const WINK = !!HW.wink, BGM = HW.bg_mode || 29, PB = HW.pb || 8, BK = G / PB, PLAN = !!HW.plan, CFIRST = !!HW.cfirst;
    const C = Ls.c1.o, NX = PLAN ? 5 : 3, NS = PLAN ? 5 : 3, FI = 11 + FB, ZN = C + NS + GR.Hs;
    const under = (c, pts) => { const t = new Float32Array(GG); A.markCells(t, pts); let n = 0, k = 0; for (let i = 0; i < GG; i++) if (t[i] > 0) { n++; if (c.ink[i] > 0) k++; } return n ? k / n : 0; };
    function feat(pts, size) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, ln = 0;
      pts.forEach((p, i) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (i) ln += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); });
      const a = pts[0], e = pts[pts.length - 1];
      return [a[0], a[1], e[0], e[1], (x0 + x1) / 2, (y0 + y1) / 2, Math.log(x1 - x0 + .01), Math.log(y1 - y0 + .01), Math.log(ln + .01), Math.log(Math.max(size, 1e-4)), 0];
    }
    function bfeat(s) { const v = new Float32Array(FB); v[s.vals[0]] = 1; v[SZ[0]] = s.vals[1] / 7; v[SZ[0] + 1] = s.has_p ? 1 : 0; v[SZ[0] + 2] = s.pmean; v[SZ[0] + 3] = (s.lmean + 4.2) / 0.8; if (FB > SZ[0] + 4) v[SZ[0] + 4] = s.flow && s.flow.n > 0 ? 1 : 0; return v; }

    // 送進網路的東西（和 11/hand.js 的 trunk 前半一樣）：紙面的幾個通道、最近 L 筆、幾個數
    function inputs(c) {
      const x = new Float32Array((NX + 2) * GG); x.set(c.occ, 0); x.set(c.last, GG); x.set(c.mask, 2 * GG);
      let comp = 0, pmean = 0;
      if (PLAN) {
        const nw_ = HC.dens8(c.cnt); let a = 0, b = 0;
        for (let k = 0; k < PB * PB; k++) { const nw = nw_[k] / c.pmax, pl = c.plan[k]; a += Math.min(nw, pl); b += pl; nw_[k] = clamp(pl - nw, 0, 1); }
        comp = a / Math.max(b, 1e-6); pmean = b / (PB * PB);
        for (let r = 0; r < G; r++) for (let q = 0; q < G; q++) { const j = Math.floor(r / BK) * PB + Math.floor(q / BK); x[3 * GG + r * G + q] = c.plan[j]; x[4 * GG + r * G + q] = nw_[j]; }
      }
      for (let r = 0; r < G; r++) for (let q = 0; q < G; q++) { x[NX * GG + r * G + q] = (q + .5) / G * 2 - 1; x[(NX + 1) * GG + r * G + q] = (r + .5) / G * 2 - 1; }
      let so = 0, sm = 0; for (let k = 0; k < GG; k++) { so += c.occ[k]; sm += c.mask[k]; }
      const n = c.hist.length, rec = c.hist.slice(-L), v = new Float32Array(L * FI + NS + 1);
      rec.forEach((s, k) => {
        const j = L - rec.length + k, f = feat(s.pts, s.size); f[10] = (rec.length - 1 - k) / L;
        for (let i = 0; i < 11; i++) v[j * FI + i] = (f[i] - HW.feat_mu[i]) / HW.feat_sd[i];
        v.set(bfeat(s), j * FI + 11);
      });
      v[L * FI] = Math.log1p(n) / Math.log(100); v[L * FI + 1] = so / sm; v[L * FI + 2] = Math.log(c.w / c.h);
      if (PLAN) { v[L * FI + 3] = comp; v[L * FI + 4] = pmean; }
      v[L * FI + NS] = c.bgdark;
      return { x, v, comp };
    }

    // ---------- backend 'js'：全部在 JS 算（檢查用） ----------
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
    const grpHead = (z, hd, bgd) => lin(Ls.q2, lin(Ls.q1, cat(z, onehot(hd, 2), [bgd]), true), false);
    function grpMap(c, r) { const x = new Float32Array((C + 2) * GG); x.set(r.hh, 0); x.set(c.ink, C * GG); x.fill(c.bgdark, (C + 1) * GG); const g = conv(x, Ls.og, 1, false); if (Ls.n1) { const nb = conv(conv(c.ink, Ls.n1, 1, true), Ls.n2, 2, false); for (let k = 0; k < g.length; k++) g[k] += nb[k]; } if (HW.gink0) g.fill(0, 0, GG); return g; }
    const LJ = LW && (() => {     // 18/long.js 的 stepH、logits；亂數改成先抽好的 U
      const { N, NB: NBL, H } = LW, Wk = k => f32(LW[k].w);
      const Wi = Wk('inp_weight'), bi = Wk('inp_bias'), Wih = Wk('gru_weight_ih_l0'), Whh = Wk('gru_weight_hh_l0'), bih = Wk('gru_bias_ih_l0'), bhh = Wk('gru_bias_hh_l0'), Wo = Wk('out_weight'), bo = Wk('out_bias');
      const INL = NBL + 2;
      function stepH(h, prevBin, cond) {
        const x = new Float32Array(H);
        for (let i = 0; i < H; i++) { let s = bi[i]; if (prevBin >= 0) s += Wi[i * INL + prevBin]; s += Wi[i * INL + NBL] * cond[0] + Wi[i * INL + NBL + 1] * cond[1]; x[i] = Math.tanh(s); }
        const gi = new Float32Array(3 * H), gh = new Float32Array(3 * H);
        for (let r = 0; r < 3 * H; r++) { let a = bih[r], b = bhh[r]; for (let j = 0; j < H; j++) { a += Wih[r * H + j] * x[j]; b += Whh[r * H + j] * h[j]; } gi[r] = a; gh[r] = b; }
        const out = new Float32Array(H);
        for (let i = 0; i < H; i++) { const rr = sig(gi[i] + gh[i]), z = sig(gi[H + i] + gh[H + i]), n = Math.tanh(gi[2 * H + i] + rr * gh[2 * H + i]); out[i] = (1 - z) * n + z * h[i]; }
        return out;
      }
      function logits(h) { const o = new Float32Array(NBL); for (let k = 0; k < NBL; k++) { let s = bo[k]; for (let j = 0; j < H; j++) s += Wo[k * H + j] * h[j]; o[k] = s; } return o; }
      function bins(c0, U) {
        const TT = N - 2, out = new Int32Array(TT); let h = new Float32Array(H), prev = -1;
        for (let j = 0; j < TT; j++) {
          h = stepH(h, prev, [c0, j / (TT - 1)]);
          const lo = logits(h); let m = -Infinity; for (const v of lo) m = Math.max(m, v);
          let s = 0; const e = Array.from(lo, v => { const q = Math.exp(v - m); s += q; return q; });
          let u = U[j] * s, b = 0; for (; b < NBL - 1; b++) { u -= e[b]; if (u <= 0) break; }
          prev = b; out[j] = b;
        }
        return out;
      }
      return { N, NB: NBL, H, T: N - 2, bins, W: { Wi, bi, Wih, Whh, bih, bhh, Wo, bo } };
    })();
    const stats = { prep: [], long: [], longN: [], rest: [], redo: 0 };
    function gruLast(v) {
      const Hs = GR.Hs; let h = new Float32Array(Hs);
      const Wi = { w: GR.wi, b: GR.bi, o: 3 * Hs, i: GR.Fi }, Wh = { w: GR.wh, b: GR.bh, o: 3 * Hs, i: Hs };
      for (let j = 0; j < L; j++) {
        const gi = lin(Wi, v.subarray(j * FI, (j + 1) * FI), false), gh = lin(Wh, h, false), nh = new Float32Array(Hs);
        for (let k = 0; k < Hs; k++) { const r = sig(gi[k] + gh[k]), z = sig(gi[Hs + k] + gh[Hs + k]), n = Math.tanh(gi[2 * Hs + k] + r * gh[2 * Hs + k]); nh[k] = (1 - z) * n + z * h[k]; }
        h = nh;
      }
      return h;
    }
    // 有了 c4 的特徵圖 h 之後，其餘照 CPU 版在 JS 算（和 11/hand.js 的 trunk 後半、place 相同）
    function finishJS(c, h, I) {
      const z = new Float32Array(ZN); for (let q = 0; q < C; q++) { let s = 0; for (let k = q * GG; k < (q + 1) * GG; k++) s += h[k]; z[q] = s / GG; }
      for (let i = 0; i < NS; i++) z[C + i] = I.v[L * FI + i];
      z.set(gruLast(I.v), C + NS);
      const t = { h, z }, r = HC.place(c, t); r.gm = CFIRST ? grpMap(c, r) : null; r.gl = CFIRST ? [grpHead(z, 0, c.bgdark), grpHead(z, 1, c.bgdark)] : null; return { t, r };
    }
    // 放回去的亂數：候選先全部抽好，沒用到的（合格那一個之後的）放回來，下一次 Math.random() 先拿這些 → 用掉的順序和一個一個抽相同
    const PBK = { q: [], i: 0, base: null };
    const pbFn = () => (PBK.i < PBK.q.length ? PBK.q[PBK.i++] : PBK.base());
    function pushback(vals) { if (!vals.length) return; if (Math.random !== pbFn) { PBK.base = Math.random; PBK.q = vals; PBK.i = 0; Math.random = pbFn; } else { PBK.q = vals.concat(PBK.q.slice(PBK.i)); PBK.i = 0; } }
    // 等 GPU 的時候：opt.pause／opt.resume 讓呼叫的人把換掉的 Math.random（種子）先收起來，別的程式這段時間抽不到它
    const hold = async (o, p) => { if (o && o.pause) o.pause(); try { return await p; } finally { if (o && o.resume) o.resume(); } };
    const JS = {
      async prep(c) { const t = HC.trunk(c), r = HC.place(c, t); r.gm = CFIRST ? grpMap(c, r) : null; r.gl = CFIRST ? [grpHead(t.z, 0, c.bgdark), grpHead(t.z, 1, c.bgdark)] : null; return { t, r }; },
      async long(items) { return items.map(it => LJ.bins(it.c0, it.U)); },
    };

    // ---------- backend 'gpu' ----------
    let GPU = null;
    if (cfg.gpu !== false) {
      if (!navigator.gpu) throw new Error('no-webgpu');
      const ad = cfg.adapter || await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!ad) throw new Error('no-adapter');
      const dev = cfg.device || await ad.requestDevice();
      dev.addEventListener('uncapturederror', e => { console.error('[hand-gpu] ' + (e.error && e.error.message)); });
      const U = GPUBufferUsage, buf = (n, usage) => dev.createBuffer({ size: Math.ceil(n) * 4, usage });
      const fill = (arr, usage) => { const b = dev.createBuffer({ size: arr.byteLength, usage: usage | U.COPY_DST }); dev.queue.writeBuffer(b, 0, arr); return b; };
      const pipe = code => dev.createComputePipeline({ layout: 'auto', compute: { module: dev.createShaderModule({ code }), entryPoint: 'main' } });
      const group = (p, bufs) => dev.createBindGroup({ layout: p.getBindGroupLayout(0), entries: bufs.map((b, i) => ({ binding: i, resource: { buffer: b } })) });
      // 權重排成一條
      const WO = {}, parts = []; let wn = 0;
      const put = (k, a) => { WO[k] = wn; parts.push(a); wn += a.length; };
      for (const k of Object.keys(Ls)) { put(k + '.w', Ls[k].w); put(k + '.b', Ls[k].b); }
      put('gru.wi', GR.wi); put('gru.wh', GR.wh); put('gru.bi', GR.bi); put('gru.bh', GR.bh);
      const wAll = new Float32Array(wn); { let p = 0; for (const a of parts) { wAll.set(a, p); p += a.length; } }
      const W = fill(wAll, U.STORAGE);
      const ST = U.STORAGE | U.COPY_SRC | U.COPY_DST;
      const X = buf((NX + 2) * GG, ST), H1 = buf(C * GG, ST), H2 = buf(C * GG, ST), H3 = buf(C * GG, ST), H4 = buf(C * GG, ST), HH = buf((C + 2) * GG, ST), O = buf(2 * GG, ST), GM = buf(3 * GG, ST), N1 = buf((Ls.n1 ? Ls.n1.o : 1) * GG, ST);
      const VN = L * FI + NS + 1, INB = buf(VN, ST);
      // 擺放：S 的前段是要讀回的（z、階段、g、粗細外框、兩個階段各自的筆種），後段是暫存
      const HO = Ls.h2.o, SO = { z: 0, pl: ZN, g: ZN + 1, v: ZN + 1 + C, gl: ZN + 1 + C + HO }, SOUT = SO.gl + 6;
      const Hs = GR.Hs, TH = SOUT, TN = TH + Hs, TX = TN + Hs, TGI = TX + FI, TGH = TGI + 3 * Hs, T1 = TGH + 3 * Hs, TC = T1 + Math.max(Ls.p1.o, Ls.h1.o, Ls.q1 ? Ls.q1.o : 0), SN = TC + ZN + 3;
      const S = buf(SN, ST);
      const NONE = '0xffffffffu';
      const convCode = `
struct P { cin: u32, cout: u32, kh: u32, dil: u32, relu: u32, wOff: u32, bOff: u32, inOff: u32, addOff: u32, accum: u32, zero0: u32, pad: u32 };
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> W: array<f32>;
@group(0) @binding(2) var<storage, read> X: array<f32>;
@group(0) @binding(3) var<storage, read_write> Y: array<f32>;
@group(0) @binding(4) var<storage, read> S: array<f32>;
const G: i32 = ${G}; const GG: u32 = ${GG}u;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) gid: vec3u) {
  let idx = gid.x; if (idx >= p.cout * GG) { return; }
  let o = idx / GG; let k = idx % GG; let yy = i32(k) / G; let xx = i32(k) % G; let r = i32(p.kh / 2u); let d = i32(p.dil);
  var s = W[p.bOff + o];
  for (var i = 0u; i < p.cin; i++) {
    var add = 0.0; if (p.addOff != ${NONE}) { add = S[p.addOff + i]; }
    for (var ky = -r; ky <= r; ky++) { for (var kx = -r; kx <= r; kx++) {
      let sy = yy + ky * d; let sx = xx + kx * d;
      if (sy >= 0 && sy < G && sx >= 0 && sx < G) { s = fma(W[p.wOff + ((o * p.cin + i) * p.kh + u32(ky + r)) * p.kh + u32(kx + r)], X[p.inOff + i * GG + u32(sy * G + sx)] + add, s); }
    } }
  }
  if (p.relu == 1u && s < 0.0) { s = 0.0; }
  if (p.accum == 1u) { s = Y[idx] + s; }
  if (p.zero0 == 1u && o == 0u) { s = 0.0; }
  Y[idx] = s;
}`;
      const cp = pipe(convCode);
      const cv = (k, xb, yb, o_ = {}) => {
        const l = Ls[k], pb_ = fill(new Uint32Array([l.sh[1], l.sh[0], l.sh[2], o_.dil || 1, o_.relu ? 1 : 0, WO[k + '.w'], WO[k + '.b'], o_.inOff || 0, o_.addOff == null ? 0xffffffff : o_.addOff, o_.accum ? 1 : 0, o_.zero0 ? 1 : 0, 0]), U.UNIFORM);
        return { bg: group(cp, [pb_, W, xb, yb, S]), n: Math.ceil(l.sh[0] * GG / 64) };
      };
      const LIN = (k, n, src, dst, act) => `lin(${WO[k + '.w']}u, ${WO[k + '.b']}u, ${Ls[k].i}u, ${Ls[k].o}u, ${src}u, ${dst}u, ${act});`;
      const headCode = `
@group(0) @binding(0) var<storage, read> W: array<f32>;
@group(0) @binding(1) var<storage, read> H4: array<f32>;
@group(0) @binding(2) var<storage, read> V: array<f32>;
@group(0) @binding(3) var<storage, read_write> S: array<f32>;
fn lin(wOff: u32, bOff: u32, nIn: u32, nOut: u32, src: u32, dst: u32, act: bool) {
  for (var j = 0u; j < nOut; j++) { var s = W[bOff + j]; let r = wOff + j * nIn; for (var k = 0u; k < nIn; k++) { s += W[r + k] * S[src + k]; } if (act) { s = tanh(clamp(s, -20.0, 20.0)); } S[dst + j] = s; }
}
fn sg(x: f32) -> f32 { return 1.0 / (1.0 + exp(-x)); }
@compute @workgroup_size(1) fn main() {
  // 每個通道的平均（一列一列加，再加起來）
  for (var q = 0u; q < ${C}u; q++) { var s = 0.0; for (var r = 0u; r < ${G}u; r++) { var t = 0.0; for (var k = 0u; k < ${G}u; k++) { t += H4[q * ${GG}u + r * ${G}u + k]; } s += t; } S[q] = s / ${GG}.0; }
  for (var i = 0u; i < ${NS}u; i++) { S[${C}u + i] = V[${L * FI}u + i]; }
  // 最近 ${L} 筆的 GRU
  for (var i = 0u; i < ${Hs}u; i++) { S[${TH}u + i] = 0.0; }
  for (var j = 0u; j < ${L}u; j++) {
    for (var i = 0u; i < ${FI}u; i++) { S[${TX}u + i] = V[j * ${FI}u + i]; }
    lin(${WO['gru.wi']}u, ${WO['gru.bi']}u, ${FI}u, ${3 * Hs}u, ${TX}u, ${TGI}u, false);
    lin(${WO['gru.wh']}u, ${WO['gru.bh']}u, ${Hs}u, ${3 * Hs}u, ${TH}u, ${TGH}u, false);
    for (var i = 0u; i < ${Hs}u; i++) {
      let r = sg(S[${TGI}u + i] + S[${TGH}u + i]); let z = sg(S[${TGI + Hs}u + i] + S[${TGH + Hs}u + i]);
      let n = tanh(clamp(S[${TGI + 2 * Hs}u + i] + r * S[${TGH + 2 * Hs}u + i], -20.0, 20.0));
      S[${TN}u + i] = (1.0 - z) * n + z * S[${TH}u + i];
    }
    for (var i = 0u; i < ${Hs}u; i++) { S[${TH}u + i] = S[${TN}u + i]; }
  }
  for (var i = 0u; i < ${Hs}u; i++) { S[${C + NS}u + i] = S[${TH}u + i]; }
  ${LIN('p1', 0, 0, T1, true)} ${LIN('p2', 0, T1, SO.pl, false)}
  ${LIN('g', 0, 0, SO.g, false)}
  ${LIN('h1', 0, 0, T1, true)} ${LIN('h2', 0, T1, SO.v, false)}
  ${CFIRST ? `for (var hd = 0u; hd < 2u; hd++) {
    for (var i = 0u; i < ${ZN}u; i++) { S[${TC}u + i] = S[i]; }
    S[${TC + ZN}u] = 0.0; S[${TC + ZN + 1}u] = 0.0; S[${TC + ZN}u + hd] = 1.0; S[${TC + ZN + 2}u] = V[${L * FI + NS}u];
    lin(${WO['q1.w']}u, ${WO['q1.b']}u, ${Ls.q1.i}u, ${Ls.q1.o}u, ${TC}u, ${T1}u, true);
    lin(${WO['q2.w']}u, ${WO['q2.b']}u, ${Ls.q2.i}u, ${Ls.q2.o}u, ${T1}u, ${SO.gl}u + 3u * hd, false);
  }` : ''}
}`;
      const hp = pipe(headCode), hbg = group(hp, [W, H4, INB, S]);
      const NGRP = CFIRST && Ls.og;
      const seq = [cv('c1', X, H1, { relu: 1 }), cv('c2', H1, H2, { dil: 2, relu: 1 }), cv('c3', H2, H3, { dil: 4, relu: 1 }), cv('c4', H3, H4, { dil: 8, relu: 1 }), null,
        cv('c5', H4, HH, { relu: 1, addOff: SO.g }), cv('out', HH, O)];
      if (NGRP) { seq.push(cv('og', HH, GM, { zero0: HW.gink0 && !Ls.n1 })); if (Ls.n1) { seq.push(cv('n1', HH, N1, { inOff: C * GG, relu: 1 })); seq.push(cv('n2', N1, GM, { dil: 2, accum: 1, zero0: HW.gink0 })); } }
      const RN = SOUT + 2 * GG + 3 * GG, R = dev.createBuffer({ size: RN * 4, usage: U.MAP_READ | U.COPY_DST });
      const ink2 = new Float32Array(2 * GG);
      async function prep(c) {
        const t0 = now(), I = inputs(c);
        dev.queue.writeBuffer(X, 0, I.x); dev.queue.writeBuffer(INB, 0, I.v);
        ink2.set(c.ink, 0); ink2.fill(c.bgdark, GG); dev.queue.writeBuffer(HH, C * GG * 4, ink2);
        const enc = dev.createCommandEncoder(), ps = enc.beginComputePass();
        for (const s of seq) { if (!s) { ps.setPipeline(hp); ps.setBindGroup(0, hbg); ps.dispatchWorkgroups(1); } else { ps.setPipeline(cp); ps.setBindGroup(0, s.bg); ps.dispatchWorkgroups(s.n); } }
        ps.end();
        enc.copyBufferToBuffer(S, 0, R, 0, SOUT * 4); enc.copyBufferToBuffer(O, 0, R, SOUT * 4, 2 * GG * 4); if (NGRP) enc.copyBufferToBuffer(GM, 0, R, (SOUT + 2 * GG) * 4, 3 * GG * 4);
        dev.queue.submit([enc.finish()]);
        await R.mapAsync(GPUMapMode.READ); const y = new Float32Array(R.getMappedRange().slice(0)); R.unmap();
        const z = y.slice(0, ZN), v = y.subarray(SO.v, SO.v + HO), t = { z, h: null };
        const r = { pc: sig(y[SO.pl]), o: y.slice(SOUT, SOUT + 2 * GG), hh: null, P: null,
          mu: [0, 1].map(hd => Array.from({ length: TD }, (_, j) => v[2 * TD * hd + j])), ls: [0, 1].map(hd => Array.from({ length: TD }, (_, j) => clamp(v[2 * TD * hd + TD + j], -4, 1))),
          gl: CFIRST ? [y.slice(SO.gl, SO.gl + 3), y.slice(SO.gl + 3, SO.gl + 6)] : null, gm: NGRP ? y.slice(SOUT + 2 * GG, SOUT + 5 * GG) : null };
        stats.prep.push(now() - t0);
        return { t, r };
      }
      // exact：只有 c1–c4 在 GPU 算，讀回整個特徵圖，其餘照 CPU 版在 JS 算 → 和 CPU 版逐位元相同（要顯示卡的 fma 真的只捨入一次）
      const RH = dev.createBuffer({ size: C * GG * 4, usage: U.MAP_READ | U.COPY_DST });
      async function prepX(c) {
        const t0 = now(), I = inputs(c);
        dev.queue.writeBuffer(X, 0, I.x);
        const enc = dev.createCommandEncoder(), ps = enc.beginComputePass(); ps.setPipeline(cp);
        for (let k = 0; k < 4; k++) { ps.setBindGroup(0, seq[k].bg); ps.dispatchWorkgroups(seq[k].n); }
        ps.end(); enc.copyBufferToBuffer(H4, 0, RH, 0, C * GG * 4); dev.queue.submit([enc.finish()]);
        await RH.mapAsync(GPUMapMode.READ); const h = new Float32Array(RH.getMappedRange().slice(0)); RH.unmap();
        const pr = finishJS(c, h, I); stats.prep.push(now() - t0); return pr;
      }
      // 長筆網路：GPU 的一條執行緒一個一個讀權重很慢（一次讀取約 8 奈秒），所以每一步拆成四個 dispatch，讓每條執行緒只做很短的事：
      //   x（輸入層，每個單元一條）→ GRU（每個單元一條，各算 6 個長度 H 的內積）→ logits（每一格一條）→ 照先抽好的亂數挑一格（每條長筆一條）
      let long = null;
      if (LJ) {
        const { H, NB: NBL, T: TT, W: w } = LJ, INL = NBL + 2, MM = cfg.maxLong || 32;
        const LO = {}, lp = []; let ln = 0; for (const [k, a] of Object.entries(w)) { LO[k] = ln; lp.push(a); ln += a.length; }
        const lAll = new Float32Array(ln); { let p = 0; for (const a of lp) { lAll.set(a, p); p += a.length; } }
        const WL = fill(lAll, U.STORAGE), HA = buf(MM * H, ST), HB = buf(MM * H, ST), XB = buf(MM * H, ST), LG = buf(MM * NBL, ST), STB = buf(MM * 2, ST), LI = buf(MM + MM * TT, ST), BI = buf(MM * TT, ST);
        const RL = dev.createBuffer({ size: MM * TT * 4, usage: U.MAP_READ | U.COPY_DST });
        const xCode = `
@group(0) @binding(0) var<storage, read> W: array<f32>;
@group(0) @binding(1) var<storage, read> ST: array<u32>;
@group(0) @binding(2) var<storage, read> LI: array<f32>;
@group(0) @binding(3) var<storage, read_write> XB: array<f32>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) gid: vec3u) {
  let m = gid.x / ${H}u; let k = gid.x % ${H}u; if (m >= ${MM}u) { return; }
  let prev = ST[2u * m]; let c0 = LI[m]; let c1 = f32(ST[2u * m + 1u]) / ${TT - 1}.0;
  var s = W[${LO.bi}u + k]; if (prev != ${NONE}) { s += W[${LO.Wi}u + k * ${INL}u + prev]; }
  s += W[${LO.Wi}u + k * ${INL}u + ${NBL}u] * c0 + W[${LO.Wi}u + k * ${INL}u + ${NBL + 1}u] * c1;
  XB[gid.x] = tanh(clamp(s, -20.0, 20.0));
}`;
        const gruCode = `
@group(0) @binding(0) var<storage, read> W: array<f32>;
@group(0) @binding(1) var<storage, read> XB: array<f32>;
@group(0) @binding(2) var<storage, read> HO: array<f32>;
@group(0) @binding(3) var<storage, read_write> HN: array<f32>;
const H: u32 = ${H}u;
fn sg(x: f32) -> f32 { return 1.0 / (1.0 + exp(-x)); }
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) gid: vec3u) {
  let m = gid.x / H; let i = gid.x % H; if (m >= ${MM}u) { return; }
  var a0 = W[${LO.bih}u + i]; var a1 = W[${LO.bih}u + H + i]; var a2 = W[${LO.bih}u + 2u * H + i];
  var b0 = W[${LO.bhh}u + i]; var b1 = W[${LO.bhh}u + H + i]; var b2 = W[${LO.bhh}u + 2u * H + i];
  for (var k = 0u; k < H; k++) {
    let x = XB[m * H + k]; let h = HO[m * H + k];
    a0 += W[${LO.Wih}u + i * H + k] * x; a1 += W[${LO.Wih}u + (H + i) * H + k] * x; a2 += W[${LO.Wih}u + (2u * H + i) * H + k] * x;
    b0 += W[${LO.Whh}u + i * H + k] * h; b1 += W[${LO.Whh}u + (H + i) * H + k] * h; b2 += W[${LO.Whh}u + (2u * H + i) * H + k] * h;
  }
  let r = sg(a0 + b0); let z = sg(a1 + b1); let n = tanh(clamp(a2 + r * b2, -20.0, 20.0));
  HN[gid.x] = (1.0 - z) * n + z * HO[gid.x];
}`;
        const logCode = `
@group(0) @binding(0) var<storage, read> W: array<f32>;
@group(0) @binding(1) var<storage, read> HN: array<f32>;
@group(0) @binding(2) var<storage, read_write> LG: array<f32>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) gid: vec3u) {
  let m = gid.x / ${NBL}u; let k = gid.x % ${NBL}u; if (m >= ${MM}u) { return; }
  var s = W[${LO.bo}u + k]; for (var q = 0u; q < ${H}u; q++) { s += W[${LO.Wo}u + k * ${H}u + q] * HN[m * ${H}u + q]; }
  LG[gid.x] = s;
}`;
        const smpCode = `
@group(0) @binding(0) var<storage, read> LG: array<f32>;
@group(0) @binding(1) var<storage, read_write> ST: array<u32>;
@group(0) @binding(2) var<storage, read> LI: array<f32>;
@group(0) @binding(3) var<storage, read_write> BI: array<u32>;
const NB: u32 = ${NBL}u;
@compute @workgroup_size(1) fn main(@builtin(global_invocation_id) gid: vec3u) {
  let m = gid.x; if (m >= ${MM}u) { return; } let j = ST[2u * m + 1u];
  var e: array<f32, ${NBL}>; var mx = -1e30;
  for (var k = 0u; k < NB; k++) { e[k] = LG[m * NB + k]; mx = max(mx, e[k]); }
  var sum = 0.0; for (var k = 0u; k < NB; k++) { e[k] = exp(e[k] - mx); sum += e[k]; }
  var u = LI[${MM}u + m * ${TT}u + j] * sum; var b = 0u; var mg = u;     // mg：離最近的邊界多遠
  for (; b < NB - 1u; b++) { let before = u; u -= e[b]; if (u <= 0.0) { mg = min(before, -u); break; } mg = u; }
  var flag = 0u; if (mg < ${cfg.longEps || 3e-6} * sum) { flag = 256u; }     // 太近：float32 和 CPU 可能挑到不同的格子，這一條用到時改用 JS 重算
  BI[m * ${TT}u + j] = b | flag; ST[2u * m] = b; ST[2u * m + 1u] = j + 1u;
}`;
        const xp = pipe(xCode), gp = pipe(gruCode), lgp = pipe(logCode), sp = pipe(smpCode);
        const xbg = group(xp, [WL, STB, LI, XB]), gbg = [group(gp, [WL, XB, HA, HB]), group(gp, [WL, XB, HB, HA])], lbg = [group(lgp, [WL, HB, LG]), group(lgp, [WL, HA, LG])], sbg = group(sp, [LG, STB, LI, BI]);
        const zeroH = new Float32Array(MM * H), st0 = new Uint32Array(MM * 2); for (let m = 0; m < MM; m++) st0[2 * m] = 0xffffffff;
        const li = new Float32Array(MM + MM * TT);
        long = async function (items) {
          const out = [];
          for (let a = 0; a < items.length; a += MM) {
            const t0 = now(), part = items.slice(a, a + MM), M = part.length;
            part.forEach((it, m) => { li[m] = it.c0; li.set(it.U, MM + m * TT); });
            dev.queue.writeBuffer(LI, 0, li); dev.queue.writeBuffer(HA, 0, zeroH, 0, M * H); dev.queue.writeBuffer(STB, 0, st0);
            const enc = dev.createCommandEncoder(), ps = enc.beginComputePass(), nh = Math.ceil(M * H / 64), nl = Math.ceil(M * NBL / 64);
            for (let j = 0; j < TT; j++) {
              ps.setPipeline(xp); ps.setBindGroup(0, xbg); ps.dispatchWorkgroups(nh);
              ps.setPipeline(gp); ps.setBindGroup(0, gbg[j & 1]); ps.dispatchWorkgroups(nh);
              ps.setPipeline(lgp); ps.setBindGroup(0, lbg[j & 1]); ps.dispatchWorkgroups(nl);
              ps.setPipeline(sp); ps.setBindGroup(0, sbg); ps.dispatchWorkgroups(M);
            }
            ps.end(); enc.copyBufferToBuffer(BI, 0, RL, 0, M * TT * 4); dev.queue.submit([enc.finish()]);
            await RL.mapAsync(GPUMapMode.READ, 0, M * TT * 4); const y = new Int32Array(RL.getMappedRange(0, M * TT * 4).slice(0)); RL.unmap();
            for (let m = 0; m < M; m++) out.push(y.subarray(m * TT, (m + 1) * TT));     // 有記號（> 255）的那幾條，step 用到時才用 JS 重算
            stats.long.push(now() - t0); stats.longN.push(M);
          }
          return out;
        };
      }
      GPU = { prep, prepX, long, device: dev, adapter: ad };
    }

    // ---------- 一筆（照 11/hand.js 的 step） ----------
    function grpP(c, r, hd, grp) {
      const gm = r.gm, p = new Float32Array(GG); let m = -Infinity;
      for (let k = 0; k < GG; k++) { p[k] = c.mask[k] < .5 ? -1e4 : (r.o[hd * GG + k] + gm[grp * GG + k]) * KN.stemp / WILD('temp'); m = Math.max(m, p[k]); }
      const K19 = grp && c.x17 && c.x17.on.ink19 && root.C19K ? root.C19K[grp - 1] : 0;
      if (K19) for (let k = 0; k < GG; k++) if (!(c.ink[k] > 0 || (grp === 1 && c.bgdark > .5))) p[k] -= K19;
      const B20 = !grp && c.x17 && c.x17.on.blank20 && root.C20B ? root.C20B : 0;
      if (B20) for (let k = 0; k < GG; k++) if (!(c.occ[k] > 0)) p[k] -= B20;
      let s = 0; for (let k = 0; k < GG; k++) { p[k] = Math.exp(p[k] - m); s += p[k]; } for (let k = 0; k < GG; k++) p[k] /= s; return p;
    }
    const plainP = (c, r, hd) => { const p = new Float32Array(GG); let m = -Infinity; for (let k = 0; k < GG; k++) { p[k] = c.mask[k] < .5 ? -1e4 : r.o[hd * GG + k] * KN.stemp / WILD('temp'); m = Math.max(m, p[k]); } let s = 0; for (let k = 0; k < GG; k++) { p[k] = Math.exp(p[k] - m); s += p[k]; } for (let k = 0; k < GG; k++) p[k] /= s; return p; };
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
    const flowHead = (z, hd, geo, mode) => lin(Ls.f2, lin(Ls.f1, cat(z, onehot(hd, 2), Float32Array.from(geo), onehot(mode, SZ[0])), true), false);
    const k32 = pts => { const q = A.resampleK(pts, true); const out = []; for (let k = 0; k < K; k++) out.push([q[2 * k], q[2 * k + 1]]); return { q, out }; };
    const GPUX = GPU && { prep: GPU.prepX, long: GPU.long };     // 'gpux'：和 CPU 版逐位元相同的做法
    const pickB = opt => { const b = opt.backend || cfg.backend || (GPU ? 'gpu' : 'js'); return b === 'gpu' ? GPU : b === 'gpux' ? GPUX : JS; };

    async function step(c, opt = {}) {
      const B = pickB(opt), ORDER = opt.order || cfg.order || 'batch';
      const pr = opt.t && opt.r ? opt : await hold(opt, B.prep(c)), t = pr.t, r = pr.r, prev = c.hist[c.hist.length - 1], tR = now();
      let tLong = 0;
      let hd = Math.random() < r.pc ? 0 : 1;
      if (opt.forceDetail) hd = 1;
      const RS = opt.rescue;
      let glog = CFIRST ? r.gl[hd].map((v, i) => v + (HW.gb ? HW.gb[i] : 0)) : null;
      const K20 = glog && c.x17 && c.x17.on.stick20 && root.C20S ? root.C20S : null;
      if (K20) { const cm = HW.vocab.brushColorMode[prev.vals[PANEL.indexOf('brushColorMode')]], pg = cm === 1 ? 1 : cm === BGM ? 2 : 0; glog = glog.map((v, i) => v * K20.a[pg] + K20.s[pg][i]); }
      if (RS && glog) {
        glog = glog.map((v, i) => v + (i ? RS.a[i - 1] : 0));
        if (RS.cap != null && RS.cap < 1) { const m = Math.max(...glog), e = glog.map(v => Math.exp(v - m)), s = e[0] + e[1] + e[2], pn = (e[1] + e[2]) / s; if (pn > RS.cap) { const d = Math.log(RS.cap / (1 - RS.cap) * (e[0] / s) / pn); glog = glog.map((v, i) => (i ? v + d : v)); } }
      }
      const grp = CFIRST ? pickCat(glog) : 0;
      let PS = CFIRST ? grpP(c, r, hd, grp) : plainP(c, r, hd);
      if (RS && RS.near) { const cv = grp ? RS.cn : RS.ci; if (cv) { let s = 0; PS = Float32Array.from(PS, (p, k) => { const q = p * Math.exp(cv * RS.near[k]); s += q; return q; }); for (let k = 0; k < GG; k++) PS[k] /= s; } }
      const GVO = CFIRST && Ls.gv ? lin(Ls.gv, onehot(grp, 3), false) : new Float32Array(2 * TD);
      const lastLog = Math.log(prev.size), q = k32(prev.pts).q;
      let best = null; const VIS19 = grp > 0 && c.x17 && c.x17.on.vis19;
      const L20 = c.x17 && c.x17.on.len20 && root.INK_LEN20 ? root.INK_LEN20[['ink', 'white', 'bg'][grp] || 'ink'] : null;
      const lenMap = (pts, LQ) => {
        let l0 = 0; for (let i = 1; i < pts.length; i++) l0 += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        const x = Math.log(Math.max(l0, 1e-4)), G_ = LQ.gen, R_ = LQ.real, m = G_.length - 1;
        let y; if (x <= G_[0]) y = R_[0] + x - G_[0]; else if (x >= G_[m]) y = R_[m] + x - G_[m];
        else { let j = 0; while (G_[j + 1] < x) j++; const f = (x - G_[j]) / Math.max(1e-9, G_[j + 1] - G_[j]); y = R_[j] + f * (R_[j + 1] - R_[j]); }
        const k = Math.exp(y - x), o = pts[0].slice(); for (const q of pts) { q[0] = o[0] + (q[0] - o[0]) * k; q[1] = o[1] + (q[1] - o[1]) * k; }
      };
      const NTRY = L20 && VIS19 && c.x17.on.try20 ? 24 : 8;
      const LN = c.x17 && c.x17.on.long18 && LJ;
      // 一個候選的前半：抽起點、粗細外框、筆形（到「要不要換成長筆網路」為止）。要長筆的話，先把 126 個亂數抽好
      const draw = () => {
        let u = Math.random(), k = 0; for (; k < GG - 1; k++) { u -= PS[k]; if (u <= 0) break; }
        const st = [((k % G) + Math.random()) / G * 2 - 1, (Math.floor(k / G) + Math.random()) / G * 2 - 1];
        const nv = KN.vrho ? corr(TD, Math.sqrt(KN.vrho)) : Array.from({ length: TD }, gauss), v = Array.from({ length: TD }, (_, j) => (j ? 0 : lastLog) + r.mu[hd][j] + GVO[j] + Math.exp(clamp(r.ls[hd][j] + GVO[TD + j], -4, 1)) * nv[j]); v[0] = clamp(v[0], -5.6, -2);
        if (KN.boxb) { v[1] += KN.boxb; v[2] += KN.boxb; }
        const sh = shapeHead(t.z, hd, v), zs = () => Float32Array.from(sh.m, (m, i) => m + Math.exp(sh.l[i]) * gauss() * (opt.ztemp || WILD('ztemp')));
        let a = decode(q, zs()), rel = []; for (let j = 0; j < K; j++) rel.push([a[2 * j] - a[0], a[2 * j + 1] - a[1]]);
        const cd = { st, v, rel, lw: null };
        if (LONG) {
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
          cd.rel = rel = full.slice(0, npts);
          if (LN && npts > K) {
            cd.a0 = Math.atan2(rel[1][1] - rel[0][1], rel[1][0] - rel[0][0]); cd.lw = Math.log(Math.max(want, 1.01)); cd.c0 = (cd.lw - LW.w_mu) / LW.w_sd;
            cd.U = new Float64Array(LJ.T); for (let j = 0; j < LJ.T; j++) cd.U[j] = Math.random();
          }
        }
        return cd;
      };
      const setLong = (cd, bins) => {     // 18/long.js 的 shape 後半：照每一步轉多少走出整條
        for (let j = 0; j < LJ.T; j++) if (bins[j] > 255) { stats.redo++; bins = LJ.bins(cd.c0, cd.U); break; }
        let a = cd.a0, x = 0, y = 0; const P = [[0, 0]]; x += Math.cos(a); y += Math.sin(a); P.push([x, y]);
        for (let j = 0; j < LJ.T; j++) { a += (bins[j] + .5) / LJ.NB * 2 * Math.PI - Math.PI; x += Math.cos(a); y += Math.sin(a); P.push([x, y]); }
        let m = 1e-6; for (const q of P) m = Math.max(m, Math.abs(q[0]), Math.abs(q[1]));
        cd.rel = P.map(q => [q[0] / m, q[1] / m]); cd.bins = bins;
      };
      const fin = cd => {     // 候選的後半：放到起點、縮成外框、看在不在紙內／看不看得見。回傳 true = 不用再看下一個
        const rel = cd.rel, v = cd.v, st = cd.st;
        let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity; for (const p of rel) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); }
        const tw = Math.max(.003, Math.exp(v[1]) - .01), th = Math.max(.003, Math.exp(v[2]) - .01);
        const SC = opt.stretch || 4, LO = c.x17 && c.x17.on.len ? .02 : .25, sx = clamp(tw / Math.max(.01, bx1 - bx0), LO, SC), sy = clamp(th / Math.max(.01, by1 - by0), LO, SC);
        const pts = rel.map(p => [p[0] * sx + st[0], p[1] * sy + st[1]]);
        if (L20) lenMap(pts, L20);
        const inside = pts.filter(p => Math.abs(p[0]) < c.hx * .98 && Math.abs(p[1]) < c.hy * .98).length / pts.length;
        if (VIS19) { const sc = (inside >= .8 ? 1 : 0) + (grp === 1 && c.bgdark > .5 ? 1 : under(c, pts)); if (!best || sc > best.sc) best = { pts, v, st, sc, long: cd.bins }; return false; }
        best = { pts, v, st, long: cd.bins }; return inside >= .8;
      };
      const runLong = async list => { const t0 = now(), bins = await hold(opt, B.long(list)); list.forEach((cd, i) => { cd.raw = bins[i]; }); tLong += now() - t0; };
      const fin1 = cd => { if (cd.raw) { setLong(cd, cd.raw); cd.raw = null; } return fin(cd); };
      if (ORDER === 'cpu') { for (let tr = 0; tr < NTRY; tr++) { const cd = draw(); if (cd.lw != null) await runLong([cd]); if (fin1(cd)) break; } }
      else {
        const R0 = Math.random, log = [], ends = [], cds = [];
        Math.random = () => { const v = R0(); log.push(v); return v; };
        try { for (let tr = 0; tr < NTRY; tr++) { cds.push(draw()); ends.push(log.length); } } finally { Math.random = R0; }
        const ll = cds.filter(cd => cd.lw != null); if (ll.length) await runLong(ll);
        let used = cds.length - 1; for (let k = 0; k < cds.length; k++) if (fin1(cds[k])) { used = k; break; }
        pushback(log.slice(ends[used]));
      }
      const { pts, v } = best;
      const LQ = !L20 && c.x17 && c.x17.on.len18 && root.INK_C18 && root.INK_C18.len_q;
      if (LQ) lenMap(pts, LQ);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, ln = 0;
      pts.forEach((p, i) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (i) ln += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); });
      const geo = [pts[0][0], pts[0][1], v[0], Math.log(x1 - x0 + .01), Math.log(y1 - y0 + .01), Math.log(ln + .01)];
      if (WINK) geo.push(under(c, pts), c.bgdark);
      if (CFIRST) geo.push(grp === 0 ? 1 : 0, grp === 1 ? 1 : 0, grp === 2 ? 1 : 0);
      const b0 = brushHeads(t.z, hd, geo, prev);
      if (RS && !grp && RS.a[2]) { const BM = HW.vocab.brushMode; b0.lm = b0.lm.map((v, k) => (k < BM.length && (BM[k] === 5 || BM[k] === 6 || BM[k] === 7) ? v + RS.a[2] : v)); }
      const D20 = c.x17 && c.x17.on.deco20 && root.INK_DECO20;
      if (D20 && c.bm20 != null) { const BM = HW.vocab.brushMode; b0.lm = b0.lm.map((v, k) => { const t = k < BM.length ? (BM[k] === c.bm20 ? D20.stay : D20.enter)[BM[k]] : 0; return t ? v + t : v; }); }
      const mode = pickCat(b0.lm);
      if (D20) c.bm20 = HW.vocab.brushMode[mode];
      const SH20 = c.x17 && c.x17.on.shape20 && root.INK_SHAPE20;
      let sh20 = -1;
      if (SH20 && HW.vocab.brushMode[mode] === 4 && pts.length > 1) {
        const x = Math.log(Math.max(ln, 1e-4)), G_ = SH20.q_gen, R_ = SH20.q_me, m = G_.length - 1, LL = SH20.L;
        let y; if (x <= G_[0]) y = R_[0] + x - G_[0]; else if (x >= G_[m]) y = R_[m] + x - G_[m];
        else { let j = 0; while (G_[j + 1] < x) j++; const f = (x - G_[j]) / Math.max(1e-9, G_[j + 1] - G_[j]); y = R_[j] + f * (R_[j + 1] - R_[j]); }
        let lo = 0, hi = LL.length; while (lo < hi) { const md = (lo + hi) >> 1; if (LL[md] < y) lo = md + 1; else hi = md; }
        const b1_ = Math.min(LL.length, Math.max(0, lo - 2) + 5), a1_ = Math.max(0, b1_ - 5), P = SH20.pts[sh20 = a1_ + Math.floor(Math.random() * (b1_ - a1_))], o = pts[0].slice();
        pts.length = 0; for (let i = 0; i < P.length; i += 2) pts.push([o[0] + P[i], o[1] + P[i + 1]]);
        ln = 0; for (let i = 1; i < pts.length; i++) ln += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      }
      const b1 = brushHeads(t.z, hd, geo, prev, mode), vals = [mode];
      const X = c.x17, CI = PANEL.indexOf('brushColorMode'), WI = PANEL.indexOf('whiteBrushMode');
      const SHI = PANEL.indexOf('useSharpen'), S20 = X && X.on.sharp20 && c.sh20 && root.INK_C20 ? root.INK_C20.sharp : null; let big20 = false;
      for (let j = 1; j < PANEL.length; j++) {
        let lo = b1.lr.slice(OFF[j] - SZ[0], OFF[j + 1] - SZ[0]);
        if (S20 && j === SHI) {
          const bm = HW.vocab.brushMode[mode], cm = HW.vocab.brushColorMode[vals[CI]];
          big20 = cm !== 1 && cm !== BGM && bm !== 5 && bm !== 6 && bm !== 7 && Math.exp(v[0]) >= S20.min;
          if (big20) {
            const V = HW.vocab.useSharpen, i0 = V.indexOf(0), i1 = V.indexOf(1), k = c.sh20.k + 1, row = S20.q[Math.min(k, S20.q.length) - 1];
            const T_ = row[Math.min(row.length - 1, Math.floor(c.sh20.u * row.length))], e1 = Math.abs((c.sh20.n1 + 1) / k - T_), e0 = Math.abs(c.sh20.n1 / k - T_);
            if (i0 >= 0 && i1 >= 0 && e1 !== e0) { lo = Array.from(lo); const d = e1 < e0 ? S20.b : -S20.b; lo[i1] += d; lo[i0] -= d; }
          }
        }
        if (X && j === CI && (X.on.pal || X.on.white)) {
          const V = HW.vocab.brushColorMode, cp = PLAN ? t.z[C + 3] : 0, bin = X.D.white.edges.filter(e => cp >= e).length;
          let adj = 0;
          if (X.on.pal) {
            const BWG = new Set([0, 1, ...X.D.pal.gray]), mx = Math.max(...lo); let all = 0, inp = 0;
            lo.forEach((x, k) => { if (!BWG.has(V[k])) { const e = Math.exp(x - mx); all += e; if (X.pal.has(V[k])) inp += e; } });
            if (inp > 0) adj = Math.log(all / inp) - Math.log(1 - X.D.pal.p_bw);
          }
          lo = Array.from(lo, (x, k) => (X.on.pal && !X.pal.has(V[k]) ? -1e9 : x) + (X.on.pal && X.pal.has(V[k]) && !X.D.pal.gray.includes(V[k]) && V[k] > 1 ? adj : 0) + (X.on.white && V[k] === 1 ? X.wb[bin] : 0));
        }
        if (CFIRST && j === CI) { const V = HW.vocab.brushColorMode; lo = Array.from(lo, (x, k) => (grp === 0 ? (V[k] === 1 || V[k] === BGM) : grp === 1 ? V[k] !== 1 : V[k] !== BGM) ? -1e9 : x); }
        vals.push(pickCat(lo));
      }
      if (CFIRST && WI >= 0) vals[WI] = HW.vocab.whiteBrushMode.indexOf(grp === 1);
      if (X && (X.on.pal || X.on.white) && WI >= 0) vals[WI] = HW.vocab.whiteBrushMode.indexOf(HW.vocab.brushColorMode[vals[CI]] === 1);
      if (big20) { c.sh20.k++; if (HW.vocab.useSharpen[vals[SHI]] === 1) c.sh20.n1++; }
      const ob = brushHeads(t.z, hd, geo, prev, mode, vals[1]).ob, pe = corr(NB, .8), he = corr(NB, .4).map(x => x * KN.spdv), p = [], hs = [];
      for (let k = 0; k < NB; k++) { p.push(clamp(ob[k] + Math.exp(clamp(ob[NB + k], -5, 1)) * pe[k], 0, 1)); hs.push(ob[2 * NB + 2 + k] + Math.exp(clamp(ob[3 * NB + 2 + k], -5, 1)) * he[k]); }
      const lmean = ob[2 * NB] + Math.exp(clamp(ob[2 * NB + 1], -4, 2)) * gauss(), hm = hs.reduce((a, b) => a + b, 0) / NB;
      const brush = { vals, panel: vals.map((x, j) => HW.vocab[PANEL[j]][x]), p, lmean, lshape: hs.map(x => x - hm) };
      if (X && X.on.spd) {
        const S_ = X.D.stex, lln = Math.log(ln + .01); let cand = [];
        for (let w = 1; !cand.length && w < 6; w++) for (let k = 0; k < S_.lm.length; k++) if (Math.abs(S_.lm[k] - lmean) < .15 * w && Math.abs(S_.ll[k] - lln) < .3 * w) cand.push(k);
        if (cand.length) brush.lshape = S_.sh[cand[Math.floor(Math.random() * cand.length)]].slice();
      }
      if (PT) {
        const pm = p.reduce((a, b) => a + b, 0) / NB, nEst = Math.max(4, Math.min(400, ln / Math.max(Math.exp(lmean), 1e-4)));
        let cand = [];
        for (let w = 1; !cand.length && w < 6; w++) for (let k = 0; k < PT.n.length; k++) if (Math.abs(Math.log(PT.n[k] / nEst)) < .4 * w && Math.abs(PT.pm[k] - pm) < .08 * w && (!PT.sz || Math.abs(PT.sz[k] - v[0]) < .5 * w)) cand.push(k);
        const Q20 = X && X.on.ptex20 && root.INK_PTEX20 ? root.INK_PTEX20 : null;
        if (Q20) {
          let c2 = [];
          for (let w = 1; c2.length < 5 && w < 6; w++) { c2 = []; for (let k = 0; k < Q20.n.length; k++) if (Math.abs(Math.log(Q20.n[k] / nEst)) < .4 * w && Math.abs(Q20.sz[k] - v[0]) < .5 * w) c2.push(k); }
          if (c2.length < 5) c2 = Q20.n.map((_, k) => k);
          const d = c2.map(k => { let e = 0; for (let j = 0; j < NB; j++) e += Math.abs(Q20.b8[k][j] / 1000 - p[j]); return [e, k]; }).sort((x, y) => x[0] - y[0]).slice(0, 5);
          brush.ptex = Q20.r[d[Math.floor(Math.random() * d.length)][1]];
        } else {
        if (!cand.length) cand = [Math.floor(Math.random() * PT.n.length)];
        brush.ptex = PT.r[cand[Math.floor(Math.random() * cand.length)]];
        }
      }
      const out = { pts, size: Math.exp(v[0]), szm: !!(X && X.on.size), comp: PLAN ? t.z[C + 3] : 0, phase: hd, pc: r.pc, vals, has_p: !c.nop18, pmean: c.nop18 ? 0 : p.reduce((a, b) => a + b, 0) / NB, lmean, brush };
      if (sh20 >= 0) out.n20 = SH20.n[sh20];
      if (opt.heat) { out.heat = PS; out.start = best.st; }
      if (FLOW) {
        const fo = flowHead(t.z, hd, geo, mode), nb = HW.blends.length, ni = HW.iters.length;
        const on = Math.random() < sig(fo[0] + KN.flowb), n = pickCat(fo.slice(2 + nb + ni)) + 1;
        out.flow = { n: on ? n : 0, last: Math.random() < sig(fo[1]) ? 1 : 0, blend: pickCat(fo.slice(2, 2 + nb)), it: pickCat(fo.slice(2 + nb, 2 + nb + ni)) };
        out.flow.blendType = HW.blends[out.flow.blend]; out.flow.iterations = HW.iters[out.flow.it];
      }
      if (opt.keepLong && best.long) Object.defineProperty(out, 'longBins', { value: best.long, enumerable: false });
      stats.rest.push(now() - tR - tLong);
      return out;
    }

    async function selfCheck() {     // 這張顯示卡算的 c1–c4 和 CPU 版是不是逐位元相同（不同的話 'gpux' 也不會和 CPU 版畫出同一張）
      if (!GPU) return false;
      const c = HC.canvas(1200, 900); for (let k = 0; k < GG; k++) { c.occ[k] = (k * 7 % 11) < 3 ? 1 : 0; c.last[k] = (k * 5 % 13) < 2 ? 1 : 0; c.cnt[k] = c.occ[k] * (1 + k % 3); }
      if (PLAN) HC.setPlan(c, Array.from({ length: PB * PB }, (_, k) => (k % 5) / 5), 1, 1);
      const a = HC.trunk(c).h, b = (await GPU.prepX(c)).t.h; stats.prep.length = 0;
      for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return false;
      return true;
    }
    // ---------- 自己畫一整張（apprentice/hand.js 的 generate，改成等 backend）
    async function generate(D, makeHoles, opt = {}) {
      const B = pickB(opt), canvas = HC.canvas, add = HC.add, setPlan = HC.setPlan, SL = HW.stop;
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
        const pr_ = await hold(opt, B.prep(c)), t = pr_.t, r = pr_.r;
        if (learned) {
          const ps = HC.stopP(t, r, holes.r().r, opt.bias); pstop.push(ps);
          if (n >= (opt.minLearned || 2) && Math.random() < ps) { stop = T('hand.learned', { n, p: (ps * 100).toFixed(0) }); break; }
        }
        const s = await step(c, { backend: opt.backend, order: opt.order, pause: opt.pause, resume: opt.resume, forceDetail: !late && composedAt !== null, stretch: opt.stretch, t, r, heat: opt.heat });
        add(c, s); holes.add(s.pts); grow(s.pts);
        const recent = c.hist.slice(-3).map(x => x.pc), pcAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const span = Math.min((bx1 - bx0) / (2 * hx), (by1 - by0) / (2 * hy));
        if (composedAt === null && n >= 3 && pcAvg < .35 && span >= .55) composedAt = n + 1;
        if (!learned && composedAt !== null && holes.r().r <= HOLE_OK && n + 1 >= minN) { stop = T('auto.enough'); break; }
      }
      if (!stop) stop = T('auto.maxed', { n: maxN });
      return { nop18: !!c.nop18, pq18: !!(opt.c17 && opt.c17.on.pstd18), sq18: !!(opt.c17 && opt.c17.on.spd18), w, h, kind, late, flip, src: src.id, strokes: c.hist, composedAt, stop, pstop, plan: c.plan, comp: PLAN ? Math.fround(inputs(c).comp) : null, bg, pal: c.x17 ? [...c.x17.pal] : null, fix17: !!opt.c17, still17: !!(opt.c17 && opt.c17.on.still) };
    }
    const info = GPU && GPU.adapter.info ? { vendor: GPU.adapter.info.vendor, architecture: GPU.adapter.info.architecture, device: GPU.adapter.info.device, description: GPU.adapter.info.description } : null;
    return { step, generate, prep: (c, opt = {}) => pickB(opt).prep(c), long: (items, opt = {}) => pickB(opt).long(items), stats, info, selfCheck, hasGPU: !!GPU, device: GPU ? GPU.device : null, longT: LJ ? LJ.T : 0, canvas: HC.canvas, add: HC.add, setPlan: HC.setPlan, stopP: HC.stopP, dens8: HC.dens8 };
  }
  root.HandNetGPU = { make };
})(window);
