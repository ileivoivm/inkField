// 09 自動阿亂：用 05–08 的學徒（08/apprentice.js）自己畫一整張。09、10 的頁面共用。
//
// 1. 決定紙：照我 69 件作品裡橫的／正方形／直的比例抽方向，再從同方向的作品抽一組長寬。
// 2. 決定主構圖：從同方向作品裡抽一件，借它的第一筆（可能左右翻轉、稍微移動）當開頭；
//    也抽這件作品的策略：「前幾筆定大局」或「邊畫邊看」（照我作品裡的比例）。
// 3. 之後每一筆：08 先猜 p(構圖期)，抽一期（定大局的作品，構圖撐起來之後就只畫細節），
//    用那一期的熱度圖、粗細、外框；筆形是 05 學徒接著上一筆回的。
// 4. 每畫一筆就看一次畫面：
//    大構圖撐起來了沒 = 最近 3 筆 08 都覺得是細節期（p(構圖期) 平均 < 0.35），而且墨的外框橫、直都撐到紙的 55% 以上；
//    留白還有沒有該處理的地方 = inkField 留白頁的「最大的空圓」（長邊 64 格、只看筆跡的線）半徑，
//      還大於我的作品畫完時的 75 百分位（auto-data.js 的 holeR_end_pct）就是還有。
//    兩個都好了就停。安全網：少於最少筆數不准停，畫到最多筆數就收尾。
(function (root) {
  'use strict';
  // 紀錄文字：中文在這裡，英文在 i18n/i18n.js 的 COMMON.en（auto.*）。
  const ZH = { 'auto.first': '主構圖：第一筆', 'auto.composed': '大構圖撐起來了（墨的範圍橫直都 ≥ 紙的 {pct}%）', 'auto.composedDetail': '，之後只畫細節', 'auto.enough': '畫面夠了', 'auto.stopNote': '構圖撐起來了、留白也處理了 → 停', 'auto.tooEarly': '覺得夠了，但還不到 {n} 筆 → 逼它再畫', 'auto.maxed': '畫到 {n} 筆，收尾' };
  const T = (k, v) => root.I18N && root.I18N.lang === 'en' ? root.I18N.t(k, v) : ZH[k].replace(/\{(\w+)\}/g, (m, x) => v[x]);
  function make(A, D) {
    const { K, G, GG } = A, gauss = A.gauss, ST = D.stats;
    const HOLE_OK = ST.holeR_end_pct[3];      // 75 百分位（長邊 = 2 的單位）
    const RES = 64;
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    function chooseKind() { const k = ST.kinds, t = k.land + k.square + k.port; let u = Math.random() * t; return u < k.land ? 'land' : (u -= k.land) < k.square ? 'square' : 'port'; }

    // 留白量：最大空圓（和 inkField space-measure.js 的 edt／holes 第一個圓一樣；每加一筆就更新距離）
    function makeHoles(w, h) {
      const sc = RES / Math.max(w, h), gw = Math.max(1, Math.round(w * sc)), gh = Math.max(1, Math.round(h * sc)), d = new Float64Array(gw * gh);
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) d[y * gw + x] = Math.min(x + 1, gw - x, y + 1, gh - y);
      const half = Math.max(w, h) / 2;
      return {
        add(pts) {
          const cells = new Set(), P = pts.map(p => [(p[0] * half + w / 2) * sc, (p[1] * half + h / 2) * sc]);
          for (let i = 1; i < P.length; i++) { const [x0, y0] = P[i - 1], [x1, y1] = P[i], n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) * 2)); for (let j = 0; j <= n; j++) { const x = x0 + (x1 - x0) * j / n, y = y0 + (y1 - y0) * j / n; if (x >= 0 && y >= 0 && x < gw && y < gh) cells.add(Math.floor(y) * gw + Math.floor(x)); } }
          for (const c of cells) { const cx = c % gw, cy = Math.floor(c / gw); for (let k = 0; k < d.length; k++) { const v = Math.hypot((k % gw) - cx, Math.floor(k / gw) - cy); if (v < d[k]) d[k] = v; } }
        },
        r() { let m = 0, at = 0; for (let k = 0; k < d.length; k++) if (d[k] > m) { m = d[k]; at = k; } return { r: m / RES * 2, x: ((at % gw) + .5) / sc / half - w / 2 / half, y: (Math.floor(at / gw) + .5) / sc / half - h / 2 / half }; }
      };
    }

    function generate(opt = {}) {
      const minN = opt.min || 20, maxN = opt.max || 30;
      const kind = opt.kind || chooseKind();
      const src = pick(D.works.filter(w => w.kind === kind));
      const [w, h] = opt.size || [src.w, src.h];
      const hx = w / Math.max(w, h), hy = h / Math.max(w, h), MASK = A.paperMask(w, h), aspect = Math.log(w / h);
      const late = opt.strategy != null ? opt.strategy : (Math.random() < ST.late_frac ? 1 : 0);
      // 主構圖：借來的第一筆
      const flip = Math.random() < .5 ? -1 : 1;
      let first = []; for (let k = 0; k < src.first.length / 2; k++) first.push([src.first[2 * k] * flip, src.first[2 * k + 1]]);
      const jx = (Math.random() - .5) * .15 * hx, jy = (Math.random() - .5) * .15 * hy;
      first = first.map(p => [p[0] + jx, p[1] + jy]);     // 移位後出界的點照樣留著（以前夾在 97% 內，會貼著邊框堆在一起）
      const strokes = [{ pts: first, size: src.firstSize, phase: 0, pc: 1, from: 'first' }];
      const occ = new Float32Array(GG); A.markCells(occ, first);
      const holes = makeHoles(w, h); holes.add(first);
      const raw = [A.feat(first, src.firstSize)];
      let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
      const grow = pts => { for (const p of pts) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); } };
      grow(first);
      const log = [{ n: 1, pc: 1, c: 0, hole: holes.r(), composed: false, blankOK: false, note: T('auto.first') }];
      let composedAt = null, stop = null;
      for (let n = 1; n < maxN; n++) {
        const last = new Float32Array(GG); A.markCells(last, strokes[n - 1].pts);
        const r = A.net08(occ, last, MASK, n, aspect, raw);
        let c = Math.random() < r.pc ? 0 : 1;
        if (!late && composedAt !== null) c = 1;                         // 定大局：構圖撐起來之後只畫細節
        const q = A.resampleK(strokes[n - 1].pts, true);
        let a, size;
        for (let tr = 0; tr < 20; tr++) {
          const st = A.sampleStart(r.P[c]), v = [0, 1, 2].map(j => r.mu[c][j] + Math.exp(r.ls[c][j]) * gauss());
          a = A.placeAt(A.DUET(q, A.newEps()), st, Math.max(.003, Math.exp(v[1]) - .01), Math.max(.003, Math.exp(v[2]) - .01));
          size = Math.exp(A.clampLog(v[0]));
          if (A.onPaper(a, hx, hy)) break;
        }
        const pts = A.ptsOf(a);
        strokes.push({ pts, size, phase: c, pc: r.pc });
        A.markCells(occ, pts); holes.add(pts); raw.push(A.feat(pts, size)); grow(pts);
        // 看一次畫面
        const recent = strokes.slice(-3).map(s => s.pc), pcAvg = recent.reduce((x, y) => x + y, 0) / recent.length;
        const span = Math.min((bx1 - bx0) / (2 * hx), (by1 - by0) / (2 * hy));
        const composed = composedAt !== null || (n >= 3 && pcAvg < .35 && span >= .55);
        const justComposed = composed && composedAt === null;
        if (justComposed) composedAt = n + 1;
        const hole = holes.r(), blankOK = hole.r <= HOLE_OK, cnt = n + 1;
        let note = justComposed ? T('auto.composed', { pct: Math.round(span * 100) }) + (late ? '' : T('auto.composedDetail')) : '';
        if (composed && blankOK) { if (cnt >= minN) { stop = T('auto.enough'); note = T('auto.stopNote'); } else if (!log.some(l => l.early)) { note = T('auto.tooEarly', { n: minN }); } }
        else if (cnt >= maxN) { stop = T('auto.maxed', { n: maxN }); note = stop; }
        log.push({ n: cnt, pc: r.pc, c, hole, span, composed, blankOK, note, early: composed && blankOK && cnt < minN });
        if (stop) break;
      }
      if (!stop) stop = T('auto.maxed', { n: maxN });
      return { w, h, kind, late, flip, src: src.id, strokes, log, composedAt, stop, holeOK: HOLE_OK };
    }
    return { generate, HOLE_OK, makeHoles };
  }
  root.AutoAluan = { make };
})(window);
