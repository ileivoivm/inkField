#!/usr/bin/env node
/* 留白頁的基準：把同一位作者在 gallery 裡的每一件作品都量一次，寫成 gallery/space-habits.json。
   space.html 每次只載入抽到的十件，但「這十件的習慣」要跟全部作品比才知道是不是巧合，所以全部作品的數字先算好放著。
   gallery 新增作品之後重跑一次：  node tools/build-space-habits.js  */
'use strict';
const fs = require('fs'), path = require('path');
const M = require('../gallery/js/space-measure.js');
const root = path.join(__dirname, '..', 'gallery');
const AUTHOR = /^aluan\b/i;                                  // 跟 space.html 的 AUTHOR 一致

const index = JSON.parse(fs.readFileSync(path.join(root, 'recordings', 'index.json'), 'utf8'));
const items = (index.items || []).filter(i => AUTHOR.test((i.author || '').trim()));
const works = [], pens = [0, 0, 0, 0, 0, 0, 0, 0, 0], runs = [0, 0, 0, 0], jumps = [0, 0, 0, 0];
for (const it of items) {
  const file = path.join(root, 'recordings', it.id + '.json');
  if (!fs.existsSync(file)) continue;
  const s = M.sequence(M.parse(JSON.parse(fs.readFileSync(file, 'utf8'))));
  if (s.n < 3) continue;
  s.pens.forEach((v, i) => { pens[i] += v; }); s.runs.forEach((v, i) => { runs[i] += v; }); s.jumps.forEach((v, i) => { jumps[i] += v; });
  delete s.sizes; delete s.lens; delete s.blanks; delete s.cls; delete s.reach; delete s.pens; delete s.runs; delete s.jumps;
  works.push(Object.assign({ id: String(it.id) }, s));
}
const share = a => { const t = a.reduce((x, y) => x + y, 0); return a.map(v => Math.round(v / t * 1000) / 1000); };
// pens = 全部下筆點落在九宮格各格的比例；runs = 全部筆畫往右 / 下 / 左 / 上走的比例；jumps = 下一筆起點在上一筆起點的右 / 下 / 左 / 上的比例
const out = { updated: index.updated || '', grid: M.G, works, pens: share(pens), runs: share(runs), jumps: share(jumps) };
fs.writeFileSync(path.join(root, 'space-habits.json'), JSON.stringify(out));
console.log(works.length + ' works → gallery/space-habits.json  (' + fs.statSync(path.join(root, 'space-habits.json')).size + ' bytes)');
