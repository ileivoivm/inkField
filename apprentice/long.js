// 18c 長筆：照 INK_LONG（train/long_train.py）一步一步抽「轉多少」，畫出整條長筆的形狀（大小、位置、起始方向由 Hand 決定）。
window.InkLong = (function () {
  'use strict';
  const f32 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Float32Array(u.buffer); };
  function make(LW) {
    const { N, NB, H } = LW, W = k => f32(LW[k].w);
    const Wi = W('inp_weight'), bi = W('inp_bias'), Wih = W('gru_weight_ih_l0'), Whh = W('gru_weight_hh_l0'), bih = W('gru_bias_ih_l0'), bhh = W('gru_bias_hh_l0'), Wo = W('out_weight'), bo = W('out_bias');
    const IN = NB + 2, sig = x => 1 / (1 + Math.exp(-x));
    function stepH(h, prevBin, cond) {
      const x = new Float32Array(H);
      for (let i = 0; i < H; i++) { let s = bi[i]; if (prevBin >= 0) s += Wi[i * IN + prevBin]; s += Wi[i * IN + NB] * cond[0] + Wi[i * IN + NB + 1] * cond[1]; x[i] = Math.tanh(s); }
      const gi = new Float32Array(3 * H), gh = new Float32Array(3 * H);
      for (let r = 0; r < 3 * H; r++) { let a = bih[r], b = bhh[r]; for (let j = 0; j < H; j++) { a += Wih[r * H + j] * x[j]; b += Whh[r * H + j] * h[j]; } gi[r] = a; gh[r] = b; }
      const out = new Float32Array(H);
      for (let i = 0; i < H; i++) { const rr = sig(gi[i] + gh[i]), z = sig(gi[H + i] + gh[H + i]), n = Math.tanh(gi[2 * H + i] + rr * gh[2 * H + i]); out[i] = (1 - z) * n + z * h[i]; }
      return out;
    }
    function logits(h) { const o = new Float32Array(NB); for (let k = 0; k < NB; k++) { let s = bo[k]; for (let j = 0; j < H; j++) s += Wo[k * H + j] * h[j]; o[k] = s; } return o; }
    // logWind = log(筆長／外框對角線)；回傳 N 個點（單位步長、從 (0,0) 起、起始方向 a0）
    function shape(logWind, a0) {
      const c0 = (logWind - LW.w_mu) / LW.w_sd, T = N - 2;
      let h = new Float32Array(H), prev = -1, a = a0, x = 0, y = 0; const pts = [[0, 0]];
      x += Math.cos(a); y += Math.sin(a); pts.push([x, y]);
      for (let j = 0; j < T; j++) {
        h = stepH(h, prev, [c0, j / (T - 1)]);
        const lo = logits(h); let m = -Infinity; for (const v of lo) m = Math.max(m, v);
        let s = 0; const e = Array.from(lo, v => { const q = Math.exp(v - m); s += q; return q; });
        let u = Math.random() * s, b = 0; for (; b < NB - 1; b++) { u -= e[b]; if (u <= 0) break; }
        prev = b; a += (b + .5) / NB * 2 * Math.PI - Math.PI; x += Math.cos(a); y += Math.sin(a); pts.push([x, y]);
      }
      return pts;
    }
    function goldCheck() {
      if (!LW.golden) return null;
      const lo = logits(stepH(new Float32Array(H), -1, LW.golden.cond)); let m = -Infinity; for (const v of lo) m = Math.max(m, v);
      let s = 0; const p = Array.from(lo, v => { const q = Math.exp(v - m); s += q; return q; }); let e = 0;
      p.forEach((v, k) => { e = Math.max(e, Math.abs(v / s - LW.golden.p0[k])); }); return e;
    }
    return { shape, goldCheck, N };
  }
  return { make };
})();
