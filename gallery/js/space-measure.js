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
  var RES = 64;         // 找空白用的格子：長邊 64 格
  var HOLES = 3;        // 每一筆之前找幾塊最大的空白
  var TRIES = 6;        // 對照組：同一筆的形狀隨機擺到畫布上別的位置，擺幾次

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
  function otsu(v) {                                    // 把一串數字分成大小兩群，回傳分界（小的那群的最大值）；分不出來 = null
    var u = v.slice().sort(function (a, b) { return a - b; }), n = u.length, tot = 0, i, acc = 0, best = -1, cut = null;
    for (i = 0; i < n; i++) tot += u[i];
    for (i = 0; i < n - 1; i++) {
      acc += u[i]; if (u[i + 1] === u[i]) continue;
      var a = i + 1, b = n - a, d = acc / a - (tot - acc) / b, sc = a * b * d * d;
      if (sc > best) { best = sc; cut = u[i]; }
    }
    return cut;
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
    var out = { w: w, h: h, n: n, starts: [], near: [], pens: [0, 0, 0, 0, 0, 0, 0, 0, 0], runs: [0, 0, 0, 0], jumps: [0, 0, 0, 0], ext: [] };   // ext = 前三筆各自的 [筆跡長度, 跨過的範圍, 起點到終點]，單位是畫布對角線
    var len = [], area = [], size = [], reach = [], fresh = [], BG = 40, boxed = new Uint8Array(BG * BG);   // boxed = 已經被某一筆的框蓋過的格子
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
      // 這一筆的框第一次佔到多少空地（之前沒有任何一筆的框蓋過的格子）
      var bc1 = Math.min(BG - 1, Math.max(0, Math.floor(x1 / w * BG))), bc2 = Math.min(BG - 1, Math.max(0, Math.floor(x2 / w * BG))), br1 = Math.min(BG - 1, Math.max(0, Math.floor(y1 / h * BG))), br2 = Math.min(BG - 1, Math.max(0, Math.floor(y2 / h * BG))), got = 0, bx, by;
      for (by = br1; by <= br2; by++) for (bx = bc1; bx <= bc2; bx++) if (!boxed[by * BG + bx]) { boxed[by * BG + bx] = 1; got++; }
      fresh.push(got); reach.push(Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) / diag);
      if (k < 3) out.ext.push([r3(L / diag), r3(Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) / diag), r3(Math.sqrt((p[p.length - 1][0] - p[0][0]) * (p[p.length - 1][0] - p[0][0]) + (p[p.length - 1][1] - p[0][1]) * (p[p.length - 1][1] - p[0][1])) / diag)]);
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
    out.lens = len.map(function (v) { return r3(v / diag); });   // 每一筆的筆跡長度（畫布對角線 = 1）；同上
    var rl = n > 2 ? corr(rank(len.map(function (_, i) { return i; })), rank(len)) : null;
    out.rhoLen = rl === null ? null : r3(rl);                    // 順序 × 長度的等級相關：負 = 越畫越短
    // 最長的四分之一的筆，佔走了全部「第一次被佔到的空地」的多少
    var byLen = len.map(function (_, i) { return i; }).sort(function (a, b) { return len[b] - len[a]; }), q = Math.ceil(n / 4), all = 0, lng = 0;
    for (k = 0; k < n; k++) all += fresh[k];
    for (k = 0; k < q; k++) lng += fresh[byLen[k]];
    out.longFresh = all ? r3(lng / all) : null;
    // 構圖還是裝飾：每一筆只看它做了的兩件事。跨得遠不遠（跟這件作品自己的分界比），它的框有沒有佔到之前沒被框過的地。
    // 0 構圖 = 跨得遠、佔新地；3 裝飾 = 跨得短、留在舊地；1 = 跨得遠但在舊地上；2 = 跨得短但落在新地。
    // 分界不是我訂的數字：取能把這件作品的筆分成「遠」「短」兩群、兩群差最多的那個值（Otsu）。
    var cut = otsu(reach), cls = [], kinds = [0, 0, 0, 0], c;
    for (k = 0; k < n; k++) { c = (cut !== null && reach[k] > cut) ? (fresh[k] > 0 ? 0 : 1) : (fresh[k] > 0 ? 2 : 3); cls.push(c); kinds[c]++; }
    // 從構圖換成裝飾的那一筆：把整件切成前後兩段，讓「前段不是構圖的」加「後段還是構圖的」最少
    var after = kinds[0], before = 0, bestK = 0, bestE = after;
    for (k = 0; k < n; k++) { if (cls[k] === 0) after--; else before++; if (before + after < bestE) { bestE = before + after; bestK = k + 1; } }
    out.cut = cut === null ? null : r3(cut); out.kinds = kinds;
    out.sw = bestK; out.swErr = bestE;                           // 前 sw 筆算構圖段；swErr = 站錯邊的筆數
    out.lateComp = 0; for (k = Math.floor(n * 2 / 3); k < n; k++) if (cls[k] === 0) out.lateComp = 1;   // 最後三分之一還有沒有構圖的筆
    out.cls = cls; out.reach = reach.map(r3);                    // 瀏覽器畫圖用；寫基準檔時會拿掉
    var bl = blanks(rec);
    out.hole = bl.thirds;                                        // 前 / 中 / 後三段：[幾筆, 進了最大空白的幾筆, 亂擺的話會是幾筆]
    out.blanks = bl.steps;                                       // 每一筆的細節：瀏覽器畫圖用；寫基準檔時會拿掉
    return out;
  }

  // ── 最大的空白 ──
  // 問的是：下一筆會不會去畫面上最空的地方？每一筆落下之前，找出三個最大的空圓（離所有筆跡、離畫布邊都最遠，互不重疊），
  // 看這一筆的路徑有沒有進去。對照組是把同一筆的形狀隨機擺到畫布上別的位置：如果落筆跟空白無關，進去的機率應該跟亂擺差不多。
  // 只看筆跡的線，不算筆刷寬度跟暈開的墨（跟這一頁其他的量法一致）。
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function raster(p, sc, gw, gh, dx, dy) {              // 一筆經過哪些格子
    var seen = {}, out = [], i, j;
    for (i = 1; i < p.length; i++) {
      var x0 = p[i - 1][0] + dx, y0 = p[i - 1][1] + dy, x1 = p[i][0] + dx, y1 = p[i][1] + dy, n = Math.max(1, Math.floor(Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) * sc * 2));
      for (j = 0; j <= n; j++) {
        var x = (x0 + (x1 - x0) * j / n) * sc, y = (y0 + (y1 - y0) * j / n) * sc;
        if (x < 0 || y < 0 || x >= gw || y >= gh) continue;
        var c = Math.floor(y) * gw + Math.floor(x); if (!seen[c]) { seen[c] = 1; out.push(c); }
      }
    }
    return out;
  }
  function edt(occ, gw, gh) {                           // 每一格離最近的「已佔用」多遠（格）；畫布外面也算已佔用
    var INF = 1e9, W = gw + 2, H = gh + 2, g = new Float64Array(W * H), x, y, len = Math.max(W, H);
    for (y = 1; y <= gh; y++) for (x = 1; x <= gw; x++) g[y * W + x] = occ[(y - 1) * gw + x - 1] ? 0 : INF;
    var fb = new Float64Array(len), v = new Int32Array(len), z = new Float64Array(len + 1);
    function pass(n, at, step) {                        // 一維的距離轉換（Felzenszwalb），先直的再橫的
      var k = 0, q, sx;
      for (q = 0; q < n; q++) fb[q] = g[at + q * step];
      v[0] = 0; z[0] = -INF; z[1] = INF;
      for (q = 1; q < n; q++) {
        sx = ((fb[q] + q * q) - (fb[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (sx <= z[k]) { k--; sx = ((fb[q] + q * q) - (fb[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = sx; z[k + 1] = INF;
      }
      k = 0;
      for (q = 0; q < n; q++) { while (z[k + 1] < q) k++; g[at + q * step] = (q - v[k]) * (q - v[k]) + fb[v[k]]; }
    }
    for (x = 0; x < W; x++) pass(H, x, W);
    for (y = 0; y < H; y++) pass(W, y * W, 1);
    var out = new Float64Array(gw * gh);
    for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) out[y * gw + x] = Math.sqrt(g[(y + 1) * W + x + 1]);
    return out;
  }
  function holes(ink, gw, gh) {                         // 三個最大的空圓：找到一個就當成已佔用，再找下一個
    var occ = new Uint8Array(ink), res = [], i, x, y;
    for (var h = 0; h < HOLES; h++) {
      var d = edt(occ, gw, gh), best = 0;
      for (i = 1; i < d.length; i++) if (d[i] > d[best]) best = i;
      var r = d[best]; if (r < 1.5) break;
      var cx = best % gw, cy = Math.floor(best / gw), mask = new Uint8Array(gw * gh);
      for (y = Math.max(0, Math.floor(cy - r)); y <= Math.min(gh - 1, Math.ceil(cy + r)); y++) for (x = Math.max(0, Math.floor(cx - r)); x <= Math.min(gw - 1, Math.ceil(cx + r)); x++)
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) { mask[y * gw + x] = 1; occ[y * gw + x] = 1; }
      res.push({ cx: cx, cy: cy, r: r, mask: mask });
    }
    return res;
  }
  // 一件作品：每一筆之前的三塊空白、這一筆進了哪幾塊、亂擺的話會進去的機率；再依整件的前 / 中 / 後三段加總
  function blanks(rec) {
    var w = rec.w, h = rec.h, S = rec.strokes, n = S.length, sc = RES / Math.max(w, h), gw = Math.max(1, Math.round(w * sc)), gh = Math.max(1, Math.round(h * sc));
    var ink = new Uint8Array(gw * gh), steps = [null], thirds = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], hitSum = 0, rndSum = 0, i, j;
    for (var k = 0; k < n; k++) {
      var p = S[k].p, cs = raster(p, sc, gw, gh, 0, 0);
      if (k > 0) {
        var H = holes(ink, gw, gh), st = { holes: H.map(function (o) { return [r3((o.cx + 0.5) / sc), r3((o.cy + 0.5) / sc), r3(o.r / sc)]; }), hit: H.map(function () { return 0; }), any: 0, rnd: 0 };
        if (H.length && cs.length) {
          for (i = 0; i < H.length; i++) for (j = 0; j < cs.length; j++) if (H[i].mask[cs[j]]) { st.hit[i] = 1; st.any = 1; break; }
          var x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity, rnd = rng(k * 7919 + n), got = 0;
          for (i = 0; i < p.length; i++) { if (p[i][0] < x1) x1 = p[i][0]; if (p[i][0] > x2) x2 = p[i][0]; if (p[i][1] < y1) y1 = p[i][1]; if (p[i][1] > y2) y2 = p[i][1]; }
          for (var t = 0; t < TRIES; t++) {
            var dx = x2 - x1 < w ? -x1 + rnd() * (w - (x2 - x1)) : 0, dy = y2 - y1 < h ? -y1 + rnd() * (h - (y2 - y1)) : 0, c2 = raster(p, sc, gw, gh, dx, dy), inside = 0;
            for (j = 0; j < c2.length && !inside; j++) for (i = 0; i < H.length; i++) if (H[i].mask[c2[j]]) { inside = 1; break; }
            got += inside;
          }
          st.rnd = got / TRIES;
          var th = thirds[Math.min(2, Math.floor(k / n * 3))]; th[0]++; th[1] += st.any; th[2] += st.rnd;
        }
        hitSum += st.any; rndSum += st.rnd; st.cumHit = hitSum; st.cumRnd = r3(rndSum);
        steps.push(st);
      }
      for (j = 0; j < cs.length; j++) ink[cs[j]] = 1;
    }
    return { steps: steps, thirds: thirds.map(function (t) { return [t[0], t[1], r3(t[2])]; }) };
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

  return { G: G, KEEP: KEEP, NEAR: NEAR, SIZES: SIZES, TRIES: TRIES, parse: parse, sequence: sequence, cells: cells, agree: agree, cellOf: cellOf, third: third };
});
