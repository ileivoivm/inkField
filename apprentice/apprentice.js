// 學徒的共用引擎：05 的筆形、06 的紙面圖、07 的前幾筆、08 的分階段，全部在 CPU 上用 JavaScript 重算。
// 08、09、10 的頁面共用。權重來自 05/duet.js、06/scene.js、07/seq.js、08/phase.js（各自由 train/*_export.py 產生）。
// 座標：畫布長邊 = 2（-1 到 1），中心在原點，y 往下。粗細用同一把尺。
(function (root) {
  'use strict';
  function f32(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); }
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  const lin = (Wm, b, x, nIn, nOut, act) => { const y = new Float32Array(nOut); for (let j = 0; j < nOut; j++) { let s = b[j]; const r = j * nIn; for (let k = 0; k < nIn; k++) s += Wm[r + k] * x[k]; y[j] = act ? Math.tanh(s) : s; } return y; };
  const sig = v => 1 / (1 + Math.exp(-v));

  function make(W, SC, SQ, PH) {
    // ---------- 05：筆形 ----------
    const K = W.K, H = W.H, Z = W.Z, IN = 2 * K, TEMP = W.info.temp || 1;
    const DUET = (() => {
      const src = W.nets.trained, p = f32(src.prior), d = f32(src.dec);
      let o = 0; const P1 = p.subarray(o, o += H * IN), p1 = p.subarray(o, o += H), P2 = p.subarray(o, o += 2 * Z * H), p2 = p.subarray(o, o += 2 * Z);
      o = 0; const D1 = d.subarray(o, o += H * (IN + Z)), d1 = d.subarray(o, o += H), D2 = d.subarray(o, o += H * H), d2 = d.subarray(o, o += H), D3 = d.subarray(o, o += IN * H), d3 = d.subarray(o, o += IN);
      return (q, eps) => {
        const pr = lin(P2, p2, lin(P1, p1, q, IN, H, true), H, 2 * Z, false);
        const x = new Float32Array(IN + Z); x.set(q);
        for (let i = 0; i < Z; i++) x[IN + i] = pr[i] + eps[i] * Math.exp(0.5 * pr[Z + i]);
        const a = lin(D3, d3, lin(D2, d2, lin(D1, d1, x, IN + Z, H, true), H, H, true), H, IN, false);
        for (let k = 0; k < K; k++) { a[2 * k] += q[IN - 2]; a[2 * k + 1] += q[IN - 1]; }
        return a;
      };
    })();
    const newEps = () => Float32Array.from({ length: Z }, () => gauss() * TEMP);
    function arcPts(pts) {
      const P = [pts[0]];
      for (const p of pts) { const l = P[P.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1e-9) P.push(p); }
      const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      return { P, s, L: s[s.length - 1] };
    }
    const interp = (P, s, t) => { let j = 0; while (j < P.length - 2 && s[j + 1] < t) j++; const f = s[j + 1] > s[j] ? Math.min(1, Math.max(0, (t - s[j]) / (s[j + 1] - s[j]))) : 0; return [P[j][0] + f * (P[j + 1][0] - P[j][0]), P[j][1] + f * (P[j + 1][1] - P[j][1])]; };
    // 05 的 32 點表示；allowShort：太短的筆就在起點和終點之間連一條（和 scene_prep.k32 一樣）
    function resampleK(pts, allowShort) {
      const { P, s, L } = arcPts(pts), q = new Float32Array(IN);
      if (P.length < 2 || L < 0.03) {
        if (!allowShort) return null;
        const a = pts[0], b = pts[pts.length - 1];
        for (let k = 0; k < K; k++) { q[2 * k] = a[0] + (b[0] - a[0]) * k / (K - 1); q[2 * k + 1] = a[1] + (b[1] - a[1]) * k / (K - 1); }
        return q;
      }
      for (let k = 0; k < K; k++) { const p = interp(P, s, L * k / (K - 1)); q[2 * k] = p[0]; q[2 * k + 1] = p[1]; }
      return q;
    }

    // ---------- 卷積、GRU ----------
    const G = SC.G, GG = G * G;
    function loadW(src) {
      const f = f32(src.weights), out = {}; let o = 0;
      for (const name of src.order) {
        const sh = src.shapes[name];
        if (name === 'gru') { const [Hs, Fi] = sh; out.gru = { wi: f.subarray(o, o += 3 * Hs * Fi), wh: f.subarray(o, o += 3 * Hs * Hs), bi: f.subarray(o, o += 3 * Hs), bh: f.subarray(o, o += 3 * Hs), Hs, Fi }; continue; }
        const n = sh.reduce((a, b) => a * b, 1); out[name] = { w: f.subarray(o, o += n), b: f.subarray(o, o += sh[0]), sh };
      }
      if (o !== f.length) throw new Error('權重長度不對');
      return out;
    }
    function conv(x, L, dil, relu) {
      const [cout, cin, kh] = L.sh, r = kh >> 1, y = new Float32Array(cout * GG);
      for (let o = 0; o < cout; o++) {
        const yo = o * GG; y.fill(L.b[o], yo, yo + GG);
        for (let i = 0; i < cin; i++) {
          const xi = i * GG;
          for (let ky = -r; ky <= r; ky++) for (let kx = -r; kx <= r; kx++) {
            const w = L.w[((o * cin + i) * kh + ky + r) * kh + kx + r], dy = ky * dil, dx = kx * dil;
            for (let yy = Math.max(0, -dy); yy < Math.min(G, G - dy); yy++) {
              const src = xi + (yy + dy) * G + dx, dst = yo + yy * G;
              for (let xx = Math.max(0, -dx); xx < Math.min(G, G - dx); xx++) y[dst + xx] += w * x[src + xx];
            }
          }
        }
        if (relu) for (let k = yo; k < yo + GG; k++) if (y[k] < 0) y[k] = 0;
      }
      return y;
    }
    function gruLast(R, seq) {
      const { wi, wh, bi, bh, Hs, Fi } = R.gru; let h = new Float32Array(Hs);
      for (const x of seq) {
        const gi = lin(wi, bi, x, Fi, 3 * Hs, false), gh = lin(wh, bh, h, Hs, 3 * Hs, false), nh = new Float32Array(Hs);
        for (let j = 0; j < Hs; j++) {
          const r = sig(gi[j] + gh[j]), z = sig(gi[Hs + j] + gh[Hs + j]), n = Math.tanh(gi[2 * Hs + j] + r * gh[2 * Hs + j]);
          nh[j] = (1 - z) * n + z * h[j];
        }
        h = nh;
      }
      return h;
    }
    function softmaxMasked(z, off, mask) {
      const P = new Float32Array(GG); let mx = -Infinity;
      for (let k = 0; k < GG; k++) { P[k] = mask[k] < .5 ? -1e4 : z[off + k]; mx = Math.max(mx, P[k]); }
      let tot = 0; for (let k = 0; k < GG; k++) { P[k] = Math.exp(P[k] - mx); tot += P[k]; }
      for (let k = 0; k < GG; k++) P[k] /= tot;
      return P;
    }
    // 共用的網路：紙面圖 → 卷積 → z = [平均, 純量…, GRU] → 熱度圖（nOut 張）與 z
    function trunk(R, C, occ, last, mask, scal, seq) {
      const x = new Float32Array(5 * GG);
      x.set(occ, 0); x.set(last, GG); x.set(mask, 2 * GG);
      for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) { x[3 * GG + r * G + c] = (c + .5) / G * 2 - 1; x[4 * GG + r * G + c] = (r + .5) / G * 2 - 1; }
      let h = conv(x, R.c1, 1, true); h = conv(h, R.c2, 2, true); h = conv(h, R.c3, 4, true); h = conv(h, R.c4, 8, true);
      const Hs = R.gru ? R.gru.Hs : 0, zin = new Float32Array(C + scal.length + Hs);
      for (let c = 0; c < C; c++) { let s = 0; for (let k = c * GG; k < (c + 1) * GG; k++) s += h[k]; zin[c] = s / GG; }
      zin.set(scal, C);
      if (R.gru) zin.set(gruLast(R, seq), C + scal.length);
      const g = lin(R.g.w, R.g.b, zin, zin.length, C, false);
      for (let c = 0; c < C; c++) for (let k = c * GG; k < (c + 1) * GG; k++) h[k] += g[c];
      h = conv(h, R.c5, 1, true);
      return { z: conv(h, R.out, 1, false), zin };
    }
    const scal2 = (occ, mask, n) => { let so = 0, sm = 0; for (let k = 0; k < GG; k++) { so += occ[k]; sm += mask[k]; } return [Math.log1p(n) / Math.log(100), so / sm]; };
    const R06 = loadW(SC), R07 = SQ && loadW(SQ), R08 = PH && loadW(PH);
    const net06 = (occ, last, mask, n) => ({ P: softmaxMasked(trunk(R06, SC.C, occ, last, mask, scal2(occ, mask, n)).z, 0, mask) });
    function normSeq(raw, S) {
      const out = Array.from({ length: S.L }, () => new Float32Array(S.F));
      raw.slice(-S.L).forEach((f, k, arr) => { const j = S.L - arr.length + k; for (let i = 0; i < S.F; i++) out[j][i] = ((i === 10 ? (arr.length - 1 - k) / S.L : f[i]) - S.feat_mu[i]) / S.feat_sd[i]; });
      return out;
    }
    const clampLs = v => Math.min(2, Math.max(-4, v));
    function net07(occ, last, mask, n, raw) {
      const t = trunk(R07, SQ.C, occ, last, mask, scal2(occ, mask, n), normSeq(raw, SQ));
      const o = lin(R07.h2.w, R07.h2.b, lin(R07.h1.w, R07.h1.b, t.zin, t.zin.length, R07.h1.sh[0], true), R07.h1.sh[0], 6, false);
      return { P: softmaxMasked(t.z, 0, mask), mu: [o[0] + raw[raw.length - 1][9], o[1], o[2]], ls: [3, 4, 5].map(i => clampLs(o[i])) };
    }
    // 08：回傳 pc = p(構圖期)、pl = p(邊畫邊看)，以及兩組（0 = 構圖期、1 = 細節期）的熱度圖、平均、log 標準差
    function net08(occ, last, mask, n, aspect, raw) {
      const t = trunk(R08, PH.C, occ, last, mask, [...scal2(occ, mask, n), aspect], normSeq(raw, PH));
      const pl = lin(R08.p2.w, R08.p2.b, lin(R08.p1.w, R08.p1.b, t.zin, t.zin.length, R08.p1.sh[0], true), R08.p1.sh[0], 2, false);
      const o = lin(R08.h2.w, R08.h2.b, lin(R08.h1.w, R08.h1.b, t.zin, t.zin.length, R08.h1.sh[0], true), R08.h1.sh[0], 12, false);
      const last9 = raw[raw.length - 1][9];
      return { pc: sig(pl[0]), pl: sig(pl[1]), P: [softmaxMasked(t.z, 0, mask), softmaxMasked(t.z, GG, mask)],
               mu: [0, 1].map(c => [o[6 * c] + last9, o[6 * c + 1], o[6 * c + 2]]), ls: [0, 1].map(c => [3, 4, 5].map(i => clampLs(o[6 * c + i]))) };
    }
    // golden：和 Python 匯出的結果比，回傳最大誤差
    function goldCheck() {
      let e = 0;
      const F = a => Float32Array.from(a);
      for (const gd of SC.golden) { const r = net06(F(gd.occ), F(gd.last), F(gd.mask), gd.n); for (let k = 0; k < GG; k++) e = Math.max(e, Math.abs(r.P[k] - gd.P[k])); }
      if (SQ) for (const gd of SQ.golden) {
        const raw = gd.seq.filter((_, j) => gd.smask[j] > 0), r = net07(F(gd.occ), F(gd.last), F(gd.mask), gd.n, raw);
        for (let k = 0; k < GG; k++) e = Math.max(e, Math.abs(r.P[k] - gd.P[k]));
        for (let i = 0; i < 3; i++) e = Math.max(e, Math.abs(r.mu[i] - gd.mu[i]), Math.abs(r.ls[i] - gd.ls[i]));
      }
      if (PH) for (const gd of PH.golden) {
        const raw = gd.seq.filter((_, j) => gd.smask[j] > 0), r = net08(F(gd.occ), F(gd.last), F(gd.mask), gd.n, gd.aspect, raw);
        e = Math.max(e, Math.abs(r.pc - gd.pp[0]), Math.abs(r.pl - gd.pp[1]));
        for (let c = 0; c < 2; c++) {
          for (let k = 0; k < GG; k++) e = Math.max(e, Math.abs(r.P[c][k] - gd.P[c][k]));
          for (let i = 0; i < 3; i++) e = Math.max(e, Math.abs(r.mu[c][i] - gd.mu[c][i]), Math.abs(r.ls[c][i] - gd.ls[c][i]));
        }
      }
      return e;
    }

    // ---------- 紙、筆 ----------
    function paperMask(w, h) {   // 和 scene_prep.paper_mask 一樣
      const L = Math.max(w, h) / 2, hx = w / 2 / L, hy = h / 2 / L, m = new Float32Array(GG);
      for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) { const cx = (c + .5) / G * 2 - 1, cy = (r + .5) / G * 2 - 1; m[r * G + c] = Math.abs(cx) <= hx && Math.abs(cy) <= hy ? 1 : 0; }
      return m;
    }
    function feat(pts, size) {   // 和 train/seq_prep.py 的 feat 一樣
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, ln = 0;
      pts.forEach((p, i) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (i) ln += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); });
      const e = pts[pts.length - 1];
      return [pts[0][0], pts[0][1], e[0], e[1], (x0 + x1) / 2, (y0 + y1) / 2, Math.log(x1 - x0 + .01), Math.log(y1 - y0 + .01), Math.log(ln + .01), Math.log(Math.max(size, 1e-4)), 0];
    }
    function markCells(grid, pts) {
      const { P, s, L } = arcPts(pts);
      const put = p => { const c = Math.min(G - 1, Math.max(0, Math.floor((p[0] + 1) / 2 * G))), r = Math.min(G - 1, Math.max(0, Math.floor((p[1] + 1) / 2 * G))); grid[r * G + c] = 1; };
      if (P.length < 2 || L < 0.01) { put(pts[0]); return; }
      for (let t = 0; t < L; t += 0.01) put(interp(P, s, t));
    }
    function sampleStart(P) {
      let u = Math.random(), k = 0;
      for (; k < GG - 1; k++) { u -= P[k]; if (u <= 0) break; }
      return [((k % G) + Math.random()) / G * 2 - 1, (Math.floor(k / G) + Math.random()) / G * 2 - 1];
    }
    const onPaper = (a, hx = 1, hy = 1) => { let n = 0; for (let k = 0; k < K; k++) if (Math.abs(a[2 * k]) < .98 * hx && Math.abs(a[2 * k + 1]) < .98 * hy) n++; return n >= .8 * K; };
    function placeAt(shapeA, start, w, h) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let k = 0; k < K; k++) { x0 = Math.min(x0, shapeA[2 * k]); x1 = Math.max(x1, shapeA[2 * k]); y0 = Math.min(y0, shapeA[2 * k + 1]); y1 = Math.max(y1, shapeA[2 * k + 1]); }
      const cl = v => Math.min(4, Math.max(.25, v));
      const fx = w == null ? 1 : cl(w / Math.max(x1 - x0, .01)), fy = h == null ? 1 : cl(h / Math.max(y1 - y0, .01));
      const a = new Float32Array(IN);
      for (let k = 0; k < K; k++) { a[2 * k] = (shapeA[2 * k] - shapeA[0]) * fx + start[0]; a[2 * k + 1] = (shapeA[2 * k + 1] - shapeA[1]) * fy + start[1]; }
      return a;
    }
    const ptsOf = a => Array.from({ length: K }, (_, k) => [a[2 * k], a[2 * k + 1]]);
    const clampLog = v => Math.min(-2, Math.max(-5.6, v));
    return { K, IN, G, GG, DUET, newEps, resampleK, arcPts, interp, net06, net07, net08, goldCheck, paperMask, feat, markCells, sampleStart, onPaper, placeAt, ptsOf, clampLog, gauss };
  }
  root.Apprentice = { make, gauss };
})(window);
