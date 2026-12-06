/* 留白頁（space.html）量「下筆順序」用的算法。
   瀏覽器（space.html）跟 node（tools/build-space-habits.js）共用這一份，兩邊的數字才會是同一把尺量出來的。
   想法：一筆落在哪裡，一部分是手的習慣（別的作品同一筆也落在那裡），一部分是回應畫面上已經有的東西（落在既有的墨旁邊）。
   這裡只量得到的事：起點、筆刷尺寸、順序。不猜原因。 */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.SpaceMeasure = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var G = 6;            // 畫布切成 6 × 6 格來數起點
  var KEEP = 24;        // 每件作品記前幾筆的起點
  var NEAR = 40;        // 每件作品量前幾筆「離既有的墨多近」
  var FG = 24;          // 量遠近用的取樣格（24 × 24 個點代表整張畫布）
  var SIZES = [0.1, 0.25, 0.5, 1, 2, 3, 5, 10];   // 面板上的筆刷尺寸

  function num(v) { return typeof v === 'number' && isFinite(v); }
  function r3(v) { return Math.round(v * 1000) / 1000; }

  // 讀錄製檔：每一筆的取樣點（x, y, t）跟面板上選的筆刷尺寸
  function parse(R) {
    var cs = R.canvasSize || {}, w = cs.width || 1000, h = cs.height || 565, strokes = [], cur = null;
    (R.events || []).forEach(function (e) {
      var m = e.m || e.type;
      if (m === 'mp') {
        var sd = e.strokeData || {};
        // initialSize 每一筆都帶亂數，不能拿來比大小；baseBrushSize 才是作者在面板上選的那一級
        cur = { p: [], size: num(sd.baseBrushSize) ? sd.baseBrushSize : (num(sd.initialSize) ? sd.initialSize : 1) };
        strokes.push(cur);
      } else if (m === 'md' && cur && num(e.x) && num(e.y)) cur.p.push([e.x, e.y, num(e.t) ? e.t : 0]);
      else if (m === 'mr') cur = null;
    });
    return { w: w, h: h, strokes: strokes.filter(function (s) { return s.p.length > 1; }) };
  }

  function cellOf(p) {                                  // p = 0…1 的座標 → 第幾格
    return Math.min(G - 1, Math.max(0, Math.floor(p[1] * G))) * G + Math.min(G - 1, Math.max(0, Math.floor(p[0] * G)));
  }
  function third(p) {                                   // 九宮格：[欄, 列]
    return [Math.min(2, Math.max(0, Math.floor(p[0] * 3))), Math.min(2, Math.max(0, Math.floor(p[1] * 3)))];
  }
  function dir(dx, dy) {                                // 0 右 1 下 2 左 3 上；幾乎沒動 = null
    if (Math.sqrt(dx * dx + dy * dy) < 0.01) return null;
    return Math.floor((((Math.atan2(dy, dx) * 180 / Math.PI) + 45 + 360) % 360) / 90) % 4;
  }
  function rank(v) {                                    // 等級（同值取平均），算等級相關用
    var n = v.length, o = v.map(function (_, i) { return i; }).sort(function (a, b) { return v[a] - v[b]; }), r = new Array(n), i = 0;
    while (i < n) { var j = i; while (j + 1 < n && v[o[j + 1]] === v[o[i]]) j++; for (var k = i; k <= j; k++) r[o[k]] = (i + j) / 2; i = j + 1; }
    return r;
  }
  function corr(a, b) {
    var n = a.length, ma = 0, mb = 0, i; for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
    var sab = 0, sa = 0, sb = 0; for (i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) * (a[i] - ma); sb += (b[i] - mb) * (b[i] - mb); }
    return sa && sb ? sab / Math.sqrt(sa * sb) : null;
  }

  // 一件作品的下筆順序
  function sequence(rec) {
    var w = rec.w, h = rec.h, S = rec.strokes, n = S.length, diag = Math.sqrt(w * w + h * h);
    var out = { w: w, h: h, n: n, starts: [], near: [], pens: [0, 0, 0, 0, 0, 0, 0, 0, 0], runs: [0, 0, 0, 0], jumps: [0, 0, 0, 0] };
    var len = [], area = [], size = [];
    // 取樣格上每個點離「到目前為止的墨」多遠；每畫完一筆更新一次
    var field = new Float64Array(FG * FG), fi, far = diag * 2; for (fi = 0; fi < field.length; fi++) field[fi] = far;
    var seen = [];                                      // 已經畫下去的點（每筆最多留 60 個）
    var prev = null;
    S.forEach(function (s, k) {
      var p = s.p, x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity, L = 0, i;
      for (i = 0; i < p.length; i++) {
        if (p[i][0] < x1) x1 = p[i][0]; if (p[i][0] > x2) x2 = p[i][0]; if (p[i][1] < y1) y1 = p[i][1]; if (p[i][1] > y2) y2 = p[i][1];
        if (i) L += Math.sqrt((p[i][0] - p[i - 1][0]) * (p[i][0] - p[i - 1][0]) + (p[i][1] - p[i - 1][1]) * (p[i][1] - p[i - 1][1]));
      }
      len.push(L); area.push((x2 - x1) * (y2 - y1) / (w * h)); size.push(s.size);
      var st = [p[0][0] / w, p[0][1] / h], t = third(st); out.pens[t[1] * 3 + t[0]]++;
      // 這一筆往哪個方向走（起點 → 終點）、這一筆的起點在上一筆起點的哪一邊。0 右 1 下 2 左 3 上
      var run = dir((p[p.length - 1][0] - p[0][0]) / w, (p[p.length - 1][1] - p[0][1]) / h), jump = k ? dir(st[0] - prev[0], st[1] - prev[1]) : null;
      if (run !== null) out.runs[run]++; if (jump !== null) out.jumps[jump]++;
      if (k === 0) out.run = run; if (k === 1) out.jump = jump;
      prev = st;
      if (k < KEEP) out.starts.push([r3(st[0]), r3(st[1])]);
      if (k < NEAR) {
        if (!k) out.near.push(null);
        else {
          // 這一筆的起點離既有的墨多遠；跟整張畫布比：畫布上有多少比例的地方比它更遠 → 0.5 = 跟亂點一樣，接近 1 = 貼著既有的墨
          var d = far, q; for (i = 0; i < seen.length; i++) { q = (p[0][0] - seen[i][0]) * (p[0][0] - seen[i][0]) + (p[0][1] - seen[i][1]) * (p[0][1] - seen[i][1]); if (q < d * d) d = Math.sqrt(q); }
          var farther = 0; for (fi = 0; fi < field.length; fi++) if (field[fi] > d) farther++;
          out.near.push(r3(farther / field.length));
        }
        var stepI = Math.max(1, Math.floor(p.length / 60)), add = [];
        for (i = 0; i < p.length; i += stepI) add.push(p[i]);
        for (fi = 0; fi < field.length; fi++) {
          var gx = ((fi % FG) + 0.5) / FG * w, gy = (Math.floor(fi / FG) + 0.5) / FG * h, best = field[fi];
          for (i = 0; i < add.length; i++) { var dd = Math.sqrt((gx - add[i][0]) * (gx - add[i][0]) + (gy - add[i][1]) * (gy - add[i][1])); if (dd < best) best = dd; }
          field[fi] = best;
        }
        seen = seen.concat(add);
      }
    });
    var pos = function (k) { return n > 1 ? k / (n - 1) : 0; };
    var top = Math.max.apply(null, size), nTop = 0, big = 0, mass = 0, acc = 0, k;
    for (k = 0; k < n; k++) { if (size[k] === top) nTop++; if (area[k] > area[big]) big = k; mass += size[k] * len[k]; }
    out.top = top; out.nTop = nTop; out.nSmall = n - nTop;       // 小筆 = 不是這件作品用過的最大尺寸
    out.firstTop = size[0] === top ? 1 : 0;
    out.big = big; out.bigPos = r3(pos(big));                    // 框最大的那一筆在第幾筆
    out.massK = n - 1; for (k = 0; k < n; k++) { acc += size[k] * len[k]; if (acc >= mass / 2) { out.massK = k; break; } }
    out.massPos = r3(pos(out.massK));                            // 墨量（尺寸 × 筆長）過半是在第幾筆
    var rho = n > 2 ? corr(rank(size.map(function (_, i) { return i; })), rank(size)) : null;
    out.rho = rho === null ? null : r3(rho);                     // 順序 × 尺寸的等級相關：負 = 越畫越小
    out.sizes = size;                                            // 瀏覽器畫圖用；寫基準檔時會拿掉
    return out;
  }

  // 別的作品第 k 筆（0 起算）都從哪裡開始：每格幾件。skip = 不算進去的那一件（自己不能拿來預測自己）
  function cells(works, k, skip) {
    var counts = new Array(G * G), n = 0, i; for (i = 0; i < counts.length; i++) counts[i] = 0;
    works.forEach(function (wk) { if (String(wk.id) === String(skip) || !wk.starts || wk.starts.length <= k) return; counts[cellOf(wk.starts[k])]++; n++; });
    return { counts: counts, n: n };
  }
  // 一組起點有多集中：任抽兩件，起點落在同一格的機率。不用排名、不用門檻，格子裡平手也不影響
  function agree(points) {
    var c = {}, n = points.length, s = 0, i; if (n < 2) return null;
    points.forEach(function (p) { var q = cellOf(p); c[q] = (c[q] || 0) + 1; });
    for (i in c) s += c[i] * (c[i] - 1);
    return s / (n * (n - 1));
  }

  return { G: G, KEEP: KEEP, NEAR: NEAR, SIZES: SIZES, parse: parse, sequence: sequence, cells: cells, agree: agree, cellOf: cellOf, third: third };
});
