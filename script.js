function _j1(_j1544, _j1545) {
var _j205 = window.SHADER_SOURCES && window.SHADER_SOURCES[_j1544];
var _j206 = window.SHADER_SOURCES && window.SHADER_SOURCES[_j1545];
if (_j205 && _j206 && typeof createShader === 'function') {
return createShader(_j205, _j206);
}
return window['loadShader'](_j1544, _j1545);
}
class Crandom {
constructor() {
this.globalCount = 0;
this.callHistory = [];
this.enableHistory = false;
this.currentSeed = null;
}
reset() {
this.globalCount = 0;
this.callHistory = [];
}
getCount() {
return this.globalCount;
}
setSeed(seed) {
this.currentSeed = seed;
}
getHistory() {
return this.callHistory;
}
setHistoryEnabled(enabled) {
this.enableHistory = enabled;
}
random(...args) {
this.globalCount++;
if (this.enableHistory) {
const stack = new Error().stack;
const _j207 = stack.split('\n')[2];
this.callHistory.push({
count: this.globalCount,
args: args,
caller: _j207,
seed: this.currentSeed,
timestamp: Date.now()
});
}
if (args.length === 0) {
return random();
} else if (args.length === 1) {
if (Array.isArray(args[0])) {
return random(args[0]);
} else {
return random(args[0]);
}
} else if (args.length === 2) {
return random(args[0], args[1]);
}
}
printStats() {
console.log('═══════════════════════════════════════');
console.log('📊 Crandom 統計信息');
console.log('═══════════════════════════════════════');
console.log(`總調用次數: ${this.globalCount}`);
console.log(`當前種子: ${this.currentSeed || 'N/A'}`);
console.log(`歷史記錄: ${this.enableHistory ? '啟用' : '禁用'}`);
if (this.enableHistory) {
console.log(`記錄條數: ${this.callHistory.length}`);
}
console.log('═══════════════════════════════════════');
}
printRecentHistory(n = 10) {
if (!this.enableHistory) {
console.warn('⚠️ 歷史記錄未啟用');
return;
}
const _j208 = this.callHistory.slice(-n);
console.log('═══════════════════════════════════════');
console.log(`📝 最近 ${_j208.length} 條 random() 調用`);
console.log('═══════════════════════════════════════');
_j208.forEach((_j645, _j316) => {
console.log(`[${_j645.count}] args: [${_j645.args.join(', ')}]`);
if (_j645.caller) {
console.log(`    位置: ${_j645.caller.trim()}`);
}
});
console.log('═══════════════════════════════════════');
}
static compare(count1, count2, label1 = 'Point 1', label2 = 'Point 2') {
const _j209 = count2 - count1;
console.log('═══════════════════════════════════════');
console.log('🔍 Crandom 計數比較');
console.log('═══════════════════════════════════════');
console.log(`${label1}: ${count1}`);
console.log(`${label2}: ${count2}`);
console.log(`差異: ${_j209 > 0 ? '+' : ''}${_j209}`);
console.log('═══════════════════════════════════════');
return _j209;
}
}
class _j0 {
constructor() {
this.checkpoints = [];
this.currentStrokeCheckpoints = [];
this.recordingCheckpoints = [];
this.playbackCheckpoints = [];
this.enabled = true;
}
checkpoint(name, category = 'general') {
if (!this.enabled) return;
const count = crandom.getCount();
const checkpoint = {
name: name,
category: category,
count: count,
timestamp: Date.now()
};
this.currentStrokeCheckpoints.push(checkpoint);
}
resetStroke() {
this.currentStrokeCheckpoints = [];
}
saveStroke(mode, strokeNumber) {
const strokeData = {
mode: mode,
strokeNumber: strokeNumber,
checkpoints: [...this.currentStrokeCheckpoints],
totalCount: crandom.getCount()
};
if (mode === 'recording') {
this.recordingCheckpoints.push(strokeData);
} else if (mode === 'playback') {
this.playbackCheckpoints.push(strokeData);
}
}
compareStroke(strokeNumber) {
const recording = this.recordingCheckpoints.find(s => s.strokeNumber === strokeNumber);
const playback = this.playbackCheckpoints.find(s => s.strokeNumber === strokeNumber);
if (!recording) return;
if (!playback) {
console.error(`❌ 找不到播放筆劃 ${strokeNumber}`);
return;
}
const _j210 = playback.totalCount - recording.totalCount;
const percent = ((_j210 / recording.totalCount) * 100).toFixed(2) + '%';
const icon = Math.abs(_j210) < 50 ? '✅' : Math.abs(_j210) < 200 ? '⚠️' : '❌';
console.log(`${icon} 筆劃 ${strokeNumber} | 差異: ${_j210 > 0 ? '+' : ''}${_j210} (${percent})`);
const recDeltas = this.calculateDeltas(recording.checkpoints);
const playDeltas = this.calculateDeltas(playback.checkpoints);
const _j211 = new Set([...recDeltas.keys(), ...playDeltas.keys()]);
const _j212 = Array.from(_j211).sort((a, b) => {
const indexA = Array.from(recDeltas.keys()).indexOf(a);
const _j213 = Array.from(recDeltas.keys()).indexOf(b);
if (indexA === -1 && _j213 === -1) return 0;
if (indexA === -1) return 1;
if (_j213 === -1) return -1;
return indexA - _j213;
});
let _j214 = 0;
const _j215 = [];
for (const stage of _j212) {
const recCount = recDeltas.get(stage) || 0;
const _j216 = playDeltas.get(stage) || 0;
const _j209 = _j216 - recCount;
_j214 += _j209;
if (Math.abs(_j209) > 0) {
_j215.push({
stage: stage,
recordingCount: recCount,
playbackCount: _j216,
difference: _j209
});
}
}
if (Math.abs(playback.totalCount - recording.totalCount) > 200) {
_j215.sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference));
const _j217 = _j215.filter(d => Math.abs(d.difference) > 50);
if (_j217.length > 0) {
console.log('   ⚠️ 主要差異階段:');
for (let i = 0; i < Math.min(2, _j217.length); i++) {
const d = _j217[i];
const icon = d.difference > 0 ? '🔺' : '🔻';
console.log(`      ${icon} ${d.stage}: ${d.difference}`);
}
}
}
}
calculateDeltas(checkpoints) {
const _j218 = new Map();
for (let i = 0; i < checkpoints.length; i++) {
const _j219 = checkpoints[i];
const _j220 = checkpoints[i + 1];
if (_j220) {
const _j221 = `${_j219.name} → ${_j220.name}`;
const _j222 = _j220.count - _j219.count;
_j218.set(_j221, _j222);
}
}
return _j218;
}
clear() {
this.recordingCheckpoints = [];
this.playbackCheckpoints = [];
this.currentStrokeCheckpoints = [];
}
setEnabled(enabled) {
this.enabled = enabled;
}
}
window.crandom = new Crandom();
window.Crandom = Crandom;
window.crandomDebugger = new _j0();
const _j223 = [{
id: 0,
name: 'black',
displayName: '黑色',
rgb: [26, 26, 26],
hex: '#1A1A1A'
}, {
id: 1,
name: 'white',
displayName: '白色',
rgb: [242, 242, 242],
hex: '#F2F2F2'
}, {
id: 29,
name: 'medium_gray',
displayName: '中灰色',
rgb: [155, 155, 155],
hex: '#9B9B9B'
}, {
id: 2,
name: 'dark_gray',
displayName: '深灰色',
rgb: [47, 47, 47],
hex: '#2F2F2F'
}, {
id: 3,
name: 'medium_gray_new',
displayName: '中灰色',
rgb: [85, 85, 85],
hex: '#555555'
}, {
id: 4,
name: 'light_gray_new',
displayName: '浅灰色',
rgb: [150, 150, 150],
hex: '#969696'
}, {
id: 12,
name: 'light_gray',
displayName: '浅灰色',
rgb: [136, 122, 125],
hex: '#847A7D'
}, {
id: 22,
name: 'silver',
displayName: '银灰色',
rgb: [181, 180, 185],
hex: '#B5B4B9'
}, {
id: 13,
name: 'blue_gray',
displayName: '蓝灰色',
rgb: [138, 57, 26],
hex: '#8A391A'
}, {
id: 19,
name: 'gray_brown',
displayName: '灰褐色',
rgb: [128, 125, 114],
hex: '#807D72'
}, {
id: 26,
name: 'khaki',
displayName: '卡其色',
rgb: [165, 162, 147],
hex: '#A5A293'
}, {
id: 20,
name: 'sage_gray',
displayName: '鼠尾草灰',
rgb: [121, 132, 129],
hex: '#798481'
}, {
id: 24,
name: 'gray_green',
displayName: '青灰色',
rgb: [148, 162, 158],
hex: '#94A29E'
}, {
id: 28,
name: 'mauve_gray',
displayName: '淡紫灰',
rgb: [174, 161, 164],
hex: '#AEA1A4'
}, {
id: 23,
name: 'beige',
displayName: '米色',
rgb: [235, 220, 201],
hex: '#EBDCC9'
}, {
id: 25,
name: 'tan',
displayName: '驼色',
rgb: [210, 169, 151],
hex: '#D2A997'
}, {
id: 14,
name: 'terra_cotta',
displayName: '赭石色',
rgb: [112, 79, 57],
hex: '#704F39'
}, {
id: 21,
name: 'brick_red',
displayName: '砖红色',
rgb: [159, 114, 85],
hex: '#9F7255'
}, {
id: 7,
name: 'brown',
displayName: '咖啡色',
rgb: [175, 140, 89],
hex: '#AF8C59'
}, {
id: 8,
name: 'green_dark',
displayName: '墨綠色',
rgb: [4, 130, 130],
hex: '#048282'
}, {
id: 5,
name: 'green',
displayName: '绿色',
rgb: [63, 77, 24],
hex: '#3F4D18'
}, {
id: 15,
name: 'olive_green',
displayName: '橄榄绿',
rgb: [168, 200, 72],
hex: '#A8C848'
}, {
id: 11,
name: 'lime',
displayName: '浅绿色',
rgb: [138, 149, 73],
hex: '#8A9549'
}, {
id: 9,
name: 'blue_dark',
displayName: '深蓝色',
rgb: [57, 80, 192],
hex: '#3950C0'
}, {
id: 32,
name: 'blue',
displayName: '蓝色',
rgb: [2, 66, 109],
hex: '#02426D'
}, {
id: 10,
name: 'purple',
displayName: '紫色',
rgb: [140, 106, 172],
hex: '#8C6AAC'
}, {
id: 17,
name: 'wine_red',
displayName: '酒红色',
rgb: [128, 49, 52],
hex: '#803134'
}, {
id: 27,
name: 'dusty_rose',
displayName: '雾玫瑰色',
rgb: [203, 243, 251],
hex: '#CBF3FB'
}, {
id: 16,
name: 'pink',
displayName: '粉红色',
rgb: [240, 170, 207],
hex: '#F0AACF'
}, {
id: 30,
name: 'red',
displayName: '红色',
rgb: [208, 34, 63],
hex: '#D02340'
}, {
id: 18,
name: 'gold_orange',
displayName: '金橙色',
rgb: [233, 175, 52],
hex: '#E9AF34'
}, {
id: 6,
name: 'orange',
displayName: '橙色',
rgb: [255, 160, 62],
hex: '#FEA03E'
}, {
id: 31,
name: 'yellow',
displayName: '黄色',
rgb: [255, 249, 56],
hex: '#FFF938'
}, {
id: 34,
name: 'coral',
displayName: '珊瑚色',
rgb: [255, 127, 80],
hex: '#FF7F50'
}, {
id: 35,
name: 'mint',
displayName: '薄荷绿',
rgb: [152, 251, 152],
hex: '#98FB98'
}];
function _j2() {
const _j224 = {};
_j223.forEach(color => {
_j224[color.id] = {
name: color.name,
rgb: color.rgb,
channel: _j3(color.rgb)
};
});
return _j224;
}
function _j3(rgb) {
const [r, g, b] = rgb;
const _j225 = r > 20;
const _j226 = g > 20;
const _j227 = b > 20;
if (_j225 && _j226 && _j227) return 'rgb';
if (_j225 && _j226) return 'rg';
if (_j225 && _j227) return 'rb';
if (_j226 && _j227) return 'gb';
if (_j225) return 'r';
if (_j226) return 'g';
if (_j227) return 'b';
return 'rgb';
}
function _j4() {
let _j228 = '// ============================================\n';
_j228 += '// 🎨 颜色常量（由 colors.js 自动生成）\n';
_j228 += '// ============================================\n';
_j223.forEach(color => {
const [r, g, b] = color.rgb;
const _j229 = `COLOR_${color.name.toUpperCase()}`;
_j228 += `const vec3 ${_j229} = vec3(${r}.0/255.0, ${g}.0/255.0, ${b}.0/255.0);`;
_j228 += `  // ${color.displayName} ${color.hex}\n`;
});
return _j228;
}
function _j5() {
let _j228 = '';
_j223.forEach((color, _j316) => {
const _j229 = `COLOR_${color.name.toUpperCase()}`;
if (_j316 === 0) {
_j228 += `    if (brushMode == ${color.id}) {\n`;
} else {
_j228 += `    } else if (brushMode == ${color.id}) {\n`;
}
_j228 += `        brushColor = ${_j229};\n`;
});
_j228 += `    }\n`;
return _j228;
}
function _j6() {
return _j223.map(color => ({
id: color.id,
name: color.name,
displayName: color.displayName,
hex: color.hex
}));
}
function _j7(id) {
return _j223.find(c => c.id === id);
}
function _j8(name) {
return _j223.find(c => c.name === name);
}
if (typeof module !== 'undefined' && module.exports) {
module.exports = {
_j223,
_j2,
_j4,
_j5,
_j6,
_j7,
_j8
};
}
let _j230 = null;
let _j231 = 0;
const _j232 = 2000;
function _j9(_j541 = 120, _j1546 = 12, _j1547 = 10, _j1548 = 5) {
const _j233 = Math.min(width, _j232);
const _j234 = Math.min(height, _j232);
const _j235 = (width > _j232 || height > _j232);
randomSeed(seed);
const _j236 = _j10(_j541, _j1548);
const _j237 = createGraphics(_j233, _j234, P2D);
const _j238 = createGraphics(_j233, _j234, P2D);
for (let i = -_j541; i < _j233 + _j541; i += _j233 / 500) {
for (let j = -_j541; j < _j234 + _j541; j += _j1546) {
_j237.image(_j236, i, j + (noise(i * 0.1, j * 1.0) - 0.5) * _j1547);
}
}
_j236.remove();
if (doSpotNoise) {
padfactor = 300;
_j238.blendMode(DIFFERENCE);
for (let i = 0; i < 400; i++) {
x = random(_j233)
y = random(_j234)
_j238.push()
_j238.strokeWeight(random(1, 2))
_j238.stroke(0, random(10, 250))
_j238.noFill();
_j238.bezier(
random(-padfactor, _j233 + padfactor),
random(-padfactor, _j234 + padfactor),
random(-padfactor, _j233 + padfactor),
random(-padfactor, _j234 + padfactor),
random(-padfactor, _j233 + padfactor),
random(-padfactor, _j234 + padfactor),
random(-padfactor, _j233 + padfactor),
random(-padfactor, _j234 + padfactor)
);
_j238.pop();
}
_j237.blendMode(DIFFERENCE);
_j237.image(_j238, 0, 0, _j233, _j234);
_j238.remove();
}
if (_j235) {
const _j239 = createGraphics(width, height);
_j239.image(_j237, 0, 0, width, height);
_j237.remove();
return _j239;
}
return _j237;
}
function _j10(_j1549 = 64, _j1548 = 0.5) {
const _j236 = createGraphics(_j1549, _j1549);
_j236.pixelDensity(1);
_j236.noSmooth();
_j236.clear();
_j236.noFill();
_j236.translate(_j1549 / 2, _j1549 / 2);
_j236.strokeWeight(1.5);
for (let i = 0; i < 100; i++) {
const _j240 = 0.5 + crandom.random(0, 1) * 0.5;
const _j241 = pow(_j240, _j1548) * 255;
_j236.stroke(_j241, _j241, _j241, 255);
const radius = crandom.random() * _j1549 * 0.5;
const angle = crandom.random() * TWO_PI;
const x = radius * Math.cos(angle);
const y = radius * Math.sin(angle);
_j236.point(x, y);
}
_j236.resetMatrix();
return _j236;
}
let _j242 = [];
function _j11(x, y, size, seed, shapeType = null) {
randomSeed(seed);
noiseSeed(seed);
if (shapeType === null || shapeType === undefined) {
shapeType = floor(crandom.random(0, 2));
shapeType = floor(crandom.random(2, 4));
} else {
shapeType = floor(constrain(shapeType, 0, 3));
}
switch (shapeType) {
case 0:
return _j13(size * 1.3, seed);
case 1:
return _j14(size, seed);
case 2:
return _j15(size, seed);
case 3:
return _j16(size, seed);
default:
return _j12(size, seed);
}
}
function _j12(size, seed) {
randomSeed(seed);
noiseSeed(seed);
const circles = [];
const _j243 = 8;
const _j244 = [];
for (let i = 0; i < _j243; i++) {
_j244.push({
numCirclesRand: i === 0 ? crandom.random(3, 8) : null,
angle: crandom.random(TWO_PI),
distance: crandom.random(0, size * 0.4),
circleSize: crandom.random(size * 0.4, size * 0.8)
});
}
const _j245 = floor(_j244[0].numCirclesRand);
for (let i = 0; i < _j245; i++) {
const _j246 = _j244[i];
circles.push({
x: cos(_j246.angle) * _j246.distance,
y: sin(_j246.angle) * _j246.distance,
radius: _j246.circleSize
});
}
return {
type: 'cluster',
circles
};
}
function _j13(size, seed) {
randomSeed(seed);
noiseSeed(seed);
const _j247 = [];
const _j248 = 3;
const _j249 = 48;
const _j244 = [];
const _j250 = crandom.random(1, 4);
const _j251 = crandom.random(0.4, 0.6);
const _j252 = floor(_j250);
for (let _j253 = 0; _j253 < _j248; _j253++) {
const _j254 = {
offsetX: crandom.random(-size * 0.2, size * 0.2),
offsetY: crandom.random(-size * 0.2, size * 0.2),
layerRotation: crandom.random(-PI / 4, PI / 4),
sizeVariation: crandom.random(0.85, 1.15),
numVerticesRand: crandom.random(36, 48),
noiseOffset: crandom.random(1000) + _j253 * 500
};
_j244.push(_j254);
}
for (let _j253 = 0; _j253 < _j252; _j253++) {
const _j254 = _j244[_j253];
const offsetX = _j254.offsetX;
const offsetY = _j254.offsetY;
const layerRotation = _j254.layerRotation;
const sizeVariation = _j254.sizeVariation;
const _j255 = size * sizeVariation;
const _j256 = floor(_j254.numVerticesRand);
const noiseOffset = _j254.noiseOffset;
const _j257 = [];
for (let i = 0; i < _j256; i++) {
const angle = (i / _j256) * TWO_PI;
const _j258 = noise(cos(angle) * 1.0 + noiseOffset, sin(angle) * 1.0);
const _j259 = noise(cos(angle) * 2.5 + noiseOffset + 100, sin(angle) * 2.5);
const _j260 = noise(cos(angle) * 5.0 + noiseOffset + 200, sin(angle) * 5.0);
const _j261 = _j258 * 0.5 + _j259 * 0.3 + _j260 * 0.2;
const radius = _j255 * (0.4 + _j261 * _j251);
const _j262 = cos(angle) * radius;
const _j263 = sin(angle) * radius;
_j257.push({
x: _j262,
y: _j263
});
}
const _j264 = [];
for (let i = 0; i < _j257.length; i++) {
const _j265 = _j257[(i - 1 + _j257.length) % _j257.length];
const _j266 = _j257[i];
const _j220 = _j257[(i + 1) % _j257.length];
_j264.push({
x: (_j265.x + _j266.x * 2 + _j220.x) / 4,
y: (_j265.y + _j266.y * 2 + _j220.y) / 4
});
}
for (let v of _j264) {
const rotatedX = v.x * cos(layerRotation) - v.y * sin(layerRotation);
const _j267 = v.x * sin(layerRotation) + v.y * cos(layerRotation);
_j247.push({
x: rotatedX + offsetX,
y: _j267 + offsetY
});
}
}
return {
type: 'blob',
vertices: _j247
};
}
function _j14(size, seed) {
randomSeed(seed);
noiseSeed(seed);
const _j247 = [];
const _j248 = 3;
const _j244 = [];
const _j250 = crandom.random(1, 4);
const _j251 = crandom.random(0.15, 0.35);
const _j252 = floor(_j250);
let rotation = crandom.random(TWO_PI);
for (let _j253 = 0; _j253 < _j248; _j253++) {
const _j254 = {
offsetX: crandom.random(-size * 0.2, size * 0.2),
offsetY: crandom.random(-size * 0.2, size * 0.2),
layerRotationOffset: crandom.random(-0.5, 0.5),
sizeVariation: crandom.random(0.85, 1.15),
lengthRatio: crandom.random(1.0, 4.0),
stripWidth: crandom.random(0.5, 0.8),
numVerticesRand: crandom.random(32, 48),
noiseOffset: crandom.random(1000) + _j253 * 500
};
_j244.push(_j254);
}
for (let _j253 = 0; _j253 < _j252; _j253++) {
const _j254 = _j244[_j253];
const offsetX = _j254.offsetX;
const offsetY = _j254.offsetY;
const layerRotation = rotation + _j254.layerRotationOffset;
const sizeVariation = _j254.sizeVariation;
const _j255 = size * sizeVariation;
const lengthRatio = _j254.lengthRatio;
const _j268 = _j255 * lengthRatio;
const stripWidth = _j255 * _j254.stripWidth;
const _j256 = floor(_j254.numVerticesRand);
const noiseOffset = _j254.noiseOffset;
const _j257 = [];
for (let i = 0; i < _j256; i++) {
let _j262, _j263;
if (i < _j256 / 2) {
const _j269 = (i / (_j256 / 2));
_j262 = (_j269 - 0.5) * _j268;
const _j270 = noise(_j269 * 1.5 + noiseOffset, _j253 * 50);
_j263 = -stripWidth / 2 + (_j270 - 0.5) * stripWidth * _j251;
} else {
const _j269 = ((_j256 - 1 - i) / (_j256 / 2));
_j262 = (_j269 - 0.5) * _j268;
const _j270 = noise(_j269 * 1.5 + noiseOffset, 100 + _j253 * 50);
_j263 = stripWidth / 2 + (_j270 - 0.5) * stripWidth * _j251;
}
_j257.push({
x: _j262,
y: _j263
});
}
const _j264 = [];
for (let i = 0; i < _j257.length; i++) {
const _j265 = _j257[(i - 1 + _j257.length) % _j257.length];
const _j266 = _j257[i];
const _j220 = _j257[(i + 1) % _j257.length];
_j264.push({
x: (_j265.x + _j266.x * 2 + _j220.x) / 4,
y: (_j265.y + _j266.y * 2 + _j220.y) / 4
});
}
for (let v of _j264) {
const rotatedX = v.x * cos(layerRotation) - v.y * sin(layerRotation);
const _j267 = v.x * sin(layerRotation) + v.y * cos(layerRotation);
_j247.push({
x: rotatedX + offsetX,
y: _j267 + offsetY
});
}
}
return {
type: 'strip',
vertices: _j247
};
}
function _j15(size, seed) {
randomSeed(seed);
noiseSeed(seed);
let _j247 = [];
const _j271 = 2;
const _j272 = 30;
const _j273 = 8;
const _j274 = 300;
const _j244 = [];
const _j275 = crandom.random(1, 3);
const _j276 = floor(_j275);
for (let _j277 = 0; _j277 < _j271; _j277++) {
const _j278 = {
branchAngle: crandom.random(TWO_PI),
branchOffsetX: crandom.random(-size * 0.2, size * 0.2),
branchOffsetY: crandom.random(-size * 0.2, size * 0.2),
numLRand: crandom.random(0, 1),
numStepsRand: crandom.random(5, 15),
stepSize: size * crandom.random(0.2, 0.35),
noiseScale: crandom.random(0.1, 0.2),
noiseStrength: crandom.random(0.2, 0.4),
thickness: size * crandom.random(0.5, 0.7),
stepRandoms: [],
thicknessRandoms: []
};
for (let step = 0; step < _j272; step++) {
const stepRandoms = {
stepVariation: crandom.random(0.7, 1.3),
subBranchRand: crandom.random(),
subBranchLengthRand: crandom.random(3, 8),
subBranchAngle: crandom.random(-PI / 3, PI / 3)
};
_j278.stepRandoms.push(stepRandoms);
}
for (let i = 0; i < _j274; i++) {
_j278.thicknessRandoms.push(crandom.random(0.9, 1.1));
}
_j244.push(_j278);
}
for (let _j277 = 0; _j277 < _j276; _j277++) {
const _j278 = _j244[_j277];
let branchAngle = _j278.branchAngle;
let branchOffsetX = _j278.branchOffsetX;
let branchOffsetY = _j278.branchOffsetY;
let _j279 = _j278.numLRand > 0.2 ? 1 : 2;
let _j280 = floor(_j278.numStepsRand) * _j279;
let stepSize = _j278.stepSize;
let noiseScale = _j278.noiseScale;
let noiseStrength = _j278.noiseStrength;
let thickness = _j278.thickness;
let pathPoints = [];
let _j281 = branchOffsetX;
let _j282 = branchOffsetY;
let _j283 = branchAngle;
pathPoints.push({
x: _j281,
y: _j282
});
for (let step = 0; step < _j280; step++) {
const stepRandoms = _j278.stepRandoms[step];
const t = step / _j280;
const _j284 = noise(step * noiseScale, seed * 0.01);
const _j285 = noise(step * noiseScale + 100, seed * 0.01);
const angleOffset = (_j284 - 0.5) * PI * noiseStrength;
_j283 += angleOffset;
const stepVariation = stepRandoms.stepVariation;
const _j286 = stepSize * stepVariation;
_j281 += cos(_j283) * _j286;
_j282 += sin(_j283) * _j286;
pathPoints.push({
x: _j281,
y: _j282
});
if (stepRandoms.subBranchRand < 0.1 && step > 3 && step < _j280 - 3) {
const _j287 = floor(stepRandoms.subBranchLengthRand);
const subBranchAngle = _j283 + stepRandoms.subBranchAngle;
let _j288 = _j281;
let _j289 = _j282;
for (let _j290 = 0; _j290 < _j287; _j290++) {
const _j291 = noise(step * noiseScale + _j290 * 0.5, seed * 0.01 + 200);
const _j292 = (_j291 - 0.5) * PI * 0.5;
const _j293 = subBranchAngle + _j292;
_j288 += cos(_j293) * stepSize * 0.6;
_j289 += sin(_j293) * stepSize * 0.6;
pathPoints.push({
x: _j288,
y: _j289
});
}
}
}
const _j294 = [];
const _j295 = [];
for (let i = 0; i < pathPoints.length; i++) {
const point = pathPoints[i];
let _j296;
if (i === 0) {
const _j220 = pathPoints[i + 1];
_j296 = atan2(_j220.y - point.y, _j220.x - point.x) + HALF_PI;
} else if (i === pathPoints.length - 1) {
const _j265 = pathPoints[i - 1];
_j296 = atan2(point.y - _j265.y, point.x - _j265.x) + HALF_PI;
} else {
const _j265 = pathPoints[i - 1];
const _j220 = pathPoints[i + 1];
const _j297 = atan2(point.y - _j265.y, point.x - _j265.x);
const _j298 = atan2(_j220.y - point.y, _j220.x - point.x);
_j296 = ((_j297 + _j298) / 2) + HALF_PI;
}
const _j299 = 0.5 + 0.5 * sin(i / pathPoints.length * PI);
const _j300 = _j278.thicknessRandoms[Math.min(i, _j278.thicknessRandoms.length - 1)];
const _j301 = thickness * _j299 * _j300;
_j294.push({
x: point.x + cos(_j296) * _j301 / 2,
y: point.y + sin(_j296) * _j301 / 2
});
_j295.push({
x: point.x - cos(_j296) * _j301 / 2,
y: point.y - sin(_j296) * _j301 / 2
});
}
for (let v of _j294) {
_j247.push(v);
}
for (let i = _j295.length - 1; i >= 0; i--) {
_j247.push(_j295[i]);
}
}
return {
type: 'lightning',
vertices: _j247
};
}
function _j16(size, seed) {
randomSeed(seed);
noiseSeed(seed);
let _j247 = [];
const _j271 = 3;
const _j272 = 75;
const _j273 = 8;
const _j274 = 800;
const _j244 = [];
const _j275 = crandom.random(1, 4);
const _j276 = floor(_j275);
size = size * 3;
for (let _j277 = 0; _j277 < _j271; _j277++) {
const _j278 = {
branchAngle: crandom.random(TWO_PI),
branchOffsetX: crandom.random(-size * 0.2, size * 0.2),
branchOffsetY: crandom.random(-size * 0.2, size * 0.2),
numLRand: crandom.random(0, 1),
numStepsRand: crandom.random(5, 15),
stepSize: size * crandom.random(0.2, 0.35),
noiseScale: crandom.random(0.1, 0.2) * 0.5,
noiseStrength: crandom.random(0.2, 0.4) * 0.5,
thickness: size * crandom.random(0.5, 0.7) * 0.3,
stepRandoms: [],
thicknessRandoms: []
};
for (let step = 0; step < _j272; step++) {
const stepRandoms = {
stepVariation: crandom.random(0.7, 1.3),
subBranchRand: crandom.random(),
subBranchLengthRand: crandom.random(3, 8),
subBranchAngle: crandom.random(-PI / 3, PI / 3)
};
_j278.stepRandoms.push(stepRandoms);
}
for (let i = 0; i < _j274; i++) {
_j278.thicknessRandoms.push(crandom.random(0.9, 1.1));
}
_j244.push(_j278);
}
for (let _j277 = 0; _j277 < _j276; _j277++) {
const _j278 = _j244[_j277];
let branchAngle = _j278.branchAngle;
let branchOffsetX = _j278.branchOffsetX;
let branchOffsetY = _j278.branchOffsetY;
let _j279 = _j278.numLRand > 0.2 ? 1 : 5;
let _j280 = floor(_j278.numStepsRand) * _j279;
let stepSize = _j278.stepSize;
let noiseScale = _j278.noiseScale;
let noiseStrength = _j278.noiseStrength;
let thickness = _j278.thickness;
let pathPoints = [];
let _j281 = branchOffsetX;
let _j282 = branchOffsetY;
let _j283 = branchAngle;
pathPoints.push({
x: _j281,
y: _j282
});
for (let step = 0; step < _j280; step++) {
const stepRandoms = _j278.stepRandoms[step];
const t = step / _j280;
const _j284 = noise(step * noiseScale, seed * 0.01);
const _j285 = noise(step * noiseScale + 100, seed * 0.01);
const angleOffset = (_j284 - 0.5) * PI * noiseStrength;
_j283 += angleOffset;
const stepVariation = stepRandoms.stepVariation;
const _j286 = stepSize * stepVariation;
_j281 += cos(_j283) * _j286;
_j282 += sin(_j283) * _j286;
pathPoints.push({
x: _j281,
y: _j282
});
if (stepRandoms.subBranchRand < 0.1 && step > 3 && step < _j280 - 3) {
const _j287 = floor(stepRandoms.subBranchLengthRand);
const subBranchAngle = _j283 + stepRandoms.subBranchAngle;
let _j288 = _j281;
let _j289 = _j282;
for (let _j290 = 0; _j290 < _j287; _j290++) {
const _j291 = noise(step * noiseScale + _j290 * 0.5, seed * 0.01 + 200);
const _j292 = (_j291 - 0.5) * PI * 0.5;
const _j293 = subBranchAngle + _j292;
_j288 += cos(_j293) * stepSize * 0.6;
_j289 += sin(_j293) * stepSize * 0.6;
pathPoints.push({
x: _j288,
y: _j289
});
}
}
}
const _j294 = [];
const _j295 = [];
for (let i = 0; i < pathPoints.length; i++) {
const point = pathPoints[i];
let _j296;
if (i === 0) {
const _j220 = pathPoints[i + 1];
_j296 = atan2(_j220.y - point.y, _j220.x - point.x) + HALF_PI;
} else if (i === pathPoints.length - 1) {
const _j265 = pathPoints[i - 1];
_j296 = atan2(point.y - _j265.y, point.x - _j265.x) + HALF_PI;
} else {
const _j265 = pathPoints[i - 1];
const _j220 = pathPoints[i + 1];
const _j297 = atan2(point.y - _j265.y, point.x - _j265.x);
const _j298 = atan2(_j220.y - point.y, _j220.x - point.x);
_j296 = ((_j297 + _j298) / 2) + HALF_PI;
}
const _j299 = 0.5 + 0.5 * sin(i / pathPoints.length * PI);
const _j300 = _j278.thicknessRandoms[Math.min(i, _j278.thicknessRandoms.length - 1)];
const _j301 = thickness * _j299 * _j300;
_j294.push({
x: point.x + cos(_j296) * _j301 / 2,
y: point.y + sin(_j296) * _j301 / 2
});
_j295.push({
x: point.x - cos(_j296) * _j301 / 2,
y: point.y - sin(_j296) * _j301 / 2
});
}
for (let v of _j294) {
_j247.push(v);
}
for (let i = _j295.length - 1; i >= 0; i--) {
_j247.push(_j295[i]);
}
}
return {
type: 'lightning',
vertices: _j247
};
}
function _j17(buffer, shapeData, px, py, r, g, b, alpha) {
buffer.fill(r, g, b, alpha);
buffer.noStroke();
const scale = 1 / _j516;
switch (shapeData.type) {
case 'polygon':
case 'blob':
case 'jagged':
case 'strip':
case 'lightning':
buffer.beginShape();
for (let v of shapeData.vertices) {
buffer.vertex(px + v.x * scale, py + v.y * scale);
}
buffer.endShape(CLOSE);
break;
case 'cluster':
for (let circle of shapeData.circles) {
buffer.ellipse(
px + circle.x * scale,
py + circle.y * scale,
circle.radius * 2 * scale,
circle.radius * 2 * scale
);
}
break;
}
}
function _j18(_j1550 = null, scanBounds = null, shapeType = null, _j1551 = null) {
let _j302 = 0;
if (typeof crandom !== 'undefined' && typeof crandom.getCount === 'function') {
_j302 = crandom.getCount();
}
const w = _j1550 ? _j1550.width : width;
const h = _j1550 ? _j1550.height : height;
const d = _j1550 ? _j1550.pixelDensity() : pixelDensity();
const _j303 = 20;
const _j304 = 700;
const _j305 = 80;
let _j306 = canvasBackgroundColor[0];
let _j307 = canvasBackgroundColor[1];
let _j308 = canvasBackgroundColor[2];
let pixels = null;
let targetPoints = [];
const _j309 = _j1551 && _j1551.length > 0;
if (_j309) {
for (let i = 0; i < 10; i++) {
crandom.random(0, 1);
}
targetPoints = _j1551.map(p => ({
x: p.x,
y: p.y,
brightness: p.brightness || 0
}));
} else {
const _j310 = _j1550 || window;
_j310.loadPixels();
pixels = _j1550 ? _j1550.pixels : window.pixels;
let _j311 = [];
const step = 4;
let _j312 = _j303;
let _j313 = w - _j303;
let _j314 = _j303;
let _j315 = h - _j303;
for (let y = _j314; y < _j315; y += step) {
for (let x = _j312; x < _j313; x += step) {
let _j316 = 4 * ((y * d) * (w * d) + (x * d));
let r = pixels[_j316];
let g = pixels[_j316 + 1];
let b = pixels[_j316 + 2];
let a = pixels[_j316 + 3];
let brightness = r + g + b;
let _j317 = Math.abs(r - _j306) + Math.abs(g - _j307) + Math.abs(b - _j308);
if (a > 100 && brightness < _j304 && _j317 > _j305) {
if (scanBounds && scanBounds.minX !== undefined) {
if (x >= scanBounds.minX && x <= scanBounds.maxX &&
y >= scanBounds.minY && y <= scanBounds.maxY) {
_j311.push({
x: x,
y: y,
brightness: brightness
});
}
} else {
_j311.push({
x: x,
y: y,
brightness: brightness
});
}
}
}
}
if (_j311.length === 0) {
console.log('⚠️ 未找到任何筆刷繪製區域（沒有與背景色有明顯差異的深色點）');
return;
}
_j311.sort((a, b) => a.brightness - b.brightness);
if (_j311.length < 10) {
console.log(`⚠️ 符合條件的點不足 10 個（只有 ${_j311.length} 個），無法生成蟲咬效果`);
return;
}
let _j318 = [];
for (let i = 0; i < _j311.length; i++) {
_j318.push(i);
}
const _j319 = Math.floor(_j311.length * 0.5);
const _j320 = _j318.slice(0, Math.max(_j319, 10));
for (let i = 0; i < 10 && _j320.length > 0; i++) {
const _j321 = [];
let _j322 = 0;
for (let j = 0; j < _j320.length; j++) {
const _j323 = Math.pow(1 - (j / _j320.length), 2);
_j321.push(_j323);
_j322 += _j323;
}
let _j324 = crandom.random(0, _j322);
let _j325 = 0;
let _j326 = 0;
for (let j = 0; j < _j321.length; j++) {
_j326 += _j321[j];
if (_j324 <= _j326) {
_j325 = j;
break;
}
}
const _j327 = _j320.splice(_j325, 1)[0];
targetPoints.push(_j311[_j327]);
}
if (typeof _j638 !== 'undefined' && _j638 && typeof window !== 'undefined' && window.currentScanEvent) {
window.currentScanEvent.targetPoints = targetPoints.map(p => ({
x: p.x,
y: p.y,
brightness: p.brightness
}));
}
}
let _j328 = [];
const _j329 = 30;
const _j330 = 4;
let _j331 = 0;
const _j332 = 30;
for (let target of targetPoints) {
let numBites = int(crandom.random(2, 5));
let _j333 = [];
const _j244 = [];
const _j334 = [];
for (let _j335 = 0; _j335 < numBites; _j335++) {
const _j336 = [];
for (let _j337 = 0; _j337 < _j332; _j337++) {
_j336.push({
r: crandom.random(0, 1),
angle: crandom.random(0, TWO_PI),
angleOffset: crandom.random(-0.25, 0.25)
});
}
_j244.push(_j336);
_j334.push({
colorRand1: crandom.random(0, 1),
colorRand2: crandom.random(0, 1),
colorRand3: crandom.random(0, 1),
sizeRand1: crandom.random(0, 1),
sizeRand2: crandom.random(0, 1),
sizeRand3: crandom.random(0, 1),
shapeSeedRand: crandom.random(0, 10000)
});
}
for (let i = 0; i < numBites; i++) {
let _j338 = 0;
let _j339 = false;
let _j340, _j341, distance;
const _j336 = _j244[i];
const _j342 = _j334[i];
if (_j309) {
const _j246 = _j336[0];
let r = sqrt(_j246.r) * _j329;
let angle = _j246.angle + _j246.angleOffset;
distance = r;
let offsetX = Math.cos(angle) * distance * 0;
let offsetY = Math.sin(angle) * distance * 0;
_j340 = Math.floor(target.x + offsetX);
_j341 = Math.floor(target.y + offsetY);
_j340 = constrain(_j340, _j303, w - _j303);
_j341 = constrain(_j341, _j303, h - _j303);
_j339 = true;
for (let _j343 of _j333) {
let dist = Math.sqrt(
Math.pow(_j340 - _j343.x, 2) +
Math.pow(_j341 - _j343.y, 2)
);
if (dist < _j330) {
_j339 = false;
break;
}
}
} else {
while (!_j339 && _j338 < _j332) {
const _j246 = _j336[_j338];
let r = sqrt(_j246.r) * _j329;
let angle = _j246.angle;
angle += _j246.angleOffset;
distance = r;
let offsetX = Math.cos(angle) * distance * 0;
let offsetY = Math.sin(angle) * distance * 0;
_j340 = Math.floor(target.x + offsetX);
_j341 = Math.floor(target.y + offsetY);
_j340 = constrain(_j340, _j303, w - _j303);
_j341 = constrain(_j341, _j303, h - _j303);
let _j327 = 4 * ((_j341 * d) * (w * d) + (_j340 * d));
let _j344 = pixels[_j327];
let _j345 = pixels[_j327 + 1];
let _j346 = pixels[_j327 + 2];
let _j347 = pixels[_j327 + 3];
let _j348 = _j344 + _j345 + _j346;
let _j349 = Math.abs(_j344 - _j306) + Math.abs(_j345 - _j307) + Math.abs(_j346 - _j308);
if (_j347 <= 100 || _j348 >= _j304 || _j349 <= _j305) {
_j339 = false;
_j338++;
if (_j338 >= _j332) {
_j331++;
}
continue;
}
_j339 = true;
for (let _j343 of _j333) {
let dist = Math.sqrt(
Math.pow(_j340 - _j343.x, 2) +
Math.pow(_j341 - _j343.y, 2)
);
if (dist < _j330) {
_j339 = false;
break;
}
}
_j338++;
}
}
let _j350 = (typeof window.bugsSize !== 'undefined') ? window.bugsSize : 10.0;
if (shapeType === 2) {
_j350 *= 1.3;
}
let _j351 = floor(target.x * 1000 + target.y * 333 + _j342.shapeSeedRand);
let _j352 = 0;
let _j353 = 0;
if (typeof crandom !== 'undefined' && typeof crandom.getCount === 'function') {
_j352 = crandom.getCount();
}
let shapeData = _j11(target.x, target.y, _j350, _j351, shapeType);
if (typeof crandom !== 'undefined' && typeof crandom.getCount === 'function') {
_j353 = crandom.getCount();
if (!_j342.shapeRandomCount) {
_j342.shapeRandomCount = _j353 - _j352;
}
}
if (_j339) {
let r, g, b;
let _j354 = (typeof window.metallicTint !== 'undefined') ? window.metallicTint : [0.88, 0.72, 0.52];
if (_j354[0] < 0.2 && _j354[1] < 0.15 && _j354[2] < 0.1) {
r = Math.floor(38 + _j342.colorRand1 * (51 - 38));
g = Math.floor(31 + _j342.colorRand2 * (38 - 31));
b = Math.floor(20 + _j342.colorRand3 * (26 - 20));
} else {
r = 230 + _j342.colorRand1 * (255 - 230);
g = 160 + _j342.colorRand2 * (220 - 160);
b = 0;
}
let point = {
x: _j340,
y: _j341,
brightness: target.brightness,
r: r,
g: g,
b: b,
size: _j350,
shapeData: shapeData
};
_j333.push(point);
_j328.push(point);
}
}
}
_j242 = _j242.concat(_j328);
let _j355 = 0;
if (typeof boidSpawners !== 'undefined' && doBoids) {
for (let point of _j328) {
if (crandom.random(0, 1) > 0.2) {
continue;
}
_j355++;
let _j356 = point.size || 2.5;
let _j357 = map(_j356, 1.5, 6, 0.5, 1.5);
boidSpawners.push({
x: point.x,
y: point.y,
r: point.r,
g: point.g,
b: point.b,
spawnRate: crandom.random(0.02, 0.05),
maxBoids: floor(crandom.random(1, 3)),
spawnedCount: 0,
isActive: true,
movementRadius: crandom.random(60, 200),
boidSizeMultiplier: _j357
});
}
let _j358 = boidSpawners.slice(-_j355);
if (_j355 > 0) {
let sizeMultipliers = _j358.map(s => s.boidSizeMultiplier);
let _j359 = Math.min(...sizeMultipliers);
let _j360 = Math.max(...sizeMultipliers);
let _j361 = (_j355 / _j328.length * 100).toFixed(1);
console.log(`🦋 創建了 ${_j355} 個 Boid Spawners (虫咬點的 ${_j361}%，節省效能)`);
console.log(`📏 Boid 大小倍数範圍: ${_j359.toFixed(2)} ~ ${_j360.toFixed(2)} (基於虫咬洞大小)`);
} else {
console.log(`🦋 沒有創建 Boid Spawners`);
}
}
if (_j328.length > 0) {
let _j362 = Infinity;
let _j363 = 0;
for (let point of _j328) {
let brightness = point.r + point.g + point.b;
_j362 = Math.min(_j362, brightness);
_j363 = Math.max(_j363, brightness);
}
if (_j331 > 0) {
console.log(`⚠️ 跳過了 ${_j331} 個不在筆墨區域的點`);
}
}
const _j364 = _j328.length;
if (_j364 > 0) {
_j112('system', '🐛 虫咬点生成完成', {
'虫咬点总数': _j364,
'Boids功能': '已禁用'
});
}
window.bugsDataTextureCache = null;
window.bugsMaskTextureCache = null;
if (typeof crandom !== 'undefined' && typeof crandom.getCount === 'function') {
const _j365 = crandom.getCount();
const _j366 = _j365 - _j302;
if (typeof _j646 !== 'undefined' && _j646 && typeof window !== 'undefined') {
const currentScanEvent = window.currentScanEvent;
if (currentScanEvent && currentScanEvent.recordedRandomCount !== undefined && currentScanEvent.recordedRandomCount !== null) {
const _j367 = currentScanEvent.recordedRandomCount;
const _j209 = _j366 - _j367;
const percent = _j367 > 0 ? ((_j209 / _j367) * 100).toFixed(2) + '%' : 'N/A';
const icon = Math.abs(_j209) < 50 ? '✅' : Math.abs(_j209) < 200 ? '⚠️' : '❌';
const action = currentScanEvent.action || 'scan';
const _j368 = currentScanEvent.shapeType !== null && currentScanEvent.shapeType !== undefined ?
`ShapeType:${currentScanEvent.shapeType}` : 'ShapeType:random';
const _j369 = typeof _j364 === 'number' ? ` | Points:${_j364}` : '';
console.log(`${icon} Scan [${action}] ${_j368} | 差異: ${_j209 > 0 ? '+' : ''}${_j209} (${percent})${_j369}`);
}
} else if (typeof _j638 !== 'undefined' && _j638) {
if (typeof window !== 'undefined' && window.currentScanEvent) {
window.currentScanEvent.recordedRandomCount = _j366;
}
}
}
}
function _j19(_j1552 = 10, shapeType = null) {
const _j303 = 20;
const w = width;
const h = height;
let targetPoints = [];
for (let i = 0; i < _j1552; i++) {
let x = crandom.random(_j303, w - _j303);
let y = crandom.random(_j303, h - _j303);
targetPoints.push({
x: x,
y: y,
brightness: 0
});
}
let _j328 = [];
const _j329 = 30;
const _j330 = 4;
for (let target of targetPoints) {
let numBites = int(crandom.random(2, 5));
let _j333 = [];
for (let i = 0; i < numBites; i++) {
let _j338 = 0;
let _j339 = false;
let _j340, _j341, distance;
while (!_j339 && _j338 < 30) {
let r = sqrt(crandom.random(0, 1)) * _j329;
let angle = crandom.random(0, TWO_PI);
angle += crandom.random(-0.25, 0.25);
distance = r;
let offsetX = Math.cos(angle) * distance;
let offsetY = Math.sin(angle) * distance;
_j340 = Math.floor(target.x + offsetX);
_j341 = Math.floor(target.y + offsetY);
_j340 = constrain(_j340, _j303, w - _j303);
_j341 = constrain(_j341, _j303, h - _j303);
_j339 = true;
for (let _j343 of _j333) {
let dist = Math.sqrt(
Math.pow(_j340 - _j343.x, 2) +
Math.pow(_j341 - _j343.y, 2)
);
if (dist < _j330) {
_j339 = false;
break;
}
}
_j338++;
}
if (_j339) {
let r, g, b;
let _j354 = (typeof window.metallicTint !== 'undefined') ? window.metallicTint : [0.88, 0.72, 0.52];
if (_j354[0] < 0.2 && _j354[1] < 0.15 && _j354[2] < 0.1) {
r = Math.floor(crandom.random(38, 51));
g = Math.floor(crandom.random(31, 38));
b = Math.floor(crandom.random(20, 26));
} else {
r = crandom.random(230, 255);
g = crandom.random(160, 220);
b = 0;
}
let size = (typeof window.bugsSize !== 'undefined') ? window.bugsSize : 10.0;
size = random(0, 1) > 0.05 ? size * random(0.8, 1.2) : size * random(1, 3);
let _j351 = floor(_j340 * 1000 + _j341 * 333 + crandom.random(0, 10000));
let shapeData = _j11(_j340, _j341, size, _j351, shapeType);
let point = {
x: _j340,
y: _j341,
brightness: 0,
r: r,
g: g,
b: b,
size: size,
shapeData: shapeData
};
_j333.push(point);
_j328.push(point);
}
}
}
_j242 = _j242.concat(_j328);
let _j355 = 0;
if (typeof boidSpawners !== 'undefined' && doBoids) {
for (let point of _j328) {
if (crandom.random(0, 1) > 0.2) {
continue;
}
_j355++;
let _j356 = point.size || 2.5;
let _j357 = map(_j356, 1.5, 6, 0.5, 1.5);
boidSpawners.push({
x: point.x,
y: point.y,
r: point.r,
g: point.g,
b: point.b,
spawnRate: crandom.random(0.02, 0.05),
maxBoids: floor(crandom.random(1, 3)),
spawnedCount: 0,
isActive: true,
movementRadius: crandom.random(60, 200),
boidSizeMultiplier: _j357
});
}
}
if (_j328.length > 0) {
_j112('system', '🎲 随机虫咬点生成完成', {
'虫咬点总数': _j328.length,
'Boids功能': '已禁用'
});
}
window.bugsDataTextureCache = null;
window.bugsMaskTextureCache = null;
}
function _j20(_j1553 = false) {
if (typeof window.bugsDataTexture === 'undefined' || !window.bugsDataTexture) {
window.bugsDataTexture = createGraphics(width, height, P2D);
window.bugsDataTexture.pixelDensity(_j516);
}
if (typeof window.bugsMaskTexture === 'undefined' || !window.bugsMaskTexture) {
window.bugsMaskTexture = createGraphics(width, height, P2D);
window.bugsMaskTexture.pixelDensity(_j516);
}
const _j370 = _j1553 ||
!window.bugsDataTextureCache ||
window.bugsDataTextureCache.pointCount !== _j242.length;
if (!_j370) {
return {
dataTexture: window.bugsDataTexture,
maskTexture: window.bugsMaskTexture
};
}
window.bugsDataTexture.clear();
window.bugsDataTexture.noStroke();
window.bugsMaskTexture.clear();
window.bugsMaskTexture.noStroke();
for (let point of _j242) {
const px = point.x;
const py = point.y;
const _j371 = (point.size || 5) / _j516;
const _j372 = point.x / width;
const _j373 = point.y / height;
const size = (point.size || 5) / width;
const r = point.r || 255;
const g = point.g || 0;
const b = point.b || 0;
if (point.shapeData) {
_j17(window.bugsDataTexture, point.shapeData, px, py,
_j372 * 255, _j373 * 255, size * 255, 255);
_j17(window.bugsMaskTexture, point.shapeData, px, py, r, g, b, 255);
} else {
window.bugsDataTexture.fill(_j372 * 255, _j373 * 255, size * 255, 255);
window.bugsDataTexture.ellipse(px, py, _j371, _j371);
window.bugsMaskTexture.fill(r, g, b, 255);
window.bugsMaskTexture.ellipse(px, py, _j371, _j371);
}
}
const _j374 = {
pointCount: _j242.length,
timestamp: millis()
};
window.bugsDataTextureCache = _j374;
window.bugsMaskTextureCache = _j374;
return {
dataTexture: window.bugsDataTexture,
maskTexture: window.bugsMaskTexture
};
}
function _j21(_j310, _j1550) {
if (_j242.length === 0) {
return;
}
if (typeof window.metallicProgram === 'undefined' || !window.metallicProgram) {
console.warn('⚠️ Metallic shader 未加載');
return;
}
const _j375 = _j20();
let _j376 = _j375.dataTexture;
let _j377 = _j375.maskTexture;
_j310.begin();
clear();
shader(window.metallicProgram);
window.metallicProgram.setUniform('tex0', _j1550);
window.metallicProgram.setUniform('bugsMask', _j377);
window.metallicProgram.setUniform('bugsData', _j376);
window.metallicProgram.setUniform('time', millis());
window.metallicProgram.setUniform('resolution', [width * _j516, height * _j516]);
let strength = (typeof window.metallicStrength !== 'undefined') ? window.metallicStrength : 0.85;
let _j378 = (typeof window.metallicFlowSpeed !== 'undefined') ? window.metallicFlowSpeed : 1.0;
let _j379 = (typeof window.metallicSpecular !== 'undefined') ? window.metallicSpecular : 12.0;
let _j380 = (typeof window.metallicFresnel !== 'undefined') ? window.metallicFresnel : 0.5;
let _j381 = (typeof window.metallicLightX !== 'undefined') ? window.metallicLightX : 0.5;
let _j382 = (typeof window.metallicLightY !== 'undefined') ? window.metallicLightY : 0.3;
let tint = (typeof window.metallicTint !== 'undefined') ? window.metallicTint : [0.88, 0.72, 0.52];
window.metallicProgram.setUniform('metallicStrength', strength);
window.metallicProgram.setUniform('flowSpeed', _j378);
window.metallicProgram.setUniform('lightPos', [_j381, _j382]);
window.metallicProgram.setUniform('specularPower', _j379);
window.metallicProgram.setUniform('fresnelStrength', _j380);
window.metallicProgram.setUniform('metalTint', tint);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
_j310.end();
}
let _j383 = null;
let __lastGridParams = null;
function _j22(x1, y1, x2, y2, _j1554, _j1555) {
const d = dist(x1, y1, x2, y2);
if (d < 1) return;
const dx = (x2 - x1) / d, dy = (y2 - y1) / d;
let pos = 0, draw = true;
while (pos < d) {
const _j384 = draw ? _j1554 : _j1555;
const end = Math.min(pos + _j384, d);
if (draw) line(x1 + dx * pos, y1 + dy * pos, x1 + dx * end, y1 + dy * end);
pos = end;
draw = !draw;
}
}
function gridCommitPrev() {
if (__lastGridParams) {
_j383 = {
...__lastGridParams
};
}
}
window.gridCommitPrev = gridCommitPrev;
function _j23(cx, cy, _j510, _j511) {
push();
noFill();
stroke(0, 0, 0, 80);
strokeWeight(1);
const effCell = constrain(_j510 || 20, 2, 400) * 0.7;
let minX = Math.min(startX, cx);
let maxX = Math.max(startX, cx);
let minY = Math.min(startY, cy);
let maxY = Math.max(startY, cy);
if (typeof _j591 !== 'undefined' && _j591 !== null) {
if (_j591.minX < minX) minX = _j591.minX;
if (_j591.maxX > maxX) maxX = _j591.maxX;
if (_j591.minY < minY) minY = _j591.minY;
if (_j591.maxY > maxY) maxY = _j591.maxY;
} else if (Array.isArray(pathPoints) && pathPoints.length > 0) {
for (let i = 0; i < pathPoints.length; i++) {
const px = pathPoints[i].x;
const py = pathPoints[i].y;
if (px < minX) minX = px;
if (px > maxX) maxX = px;
if (py < minY) minY = py;
if (py > maxY) maxY = py;
}
}
const _j385 = effCell * 0.3;
const _j386 = (maxX - minX) + _j385 * 2;
const _j387 = (maxY - minY) + _j385 * 2;
const _j388 = (minX + maxX) * 0.5;
const _j389 = (minY + maxY) * 0.5;
let left = Math.max(0, Math.floor((minX - _j385) / effCell) * effCell);
let top = Math.max(0, Math.floor((minY - _j385) / effCell) * effCell);
const _j390 = Math.min(width, Math.ceil((maxX + _j385) / effCell) * effCell);
const _j391 = Math.min(height, Math.ceil((maxY + _j385) / effCell) * effCell);
let gridWidth = Math.max(effCell * 2, _j390 - left);
let gridHeight = Math.max(effCell * 2, _j391 - top);
const cols = Math.min(70, Math.max(1, Math.round(gridWidth / effCell)));
const rows = Math.min(70, Math.max(1, Math.round(gridHeight / effCell)));
left = constrain(left, 0, Math.max(0, width - gridWidth));
top = constrain(top, 0, Math.max(0, height - gridHeight));
const right = left + gridWidth;
const bottom = top + gridHeight;
if (_j383 && typeof _j646 !== 'undefined' && _j646) {
const pg = _j383;
strokeWeight(1);
stroke(0, 0, 0, 60);
rectMode(CORNER);
rect(pg.left, pg.top, pg.right - pg.left, pg.bottom - pg.top);
strokeWeight(0.5);
stroke(0, 0, 0, 35);
for (let i = 1; i < pg.cols; i++) {
const x = pg.left + i * pg.effCell;
line(x, pg.top, x, pg.bottom);
}
for (let j = 1; j < pg.rows; j++) {
const y = pg.top + j * pg.effCell;
line(pg.left, y, pg.right, y);
}
}
strokeWeight(1);
if (_j511) {
stroke(255, 50, 50, 200);
} else {
stroke(0, 0, 150, 120);
}
rectMode(CORNER);
rect(left, top, gridWidth, gridHeight);
if (_j511) {
const _j392 = 12;
const _j393 = left + 8;
const _j394 = top + 8;
strokeWeight(2);
stroke(255, 50, 50, 255);
line(_j393 - _j392 / 2, _j394, _j393 + _j392 / 2, _j394);
line(_j393, _j394 - _j392 / 2, _j393, _j394 + _j392 / 2);
strokeWeight(1);
}
strokeWeight(0.5);
if (_j511) {
stroke(255, 50, 50, 80);
} else {
stroke(0, 0, 150, 50);
}
for (let i = 1; i < cols; i++) {
const x = left + i * effCell;
line(x, top, x, bottom);
}
for (let j = 1; j < rows; j++) {
const y = top + j * effCell;
line(left, y, right, y);
}
stroke(0, 0, 0, 180);
strokeWeight(1.2);
if (font) textFont(font);
textSize(6);
fill(0);
noStroke();
const _j395 = typeof maxUpdates === 'number' ? maxUpdates : 0;
const _j396 = typeof _j586 === 'number' ? _j586 : 0;
const _j397 = typeof brushDir === 'number' ? brushDir : 0;
const _j398 = ['原', '1X翻', '1Y翻', '1XY翻'];
const _j399 = _j398[_j397] || '?';
const countdownText = `Max: ${_j395} | Count: ${_j396} | Dir: ${_j397}(${_j399})`;
textAlign(LEFT, TOP);
text(countdownText, left, top - 12);
const _j400 = typeof _j587 === 'number' ? _j587 : 0;
const _j401 = typeof brushMode === 'number' ? brushMode : 0;
const _j402 = (typeof _j547 === 'number' && _j547 > 0) ? _j547 : (typeof _j563 === 'number' ? _j563 : effCell);
const _j403 = (typeof phasorVel === 'number') ? phasorVel : '';
const _j404 = `C: ${_j400} | B: ${_j401} | S: ${_j402.toFixed(1)} | P: ${_j403}`;
const _j405 = left;
const _j406 = Math.min(height - 18, bottom + 6);
textAlign(LEFT, TOP);
text(_j404, _j405, _j406);
_j25();
pop();
window.gridWidth = gridWidth;
window.gridHeight = gridHeight;
__lastGridParams = {
left: left,
top: top,
right: right,
bottom: bottom,
effCell: effCell,
cols: cols,
rows: rows,
gridWidth: gridWidth,
gridHeight: gridHeight
};
window.__lastGridParams = __lastGridParams;
}
function _j24(buffer) {
const _j407 = typeof buffer.begin === 'function';
if (_j407) buffer.begin();
const g = _j407 ? window : buffer;
g.push();
g.translate(-hw, -hh);
if (pathPoints.length > 1) {
const _j408 = 5;
const _j409 = 5;
g.stroke(0, 0, 0, 255);
g.strokeWeight(1);
_j920 = true;
_j895 = 0;
for (let i = 0; i < pathPoints.length - 1; i++) {
let x1 = pathPoints[i].x;
let y1 = pathPoints[i].y;
let x2 = pathPoints[i + 1].x;
let y2 = pathPoints[i + 1].y;
let _j410 = dist(x1, y1, x2, y2);
let dx = (x2 - x1) / _j410;
let dy = (y2 - y1) / _j410;
let _j411 = 0;
while (_j411 < _j410) {
let _j412 = _j920 ? _j408 : _j409;
let _j413 = min(_j412 - _j895, _j410 - _j411);
if (_j920) {
let startX = x1 + dx * _j411;
let startY = y1 + dy * _j411;
let _j414 = x1 + dx * (_j411 + _j413);
let _j415 = y1 + dy * (_j411 + _j413);
g.line(startX, startY, _j414, _j415);
}
_j411 += _j413;
_j895 += _j413;
if (_j895 >= (_j920 ? _j408 : _j409)) {
_j920 = !_j920;
_j895 = 0;
}
}
}
}
g.noFill();
g.stroke(0, 0, 0, 255);
g.strokeWeight(1);
g.ellipse(startX, startY, 10, 10);
if (pathPoints.length > 0) {
let _j416 = pathPoints[pathPoints.length - 1];
g.stroke(0, 0, 0, 255);
g.strokeWeight(1);
g.ellipse(_j416.x, _j416.y, 10, 10);
}
g.pop();
if (_j407) buffer.end();
}
function _j25() {
const _j417 = 10;
if (typeof _j571 !== 'undefined' && _j571 && typeof _j575 !== 'undefined' && _j575) {
noFill();
stroke(0, 180, 0, 180);
strokeWeight(1.5);
if (_j575.action === 'rect') {
const _j418 = _j575.x1 + _j417, _j419 = _j575.y1 + _j417;
const _j420 = _j575.x2 + _j417, _j421 = _j575.y2 + _j417;
_j22(_j418, _j419, _j420, _j419, 6, 4);
_j22(_j420, _j419, _j420, _j421, 6, 4);
_j22(_j420, _j421, _j418, _j421, 6, 4);
_j22(_j418, _j421, _j418, _j419, 6, 4);
} else if (_j575.action === 'polygon' && _j575.points && _j575.points.length >= 3) {
const _j422 = _j575.points;
for (let i = 0; i < _j422.length; i++) {
const a = _j422[i], b = _j422[(i + 1) % _j422.length];
_j22(a.x + _j417, a.y + _j417, b.x + _j417, b.y + _j417, 6, 4);
}
}
fill(0, 180, 0, 200);
noStroke();
if (typeof font !== 'undefined' && font) textFont(font);
textSize(7);
textAlign(LEFT, TOP);
const _j423 = (_j575.action === 'rect' ? _j575.x1 : (_j575.points ? _j575.points[0].x : 0)) + _j417;
const _j424 = (_j575.action === 'rect' ? _j575.y1 - 12 : (_j575.points ? _j575.points[0].y - 12 : 0)) + _j417;
text('MASK', _j423, _j424);
}
if (typeof _j570 !== 'undefined' && _j570 && typeof _j572 !== 'undefined' && _j572 === 'rect' &&
typeof _j573 !== 'undefined' && _j573 && _j573.x1 !== undefined && mouseIsPressed) {
noFill();
stroke(0, 200, 0, 120);
strokeWeight(1);
const _j425 = Math.min(_j573.x1, mouseX - 10) + _j417;
const _j426 = Math.min(_j573.y1, mouseY - 10) + _j417;
const _j427 = Math.max(_j573.x1, mouseX - 10) + _j417;
const _j428 = Math.max(_j573.y1, mouseY - 10) + _j417;
_j22(_j425, _j426, _j427, _j426, 4, 3);
_j22(_j427, _j426, _j427, _j428, 4, 3);
_j22(_j427, _j428, _j425, _j428, 4, 3);
_j22(_j425, _j428, _j425, _j426, 4, 3);
}
if (typeof _j570 !== 'undefined' && _j570 && typeof _j572 !== 'undefined' && _j572 === 'polygon' &&
typeof _j574 !== 'undefined' && _j574.length > 0) {
noFill();
stroke(0, 200, 0, 120);
strokeWeight(1);
for (let i = 0; i < _j574.length - 1; i++) {
const a = _j574[i], b = _j574[i + 1];
_j22(a.x + _j417, a.y + _j417, b.x + _j417, b.y + _j417, 4, 3);
}
noStroke();
fill(0, 200, 0, 150);
for (let p of _j574) {
ellipse(p.x + _j417, p.y + _j417, 6, 6);
}
}
}
function _j26() {
if ((!_j646 || isWaitingToLoop) && _j660 !== null && doMoving) {
const _j429 = easycamInitialCenter || [0, 0, 0];
const _j430 = PI / 3;
const _j431 = height / (2 * tan(_j430 / 2));
const _j432 = easycamInitialDistance > 0 ? easycamInitialDistance : _j431;
const _j433 = _j660.getCenter();
const _j434 = _j660.getDistance();
const _j435 = 0.1;
const _j436 = 1.0;
const centerDiff = Math.sqrt(
Math.pow(_j433[0] - _j429[0], 2) +
Math.pow(_j433[1] - _j429[1], 2) +
Math.pow(_j433[2] - _j429[2], 2)
);
const distanceDiff = Math.abs(_j434 - _j432);
if (!_j673 && (centerDiff > _j435 || distanceDiff > _j436)) {
_j673 = true;
_j674 = millis();
_j671 = [_j433[0], _j433[1], _j433[2]];
_j675 = _j434;
_j672 = _j429;
_j676 = _j432;
}
if (_j673) {
const _j437 = millis() - _j674;
const _j438 = Math.min(_j437 / _j677, 1.0);
const _j439 = [
lerp(_j671[0], _j672[0], _j438),
lerp(_j671[1], _j672[1], _j438),
lerp(_j671[2], _j672[2], _j438)
];
const _j440 = lerp(_j675, _j676, _j438);
_j660.setCenter(_j439, 0);
_j660.setDistance(_j440, 0);
if (_j438 >= 1.0) {
const _j441 = _j660.getCenter();
const _j442 = _j660.getDistance();
const _j443 = Math.sqrt(
Math.pow(_j441[0] - _j429[0], 2) +
Math.pow(_j441[1] - _j429[1], 2) +
Math.pow(_j441[2] - _j429[2], 2)
);
const _j444 = Math.abs(_j442 - _j432);
if (_j443 > _j435 || _j444 > _j436) {
_j660.setCenter(_j429, 0);
_j660.setDistance(_j432, 0);
}
_j673 = false;
}
}
}
}
function updateEasyCamAutoTracking() {
if (_j646 && !isWaitingToLoop && doMoving && _j661 && _j660 !== null && _j662 && !_j673) {
const _j445 = _j650;
const _j446 = _j651;
const _j447 = _j445 - hw;
const _j448 = -(_j446 - hh);
const _j433 = _j660.getCenter();
const _j281 = _j433[0];
const _j282 = _j433[1];
const _j434 = _j660.getDistance();
const _j430 = PI / 3;
const _j449 = height / (2 * tan(_j430 / 2));
const _j450 = 1.1;
let _j451 = 1.4;
const _j330 = _j449 / _j451;
const _j452 = _j449 / _j450;
const _j453 = _j449 / _j434;
const _j454 = 0.01;
if (_j668) {
const _j455 = _j451;
const _j456 = _j449 / _j455;
const distanceDiff = _j456 - _j434;
const _j457 = _j664;
const _j458 = _j434 + distanceDiff * _j457;
const _j459 = constrain(_j458, _j330, _j452);
_j660.setDistance(_j459, 0);
} else {
const _j456 = _j449 / _j450;
const distanceDiff = _j456 - _j434;
const _j457 = _j664;
const _j458 = _j434 + distanceDiff * _j457;
const _j459 = constrain(_j458, _j330, _j452);
_j660.setDistance(_j459, 0);
}
const _j460 = _j660.getDistance();
const _j461 = _j449 / _j460;
let _j462 = 0;
let _j463 = 0;
if (_j461 > _j450) {
_j462 = (_j461 - _j450) * (width / 2);
_j463 = (_j461 - _j450) * (height / 2);
}
let offsetX = _j447 - _j281;
let offsetY = _j448 - _j282;
if (_j462 > 0 || _j463 > 0) {
const _j464 = constrain(_j447, -_j462, _j462);
const _j465 = constrain(_j448, -_j463, _j463);
offsetX = _j464 - _j281;
offsetY = _j465 - _j282;
} else {
offsetX = -_j281;
offsetY = -_j282;
}
const _j466 = _j663;
const _j340 = _j281 + offsetX * _j466;
const _j341 = _j282 + offsetY * _j466;
let _j467 = _j340;
let _j468 = _j341;
if (_j462 > 0 || _j463 > 0) {
_j467 = constrain(_j340, -_j462, _j462);
_j468 = constrain(_j341, -_j463, _j463);
} else {
_j467 = 0;
_j468 = 0;
}
_j660.setCenter([_j467, _j468, 0], 0);
}
}
function _j27() {
if (typeof Dw === 'undefined' || typeof Dw.EasyCam === 'undefined') {
console.warn('⚠️ EasyCam library not loaded');
_j661 = false;
return;
}
if (_j660 !== null) {
_j661 = true;
return;
}
try {
const _j469 = _renderer;
if (!_j469) {
console.error('❌ WEBGL renderer not found');
_j661 = false;
return;
}
const _j430 = PI / 3;
const _j449 = height / (2 * tan(_j430 / 2));
_j660 = new Dw.EasyCam(_j469, {
distance: _j449,
center: [0, 0, 0],
rotation: [1, 0, 0, 0],
viewport: [0, 0, width, height],
});
_j660.setRotationConstraint(0, 0, 0);
_j660.setRotationScale(0);
_j669 = _j449 / 2.5;
_j670 = _j449 / 1.0;
_j660.setDistanceMin(_j669);
_j660.setDistanceMax(_j670);
document.oncontextmenu = function() {
return false;
};
_j661 = true;
_j112('system', '🎥 EasyCam initialized', {
Status: 'Auto camera tracking ready',
Controls: 'Camera automatically follows grid center during playback'
});
} catch (error) {
console.error('❌ Failed to initialize EasyCam:', error);
_j661 = false;
_j660 = null;
}
}
function applyCameraProjection() {
const _j470 = doMoving && _j661 && _j660 !== null && _j646 && _j662;
if (_j470) {
const _j471 = PI / 3;
const _j472 = 0.1;
const _j473 = 10000;
perspective(_j471, width / height, _j472, _j473);
push();
} else {
const _j474 = PI / 3;
const _j475 = 0.1;
const _j476 = 10000;
perspective(_j474, width / height, _j475, _j476);
}
}
let _j477 = null;
let _j478 = null;
let _j479 = 0,
_j480 = 0,
_j481 = 0;
let _j482 = {
feedback: {},
composite: {},
realtime: {}
};
function _j28(_j1556, _j1557, name, value) {
const _j483 = _j482[_j1557];
if (_j483[name] === value) return;
_j483[name] = value;
_j1556.setUniform(name, value);
}
function _j29() {
if (_j479 !== width || _j480 !== height || _j481 !== _j516) {
_j477 = [0, 0, width * _j516, height * _j516];
_j478 = [1.0 / (width * _j516), 1.0 / (height * _j516)];
_j479 = width;
_j480 = height;
_j481 = _j516;
}
if (_j477 === null) {
_j477 = [0, 0, width * _j516, height * _j516];
_j478 = [1.0 / (width * _j516), 1.0 / (height * _j516)];
}
}
function _j30(buffer, _j1558 = 1.0) {
if (_j607) {
_j583 = true;
return;
}
if (window._fxDebug) window._fxDebug.feedbackFrames++;
pingPongBuffer.begin();
resetShader();
blendMode(BLEND);
imageMode(CENTER);
rectMode(CENTER);
shader(_j519);
const _j484 = brushColorMode === 1 ? 1.0 : 0.0;
_j29();
_j519.setUniform("rect", _j477);
_j519.setUniform("invResolution", _j478);
_j519.setUniform("tex0", buffer);
_j28(_j519, 'feedback', "brushMode", brushMode * 1.0);
_j519.setUniform("forceMap", _j517);
_j28(_j519, 'feedback', "baseBrushSize", baseBrushSize);
_j519.setUniform("force", _j1558);
_j28(_j519, 'feedback', "useSharpen", useSharpen);
_j28(_j519, 'feedback', "effect3Brightness", effect3Brightness);
_j28(_j519, 'feedback', "indiffusionStrength", indiffusionStrength);
_j28(_j519, 'feedback', "brushColorMode", float(brushColorMode));
_j28(_j519, 'feedback', "brushCategory", _j484);
const _j485 = typeof _j589 !== 'undefined' ? _j589 : 0;
const _j486 = (_j587 + _j485) % 40;
const _j487 = _j587 + _j485;
_j519.setUniform("mouseCount", float(_j486));
_j519.setUniform("mouseCountAccumulated", float(_j487));
_j519.setUniform("strokeSeed", float(strokeSeed));
_j519.setUniform("useMask", _j571 ? 1.0 : 0.0);
if (_j571) _j519.setUniform("maskTex", _j569);
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
pingPongBuffer.end();
buffer.begin();
imageMode(CENTER);
blendMode(BLEND);
image(pingPongBuffer, 0, 0, width, height);
buffer.end();
_j583 = true;
}
function _j31() {
if (typeof _j634 === 'undefined' || !_j634) {
return;
}
const _j488 = canvasBackgroundColor;
let _j489 = _j9(40, 20, 15, 0.2);
const _j490 = min(255, _j488[0] * 1.1);
const _j491 = min(255, _j488[1] * 1.1);
const _j492 = min(255, _j488[2] * 1.1);
_j634.begin();
clear();
blendMode(BLEND);
noStroke();
fill(_j490, _j491, _j492);
rect(-width / 2, -height / 2, width, height);
blendMode(MULTIPLY);
image(_j489, -width / 2, -height / 2, width, height);
_j634.end();
_j489.remove();
}
function _j32() {
const _j488 = canvasBackgroundColor;
if (typeof _j635 !== 'undefined' && _j635) {
_j635.begin();
background(_j488[0], _j488[1], _j488[2]);
_j635.end();
}
_j31();
if (typeof _j583 !== 'undefined') {
_j583 = true;
}
}
function updateCompositeBuffer() {
const _j493 = (typeof _j532 !== 'undefined' && _j532) && (typeof _j531 === 'undefined' || _j531 > 0);
const _j494 = _j583 || _j564 || _j565 || _j646 || _j689 || _j493;
if (_j494) {
_j632.begin();
clear();
shader(_j522);
_j29();
_j522.setUniform("rect", _j477);
_j522.setUniform("baseTex", showPaperTexture ? _j634 : _j635);
_j522.setUniform("encodedTex", finalBuffer);
_j522.setUniform("typeMapTex", typeMapBuffer);
_j522.setUniform("oldTex", oldBuffer);
_j28(_j522, 'composite', "brushColorMode", float(brushColorMode));
_j28(_j522, 'composite', "whiteMaxOpacity", _j533);
_j28(_j522, 'composite', "hueShift", _j534);
_j28(_j522, 'composite', "satShift", _j535);
_j28(_j522, 'composite', "briShift", _j536);
_j28(_j522, 'composite', "brushCategory", brushColorMode === 1 ? 1.0 : 0.0);
_j28(_j522, 'composite', "useSharpen", useSharpen);
_j522.setUniform("metalLight", (typeof _j529 !== 'undefined' && _j529) ? _j529 : [-0.5, 0.6, 0.62]);
_j522.setUniform("metalPx", _j516 * 1.0);
_j522.setUniform("metalTime", (typeof _j531 !== 'undefined' ? _j531 : 1.0) * millis() / 1000);
_j522.setUniform("metalInkEnv", (typeof _j530 !== 'undefined') ? _j530 : 1.0);
_j522.setUniform("metalShadow", (typeof _j528 !== 'undefined' && _j528) ? _j528 : [0.1, 0.1]);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
_j632.end();
if (_j564 || _j565) {
_j636.begin();
clear();
imageMode(CENTER);
image(_j632, 0, 0, width, height);
_j636.end();
_j632.begin();
shader(_j520);
const _j495 = brushColorMode === 1 ? 1.0 : 0.0;
_j29();
_j520.setUniform("rect", _j477);
_j520.setUniform("baseTex", _j636);
_j520.setUniform("addTex", newBufferBlack);
_j520.setUniform("encodedTex", finalBuffer);
_j28(_j520, 'realtime', "brushColorMode", float(brushColorMode));
_j28(_j520, 'realtime', "whiteMaxOpacity", _j533);
_j28(_j520, 'realtime', "hueShift", _j534);
_j28(_j520, 'realtime', "satShift", _j535);
_j28(_j520, 'realtime', "briShift", _j536);
_j28(_j520, 'realtime', "brushCategory", _j495);
_j28(_j520, 'realtime', "useSharpen", useSharpen);
let _j496;
if (brushColorMode === 33 && typeof customBrushColor !== 'undefined') {
_j496 = [customBrushColor[0] / 255, customBrushColor[1] / 255, customBrushColor[2] / 255];
} else {
const color = _j224[brushColorMode] || _j224[0];
_j496 = [color.rgb[0] / 255, color.rgb[1] / 255, color.rgb[2] / 255];
}
_j520.setUniform("brushColor", _j496);
_j520.setUniform("metalPreview", (brushColorMode === 1 && typeof _j527 !== 'undefined' && _j527) ? 1.0 : 0.0);
_j520.setUniform("useMask", _j571 ? 1.0 : 0.0);
if (_j571) _j520.setUniform("maskTex", _j569);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
_j632.end();
}
_j583 = _j564 || _j565 || _j646 || _j689;
}
}
if (typeof window !== 'undefined') {
window.blurBuffersInitialized = window.blurBuffersInitialized || false;
}
function _j33() {
if (typeof window !== 'undefined' && window.blurBuffersInitialized) return;
if (!window.tempBlurBuffer0) {
window.tempBlurBuffer0 = createGraphics(width, height, P2D);
window.tempBlurBuffer40 = createGraphics(width, height, P2D);
window.tempBlurBuffer80 = createGraphics(width, height, P2D);
window.tempBlurBuffer120 = createGraphics(width, height, P2D);
if (typeof window !== 'undefined') {
window.blurBuffersInitialized = true;
}
}
}
function drawCursorToBuffer() {
const _j497 = (_j564 || _j565) && _j586 < maxUpdates && _j592;
const _j498 = !_j646 || showFuturePathPreview;
const _j499 = _j497 && showGridOverlay;
const _j500 = (typeof _j571 !== 'undefined' && _j571) ||
(typeof _j570 !== 'undefined' && _j570);
const _j501 = (typeof window !== 'undefined' && window.testMode === true);
if (_j497 || _j500 || _j501) {
_j633.begin();
clear();
push();
translate(-hw, -hh);
const _j502 = -10;
translate(_j502, _j502);
if (_j501) {
const _j417 = 10;
const _j503 = 4;
noFill();
stroke(255, 0, 0, 220);
strokeWeight(2);
const _j504 = _j503 + _j417, _j505 = _j503 + _j417;
const _j506 = width - _j503 + _j417, _j507 = height - _j503 + _j417;
_j22(_j504, _j505, _j506, _j505, 10, 6);
_j22(_j506, _j505, _j506, _j507, 10, 6);
_j22(_j506, _j507, _j504, _j507, 10, 6);
_j22(_j504, _j507, _j504, _j505, 10, 6);
}
if (_j499) {
const _j508 = _j646 ? _j650 : _j559;
const _j509 = _j646 ? _j651 : _j560;
const cx = (_j561 || _j561 === 0) ? _j561 : _j508;
const cy = (_j562 || _j562 === 0) ? _j562 : _j509;
const _j510 = _j563;
const _j511 = typeof _j608 !== 'undefined' && _j608;
_j23(cx, cy, _j510, _j511);
} else if (_j500) {
_j25();
}
if (pathPoints.length > 1 && _j498) {
const _j408 = 5;
const _j409 = 5;
stroke(255, 0, 0, 255);
strokeWeight(1);
_j920 = true;
_j895 = 0;
for (let i = 0; i < pathPoints.length - 1; i++) {
let x1 = pathPoints[i].x;
let y1 = pathPoints[i].y;
let x2 = pathPoints[i + 1].x;
let y2 = pathPoints[i + 1].y;
let _j410 = dist(x1, y1, x2, y2);
let dx = (x2 - x1) / _j410;
let dy = (y2 - y1) / _j410;
let _j411 = 0;
while (_j411 < _j410) {
let _j412 = _j920 ? _j408 : _j409;
let _j413 = min(_j412 - _j895, _j410 - _j411);
if (_j920) {
let startX = x1 + dx * _j411;
let startY = y1 + dy * _j411;
let _j414 = x1 + dx * (_j411 + _j413);
let _j415 = y1 + dy * (_j411 + _j413);
line(startX, startY, _j414, _j415);
}
_j411 += _j413;
_j895 += _j413;
if (_j895 >= (_j920 ? _j408 : _j409)) {
_j920 = !_j920;
_j895 = 0;
}
}
}
}
if (_j498 && _j497) {
noFill();
stroke(255, 0, 0, 255);
strokeWeight(1);
ellipse(startX, startY, 0, 10);
const _j512 = _j646 ? _j650 : _j559;
const _j513 = _j646 ? _j651 : _j560;
stroke(255, 0, 0, 255);
strokeWeight(1);
ellipse(_j512, _j513, 10, 10);
}
pop();
_j633.end();
}
}
let _j514 = window._demoCanvasWidth || 900,
_j515 = window._demoCanvasHeight || 900,
hw, hh, _j516 = 1.6;
let _j517, font, lastFrameTime = 0;
let canvasBackgroundColor = window._demoCanvasBgColor || [222, 222, 222];
var showPaperTexture = false,
showGridOverlay = true,
showFuturePathPreview = false;
let _j518, _j519, _j520, _j521, _j522, _j523;
let _j524;
let _j525;
const _j224 = _j2();
let colorIndex = 0,
_j526 = 0;
var _j527 = 0;
var _j528 = [0.1, 0.1];
var _j529 = [-0.5, 0.6, 0.62];
var _j530 = 1.0;
var _j531 = 1.0;
var _j532 = false;
let brushColorMode = 0,
whiteBrushMode = false,
_j533 = 0.95;
let _j534 = 0.0,
_j535 = 0.0,
_j536 = 0.0;
let customBrushColor = [26, 26, 26];
let _j537, _j538, _j539, _j540, _j541;
let _j542, _j543, _j544, _j545, _j546, brushDir = 0;
let initialSize = 0,
spraySize = 0,
_j547 = 0,
_j548 = 2,
_j549 = 0;
let brushMode = 1,
_j550 = 'large',
baseBrushSize = 2.0,
brushModeSP = false;
let shapeType = 0,
useSharpen = 0.0,
_j551 = 0.0,
keyBlendMode = 0;
let phasorVel = 1,
targetflyBrushType, targetmainStrokeDir;
let penSketchNoiseBase = 0.5,
penSketchStrokeWeight = 0.8;
let brushPaintCtlNoisebyFrame = 0.5,
brushPaintInterpolationOffset = 0,
brushPaintOldRInitial = 0.5;
let _j552 = [];
let x, y, _j447, _j448, _j553, _j554, _j555, _j556 = 0,
_j557 = 0;
let _j558;
let _j559 = 0,
_j560 = 0,
_j561 = 0,
_j562 = 0,
_j563 = 20;
let _j564 = false,
_j565 = false,
_j566 = false,
_j567 = false;
let _j568 = true;
let useSpectralMix = false;
let _j569;
let _j570 = false;
window.resetBrushPositionToMouse = function() {
if (typeof mouseX === 'undefined' || typeof mouseY === 'undefined') return;
const px = _j189(mouseX);
const py = _j189(mouseY);
_j559 = px;
_j560 = py;
_j561 = px;
_j562 = py;
_j650 = px;
_j651 = py;
_j652 = px;
_j653 = py;
};
let _j571 = false;
let _j572 = 'rect';
let _j573 = null;
let _j574 = [];
let _j575 = null;
Object.defineProperty(window, 'spectral', {
get() { return useSpectralMix; },
set(v) {
useSpectralMix = !!v;
console.log('[spectral mix]', useSpectralMix ? 'ON' : 'OFF');
}
});
window.getAgentPathData = function() {
return {
active: _j584,
paths: _j585,
pointCount: _j585.filter(p => !p.stroke).length,
strokeCount: _j585.filter(p => p.stroke).length,
canvasSize: { w: typeof width !== 'undefined' ? width : 0, h: typeof height !== 'undefined' ? height : 0 },
timestamp: Date.now()
};
};
let _j576 = 1.0,
_j577 = false,
_j578 = 0.0;
let _j579 = [0, 0, 0];
function _j34(v) {
_j579[0] = _j579[1];
_j579[1] = _j579[2];
_j579[2] = v;
const a = _j579[0], b = _j579[1], c = _j579[2];
return Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
}
let _j580 = null;
let _j581 = false,
_j582 = false,
_j583 = true;
let _j584 = false;
let _j585 = [];
let _j586 = 0,
maxUpdates = 10,
force = 1.0;
let _j587 = 0,
_j588 = 0,
_j589 = 0;
var doMoving = false,
_j590 = false;
let pathPoints = [],
_j591 = null,
startX = 0,
startY = 0,
_j592 = false;
let _j593 = 1,
pathRotation = 20;
let randStep = 1,
_j594 = 10,
expectedStrokeLength = 100;
let allBrushStrokes = [],
totalStrokeCount = 0,
_j595 = 100;
let ctlNoise = 1.0,
explodeStart = 0,
explodeEnd = 0;
let drawingSeed = 0,
indiffusionStrength = 0.3;
let seed = 1234567890,
strokeSeed = 1234567890,
_j596;
var currentStrokeHighlight = null;
let _j597 = {
lastEventIndex: -1,
cachedStrokes: [],
lastUpdateTime: 0,
updateInterval: 100
};
let distortDisplacementB = 20.0,
distortDisplacementC = 100.0,
distortShowFbmMask = 0.0;
let _j598 = 140.0,
_j599 = 0.5,
_j600 = 1.0,
_j601 = 0.5,
_j602 = 60.0;
let cellularEnabled = false,
_j603 = 15.0,
_j604 = 0.5;
let whiteDotEnabled = false,
_j605 = 0.01;
let grainEnabled = false,
_j606 = 0.03;
var rsEnabled = false,
distortShaderEnabled = false,
_j607 = false;
let _j608 = false;
let _j609 = 0;
let _j610 = 0;
let _j611 = 0;
let _j612 = 50;
let _j613 = 0;
var flowEffectStrokeBounds = null;
let _j614 = false;
let _j615 = null;
let _j616 = 0;
var _j617 = 0;
var _j618 = 0;
let _j619 = false;
const _j620 = 3;
var _j621 = {
blendVol: 100.0,
blendA: 0.01,
blendB: 25.0,
directVol: 10.0,
snoiseVol: 3.0,
gobalStyle: 0,
pixD: 1.0,
colorDeep: 0.015,
whiteDot: 0.01,
doBigShape: 0.0,
doMask: 0.5,
multiDir: 0,
drawTime: 1,
seed: 0.0
};
var _j622 = false;
let _j623 = [0, 0, 0, 0],
_j624 = [0, 0, 0],
_j625 = [0, 0, 0],
_j626 = [0, 0, 0];
let _j627 = [0, 0],
_j628 = [0, 0],
effect3Brightness = 0.2;
let oldBuffer, _j629, finalBuffer, newBufferBlack, _j630, _j631, _j632;
let pingPongBuffer, _j633, _j634, _j635;
let _j636;
let _j637;
let typeMapBuffer;
let _j638 = false,
_j639 = 0,
_j640 = null,
_j641 = 0;
let _j642 = 0,
_j643 = 0,
_j644 = true,
_j645 = 0;
let recordingData = {
version: "1.0",
startTime: 0,
events: [],
strokes: []
};
let _j646 = false,
_j647 = 0,
_j648 = 0,
_j649 = 1.0;
let _j650 = 0,
_j651 = 0,
_j652 = 0,
_j653 = 0;
let _j654 = false,
isWaitingToLoop = false,
_j655 = 0;
let _j656 = 0,
_j657 = false;
let _j658 = 0,
_j659 = 0;
let _j660 = null,
_j661 = false,
_j662 = false;
let _j663 = 0.05,
_j664 = 0.05;
let _j665 = 0,
_j666 = 0;
let _j667 = 1,
_j668 = false;
let _j669 = 0,
_j670 = 0,
easycamInitialDistance = 0;
let easycamInitialCenter = [0, 0, 0],
_j671 = [0, 0, 0],
_j672 = [0, 0, 0];
let _j673 = false,
_j674 = 0,
_j675 = 0,
_j676 = 0,
_j677 = 1000;
let _j678 = false,
_j679 = 0;
let _j680 = {
0: 0,
40: 0,
80: 0,
120: 0
},
_j681 = {
0: 0,
40: 40,
80: 80,
120: 120
},
_j682 = {
0: 0,
40: 0,
80: 0,
120: 0
};
let _j683 = {
0: 0,
40: 0,
80: 0,
120: 0
},
_j684 = {
0: 0,
40: 0,
80: 0,
120: 0
};
let _j685 = 0,
_j686 = 300;
let _j687 = false,
_j688 = false;
let _j689 = false,
_j690 = 0,
frameCount = 0,
_j691 = [];
let _j692 = 1,
_j693 = 0.8;
let _j694 = true,
_j695 = [],
_j696 = 100,
isDragging = false;
let _j697 = {
x: 0,
y: 0
},
_j698 = {
x: 85,
y: 50
};
let _j699 = false,
_j700 = {
x: 0,
y: 0
},
_j701 = {
x: 15,
y: 50
},
_j702 = true;
let _j703 = false,
_j704 = {
x: 0,
y: 0
},
_j705 = {
x: 85,
y: 70
},
_j706 = true;
let _j707 = false,
_j708 = {
x: 0,
y: 0
},
_j709 = {
x: 85,
y: 40
},
_j710 = true;
let _j711 = false,
_j712 = {
x: 0,
y: 0
},
_j713 = {
x: 15,
y: 40
},
_j714 = true;
let _j715 = 10;
var screenText = false,
_j716 = [],
_j717 = 30,
_j718 = 0;
let _j719 = 25,
_j720 = 30,
_j721 = 16,
_j722 = 200,
_j723 = 200;
let _j724 = false,
_j725 = 0,
pendingBugBounds = null;
let pendingEffectControlScanQueue = [];
function preload() {
font = loadFont('./lib/inconsolata.otf');
_j519 = _j1('./shaders/base.vert', './shaders/feedback.frag');
_j520 = _j1('./shaders/base.vert', './shaders/realtime.frag');
_j518 = _j1('./shaders/base.vert', './shaders/mapFrag.frag');
if (typeof doEffect === 'undefined' || doEffect !== false) {
_j523 = _j1('./shaders/base.vert', './shaders/distort.frag');
}
try {
window.metallicProgram = _j1('./shaders/base.vert', './shaders/metallic.frag');
} catch (e) {
console.warn('⚠️ Metallic shader 加載失敗:', e);
}
try {
_j525 = _j1('./shaders/base.vert', './shaders/flow.frag');
} catch (e) {
console.warn('⚠️ Flow shader 加載失敗:', e);
}
_j174();
if (doDemo) {
_j182('🎬 Loading Demo Recording');
if (window._preloadedDemo && window._preloadedDemo.events && window._preloadedDemo.events.length > 0) {
_j596 = window._preloadedDemo;
recordingData = _j596;
window._pendingAutoPlay = true;
} else if (window._preloadedDemoPromise) {
var _j726 = (typeof window._incrementPreload === 'function' && typeof window._decrementPreload === 'function');
if (_j726) window._incrementPreload();
window._preloadedDemoPromise.then(function (data) {
if (data && data.events && data.events.length > 0) {
_j596 = data;
recordingData = _j596;
if (!_j726 && window._setupComplete) {
startPlayback();
} else {
window._pendingAutoPlay = true;
}
} else {
_j112('system', '❌ Demo recording unavailable (async load failed)', {
Status: 'Error'
});
}
if (_j726) window._decrementPreload();
});
} else {
var _j727 = './lib/demo.json';
var _j728 = window.location.hash.replace('#', '');
if (/^[1-9]\d*$/.test(_j728)) {
_j727 = './lib/' + _j728 + '.json';
}
fetch(_j727)
.then(_j1579 => {
if (!_j1579.ok) throw new Error('HTTP ' + _j1579.status);
return _j1579.json();
})
.then(data => {
_j596 = data;
if (_j596 && _j596.events && _j596.events.length > 0) {
recordingData = _j596;
if (window._setupComplete) {
startPlayback();
} else {
window._pendingAutoPlay = true;
}
}
})
.catch(error => {
_j112('system', '❌ Failed to load ' + _j727, {
Error: error.message,
Status: 'Error'
});
});
}
}
const _j729 = sessionStorage.getItem('pendingLoadedRecordingData');
const _j730 = sessionStorage.getItem('pendingLoadedRecordingFileName');
if (_j729) {
try {
const loadedData = JSON.parse(_j729);
if (loadedData && loadedData.events && loadedData.events.length > 0) {
if (typeof window !== 'undefined') {
window.loadedRecordingData = loadedData;
window.loadedRecordingFileName = _j730 || 'Unknown';
}
}
} catch (error) {
console.warn('⚠️ Failed to restore loaded recording data:', error);
}
}
const _j731 = sessionStorage.getItem('pendingRecordingData');
const _j732 = sessionStorage.getItem('shouldAutoPlay');
if (_j731 && _j732 === 'true') {
try {
const loadedData = JSON.parse(_j731);
if (loadedData && loadedData.events && loadedData.events.length > 0) {
recordingData = loadedData;
sessionStorage.removeItem('pendingRecordingData');
sessionStorage.removeItem('shouldAutoPlay');
_j182('📂 Recording Data Restored After Reload');
_j112('system', '✅ Canvas size restored and recording loaded', {
CanvasSize: `${width}x${height}`,
Events: `${recordingData.events.length} events`
});
if (recordingData.canvasBackgroundColor && Array.isArray(recordingData.canvasBackgroundColor) && recordingData.canvasBackgroundColor.length === 3) {
if (typeof canvasBackgroundColor !== 'undefined') {
canvasBackgroundColor[0] = recordingData.canvasBackgroundColor[0];
canvasBackgroundColor[1] = recordingData.canvasBackgroundColor[1];
canvasBackgroundColor[2] = recordingData.canvasBackgroundColor[2];
}
_j112('system', '🎨 Background color restored from recording', {
RGB: `(${recordingData.canvasBackgroundColor[0]}, ${recordingData.canvasBackgroundColor[1]}, ${recordingData.canvasBackgroundColor[2]})`
});
}
window._pendingAutoPlay = true;
}
} catch (error) {
_j112('system', '❌ Failed to restore recording data', {
Error: error.message,
Status: 'Error'
});
sessionStorage.removeItem('pendingRecordingData');
sessionStorage.removeItem('shouldAutoPlay');
}
}
}
function setup() {
strokeSeed = seed;
randomSeed(seed);
noiseSeed(seed);
if (window._demoCanvasWidth && window._demoCanvasHeight) {
_j514 = window._demoCanvasWidth;
_j515 = window._demoCanvasHeight;
}
if (window._demoCanvasBgColor && Array.isArray(window._demoCanvasBgColor) && window._demoCanvasBgColor.length === 3) {
canvasBackgroundColor[0] = window._demoCanvasBgColor[0];
canvasBackgroundColor[1] = window._demoCanvasBgColor[1];
canvasBackgroundColor[2] = window._demoCanvasBgColor[2];
}
const _j733 = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
const _j734 = /Mobi|Android|iPhone|iPod/i.test(navigator.userAgent || '') && !/iPad/i.test(navigator.userAgent || '');
const _j735 = (window.location.search || '').match(/_pix:([\d.]+)/);
if (_j735) {
const _j736 = parseFloat(_j735[1]);
if (!isNaN(_j736) && _j736 >= 0.5 && _j736 <= 5) {
_j516 = _j736;
_j112('system', '🔗 Pixel density from URL', {
Value: _j736
});
}
} else if (window.APP_MODE === 'collector') {
_j516 = _j734 ? 1 : 2;
_j112('system', '🎨 Collector mode default pixel density', {
Value: _j516
});
} else if (_j733) {
const _j737 = 1.0;
if (_j516 > _j737) {
_j516 = _j737;
_j112('system', '📱 Mobile pixel density override', {
Value: _j737,
Mode: window.APP_MODE || 'artist'
});
}
}
const _j738 = sessionStorage.getItem('pendingPixelDensity');
if (_j738 && !_j733 && !_j735) {
const _j739 = parseInt(_j738);
if (!isNaN(_j739) && _j739 >= 1 && _j739 <= 5) {
_j516 = _j739;
sessionStorage.removeItem('pendingPixelDensity');
_j112('system', '🔄 Restoring pixel density from session', {
Value: _j739,
Status: 'Canvas will be created with new pixel density'
});
}
}
pixelDensity(_j516);
const _j740 = sessionStorage.getItem('pendingCanvasWidth');
const _j741 = sessionStorage.getItem('pendingCanvasHeight');
let _j742 = false;
if (_j740 && _j741) {
_j514 = parseInt(_j740);
_j515 = parseInt(_j741);
_j742 = true;
sessionStorage.removeItem('pendingCanvasWidth');
sessionStorage.removeItem('pendingCanvasHeight');
_j112('system', '🔄 Restoring canvas size from recording', {
Width: `${_j514}px`,
Height: `${_j515}px`
});
}
let _j743 = false,
_j744 = false;
(function() {
var qs = window.location.search;
if (!qs) return;
var _j745 = qs.substring(1).split('_');
for (var i = 0; i < _j745.length; i++) {
var ci = _j745[i].indexOf(':');
if (ci === -1) continue;
var k = _j745[i].substring(0, ci), v = parseInt(_j745[i].substring(ci + 1));
if (k === 'w' && v > 0) {
_j514 = v;
_j743 = true;
}
if (k === 'h' && v > 0) {
_j515 = v;
_j744 = true;
}
}
})();
if (_j734 && window.APP_MODE === 'artist' && !_j742) {
if (!_j743) _j514 = 380;
if (!_j744) _j515 = 600;
if (!_j743 || !_j744) {
_j112('system', '📱 Mobile phone default canvas size', {
Width: `${_j514}px`,
Height: `${_j515}px`
});
}
}
const _j746 = sessionStorage.getItem('pendingCanvasBackgroundColor');
if (_j746) {
try {
const _j488 = JSON.parse(_j746);
if (Array.isArray(_j488) && _j488.length === 3) {
canvasBackgroundColor[0] = _j488[0];
canvasBackgroundColor[1] = _j488[1];
canvasBackgroundColor[2] = _j488[2];
sessionStorage.removeItem('pendingCanvasBackgroundColor');
_j112('system', '🔄 Restoring canvas background color from recording', {
RGB: `(${_j488[0]}, ${_j488[1]}, ${_j488[2]})`
});
}
} catch (error) {
console.warn('Failed to restore canvas background color:', error);
sessionStorage.removeItem('pendingCanvasBackgroundColor');
}
}
createCanvas(_j514, _j515, WEBGL);
if (_j568) {
const _j747 = document.querySelector('canvas');
if (_j747) {
const _j748 = document.getElementById('zen-mode-btn');
const _j749 = (pressure) => {
if (!_j748) return;
if (pressure <= 0) {
_j748.style.background = 'rgba(0, 0, 0, 0.08)';
} else {
const r = Math.round(pressure * 255);
const a = Math.max(0.2, pressure);
_j748.style.background = `rgba(${r}, 0, 0, ${a})`;
}
};
const _j750 = (e) => {
if (e.pointerType === 'pen' && e.pressure > 0) {
if (!_j577) {
_j577 = true;
_j112('system', '🖊️ Stylus pressure detected (pointer)', { pressure: e.pressure });
}
_j578 = _j34(e.pressure);
_j576 = Math.min(_j578 / 0.3, 1.0);
_j749(_j578);
}
};
_j747.addEventListener('pointerdown', _j750);
_j747.addEventListener('pointermove', _j750);
_j747.addEventListener('pointerup', (e) => {
if (e.pointerType === 'pen' || _j577) {
_j578 = 0.0;
_j579[0] = _j579[1] = _j579[2] = 0;
_j576 = -1;
_j749(0);
}
});
const _j751 = (e) => {
if (e.touches && e.touches.length > 0) {
const t = e.touches[0];
const _j752 = t.touchType === 'stylus';
if (_j752 && t.force > 0) {
const _j753 = Math.min(t.force, 1.0);
if (!_j577) {
_j577 = true;
_j112('system', '🖊️ Stylus force detected', { force: t.force });
}
_j578 = _j34(_j753);
_j576 = Math.min(_j578 / 0.3, 1.0);
_j749(_j578);
}
}
};
_j747.addEventListener('touchstart', _j751, { passive: true });
_j747.addEventListener('touchmove', _j751, { passive: true });
_j747.addEventListener('touchend', () => {
if (_j577) {
_j578 = 0.0;
_j579[0] = _j579[1] = _j579[2] = 0;
_j576 = -1;
_j749(0);
}
}, { passive: true });
}
}
_j517 = createFramebuffer({
density: _j516
});
window.metallicStrength = 0.85;
window.metallicFlowSpeed = 1.0;
window.metallicSpecular = 12.0;
window.metallicFresnel = 0.5;
window.bugsSize = 10.0;
window.metallicLightX = 0.5;
window.metallicLightY = 0.3;
window.metallicTint = [0.72, 0.50, 0.35];
if (typeof _j110 === 'function') _j110();
if (typeof _j108 === 'function') _j108();
_j153();
_j145();
if (typeof window.scheduleMobilePhoneZenMode === 'function') {
window.scheduleMobilePhoneZenMode();
}
if (typeof _j144 === 'function') {
_j144();
}
_j47();
window.addEventListener('resize', function() {
setTimeout(_j47, 100);
});
_j182('Interactive Generative Art System');
oldBuffer = createFramebuffer({
density: _j516
});
oldBuffer.begin();
background(255);
oldBuffer.end();
_j629 = createGraphics(width, height, WEBGL);
_j629.noStroke();
_j629.pixelDensity(_j516);;
_j629.clear();
finalBuffer = createFramebuffer({
density: _j516
});
finalBuffer.begin();
background(255);
finalBuffer.end();
newBufferBlack = createFramebuffer({
density: _j516
});
newBufferBlack.begin();
background(255);
newBufferBlack.end();
_j630 = createFramebuffer({
density: _j516
});
_j631 = createGraphics(width, height, WEBGL);
_j631.noStroke();
_j631.pixelDensity(_j516);;
_j631.clear();
_j634 = createFramebuffer({
density: _j516
});
let _j489 = _j9(40, 20, 15, 0.2);
const _j490 = min(255, canvasBackgroundColor[0] * 1.1);
const _j491 = min(255, canvasBackgroundColor[1] * 1.1);
const _j492 = min(255, canvasBackgroundColor[2] * 1.1);
_j634.begin();
clear();
noStroke();
fill(_j490, _j491, _j492);
rect(-width / 2, -height / 2, width, height);
blendMode(MULTIPLY);
image(_j489, -width / 2, -height / 2, width, height);
_j634.end();
_j489.remove();
_j635 = createFramebuffer({
density: _j516
});
_j635.begin();
background(canvasBackgroundColor[0], canvasBackgroundColor[1], canvasBackgroundColor[2]);
_j635.end();
_j632 = createFramebuffer({
density: _j516
});
typeMapBuffer = createFramebuffer({
density: _j516
});
typeMapBuffer.begin();
background(0);
typeMapBuffer.end();
pingPongBuffer = createFramebuffer({
density: _j516
});
_j636 = createFramebuffer({
density: _j516
});
_j633 = createFramebuffer({
density: _j516
});
_j637 = createFramebuffer({
density: _j516
});
_j637.begin();
background(255);
_j637.end();
_j569 = createFramebuffer({
density: _j516
});
_j569.begin();
background(255);
_j569.end();
if (typeof window.tempMetallicBuffer === 'undefined') {
window.tempMetallicBuffer = createFramebuffer({
density: _j516
});
}
_j517.begin();
background(255, 255, 255);
_j517.end();
background(canvasBackgroundColor[0], canvasBackgroundColor[1], canvasBackgroundColor[2]);
hw = width * 0.5;
hh = height * 0.5;
_j650 = hw;
_j651 = hh;
_j652 = hw;
_j653 = hh;
_j180();
_j537 = 10;
_j594 = 2;
_j539 = 0.5;
_j540 = 0.5;
_j538 = 0;
_j541 = 20;
x = y = _j542 = _j543 = _j544 = _j545 = _j558 = 0;
_j447 = hw;
_j448 = hh;
_j546 = 0;
_j176();
_j183();
_j27();
_j181();
window.addEventListener('mouseup', function(e) {
if (_j564 && !_j646) {
const _j754 = document.querySelector('canvas');
if (_j754) {
const bounds = _j754.getBoundingClientRect();
const _j755 = e.clientX < bounds.left || e.clientX > bounds.right ||
e.clientY < bounds.top || e.clientY > bounds.bottom;
if (_j755) {
_j112('system', '🖱️ Mouse released outside canvas', {
ClientX: e.clientX,
ClientY: e.clientY
});
if (!_j565) {
_j565 = true;
_j586 = 0;
}
}
}
}
});
document.addEventListener('mousedown', function(e) {
_j581 = _j48(e.clientX, e.clientY);
});
document.addEventListener('mouseup', function(e) {
_j581 = false;
});
document.addEventListener('mousemove', function(e) {
if (_j570) return;
if (typeof mouseX !== 'undefined' && typeof mouseY !== 'undefined') {
_j559 = _j189(mouseX);
_j560 = _j189(mouseY);
} else {
const _j754 = document.querySelector('canvas');
if (!_j754) return;
const bounds = _j754.getBoundingClientRect();
const _j756 = (e.clientX - bounds.left) / bounds.width;
const _j757 = (e.clientY - bounds.top) / bounds.height;
_j559 = _j189(_j756 * width);
_j560 = _j189(_j757 * height);
}
});
window._setupComplete = true;
window.dispatchEvent(new Event('canvasReady'));
if (window._pendingAutoPlay) {
window._pendingAutoPlay = false;
setTimeout(() => {
startPlayback();
}, 300);
}
}
function _j35() {
if (!_j1441.enabled) return;
_j1441.frameCount++;
let _j758 = 60;
const now = millis();
if (_j1441.lastFrameTime > 0) {
const deltaTime = now - _j1441.lastFrameTime;
if (deltaTime > 0 && deltaTime < 1000) {
_j758 = 1000 / deltaTime;
_j758 = Math.max(1, Math.min(120, _j758));
}
} else {
try {
const _j759 = frameRate();
if (!isNaN(_j759) && _j759 > 0) {
_j758 = _j759;
}
} catch (e) {}
}
_j1441.lastFrameTime = now;
_j1441._pushFR(_j758);
if (_j1441.frameCount - _j1441.lastCheckFrame >= _j1441.checkInterval) {
_j1441.lastCheckFrame = _j1441.frameCount;
const _j760 = _j1441._frLen > 0 ?
_j1441._avgFR() :
_j758;
if (_j1441.logFpsToConsole) {
console.log('FPS:', _j760.toFixed(1));
}
const _j761 = 0.1;
const _j762 = _j760 <= (_j1441.frameRateThreshold + _j761);
if (_j762) {
const now = millis();
if (now - _j1441.lastPerformanceLog > _j1441.logCooldown) {
_j1441.lastPerformanceLog = now;
_j36(_j760);
}
}
}
}
function _j36(_j760) {
const _j763 = _j1441.performanceDataAccumulated;
const sampleCount = _j763.sampleCount > 0 ? _j763.sampleCount : 1;
if (sampleCount === 0 || _j763.drawTotal === 0) {
const _j764 = _j1441.performanceData;
const _j765 = _j764.drawTotal > 0 ? _j764.drawTotal : 1;
const report = {
'平均帧率': `${_j760.toFixed(1)} fps`,
'目标帧率': `${_j1441.frameRateThreshold} fps`,
'帧时间': `${(1000 / _j760).toFixed(2)} ms`,
'状态': '性能数据不足，但帧率低于阈值',
'画布尺寸': `${_j514}x${_j515}`,
'Pixel Density': _j516
};
const stateInfo = {
'正在绘制': _j564 ? '是' : '否',
'正在播放': _j646 ? '是' : '否',
'倒计时中': _j565 ? '是' : '否',
'Shader 启用': (distortShaderEnabled || rsEnabled) ? '是' : '否',
'EasyCam 启用': _j661 ? '是' : '否',
'笔画数量': typeof allBrushStrokes !== 'undefined' ? allBrushStrokes.length : 0
};
_j112('system', '⚠️ 性能警告：帧率低于阈值', {
...report,
...stateInfo
});
return;
}
const data = {
drawTotal: _j763.drawTotal / sampleCount,
updatePlayback: _j763.updatePlayback / sampleCount,
updateCompositeBuffer: _j763.updateCompositeBuffer / sampleCount,
updateEasyCamAutoTracking: _j763.updateEasyCamAutoTracking / sampleCount,
drawCursorToBuffer: _j763.drawCursorToBuffer / sampleCount,
updateBlurEffect: _j763.updateBlurEffect / sampleCount,
applyCameraProjection: _j763.applyCameraProjection / sampleCount,
drawLayersWithBlur: _j763.drawLayersWithBlur / sampleCount,
other: _j763.other / sampleCount
};
const _j765 = data.drawTotal > 0 ? data.drawTotal : 1;
const _j766 = [];
const _j767 = _j765 * 0.1;
if (data.updatePlayback > _j767) {
_j766.push({
name: 'updatePlayback',
time: data.updatePlayback.toFixed(2),
percent: ((data.updatePlayback / _j765) * 100).toFixed(1)
});
}
if (data.updateCompositeBuffer > _j767) {
_j766.push({
name: 'updateCompositeBuffer',
time: data.updateCompositeBuffer.toFixed(2),
percent: ((data.updateCompositeBuffer / _j765) * 100).toFixed(1)
});
}
if (data.updateEasyCamAutoTracking > _j767) {
_j766.push({
name: 'updateEasyCamAutoTracking',
time: data.updateEasyCamAutoTracking.toFixed(2),
percent: ((data.updateEasyCamAutoTracking / _j765) * 100).toFixed(1)
});
}
if (data.drawCursorToBuffer > _j767) {
_j766.push({
name: 'drawCursorToBuffer',
time: data.drawCursorToBuffer.toFixed(2),
percent: ((data.drawCursorToBuffer / _j765) * 100).toFixed(1)
});
}
if (data.updateBlurEffect > _j767) {
_j766.push({
name: 'updateBlurEffect',
time: data.updateBlurEffect.toFixed(2),
percent: ((data.updateBlurEffect / _j765) * 100).toFixed(1)
});
}
if (data.applyCameraProjection > _j767) {
_j766.push({
name: 'applyCameraProjection',
time: data.applyCameraProjection.toFixed(2),
percent: ((data.applyCameraProjection / _j765) * 100).toFixed(1)
});
}
if (data.drawLayersWithBlur > _j767) {
_j766.push({
name: 'drawLayersWithBlur',
time: data.drawLayersWithBlur.toFixed(2),
percent: ((data.drawLayersWithBlur / _j765) * 100).toFixed(1)
});
}
if (data.other > _j767) {
_j766.push({
name: 'other',
time: data.other.toFixed(2),
percent: ((data.other / _j765) * 100).toFixed(1)
});
}
const report = {
'平均帧率': `${_j760.toFixed(1)} fps`,
'目标帧率': `${_j1441.frameRateThreshold} fps`,
'帧时间': `${(1000 / _j760).toFixed(2)} ms`,
'总耗时': `${_j765.toFixed(2)} ms`,
'样本数量': sampleCount,
'画布尺寸': `${_j514}x${_j515}`,
'Pixel Density': _j516
};
const stateInfo = {
'正在绘制': _j564 ? '是' : '否',
'正在播放': _j646 ? '是' : '否',
'倒计时中': _j565 ? '是' : '否',
'Shader 启用': (distortShaderEnabled || rsEnabled) ? '是' : '否',
'EasyCam 启用': _j661 ? '是' : '否',
'笔画数量': typeof allBrushStrokes !== 'undefined' ? allBrushStrokes.length : 0
};
if (_j766.length > 0) {
report['性能瓶颈'] = _j766.map(b => `${b.name} (${b.time}ms, ${b.percent}%)`).join(', ');
} else {
report['性能瓶颈'] = '未检测到明显瓶颈（可能由多个小操作累积）';
}
const _j768 = [];
if (data.drawLayersWithBlur > _j767) {
_j768.push('考虑禁用 shader 效果（doEffect = false）');
}
if (data.updateCompositeBuffer > _j767) {
_j768.push('检查是否需要优化 composite buffer 更新频率');
}
if (_j514 * _j515 > 1500000) {
_j768.push('画布尺寸较大，考虑降低 pixel density 或缩小画布');
}
if (typeof allBrushStrokes !== 'undefined' && allBrushStrokes.length > 100) {
_j768.push('笔画数量较多，考虑清理旧笔画');
}
if (_j768.length > 0) {
report['优化建议'] = _j768.join('; ');
}
_j112('system', '⚠️ 性能警告：帧率低于 30 fps', {
...report,
...stateInfo
});
Object.keys(_j1441.performanceData).forEach(key => {
_j1441.performanceData[key] = 0;
});
Object.keys(_j1441.performanceDataAccumulated).forEach(key => {
_j1441.performanceDataAccumulated[key] = 0;
});
}
let _j769 = 0;
const _j770 = 5;
function draw() {
if (!window._fxDebug) {
window._fxDebug = { totalFrames: 0, startTime: performance.now(), feedbackFrames: 0, playbackEndFrame: 0, avgFps: 0 };
}
window._fxDebug.totalFrames++;
if (window._fxDebug.totalFrames % 60 === 0) {
window._fxDebug.avgFps = Math.round(window._fxDebug.totalFrames / ((performance.now() - window._fxDebug.startTime) / 1000));
}
const _j771 = (++_j769 % _j770 === 0);
const _j772 = _j771 ? performance.now() : 0;
background(canvasBackgroundColor[0], canvasBackgroundColor[1], canvasBackgroundColor[2]);
if (_j242.length > 0 && typeof window.metallicLightX !== 'undefined') {
let t = millis() * 0.0001;
window.metallicLightX = 0.5 + Math.sin(t * 0.7) * 0.3;
window.metallicLightY = 0.4 + Math.cos(t * 0.5) * 0.25;
}
let _j773 = _j771 ? performance.now() : 0;
if (_j646) {
updatePlayback();
}
if (_j771) _j1441.performanceData.updatePlayback += performance.now() - _j773;
_j26();
if (_j583 || _j564 || _j565 || _j646 || _j689 || (_j532 && _j531 > 0)) {
if (_j771) _j773 = performance.now();
updateCompositeBuffer();
if (_j771) _j1441.performanceData.updateCompositeBuffer += performance.now() - _j773;
}
if (doMoving && !(typeof window !== 'undefined' && window.blurBuffersInitialized)) {
_j33();
}
if (_j771) _j773 = performance.now();
updateEasyCamAutoTracking();
if (_j771) _j1441.performanceData.updateEasyCamAutoTracking += performance.now() - _j773;
if (_j771) _j773 = performance.now();
drawCursorToBuffer();
if (_j771) _j1441.performanceData.drawCursorToBuffer += performance.now() - _j773;
_j37();
if (_j771) _j773 = performance.now();
updateBlurEffect();
if (_j771) _j1441.performanceData.updateBlurEffect += performance.now() - _j773;
if (_j771) _j773 = performance.now();
applyCameraProjection();
if (_j771) _j1441.performanceData.applyCameraProjection += performance.now() - _j773;
if (_j771) _j773 = performance.now();
drawLayersWithBlur();
if (_j771) _j1441.performanceData.drawLayersWithBlur += performance.now() - _j773;
_j52();
if (fxhashDebugMode && window._fxContext && window._fxDebug) {
var d = window._fxDebug;
if (d.totalFrames % 60 === 0) {
d.avgFps = Math.round(d.totalFrames / ((performance.now() - d.startTime) / 1000));
}
var _j774 = 'ctx=' + window._fxContext +
' vt=' + (window._fxVirtualTime !== undefined ? Math.round(window._fxVirtualTime) : 'OFF') +
' fr=' + d.totalFrames + ' fb=' + d.feedbackFrames +
' fps=' + d.avgFps +
' play=' + (typeof _j646 !== 'undefined' ? _j646 : '?') +
' evt=' + (typeof _j648 !== 'undefined' ? _j648 : '?');
_j632.begin();
if (font) textFont(font);
textSize(7);
textAlign(LEFT, TOP);
noStroke();
fill(255, 0, 0, 220);
rectMode(CORNER);
rect(-width/2, -height/2, width, 14);
fill(255);
text(_j774, -width/2 + 4, -height/2 + 3);
_j632.end();
if (d.totalFrames % 10 === 0) {
var _j775 = document.getElementById('defaultCanvas0');
var _j776 = document.getElementById('_fxDbgOvr');
if (!_j776 && _j775) {
_j776 = document.createElement('canvas');
_j776.id = '_fxDbgOvr';
_j776.width = _j775.offsetWidth;
_j776.height = 24;
_j776.style.position = 'fixed';
_j776.style.top = _j775.offsetTop + 'px';
_j776.style.left = _j775.offsetLeft + 'px';
_j776.style.zIndex = '2147483647';
_j776.style.pointerEvents = 'none';
document.body.appendChild(_j776);
}
if (_j776) {
var _j777 = _j776.getContext('2d');
_j777.clearRect(0, 0, _j776.width, _j776.height);
_j777.fillStyle = 'rgba(200,0,0,0.85)';
_j777.fillRect(0, 0, _j776.width, 22);
_j777.font = 'bold 13px monospace';
_j777.fillStyle = '#fff';
_j777.fillText(_j774, 6, 16);
}
}
}
if (window._fxCapturePhase === 1) {
window._fxCapturePhase = 2;
try {
var _j778 = document.getElementById('fxhash-capture-canvas');
var _j779 = document.getElementById('defaultCanvas0');
if (_j778 && typeof _j632 !== 'undefined') {
var _j780 = _j632.get();
_j778.width = _j780.width;
_j778.height = _j780.height;
var _j781 = _j778.getContext('2d');
_j781.drawImage(_j780.canvas, 0, 0);
if (typeof _j780.remove === 'function') _j780.remove();
if (_j779) {
_j778.style.cssText = _j779.style.cssText;
_j779.style.visibility = 'hidden';
}
_j778.style.position = 'absolute';
_j778.style.top = (_j779 ? _j779.offsetTop : 0) + 'px';
_j778.style.left = (_j779 ? _j779.offsetLeft : 0) + 'px';
_j778.style.zIndex = '99999';
_j778.style.visibility = 'visible';
_j778.style.border = 'none';
_j778.style.outline = 'none';
console.log('[fxhash] Phase 1: screenBuffer frozen to 2D canvas (' + _j778.width + 'x' + _j778.height + ')');
if (fxhashDebugMode && window._fxDebug) {
var d = window._fxDebug;
d.avgFps = Math.round(d.totalFrames / ((performance.now() - d.startTime) / 1000));
var _j782 = [
'ctx=' + (window._fxContext || 'null'),
'vt=' + (window._fxVirtualTime !== undefined ? Math.round(window._fxVirtualTime) + 'ms' : 'OFF'),
'frames=' + d.totalFrames,
'fb=' + d.feedbackFrames,
'fps=' + d.avgFps,
'evt=' + (d.eventsProcessed || '?') + '/' + (d.totalEvents || '?'),
'realT=' + Math.round((d.playbackEndRealTime || 0) / 1000) + 's'
];
_j781.save();
_j781.fillStyle = 'rgba(0,0,0,0.7)';
_j781.fillRect(10, 10, 280, _j782.length * 22 + 10);
_j781.font = '16px monospace';
_j781.fillStyle = '#0f0';
for (var li = 0; li < _j782.length; li++) {
_j781.fillText(_j782[li], 18, 30 + li * 22);
}
_j781.restore();
}
setTimeout(function() {
console.log('[fxhash] Phase 2: calling $fx.preview()');
if (typeof $fx !== 'undefined' && typeof $fx.preview === 'function') {
$fx.preview();
}
}, 500);
} else {
if (_j779 && _j778) {
_j778.width = _j779.width;
_j778.height = _j779.height;
var _j781 = _j778.getContext('2d');
_j781.drawImage(_j779, 0, 0);
if (_j779) _j779.style.visibility = 'hidden';
_j778.style.visibility = 'visible';
_j778.style.zIndex = '99999';
_j778.style.border = 'none';
console.log('[fxhash] Phase 1 (fallback): webgl canvas copied');
setTimeout(function() {
if (typeof $fx !== 'undefined' && typeof $fx.preview === 'function') {
$fx.preview();
}
}, 500);
}
}
} catch(e) {
console.error('[fxhash] capture failed:', e);
if (typeof $fx !== 'undefined' && typeof $fx.preview === 'function') {
$fx.preview();
}
}
}
if (window._videoFrameCaptureActive && typeof _j201 === 'function') {
_j201();
}
if (_j771) {
const _j783 = performance.now();
const _j784 = _j1441.performanceData.updatePlayback +
_j1441.performanceData.updateCompositeBuffer +
_j1441.performanceData.updateEasyCamAutoTracking +
_j1441.performanceData.drawCursorToBuffer +
_j1441.performanceData.updateBlurEffect +
_j1441.performanceData.applyCameraProjection +
_j1441.performanceData.drawLayersWithBlur;
_j1441.performanceData.other = (_j783 - _j772) - _j784;
_j1441.performanceData.drawTotal = _j783 - _j772;
_j1441.performanceDataAccumulated.drawTotal += _j1441.performanceData.drawTotal;
_j1441.performanceDataAccumulated.updatePlayback += _j1441.performanceData.updatePlayback;
_j1441.performanceDataAccumulated.updateCompositeBuffer += _j1441.performanceData.updateCompositeBuffer;
_j1441.performanceDataAccumulated.updateEasyCamAutoTracking += _j1441.performanceData.updateEasyCamAutoTracking;
_j1441.performanceDataAccumulated.drawCursorToBuffer += _j1441.performanceData.drawCursorToBuffer;
_j1441.performanceDataAccumulated.updateBlurEffect += _j1441.performanceData.updateBlurEffect;
_j1441.performanceDataAccumulated.applyCameraProjection += _j1441.performanceData.applyCameraProjection;
_j1441.performanceDataAccumulated.drawLayersWithBlur += _j1441.performanceData.drawLayersWithBlur;
_j1441.performanceDataAccumulated.other += _j1441.performanceData.other;
_j1441.performanceDataAccumulated.sampleCount++;
}
_j35();
if (_j646) {
if (_j565 && !_j657) {
_j656 = millis();
_j657 = true;
if (window.DEBUG_MODE) console.log(`[⏸️ Countdown 开始]`);
} else if (!_j565 && _j657) {
const _j785 = millis() - _j656;
const _j786 = _j647;
_j647 += _j785;
_j657 = false;
if (window.DEBUG_MODE) console.log(`[▶️ Countdown 结束] 补偿时间: ${_j785.toFixed(0)}ms`);
if (_j648 < recordingData.events.length) {
const _j787 = recordingData.events[_j648];
const _j788 = _j787.m || _j787.type;
const _j789 = _j788 === 'mp' || _j788 === 'mousePressed';
const _j790 = _j787.t !== undefined ? _j787.t : _j787.time;
const _j791 = (millis() - _j647) * _j649;
const _j792 = _j790 - _j791;
if (_j789 || _j792 <= 0 || _j792 < 100) {
if (window.DEBUG_MODE && _j789) {
console.log(`[🔧 Countdown 结束后立即处理] mousePressed，时间差: ${_j792.toFixed(0)}ms`);
}
_j196(_j787);
_j648++;
}
}
}
}
const _j793 = _j646 ? _j654 : (mouseIsPressed || (typeof window !== 'undefined' && window._touchDrawing && _j564));
const _j794 = (brushMode == 3 || brushMode == 4 || brushMode == 5) ? _j793 : (_j793 && _j547 > 0);
const _j795 = _j646 || (_j559 >= 0 && _j559 < width && _j560 >= 0 && _j560 < height) || (_j564 && (mouseIsPressed || (typeof window !== 'undefined' && window._touchDrawing)));
if (typeof window.drawLoopCount === 'undefined') {
window.drawLoopCount = 0;
window.drawLoopCheckpoints = [];
}
if (_j794 && _j795) {
window.drawLoopCount++;
if (_j587 === 0) {
crandomDebugger.checkpoint('draw_首次進入', 'draw');
}
_j587++;
let _j512, _j513;
if (_j646) {
_j512 = _j650;
_j513 = _j651;
} else {
_j512 = _j559;
_j513 = _j560;
}
if (_j587 % 2 === 0 && _j592) {
pathPoints.push({
x: _j512,
y: _j513
});
}
if (_j584) {
_j585.push({
x: _j512,
y: _j513,
t: millis(),
pressure: force
});
}
const _j796 = strokeSeed + _j587 * 100000000;
randomSeed(_j796);
if (brushMode === 3) {
let _j797 = crandom.random(0, 1);
let _j798 = crandom.random(150, 250);
let _j799 = _j797 > 0.1 ? noise(_j512 * 0.01, _j513 * 0.01) * 150 : _j798;
_j526 = (_j526 * 0.3) + (_j799 * 0.7);
} else {
let _j797 = crandom.random(0, 1);
let _j798 = crandom.random(20, 50);
let _j799 = _j797 > 0.3 ? noise(_j512 * 0.01, _j513 * 0.01) * 10 : _j798;
_j526 = (_j526 * 0.6) + (_j799 * 0.4);
}
_j547 -= randStep;
_j547 = max(1, _j547);
_j541 = _j547;
if (_j568 && _j587 >= 8) {
const _j800 = _j646 ? (typeof _playbackPenPressure !== 'undefined' ? _playbackPenPressure : -1) : _j578;
const _j801 = baseBrushSize;
if (_j800 >= 0.3) {
const _j802 = [0.1, 0.25, 0.5, 1, 2, 3, 5, 10];
const _j803 = _j580 || window._strokeStartBaseBrushSize || 1;
let _j804 = _j802.indexOf(_j803);
if (_j804 === -1) {
_j804 = _j802.findIndex(s => s >= _j803);
if (_j804 === -1) _j804 = _j802.length - 1;
}
let _j805;
if      (_j800 < 0.5) _j805 = 1;
else if (_j800 < 0.7) _j805 = 2;
else                     _j805 = 3;
const _j806 = Math.min(_j804 + _j805, _j802.length - 1);
baseBrushSize = _j802[_j806];
} else if (_j800 >= 0) {
baseBrushSize = _j580 || window._strokeStartBaseBrushSize || baseBrushSize;
}
if (baseBrushSize !== _j801 && _j801 > 0) {
const _j807 = Math.pow(baseBrushSize / _j801, 0.6);
_j547 *= _j807;
initialSize *= _j807;
}
}
if (_j547 <= _j548 && !_j565 && brushMode != 3 && brushMode != 4 && brushMode != 5) {
_j565 = true;
_j586 = 0;
}
_j447 = _j512;
_j448 = _j513;
_j546 = map(noise(_j447 * 0.01, _j448 * 0.01), 0, 1, -pathRotation, pathRotation);
if (brushMode !== 3) {
const _j808 = strokeSeed + _j587 * 10000000;
randomSeed(_j808);
const _j809 = crandom.random(pathRotation * 0.5, pathRotation);
const _j810 = crandom.random(pathRotation * 0.5, pathRotation);
const _j502 = -10;
_j447 += _j809 * (cos(_j546)) + _j502;
_j448 += _j810 * (sin(_j546)) + _j502;
}
if (_j638) {
const _j811 = (brushMode === 3) ? _j447 : Math.round(_j447);
const _j812 = (brushMode === 3) ? _j448 : Math.round(_j448);
const _j813 = { x: _j811, y: _j812 };
if (_j568 && _j577) _j813.p = Math.round(_j578 * 1000) / 1000;
_j190("md", _j813);
if (typeof window.recordedMouseDraggedCount !== 'undefined') {
window.recordedMouseDraggedCount++;
}
}
_j561 = _j447;
_j562 = _j448;
let _j310 = newBufferBlack;
if (_j587 === 1) {
crandomDebugger.checkpoint('brush_首次繪製前', 'brush');
}
const _j814 = dist(_j447, _j448, _j556, _j557);
const _j815 = 1;
if (_j814 > _j815) {
if (brushMode == 4 && _j587 < expectedStrokeLength) {
_j59(_j310, _j447, _j448, _j556, _j557);
}
if ((brushMode == 1 || brushMode == 7) && _j587 < expectedStrokeLength) {
let _j816 = expectedStrokeLength > 0 ? min(_j587 / expectedStrokeLength, 1.0) : 0;
let _j817 = crandom.random(0, 1);
if (_j817 > 0.9 && whiteBrushMode == 0 && !brushModeSP && baseBrushSize >= 1.5) {
if (_j587 > 5 && baseBrushSize < 6.0) _j57(_j310, _j447, _j448);
}
_j58(_j310, _j447, _j448, _j816, targetflyBrushType, targetmainStrokeDir);
}
if ((brushMode == 2) && _j587 < expectedStrokeLength) {
let _j816 = expectedStrokeLength > 0 ? min(_j587 / expectedStrokeLength, 1.0) : 0;
let _j817 = crandom.random(0, 1);
if (_j817 > 0.8 && whiteBrushMode == 0 && baseBrushSize >= 1 && _j816 < 0.6) {}
_j61(_j310, _j447, _j448, _j816, targetflyBrushType, targetmainStrokeDir);
}
if (brushMode == 3 && _j587 < expectedStrokeLength) {
_j64(_j310, _j447, _j448, _j556, _j557);
if (crandom.random(0, 1) > 0.4) _j57(_j310, _j447, _j448);
}
if (brushMode == 5 && _j587 < expectedStrokeLength) {
if (crandom.random(0, 1) > 0.05) _j57(_j310, _j447, _j448);
}
if (brushMode == 6 && _j587 < expectedStrokeLength) {
let _j816 = expectedStrokeLength > 0 ? min(_j587 / expectedStrokeLength, 1.0) : 0;
_j65(_j310, _j447, _j448, _j816, targetflyBrushType, targetmainStrokeDir);
}
}
if (_j587 === 1) {
crandomDebugger.checkpoint('brush_首次繪製後', 'brush');
}
_j556 = _j447;
_j557 = _j448;
if (_j646) {
_j652 = _j650;
_j653 = _j651;
}
}
const _j818 = _j646 ? _j654 : (mouseIsPressed || (typeof window !== 'undefined' && window._touchDrawing && _j564));
const _j819 = (brushMode == 3 || brushMode == 4 || brushMode == 5) ? _j818 : (_j818 && _j547 > 0);
if (_j819) {
if (_j588 === 0) {
crandomDebugger.checkpoint('shader_首次更新前', 'shader');
}
force = 1.0;
if (brushMode == 4) force = force * 0.4;
const _j310 = newBufferBlack;
_j30(_j310, force);
_j588++;
if (_j588 === 1) {
crandomDebugger.checkpoint('shader_首次更新後', 'shader');
}
} else if (_j565 && _j586 < maxUpdates) {
force = map(_j586, 0, maxUpdates, 1.0, 0.0);
if (brushMode == 4) force = force * 0.4;
const _j310 = newBufferBlack;
_j30(_j310, force);
_j586++;
_j588++;
} else if (_j565 && _j586 >= maxUpdates) {
_j112('art', 'Stroke complete', {
Status: 'Countdown complete, transferred to static layer'
});
_j39();
_j565 = false;
}
if (_j645 == 1 && _j646 && !_j689) {
_j185();
}
if (_j645 == 1 && !_j646 && _j689) {
_j186();
}
if (_j689) {
_j187();
if (_j645 == 1) {
frameRate(10);
}
}
if (_j645 == 0) {
frameRate(60);
}
_j146();
if (_j724) {
_j724 = false;
const _j820 = drawingSeed;
randomSeed(_j725);
noiseSeed(_j725);
let scanBounds = pendingBugBounds ? {
...pendingBugBounds
} : null;
if (!scanBounds) {
if (typeof allBrushStrokes !== 'undefined' && allBrushStrokes.length > 0) {
const lastStroke = allBrushStrokes[allBrushStrokes.length - 1];
if (lastStroke.bounds) {
scanBounds = {
...lastStroke.bounds
};
} else if (lastStroke.points && lastStroke.points.length > 0) {
let minX = lastStroke.points[0].x;
let maxX = lastStroke.points[0].x;
let minY = lastStroke.points[0].y;
let maxY = lastStroke.points[0].y;
for (let pt of lastStroke.points) {
if (pt.x < minX) minX = pt.x;
if (pt.x > maxX) maxX = pt.x;
if (pt.y < minY) minY = pt.y;
if (pt.y > maxY) maxY = pt.y;
}
scanBounds = {
minX,
maxX,
minY,
maxY
};
}
}
}
if (typeof _j18 === 'function') {
_j18(_j632, scanBounds);
}
randomSeed(_j820);
noiseSeed(_j820);
_j725 = 0;
pendingBugBounds = null;
}
if (typeof window !== 'undefined' && window.pendingEffectControlScanQueue && window.pendingEffectControlScanQueue.length > 0) {
const _j821 = window.pendingEffectControlScanQueue.shift();
if (_j821 && typeof _j18 === 'function') {
let scanBounds = _j821.scanBounds;
const action = _j821.action;
const shapeType = _j821.shapeType;
const bugsSize = _j821.bugsSize !== undefined ? _j821.bugsSize : 10.0;
const scanSeed = _j821.scanSeed;
const recordedRandomCount = _j821.recordedRandomCount;
const targetPoints = _j821.targetPoints || null;
if (typeof window !== 'undefined') {
window.bugsSize = bugsSize;
const _j822 = document.getElementById('bugs-size');
const _j823 = document.getElementById('bugs-size-value');
if (_j822 && _j823) {
_j822.value = bugsSize;
_j823.textContent = bugsSize;
}
window._scanProcessedPlaybackCount = (window._scanProcessedPlaybackCount || 0) + 1;
}
if (action === 'scan-current' && !scanBounds) {
if (typeof pendingBugBounds !== 'undefined' && pendingBugBounds !== null) {
scanBounds = {
...pendingBugBounds
};
} else if (typeof allBrushStrokes !== 'undefined' && allBrushStrokes.length > 0) {
const lastStroke = allBrushStrokes[allBrushStrokes.length - 1];
if (lastStroke.bounds) {
scanBounds = {
...lastStroke.bounds
};
}
}
}
if (typeof window !== 'undefined') {
window.currentScanEvent = {
action: action,
shapeType: shapeType,
scanSeed: scanSeed,
recordedRandomCount: recordedRandomCount
};
}
const _j824 = seed;
if (scanSeed) {
randomSeed(scanSeed);
noiseSeed(scanSeed);
}
_j18(_j632, scanBounds, shapeType, targetPoints);
if (_j824) {
randomSeed(_j824);
noiseSeed(_j824);
}
if (typeof window !== 'undefined') {
_j112('playback', '🔁 Effect Control: Scan (processed)', {
Index: window._scanProcessedPlaybackCount || 0,
Action: action,
ShapeType: shapeType,
BugsSize: bugsSize,
HasBounds: !!scanBounds
});
window.currentScanEvent = null;
window.lastEffectControlProcessTime = millis();
}
}
}
}
function mousePressed(e) {
if (_j646) {
return;
}
if (_j581) {
return;
}
if (_j570) {
if (_j572 === 'rect') {
_j573 = { x1: mouseX - 10, y1: mouseY - 10 };
} else if (_j572 === 'polygon') {
_j574.push({ x: mouseX - 10, y: mouseY - 10 });
if (typeof _j93 === 'function') _j93();
}
return false;
}
_j559 = _j189(mouseX);
_j560 = _j189(mouseY);
pmouseX = mouseX;
pmouseY = mouseY;
_j561 = _j559;
_j562 = _j560;
_j650 = _j559;
_j651 = _j560;
_j652 = _j559;
_j653 = _j560;
if (typeof _j579 !== 'undefined') {
_j579[0] = _j579[1] = _j579[2] = 0;
}
const _j825 = 300;
if (_j559 < -_j825 || _j559 > width + _j825 ||
_j560 < -_j825 || _j560 > height + _j825) {
return;
}
crandom.reset();
crandomDebugger.resetStroke();
window.drawLoopCount = 0;
window.recordedMouseDraggedCount = 0;
if (_j638) {
_j642++;
}
if (_j638) {
console.log(`🎬 錄製開始 [第 ${_j642} 筆]`);
}
strokeSeed = int(crandom.random(100000000, 999999999));
crandomDebugger.checkpoint('mousePressed_開始', 'mousePressed');
_j40();
randomSeed(strokeSeed);
noiseSeed(strokeSeed);
_j112('art', 'New stroke started', {
Seed: strokeSeed,
Mode: `Brush mode ${brushMode}`,
Position: `(${_j559.toFixed(0)}, ${_j560.toFixed(0)})`
});
_j665++;
_j589 = _j587;
_j526 = 0;
_j587 = 0;
if (_j568 && _j580 !== null) {
baseBrushSize = _j580;
}
if (typeof _j1060 !== 'undefined') {
_j1060 = [];
}
if (typeof _j1061 !== 'undefined') {
_j1061 = 0;
}
_j533 = crandom.random(0.5, 0.99);
_j534 = crandom.random(-0.02, 0.02);
_j535 = crandom.random(-0.05, 0.05);
_j536 = crandom.random(-0.05, 0.05);
explodeStart = crandom.random(0, 1) > 0.8 ? 1 : 0;
explodeEnd = crandom.random(0, 1) > 0.8 ? 1 : 0;
targetflyBrushType = max(0, int(crandom.random(-1, 3)));
targetmainStrokeDir = max(0, int(crandom.random(-1, 3)));
brushDir = int(crandom.random(0, 4));
indiffusionStrength = _j189(crandom.random(0.4, 0.5));
if (brushMode == 3 || brushMode == 4) indiffusionStrength = _j189(crandom.random(0.2, 0.3));
else if (brushMode == 5) indiffusionStrength = _j189(crandom.random(0.25, 0.35));
indiffusionStrength = 0.45;
let _j826 = "";
if (baseBrushSize <= 1.5) explodeStart = 0, explodeEnd = 0;
let _j827 = `頭${explodeStart === 1 ? "E" : "N"} ｜ 尾${explodeEnd === 1 ? "E" : "N"}`;
effect3Brightness = crandom.random(0.5, 0.9);
colorIndex = int(crandom.random(0, 4));
shapeType = int(crandom.random(0, 4));
brushPaintCtlNoisebyFrame = max(noise(0), 0, 1, 0.2, 0.8);
brushPaintInterpolationOffset = int(crandom.random(-2, 4));
brushPaintOldRInitial = crandom.random(0, 1) > 0.6 ? 0.5 : 0;
if (_j638) {
if (_j644) {
if (_j639 === 0) {
_j639 = millis();
_j112('recording', '⏱️ Start timing', {
Status: 'First stroke recording started'
});
} else {
const _j828 = millis() - _j641;
if (_j828 > 0) {
_j643 += _j828;
_j112('recording', '⏸️ Skip interval', {
Interval: `${_j828.toFixed(0)}ms`,
Accumulated: `${_j643.toFixed(0)}ms`
});
}
}
_j644 = false;
} else {
const _j828 = millis() - _j641;
_j643 += _j828;
_j112('recording', '⏸️ Skip interval', {
Interval: `${_j828.toFixed(0)}ms`,
Accumulated: `${_j643.toFixed(0)}ms`
});
}
_j640 = {
strokeSeed: strokeSeed,
mouseCountStart: _j589,
colorIndex: colorIndex,
shapeType: shapeType,
useSharpen: useSharpen,
brushMode: brushMode,
indiffusionStrength: indiffusionStrength,
whiteBrushMode: whiteBrushMode,
brushColorMode: brushColorMode,
metalInk: (brushColorMode === 1 && _j527) ? _j527 : undefined,
customBrushColor: (brushColorMode === 33 && typeof customBrushColor !== 'undefined') ? [customBrushColor[0], customBrushColor[1], customBrushColor[2]] : undefined,
phasorVel: phasorVel,
explodeStart: explodeStart,
explodeEnd: explodeEnd,
whiteMaxOpacity: _j189(_j533),
hueShift: _j189(_j534),
satShift: _j189(_j535),
briShift: _j189(_j536),
targetflyBrushType: targetflyBrushType,
targetmainStrokeDir: targetmainStrokeDir,
brushDir: brushDir,
ctlNoise: ctlNoise,
penSketchNoiseBase: brushMode === 4 ? penSketchNoiseBase : undefined,
penSketchStrokeWeight: brushMode === 4 ? penSketchStrokeWeight : undefined,
brushPaintCtlNoisebyFrame: brushPaintCtlNoisebyFrame,
brushPaintInterpolationOffset: brushPaintInterpolationOffset,
brushPaintOldRInitial: brushPaintOldRInitial,
keyBlendMode: keyBlendMode,
useSpectralMix: useSpectralMix,
maskData: _j575 || undefined
};
}
if (_j593 === 1) {
pathRotation = 0;
} else if (_j593 === 2) {
pathRotation = _j189(crandom.random(5, 10));
} else if (_j593 === 3) {
pathRotation = _j189(crandom.random(10, 25));
}
if (brushMode === 1) {
initialSize = _j189(crandom.random(20, 24) * baseBrushSize);
spraySize = 3 * baseBrushSize;
if (baseBrushSize > 5.0) spraySize = 1.5 * baseBrushSize;
randStep = 0.05;
maxUpdates = 30;
_j537 = 15;
_j594 = 5;
_j539 = 0.6;
_j540 = 0.5;
} else if (brushMode === 2) {
initialSize = _j189(crandom.random(20, 24) * baseBrushSize);
spraySize = 1 * baseBrushSize;
randStep = 0.05;
maxUpdates = 10;
_j537 = 10;
_j594 = 10;
_j539 = 0.3;
_j540 = 0.5;
} else if (brushMode === 3) {
initialSize = crandom.random(2, 4) * baseBrushSize;
spraySize = 10 * baseBrushSize;
_j594 = 3;
randStep = 0.05;
maxUpdates = 10;
} else if (brushMode === 4) {
initialSize = crandom.random(6, 9) * baseBrushSize;
spraySize = 1 * baseBrushSize;
_j594 = 5;
randStep = 0.05;
maxUpdates = 10;
penSketchNoiseBase = noise(_j559 * 1, _j560 * 1);
penSketchStrokeWeight = crandom.random(0, 1) > 0.95 ? 1.2 : 0.8;
expectedStrokeLength = 100;
_j539 = 0.6;
_j540 = 0.5;
} else if (brushMode === 5) {
initialSize = crandom.random(10, 14) * baseBrushSize;
spraySize = 10;
_j594 = 1;
randStep = 0.05;
maxUpdates = 10;
_j537 = 10;
_j539 = 0.6;
_j540 = 0.5;
} else if (brushMode === 6) {
initialSize = crandom.random(10, 14) * baseBrushSize;
spraySize = 10;
_j594 = 1;
randStep = 0.05;
maxUpdates = 10;
_j537 = 10;
_j539 = 0.6;
_j540 = 0.5;
} else {
initialSize = crandom.random(30, 40);
maxUpdates = 10;
randStep = 0.05;
}
if (useSharpen >= 3.5) {
maxUpdates = 20;
_j112('system', '⚡️ Ink Effect G active, maxUpdates set to 5', {
Status: 'Performance Optimization'
});
}
if (brushMode == 4) {
expectedStrokeLength = 400;
} else {
expectedStrokeLength = 400;
}
if (_j638 && _j640) {
_j640.initialSize = initialSize;
_j640.spraySize = spraySize;
_j640.step = _j537;
_j640.step2 = _j594;
_j640.randStep = randStep;
_j640.maxUpdates = maxUpdates;
_j640.pathRotation = pathRotation;
_j640.spring = _j539;
_j640.friction = _j540;
_j640.baseBrushSize = baseBrushSize;
_j640.expectedStrokeLength = expectedStrokeLength;
_j640.effect3Brightness = _j189(effect3Brightness);
}
_j547 = initialSize;
_j541 = _j547;
_j545 = _j541;
_j563 = initialSize;
window._strokeStartBaseBrushSize = baseBrushSize;
if (_j568 && _j580 === null) _j580 = baseBrushSize;
_j558 = 0;
x = _j559;
y = _j560;
_j542 = 0;
_j543 = 0;
_j544 = 0;
_j555 = 0;
_j549 = 0;
if (typeof _j61 !== 'undefined') {
_j61.lastAngle = 0;
_j61.lastMovementAngle = 0;
}
if (typeof _j63 === 'function') {
_j63();
}
if (typeof _j65 !== 'undefined') {
_j65.lastAngle = 0;
_j65.lastMovementAngle = 0;
}
_j556 = _j559;
_j557 = _j560;
_j564 = true;
_j565 = false;
_j586 = 0;
_j588 = 0;
_j566 = true;
_j567 = false;
startX = _j559;
startY = _j560;
pathPoints = [{
x: _j559,
y: _j560
}];
_j592 = true;
drawingSeed = int(crandom.random(1000000, 9999999));
if (brushMode == 7) brushModeSP = true;
else brushModeSP = false;
randomSeed(drawingSeed);
noiseSeed(drawingSeed);
crandomDebugger.checkpoint('mousePressed_結束', 'mousePressed');
if (_j638 && _j640) {
_j640.mouseX = _j559;
_j640.mouseY = _j560;
_j640.drawingSeed = drawingSeed;
_j640.brushModeSP = brushModeSP;
if (_j568 && _j577) _j640.hasPressure = true;
_j640.forceMapParams = {
randomSeed1: _j189(_j623[0]),
randomSeed2: _j189(_j623[1]),
randomSeed3: _j189(_j623[2]),
randomSeed4: _j189(_j623[3]),
scale1: _j189(_j624[0]),
scale2: _j189(_j624[1]),
scale3: _j189(_j624[2]),
amplitude1: _j189(_j625[0]),
amplitude2: _j189(_j625[1]),
amplitude3: _j189(_j625[2]),
phase1: _j189(_j626[0]),
phase2: _j189(_j626[1]),
phase3: _j189(_j626[2]),
vortexScale1: _j189(_j627[0]),
vortexScale2: _j189(_j627[1]),
clusterScale1: _j189(_j628[0]),
clusterScale2: _j189(_j628[1])
};
const _j829 = (brushMode === 3) ? _j559 : Math.round(_j559);
const _j830 = (brushMode === 3) ? _j560 : Math.round(_j560);
_j190("mp", {
x: _j829,
y: _j830,
strokeData: _j640
});
}
}
function mouseReleased() {
if (_j646) {
return;
}
if (_j570 && _j572 === 'rect' && _j573 && _j573.x1 !== undefined) {
const mx = mouseX - 10, my = mouseY - 10;
const x1 = Math.min(_j573.x1, mx);
const y1 = Math.min(_j573.y1, my);
const x2 = Math.max(_j573.x1, mx);
const y2 = Math.max(_j573.y1, my);
if (Math.abs(x2 - x1) > 5 && Math.abs(y2 - y1) > 5) {
_j573 = { x1: x1, y1: y1, x2: x2, y2: y2 };
drawMaskRect(x1, y1, x2, y2);
_j575 = { action: "rect", x1: x1, y1: y1, x2: x2, y2: y2 };
_j570 = false;
const toggle = document.getElementById('mask-mode-toggle');
if (toggle) toggle.checked = false;
if (typeof _j93 === 'function') _j93();
window.resetBrushPositionToMouse();
}
return;
}
if (!_j564) {
return;
}
if (_j584) {
_j585.push({ stroke: true, t: millis() });
}
const _j831 = crandom.getCount();
const _j832 = _j559;
const _j833 = _j560;
const _j834 = Math.round(constrain(_j832, 0, width));
const _j835 = Math.round(constrain(_j833, 0, height));
_j190("mr", {
x: _j834,
y: _j835
});
crandomDebugger.checkpoint('mouseReleased', 'mouseReleased');
const randomCount = crandom.getCount();
const _j836 = randomCount - _j831;
const _j837 = window.drawLoopCount || 0;
const _j838 = window.recordedMouseDraggedCount || 0;
if (_j638) {
console.log(`   Draw: ${_j837} | random(): ${randomCount}`);
}
window.drawLoopCount = 0;
window.recordedMouseDraggedCount = 0;
if (_j638) {
crandomDebugger.saveStroke('recording', _j642);
}
if (_j638) {
_j641 = millis();
_j112('recording', 'Stroke ended', {
FinalSize: _j547.toFixed(2),
CountdownStatus: _j565 ? 'In progress' : 'Not started',
'brushMode': brushMode,
'OutsideCanvas': (_j559 < 0 || _j559 >= width || _j560 < 0 || _j560 >= height),
'RandomCalls': randomCount
});
}
if (typeof _j1060 !== 'undefined' && _j1060.length > 0) {
_j1060 = _j1060.filter(_j1580 => _j1580.radius > 0);
}
if (!_j565) {
_j565 = true;
_j586 = 0;
}
}
function keyPressed() {
if (key === 'Enter') {
_j126();
return;
}
if (key === 'f' || key === 'F') {
if (_j689) {
_j186();
} else {
_j185();
}
return;
}
if (key === ' ') {
_j175();
console.clear();
let _j839 = _j242.length;
_j242 = [];
window.bugsDataTextureCache = null;
window.bugsMaskTextureCache = null;
_j112('system', '🧹 Clear canvas', {
'Status': 'Cleared (brush settings preserved)',
'虫咬点': `${_j839} 个`
});
return false;
}
}
function _j37() {
const _j470 = doMoving && _j661 && _j660 !== null && _j646 && _j662;
const _j840 = (_j646 && _j470) || (!_j646 && (_j678 || _j682[0] !== 0 || _j682[40] !== 0 || _j682[80] !== 0 || _j682[120] !== 0));
if (_j840) {
if (!_j678) {
_j678 = true;
_j679 = millis();
_j680[0] = _j682[0];
_j680[40] = _j682[40];
_j680[80] = _j682[80];
_j680[120] = _j682[120];
}
const _j437 = millis() - _j679;
const _j438 = Math.min(_j437 / _j677, 1.0);
const _j841 = _j646 ? _j681 : {
0: 0,
40: 0,
80: 0,
120: 0
};
_j682[0] = lerp(_j680[0], _j841[0], _j438);
_j682[40] = lerp(_j680[40], _j841[40], _j438);
_j682[80] = lerp(_j680[80], _j841[80], _j438);
_j682[120] = lerp(_j680[120], _j841[120], _j438);
if (_j438 >= 1.0) {
_j682[0] = _j841[0];
_j682[40] = _j841[40];
_j682[80] = _j841[80];
_j682[120] = _j841[120];
if (!_j646) {
_j678 = false;
}
}
} else if (!_j646 && !_j678) {
_j682[0] = 0;
_j682[40] = 0;
_j682[80] = 0;
_j682[120] = 0;
}
}
function updateBlurEffect() {
const _j470 = doMoving && _j661 && _j660 !== null && _j646 && _j662;
const _j842 = _j646;
const _j843 = _j842 ? _j654 : (mouseIsPressed || (typeof window !== 'undefined' && window._touchDrawing && _j564));
const _j844 = (brushMode == 3 || brushMode == 4 || brushMode == 5) ? _j843 : (_j843 && _j547 > 0);
if (!doMoving) {
_j684[0] = 0;
_j684[40] = 0;
_j684[80] = 0;
_j684[120] = 0;
return;
}
if (_j842) {
if (_j688) {
crandomDebugger.checkpoint('updateBlurEffect_開始生成', 'blur');
_j683[0] = _j189(max(0, crandom.random(-5, 5)));
_j683[40] = _j189(max(0, crandom.random(-5, 5)));
_j683[80] = _j189(max(0, crandom.random(-5, 5)));
_j683[120] = _j189(max(0, crandom.random(-5, 5)));
crandomDebugger.checkpoint('updateBlurEffect_完成生成', 'blur');
_j685 = millis();
_j688 = false;
}
_j687 = _j843;
} else {
_j687 = false;
_j688 = false;
}
let _j845 = 0;
if (_j842) {
if (_j844) {
const _j437 = millis() - _j685;
const _j438 = min(1.0, _j437 / _j686);
_j845 = _j438;
} else if (_j565) {
const _j846 = map(_j586, 0, maxUpdates, 1.0, 0.0);
_j845 = _j846;
} else {
_j845 = 0;
}
if (_j470 && _j660 !== null) {
const _j434 = _j660.getDistance();
const _j430 = PI / 3;
const _j449 = height / (2 * tan(_j430 / 2));
const _j450 = 1.1;
const _j451 = 1.4;
const _j453 = _j449 / _j434;
const _j847 = _j451 - _j450;
const _j848 = (_j453 - _j450) / _j847;
const _j849 = constrain(_j848, 0.0, 1.0);
const _j850 = pow(_j849, 0.5);
_j845 = _j845 * _j850;
}
}
_j684[0] = _j683[0] * _j845;
_j684[40] = _j683[40] * _j845;
_j684[80] = _j683[80] * _j845;
_j684[120] = _j683[120] * _j845;
}
function drawLayersWithBlur() {
const _j470 = doMoving && _j661 && _j660 !== null && _j646 && _j662;
const _j500 = (typeof _j571 !== 'undefined' && _j571) ||
(typeof _j570 !== 'undefined' && _j570);
const _j501 = (typeof window !== 'undefined' && window.testMode === true);
const _j497 = ((_j564 || _j565) && _j586 < maxUpdates && _j592) || _j500 || _j501;
const _j851 = _j242.length > 0 && typeof _j21 === 'function';
const _j852 = false;
const _j853 = (typeof doEffect === 'undefined' || doEffect !== false) && (distortShaderEnabled || rsEnabled || cellularEnabled || whiteDotEnabled || grainEnabled) && _j523 && _j517;
if (_j518 && _j517) {
_j180();
}
_j630.begin();
clear();
if (_j853) {
let _j854 = _j632;
if (_j851) {
window.tempMetallicBuffer.begin();
clear();
imageMode(CENTER);
image(_j632, 0, 0, width, height);
window.tempMetallicBuffer.end();
_j21(_j636, window.tempMetallicBuffer);
_j854 = _j636;
}
background(canvasBackgroundColor[0], canvasBackgroundColor[1], canvasBackgroundColor[2]);
shader(_j523);
_j523.setUniform("rect", [0, 0, width * _j516, height * _j516]);
_j523.setUniform("tex0", _j854);
_j523.setUniform("forceMap", _j517);
_j523.setUniform("time", millis() * 0.005);
_j523.setUniform("backgroundColor", [
canvasBackgroundColor[0] / 255.0,
canvasBackgroundColor[1] / 255.0,
canvasBackgroundColor[2] / 255.0
]);
if (distortShaderEnabled) {
_j523.setUniform("distortEnabled", 1.0);
_j523.setUniform("displacementB", distortDisplacementB);
_j523.setUniform("displacementC", distortDisplacementC);
_j523.setUniform("showFbmMask", distortShowFbmMask);
_j523.setUniform("fbmSeed1", _j623[0] || 100);
_j523.setUniform("fbmSeed2", _j623[1] || 200);
_j523.setUniform("fbmSeed3", _j623[2] || 300);
_j523.setUniform("fbmSeed4", _j623[3] || 400);
} else {
_j523.setUniform("distortEnabled", 0.0);
}
if (rsEnabled) {
_j523.setUniform("rsEnabled", 1.0);
_j523.setUniform("rsFrequency", _j598);
_j523.setUniform("rsWaveSpeed", _j599);
_j523.setUniform("rsStrength", _j600);
_j523.setUniform("rsGradientMix", _j601);
_j523.setUniform("rsScale", _j602);
} else {
_j523.setUniform("rsEnabled", 0.0);
}
_j523.setUniform("cellularEnabled", cellularEnabled ? 1.0 : 0.0);
_j523.setUniform("cellularScale", _j603);
_j523.setUniform("cellularSeed", _j604);
_j523.setUniform("whiteDotDensity", whiteDotEnabled ? _j605 : 0.0);
_j523.setUniform("grainAmount", grainEnabled ? _j606 : 0.0);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
} else {
imageMode(CENTER);
image(_j632, 0, 0, width, height);
if (_j851) {
window.tempMetallicBuffer.begin();
clear();
imageMode(CENTER);
image(_j630, 0, 0, width, height);
window.tempMetallicBuffer.end();
_j21(_j636, window.tempMetallicBuffer);
imageMode(CENTER);
image(_j636, 0, 0, width, height);
}
}
_j630.end();
if (_j614 && _j615) {
const data = _j615;
const bounds = data.bounds;
const _j855 = {
rect: [0, 0, width * _j516, height * _j516],
blendType: data.blendType,
blendVol: _j621.blendVol * (1 + data.iterations * 0.1),
radSeed: data.seed * 0.001,
strokeBounds: [bounds.minX, bounds.minY, bounds.maxX, bounds.maxY],
pixD: _j621.pixD,
blendA: _j621.blendA,
blendB: _j621.blendB,
directVol: _j621.directVol,
snoiseVol: _j621.snoiseVol,
gobalStyle: _j621.gobalStyle,
vline: 5,
hline: 5,
cellT: 1.0,
colorDeep: _j621.colorDeep,
whiteDot: _j621.whiteDot,
doBigShape: _j621.doBigShape,
doMask: _j621.doMask,
multiDir: _j621.multiDir,
drawTime: _j621.drawTime,
seed: _j621.seed,
iTime: millis() * 0.001
};
if (typeMapBuffer && _j525) {
pingPongBuffer.begin();
clear();
shader(_j525);
for (const [key, val] of Object.entries(_j855)) {
_j525.setUniform(key, val);
}
_j525.setUniform('tex0', typeMapBuffer);
_j525.setUniform('lastStrokeTex', _j637);
_j525.setUniform('lastStrokeOnly', _j622 ? 1 : 0);
_j525.setUniform('isTypeMapMode', 1);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
pingPongBuffer.end();
typeMapBuffer.begin();
clear();
background(0);
imageMode(CENTER);
image(pingPongBuffer, 0, 0, width, height);
typeMapBuffer.end();
}
if (_j525) {
_j632.begin();
clear();
imageMode(CENTER);
image(oldBuffer, 0, 0, width, height);
_j632.end();
oldBuffer.begin();
shader(_j525);
for (const [key, val] of Object.entries(_j855)) {
_j525.setUniform(key, val);
}
_j525.setUniform('tex0', _j632);
_j525.setUniform('lastStrokeTex', _j637);
_j525.setUniform('lastStrokeOnly', _j622 ? 1 : 0);
_j525.setUniform('isTypeMapMode', 0);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
oldBuffer.end();
}
if (_j525) {
_j632.begin();
clear();
imageMode(CENTER);
image(finalBuffer, 0, 0, width, height);
_j632.end();
finalBuffer.begin();
shader(_j525);
for (const [key, val] of Object.entries(_j855)) {
_j525.setUniform(key, val);
}
_j525.setUniform('tex0', _j632);
_j525.setUniform('lastStrokeTex', _j637);
_j525.setUniform('lastStrokeOnly', _j622 ? 1 : 0);
_j525.setUniform('isTypeMapMode', 0);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
finalBuffer.end();
}
if (_j525) {
_j632.begin();
clear();
imageMode(CENTER);
image(_j630, 0, 0, width, height);
_j632.end();
_j630.begin();
shader(_j525);
for (const [key, val] of Object.entries(_j855)) {
_j525.setUniform(key, val);
}
_j525.setUniform('tex0', _j632);
_j525.setUniform('lastStrokeTex', _j637);
_j525.setUniform('lastStrokeOnly', _j622 ? 1 : 0);
_j525.setUniform('isTypeMapMode', 0);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
_j630.end();
}
_j614 = false;
_j615 = null;
_j583 = true;
}
if (_j608 && _j525 && flowEffectStrokeBounds) {
const bounds = flowEffectStrokeBounds;
pingPongBuffer.begin();
clear();
imageMode(CENTER);
image(_j630, 0, 0, width, height);
pingPongBuffer.end();
_j630.begin();
shader(_j525);
_j525.setUniform('rect', [0, 0, width * _j516, height * _j516]);
_j525.setUniform('tex0', pingPongBuffer);
_j525.setUniform('lastStrokeTex', _j637);
_j525.setUniform('lastStrokeOnly', _j622 ? 1 : 0);
_j525.setUniform('blendType', _j609);
_j525.setUniform('blendVol', _j621.blendVol * (1 + _j611 * 0.1));
_j525.setUniform('radSeed', _j613 * 0.001);
_j525.setUniform('strokeBounds', [bounds.minX, bounds.minY, bounds.maxX, bounds.maxY]);
_j525.setUniform('pixD', _j621.pixD);
_j525.setUniform('blendA', _j621.blendA);
_j525.setUniform('blendB', _j621.blendB);
_j525.setUniform('directVol', _j621.directVol);
_j525.setUniform('snoiseVol', _j621.snoiseVol);
_j525.setUniform('gobalStyle', _j621.gobalStyle);
_j525.setUniform('vline', 5);
_j525.setUniform('hline', 5);
_j525.setUniform('cellT', 1.0);
_j525.setUniform('colorDeep', _j621.colorDeep);
_j525.setUniform('whiteDot', _j621.whiteDot);
_j525.setUniform('doBigShape', _j621.doBigShape);
_j525.setUniform('doMask', _j621.doMask);
_j525.setUniform('multiDir', _j621.multiDir);
_j525.setUniform('drawTime', _j621.drawTime);
_j525.setUniform('seed', _j621.seed);
_j525.setUniform('iTime', millis() * 0.001);
_j525.setUniform('isTypeMapMode', 0);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
_j630.end();
}
noStroke();
push();
translate(0, 0, _j682[0]);
image(_j630, -width / 2, -height / 2);
pop();
if (_j497) {
push();
translate(0, 0, _j682[40]);
image(_j633, -width / 2, -height / 2);
pop();
}
if (_j646) {
if (showFuturePathPreview) {
_j42();
} else {
_j631.clear();
}
push();
translate(0, 0, _j682[80]);
image(_j631, -width / 2, -height / 2);
pop();
}
if (screenText && _j694) {
_j43();
} else if (currentStrokeHighlight && currentStrokeHighlight.gridParams) {
_j629.clear();
_j629.push();
_j45();
_j44();
_j629.pop();
} else {
_j629.clear();
_j629.push();
_j44();
_j629.pop();
}
const _j856 = (screenText && _j694) ||
(currentStrokeHighlight && currentStrokeHighlight.gridParams) ||
(typeof allBrushStrokes !== 'undefined' && Array.isArray(allBrushStrokes) && allBrushStrokes.length > 0);
if (_j856) {
push();
translate(0, 0, _j682[120]);
image(_j629, -width / 2, -height / 2);
pop();
}
if (_j470) {
pop();
}
}
function drawMaskRect(x1, y1, x2, y2) {
var _j857 = height - y2;
var _j858 = height - y1;
push();
_j569.begin();
resetShader();
camera(0, 0, (height / 2) / tan(PI / 6), 0, 0, 0, 0, 1, 0);
ortho(-width / 2, width / 2, -height / 2, height / 2, 0, 10000);
translate(-width / 2, -height / 2);
background(0);
noStroke();
fill(255);
rectMode(CORNER);
rect(x1, _j857, x2 - x1, _j858 - _j857);
_j569.end();
pop();
_j571 = true;
}
function drawMaskPolygon(points) {
if (points.length < 3) return;
push();
_j569.begin();
resetShader();
camera(0, 0, (height / 2) / tan(PI / 6), 0, 0, 0, 0, 1, 0);
ortho(-width / 2, width / 2, -height / 2, height / 2, 0, 10000);
translate(-width / 2, -height / 2);
background(0);
noStroke();
fill(255);
beginShape();
for (let p of points) {
vertex(p.x, height - p.y);
}
endShape(CLOSE);
_j569.end();
pop();
_j571 = true;
}
function clearMask() {
push();
_j569.begin();
background(255);
_j569.end();
pop();
_j571 = false;
_j574 = [];
_j573 = null;
}
function testMaskRect() {
const cx = width / 2;
const cy = height / 2;
const size = 100;
const x1 = cx - size / 2;
const y1 = cy - size / 2;
_j573 = { x1: x1, y1: y1, x2: x1 + size, y2: y1 + size };
drawMaskRect(x1, y1, x1 + size, y1 + size);
console.log('[Mask] Test rect drawn at center:', x1, y1, size, 'x', size);
}
window.testMaskRect = testMaskRect;
window.clearMask = clearMask;
window.drawMaskRect = drawMaskRect;
window.drawMaskPolygon = drawMaskPolygon;
window.testMode = false;
let _j859 = null;
function _j38(src, _j1214) {
if (!src || !_j1214) return;
_j1214.begin();
clear();
push();
imageMode(CENTER);
image(src, 0, 0, width, height);
pop();
_j1214.end();
}
function enterTestMode() {
if (window.testMode) return;
if (!_j859) {
_j859 = {
oldBuffer: createFramebuffer({ density: _j516 }),
finalBuffer: createFramebuffer({ density: _j516 }),
pingPongBuffer: createFramebuffer({ density: _j516 }),
typeMapBuffer: createFramebuffer({ density: _j516 }),
newBufferBlack: createFramebuffer({ density: _j516 })
};
}
_j38(oldBuffer, _j859.oldBuffer);
_j38(finalBuffer, _j859.finalBuffer);
_j38(pingPongBuffer, _j859.pingPongBuffer);
_j38(typeMapBuffer, _j859.typeMapBuffer);
_j38(newBufferBlack, _j859.newBufferBlack);
_j859.allBrushStrokes = (typeof allBrushStrokes !== 'undefined') ? allBrushStrokes.slice() : null;
_j859.totalStrokeCount = (typeof totalStrokeCount !== 'undefined') ? totalStrokeCount : 0;
_j859.enterMillis = millis();
window.testMode = true;
_j583 = true;
}
function exitTestMode() {
if (!window.testMode) return;
if (_j859) {
_j38(_j859.oldBuffer, oldBuffer);
_j38(_j859.finalBuffer, finalBuffer);
_j38(_j859.pingPongBuffer, pingPongBuffer);
_j38(_j859.typeMapBuffer, typeMapBuffer);
_j38(_j859.newBufferBlack, newBufferBlack);
if (typeof allBrushStrokes !== 'undefined' && _j859.allBrushStrokes) {
allBrushStrokes = _j859.allBrushStrokes.slice();
}
if (typeof totalStrokeCount !== 'undefined') {
totalStrokeCount = _j859.totalStrokeCount;
}
if (typeof currentStrokeHighlight !== 'undefined') currentStrokeHighlight = null;
if (typeof pendingBugBounds !== 'undefined') pendingBugBounds = null;
if (typeof _j591 !== 'undefined') _j591 = null;
if (typeof _j859.enterMillis === 'number' &&
typeof _j643 !== 'undefined' &&
typeof _j638 !== 'undefined' && _j638) {
_j643 += millis() - _j859.enterMillis;
}
}
window.testMode = false;
_j583 = true;
}
window.enterTestMode = enterTestMode;
window.exitTestMode = exitTestMode;
function _j39() {
_j637.begin();
clear();
background(255);
imageMode(CENTER);
image(newBufferBlack, 0, 0);
_j637.end();
_j632.begin();
clear();
shader(_j521);
const _j484 = brushColorMode === 1 ? 1.0 : 0.0;
_j521.setUniform("rect", [0, 0, width * _j516, height * _j516]);
_j521.setUniform("baseTex", finalBuffer);
_j521.setUniform("strokeTex", newBufferBlack);
_j521.setUniform("brushColorMode", float(brushColorMode));
_j521.setUniform("brushCategory", _j484);
_j521.setUniform("whiteMaxOpacity", _j533);
_j521.setUniform("hueShift", _j534);
_j521.setUniform("satShift", _j535);
_j521.setUniform("briShift", _j536);
_j521.setUniform("keyBlendMode", keyBlendMode);
_j521.setUniform("useSharpen", useSharpen);
_j521.setUniform("typeMapTex", typeMapBuffer);
const _j860 = [
canvasBackgroundColor[0] / 255.0,
canvasBackgroundColor[1] / 255.0,
canvasBackgroundColor[2] / 255.0
];
_j521.setUniform("canvasBackgroundColor", _j860);
const _j861 = [
customBrushColor[0] / 255.0,
customBrushColor[1] / 255.0,
customBrushColor[2] / 255.0
];
_j521.setUniform("customBrushColor", _j861);
_j521.setUniform("useSpectralMix", useSpectralMix ? 1.0 : 0.0);
_j521.setUniform("useMask", _j571 ? 1.0 : 0.0);
if (_j571) _j521.setUniform("maskTex", _j569);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
_j632.end();
if (_j524 && typeMapBuffer) {
pingPongBuffer.begin();
clear();
imageMode(CENTER);
image(_j632, 0, 0);
pingPongBuffer.end();
_j632.begin();
clear();
shader(_j524);
_j524.setUniform("rect", [0, 0, width * _j516, height * _j516]);
_j524.setUniform("baseTex", typeMapBuffer);
_j524.setUniform("strokeTex", newBufferBlack);
_j524.setUniform("brushCategory", _j484);
_j524.setUniform("metalKind", (brushColorMode === 1 && _j527 === 1) ? 0.5 : (brushColorMode === 1 && _j527 === 2) ? 1.0 : 0.0);
if (brushColorMode === 1 && _j527 > 0) _j532 = true;
_j524.setUniform("whiteMaxOpacity", _j533);
_j524.setUniform("useMask", _j571 ? 1.0 : 0.0);
if (_j571) _j524.setUniform("maskTex", _j569);
noStroke();
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
_j632.end();
typeMapBuffer.begin();
clear();
background(0);
imageMode(CENTER);
image(_j632, 0, 0, width, height);
typeMapBuffer.end();
_j632.begin();
clear();
imageMode(CENTER);
image(pingPongBuffer, 0, 0);
_j632.end();
}
finalBuffer.begin();
clear();
background(255);
imageMode(CENTER);
image(_j632, 0, 0);
finalBuffer.end();
oldBuffer.begin();
imageMode(CENTER);
blendMode(MULTIPLY);
image(newBufferBlack, 0, 0);
blendMode(BLEND);
oldBuffer.end();
if (_j582 && _j592 && pathPoints.length > 1) {
_j24(oldBuffer);
} else {}
if (typeof gridCommitPrev === 'function') {
try {
gridCommitPrev();
} catch (e) {}
}
newBufferBlack.begin();
clear();
background(255, 255, 255);
newBufferBlack.end();
_j564 = false;
_j565 = false;
_j586 = 0;
_j566 = false;
_j567 = true;
let _j862 = null;
if (pathPoints.length > 0) {
let _j863 = 0,
_j864 = 0;
let minX = pathPoints[0].x;
let maxX = pathPoints[0].x;
let minY = pathPoints[0].y;
let maxY = pathPoints[0].y;
for (let pt of pathPoints) {
_j863 += pt.x;
_j864 += pt.y;
if (pt.x < minX) minX = pt.x;
if (pt.x > maxX) maxX = pt.x;
if (pt.y < minY) minY = pt.y;
if (pt.y > maxY) maxY = pt.y;
}
const _j372 = _j863 / pathPoints.length;
const _j373 = _j864 / pathPoints.length;
_j591 = {
minX,
maxX,
minY,
maxY,
_j372,
_j373,
length: pathPoints.length
};
let gridParams = null;
if (typeof window.__lastGridParams !== 'undefined' && window.__lastGridParams !== null) {
gridParams = {
left: window.__lastGridParams.left,
top: window.__lastGridParams.top,
right: window.__lastGridParams.right,
bottom: window.__lastGridParams.bottom,
effCell: window.__lastGridParams.effCell,
cols: window.__lastGridParams.cols,
rows: window.__lastGridParams.rows,
gridWidth: window.__lastGridParams.gridWidth,
gridHeight: window.__lastGridParams.gridHeight
};
}
allBrushStrokes.push({
points: [...pathPoints],
center: {
x: _j372,
y: _j373
},
bounds: {
minX,
maxX,
minY,
maxY
},
gridParams: gridParams,
timestamp: millis()
});
totalStrokeCount++;
if (allBrushStrokes.length > _j595) {
allBrushStrokes.shift();
}
_j862 = {
minX: _j591.minX,
maxX: _j591.maxX,
minY: _j591.minY,
maxY: _j591.maxY
};
}
pathPoints = [];
_j592 = false;
_j591 = null;
const _j865 = drawingSeed;
let _j866 = _j862;
if (!_j866 && allBrushStrokes.length > 0) {
const lastStroke = allBrushStrokes[allBrushStrokes.length - 1];
if (lastStroke.bounds) {
_j866 = {
...lastStroke.bounds
};
}
}
if (_j866) {
pendingBugBounds = _j866;
} else {
if (allBrushStrokes.length > 0) {
const lastStroke = allBrushStrokes[allBrushStrokes.length - 1];
if (lastStroke.bounds) {
pendingBugBounds = {
...lastStroke.bounds
};
}
}
}
if (_j590 && _j646) {
randomSeed(strokeSeed);
noiseSeed(strokeSeed);
let _j867 = false;
if (_j646 && recordingData && recordingData.events) {
let _j868 = 0;
for (let e of recordingData.events) {
const _j877 = e.m || e.type;
if (_j877 === 'mr' || _j877 === 'mouseReleased') {
_j868++;
}
}
const _j869 = totalStrokeCount;
const _j870 = _j869 >= (_j868 - 12);
_j867 = _j870;
if (_j867) {
const _j871 = crandom.random(0, 1) > 0.1;
if (_j871) {
console.log('全局扫描');
pendingBugBounds = null;
} else {
if (_j866 && !pendingBugBounds) {
console.log('局部扫描');
pendingBugBounds = _j866;
}
}
}
} else if (!_j646) {
_j867 = true;
}
if (_j867) {
_j724 = true;
_j725 = strokeSeed;
if (!_j646 && _j866 && !pendingBugBounds) {
pendingBugBounds = _j866;
}
} else {
if (_j866 && !pendingBugBounds) {
pendingBugBounds = _j866;
}
}
randomSeed(_j865);
noiseSeed(_j865);
}
if (typeof gc !== 'undefined') {
gc();
}
_j583 = true;
}
function _j40() {
if (_j566 && !_j567) {
if (_j564 || _j565) {
_j39();
}
}
}
function _j41() {
if (!recordingData.events || recordingData.events.length === 0) {
return [];
}
const _j872 = [];
const _j873 = 20;
let _j874 = _j648;
let _j869 = null;
const offsetX = typeof _j658 !== 'undefined' ? _j658 : 0;
const offsetY = typeof _j659 !== 'undefined' ? _j659 : 0;
const _j875 = 500;
let _j876 = 0;
while (_j872.length < _j873 && _j874 < recordingData.events.length && _j876 < _j875) {
const event = recordingData.events[_j874];
const _j877 = event.m || event.type;
if (_j877 === 'mp' || _j877 === 'mousePressed') {
_j869 = {
path: [{
x: (event.x + offsetX) - hw,
y: (event.y + offsetY) - hh,
t: event.t || 0
}],
eventIndex: _j874,
data: event.strokeData || event.d || {}
};
} else if ((_j877 === 'md' || _j877 === 'mouseDragged') && _j869) {
_j869.path.push({
x: (event.x + offsetX) - hw,
y: (event.y + offsetY) - hh,
t: event.t || 0
});
} else if ((_j877 === 'mr' || _j877 === 'mouseReleased') && _j869) {
_j869.path.push({
x: (event.x + offsetX) - hw,
y: (event.y + offsetY) - hh,
t: event.t || 0
});
_j872.push(_j869);
_j869 = null;
}
_j874++;
_j876++;
}
return _j872;
}
function _j42() {
if (!_j646 || !recordingData.events || recordingData.events.length === 0) {
_j631.clear();
return;
}
const now = millis();
const _j878 =
_j597.lastEventIndex !== _j648 ||
(now - _j597.lastUpdateTime) > _j597.updateInterval;
if (_j878) {
_j597.cachedStrokes = _j41();
_j597.lastEventIndex = _j648;
_j597.lastUpdateTime = now;
}
const _j872 = _j597.cachedStrokes;
_j631.clear();
if (_j872.length === 0) {
return;
}
_j631.push();
const time = millis() * 0.003;
for (let i = 0; i < _j872.length; i++) {
const _j879 = _j872[i];
const path = _j879.path;
if (!path || path.length < 2) continue;
const alpha = map(i, 0, _j872.length - 1, 200, 80);
const _j880 = sin(time + i * 0.8) * 0.3 + 1;
const _j881 = _j879.eventIndex * 0.1;
const _j882 = 20;
const _j883 = min(max(floor(path.length / 5), 2), _j882);
const _j884 = [];
for (let s = 0; s < _j883; s++) {
const t = s / (_j883 - 1);
const _j316 = t * (path.length - 1);
const _j885 = floor(_j316);
const _j886 = min(_j885 + 1, path.length - 1);
const _j887 = _j316 - _j885;
const x1 = path[_j885].x;
const y1 = path[_j885].y;
const x2 = path[_j886].x;
const y2 = path[_j886].y;
const t1 = path[_j885].t || 0;
const t2 = path[_j886].t || 0;
if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2)) {
continue;
}
_j884.push({
x: lerp(x1, x2, _j887),
y: lerp(y1, y2, _j887),
t: lerp(t1, t2, _j887)
});
}
const _j888 = [];
let _j889 = 0.01;
for (let j = 1; j < _j884.length; j++) {
const dx = _j884[j].x - _j884[j-1].x;
const dy = _j884[j].y - _j884[j-1].y;
const dt = _j884[j].t - _j884[j-1].t;
const _j890 = dt > 0 ? Math.sqrt(dx*dx + dy*dy) / dt : 0;
_j888.push(_j890);
if (_j890 > _j889) _j889 = _j890;
}
_j631.noFill();
_j631.strokeCap(ROUND);
for (let j = 1; j < _j884.length; j++) {
const _j807 = constrain(_j888[j-1] / _j889, 0, 1);
const r = Math.round(_j807 * 255);
const g = Math.round(Math.max(0, (1 - Math.abs(_j807 - 0.5) * 2)) * 200);
const b = Math.round((1 - _j807) * 255);
_j631.stroke(r, g, b, 160);
_j631.strokeWeight(1.0);
_j631.line(
_j884[j-1].x, _j884[j-1].y,
_j884[j].x, _j884[j].y
);
}
let _j891 = 0;
for (let j = 0; j < _j884.length - 1; j++) {
_j891 += dist(_j884[j].x, _j884[j].y, _j884[j + 1].x, _j884[j + 1].y);
}
if (isNaN(_j891) || _j891 <= 0 || _j884.length < 2) {
continue;
}
const _j892 = constrain(floor(_j891 / 150), 1, 3);
for (let a = 0; a < _j892; a++) {
_j631.push();
const _j893 = (time * 0.1 + _j881 + a * (1.0 / _j892)) % 1.0;
const _j894 = _j893 * _j891;
let _j895 = 0;
let _j896 = _j884[0].x;
let _j897 = _j884[0].y;
let angle = 0;
for (let j = 0; j < _j884.length - 1; j++) {
const _j898 = dist(_j884[j].x, _j884[j].y, _j884[j + 1].x, _j884[j + 1].y);
if (_j898 <= 0.0001) {
_j896 = _j884[j + 1].x;
_j897 = _j884[j + 1].y;
if (j + 1 < _j884.length - 1) {
angle = atan2(_j884[j + 2].y - _j884[j + 1].y, _j884[j + 2].x - _j884[j + 1].x);
} else {
angle = atan2(_j884[j + 1].y - _j884[j].y, _j884[j + 1].x - _j884[j].x);
}
break;
}
if (_j895 + _j898 >= _j894) {
const _j887 = (_j894 - _j895) / _j898;
const _j899 = isNaN(_j887) || !isFinite(_j887) ? 0 : constrain(_j887, 0, 1);
_j896 = lerp(_j884[j].x, _j884[j + 1].x, _j899);
_j897 = lerp(_j884[j].y, _j884[j + 1].y, _j899);
angle = atan2(_j884[j + 1].y - _j884[j].y, _j884[j + 1].x - _j884[j].x);
break;
}
_j895 += _j898;
}
const _j900 = 200 * (1 - _j893 * 0.5);
_j631.translate(_j896, _j897);
_j631.rotate(angle);
const _j901 = 1.0 + sin(time * 3 + i + a) * 0.2;
_j631.fill(0, 0, 255, _j900);
_j631.noStroke();
_j631.triangle(
0, 0,
-4 * _j901, -2 * _j901,
-4 * _j901, 2 * _j901
);
_j631.stroke(0, 150, 255, _j900);
_j631.strokeWeight(0.3);
_j631.noFill();
_j631.triangle(
0, 0,
-4 * _j901, -2 * _j901,
-4 * _j901, 2 * _j901
);
_j631.pop();
}
const _j902 = path[0];
const _j416 = path[path.length - 1];
_j631.noFill();
_j631.stroke(0, 0, 255, 150);
_j631.strokeWeight(0.8);
_j631.ellipse(_j902.x, _j902.y, 5, 5);
_j631.ellipse(_j416.x, _j416.y, 5, 5);
_j631.noStroke();
_j631.fill(0, 0, 255, 255);
_j631.ellipse(_j902.x, _j902.y, 2, 2);
_j631.ellipse(_j416.x, _j416.y, 2, 2);
if (font) {
_j631.textFont(font);
_j631.noStroke();
const data = _j879.data;
const brushMode = data.brushMode || '?';
const seed = data.strokeSeed ? String(data.strokeSeed).slice(-3) : '???';
const size = data.initialSize ? data.initialSize.toFixed(0) : '?';
const _j903 = _j902.x - 2;
const _j904 = _j902.y + 8;
_j631.textSize(6);
_j631.fill(0, 0, 255, 255);
_j631.textAlign(LEFT, CENTER);
_j631.text('#' + (i + 1), _j903, _j904);
}
}
_j631.pop();
}
function _j43() {
_j629.clear();
_j629.push();
_j629.noFill();
_j629.noStroke();
_j629.rectMode(CENTER);
let _j807 = (width * 0.05) / height;
_j629.rect(0, 0, width * 0.95, height * (1 - _j807));
_j629.translate(-width / 2 - 5, -height / 2 + 20);
_j629.textAlign(LEFT, TOP);
if (font) {
_j629.textFont(font);
}
_j629.textSize(6);
let _j905 = width - 50;
_j629.fill(0, 0, 0, 100);
_j629.noStroke();
let _j906 = [];
let _j282 = _j720;
let _j907 = Math.max(0, _j716.length - _j717 - _j718);
let _j908 = _j716.length;
for (let i = _j907; i < _j908; i++) {
let line = _j716[i];
let _j909 = _j46(line.text, _j905, _j629);
for (let j = 0; j < _j909.length; j++) {
if (_j906.length >= _j717) break;
_j906.push({
type: line.type,
text: _j909[j],
timestamp: line.timestamp
});
}
if (_j906.length >= _j717) break;
}
for (let i = 0; i < _j906.length; i++) {
let line = _j906[i];
let y = _j720 + i * _j721;
if (line.type === 'recording') {
_j629.fill(255, 0, 0, _j722);
} else if (line.type === 'playback') {
_j629.fill(0, _j722);
} else if (line.type === 'system') {
_j629.fill(0, 0, 255, _j722);
} else if (line.type === 'art') {
_j629.fill(0, _j722);
} else {
_j629.fill(0, _j722);
}
_j629.text("--", _j719, y);
_j629.text(line.text, _j719, y);
}
_j45();
_j629.pop();
_j44();
}
function _j44() {
if (window.showStrokeDivider === false) return;
const strokeCount = (typeof allBrushStrokes !== 'undefined' && Array.isArray(allBrushStrokes)) ?
allBrushStrokes.length :
0;
if (strokeCount === 0) return;
_j629.push();
_j629.resetMatrix();
_j629.translate(0, 0);
const _j910 = hh - 15;
const _j911 = width * 0.98;
const _j912 = -_j911 / 2;
const _j913 = _j911 / 2;
const _j914 = _j913 - _j912;
_j629.stroke(0, 50);
_j629.strokeWeight(1);
_j629.noFill();
_j629.line(_j912, _j910, _j913, _j910);
_j629.strokeWeight(1.2);
_j629.line(_j912, _j910 + 5, _j912, _j910 - 5);
_j629.line(_j913, _j910 + 5, _j913, _j910 - 5);
if (strokeCount > 0) {
const _j915 = _j914 / strokeCount;
_j629.stroke(0, 70);
_j629.strokeWeight(0.7);
for (let i = 1; i < strokeCount; i++) {
const x = _j912 + i * _j915;
_j629.line(x, _j910 - 5, x, _j910);
}
if (font) _j629.textFont(font);
_j629.textAlign(CENTER, CENTER);
_j629.textSize(10);
_j629.fill(0, 50);
_j629.noStroke();
const _j903 = _j913;
const _j904 = _j910 - 15;
_j629.text(strokeCount.toString(), _j903, _j904);
}
_j629.pop();
}
function _j45() {
if (currentStrokeHighlight && currentStrokeHighlight.gridParams) {
const _j916 = millis();
const _j437 = _j916 - currentStrokeHighlight.startTime;
const _j917 = 1000;
const _j918 = _j917 * 0.5;
if (_j437 < _j917) {
let alpha = 255;
if (_j437 > _j918) {
const _j919 = (_j437 - _j918) / (_j917 - _j918);
alpha = 255 * (1 - _j919);
}
const gp = currentStrokeHighlight.gridParams;
_j629.push();
_j629.resetMatrix();
_j629.translate(-hw - 10, -hh - 10);
if (currentStrokeHighlight.points && currentStrokeHighlight.points.length > 1) {
const _j408 = 5;
const _j409 = 5;
_j629.stroke(255, 0, 0, alpha);
_j629.strokeWeight(1);
_j629.noFill();
let _j920 = true;
let _j895 = 0;
for (let i = 0; i < currentStrokeHighlight.points.length - 1; i++) {
let x1 = currentStrokeHighlight.points[i].x;
let y1 = currentStrokeHighlight.points[i].y;
let x2 = currentStrokeHighlight.points[i + 1].x;
let y2 = currentStrokeHighlight.points[i + 1].y;
let _j410 = dist(x1, y1, x2, y2);
let dx = (x2 - x1) / _j410;
let dy = (y2 - y1) / _j410;
let _j411 = 0;
while (_j411 < _j410) {
let _j412 = _j920 ? _j408 : _j409;
let _j413 = min(_j412 - _j895, _j410 - _j411);
if (_j920) {
let startX = x1 + dx * _j411;
let startY = y1 + dy * _j411;
let _j414 = x1 + dx * (_j411 + _j413);
let _j415 = y1 + dy * (_j411 + _j413);
_j629.line(startX, startY, _j414, _j415);
}
_j411 += _j413;
_j895 += _j413;
if (_j895 >= (_j920 ? _j408 : _j409)) {
_j920 = !_j920;
_j895 = 0;
}
}
}
if (currentStrokeHighlight.points.length > 0) {
const _j902 = currentStrokeHighlight.points[0];
const _j416 = currentStrokeHighlight.points[currentStrokeHighlight.points.length - 1];
_j629.fill(255, 0, 0, alpha);
_j629.noStroke();
_j629.ellipse(_j902.x, _j902.y, 5, 5);
_j629.fill(255, 0, 0, alpha);
_j629.ellipse(_j416.x, _j416.y, 5, 5);
}
}
const _j372 = (gp.left + gp.right) / 2;
const _j373 = (gp.top + gp.bottom) / 2;
_j629.stroke(0, 0, 200, alpha);
_j629.strokeWeight(1.0);
_j629.noFill();
_j629.rectMode(CORNER);
_j629.rect(gp.left, gp.top, gp.right - gp.left, gp.bottom - gp.top);
_j629.pop();
} else {
currentStrokeHighlight = null;
}
}
}
function _j46(text, _j1559, buffer = null) {
let _j921 = text.split(' ');
let _j782 = [];
let _j922 = '';
for (let i = 0; i < _j921.length; i++) {
let _j923 = _j922 + (_j922 ? ' ' : '') + _j921[i];
let _j924 = buffer ? buffer.textWidth(_j923) : textWidth(_j923);
if (_j924 > _j1559 && _j922) {
_j782.push(_j922);
_j922 = _j921[i];
} else {
_j922 = _j923;
}
}
if (_j922) {
_j782.push(_j922);
}
return _j782;
}
function _j47() {
const referenceContainer = document.getElementById('reference-image-container');
if (referenceContainer) {
referenceContainer.style.width = (width * 1.0) + 'px';
referenceContainer.style.height = (height * 1.0) + 'px';
_j112('system', 'Reference image size updated', {
Width: (width * 0.8) + 'px',
Height: (height * 0.8) + 'px'
});
}
}
function touchStarted(e) {
if (e && e.touches && e.touches.length > 0) {
var t = e.touches[0];
if (_j48(t.clientX, t.clientY)) {
_j581 = true;
return true;
}
}
if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
_j559 = _j189(mouseX);
_j560 = _j189(mouseY);
window._touchDrawing = true;
mousePressed();
return false;
}
}
function touchMoved() {
if (_j581) return true;
if (_j570) return true;
_j559 = _j189(mouseX);
_j560 = _j189(mouseY);
return false;
}
function touchEnded() {
if (_j581) {
_j581 = false;
return true;
}
_j581 = false;
window._touchDrawing = false;
mouseReleased();
return false;
}
if (typeof window !== 'undefined') {
window.pendingEffectControlScanQueue = pendingEffectControlScanQueue;
}
function _j48(clientX, clientY) {
const _j925 = [
document.getElementById('message-overlay'),
document.getElementById('control-panel'),
document.getElementById('effect-control-panel'),
document.getElementById('flow-effect-panel'),
document.getElementById('mask-panel'),
document.getElementById('zen-mode-btn'),
document.getElementById('collect-panels-btn'),
document.getElementById('gallery-link-btn')
];
for (let panel of _j925) {
if (!panel) continue;
const rect = panel.getBoundingClientRect();
if (clientX >= rect.left && clientX <= rect.right &&
clientY >= rect.top && clientY <= rect.bottom) {
return true;
}
}
return false;
}
function _j49() {
if (allBrushStrokes.length === 0) return null;
const lastStroke = allBrushStrokes[allBrushStrokes.length - 1];
if (lastStroke && lastStroke.bounds) {
const _j926 = 20;
return {
minX: Math.max(0, (lastStroke.bounds.minX - _j926)) / width,
minY: Math.max(0, (lastStroke.bounds.minY - _j926)) / height,
maxX: Math.min(width, (lastStroke.bounds.maxX + _j926)) / width,
maxY: Math.min(height, (lastStroke.bounds.maxY + _j926)) / height
};
}
if (lastStroke && lastStroke.gridParams) {
const gp = lastStroke.gridParams;
const _j926 = 20;
return {
minX: Math.max(0, (gp.left - _j926)) / width,
minY: Math.max(0, (gp.top - _j926)) / height,
maxX: Math.min(width, (gp.right + _j926)) / width,
maxY: Math.min(height, (gp.bottom + _j926)) / height
};
}
return null;
}
function _j50(blendType, seed = null, _j1560 = false) {
if (!_j525) return;
_j608 = true;
_j609 = blendType;
_j610 = millis();
_j616 = 0;
_j611 = 0;
_j619 = _j1560;
_j613 = seed !== null ? seed : Math.floor(Math.random() * 1000000);
_j621.seed = _j613 * 0.0001;
}
function _j51() {
if (!_j608) return null;
const duration = millis() - _j610;
const iterations = _j611;
const frames = _j616;
if (iterations > 0 && flowEffectStrokeBounds) {
_j614 = true;
_j615 = {
blendType: _j609,
iterations: iterations,
seed: _j613,
bounds: {
...flowEffectStrokeBounds
}
};
}
_j608 = false;
_j609 = 0;
_j619 = false;
return {
duration,
iterations,
frames
};
}
function _j52() {
if (!_j608) return;
_j616++;
_j611 = Math.floor(_j616 / _j620);
if (_j619 && _j617 > 0) {
if (_j616 >= _j617) {
_j611 = _j618;
const _j927 = document.getElementById('flow-iteration-count');
if (_j927) {
_j927.textContent = _j611;
}
_j51();
_j617 = 0;
_j618 = 0;
return;
}
}
const _j927 = document.getElementById('flow-iteration-count');
if (_j927) {
_j927.textContent = _j611;
}
}
function _j53(blendType, seed, iterations) {
console.log('🌊 replayFlowEffect called:', {
blendType,
seed,
iterations
});
console.log('  flowEffectStrokeBounds:', flowEffectStrokeBounds);
if (!flowEffectStrokeBounds) {
console.warn('Cannot replay Flow effect: bounds not available');
return;
}
_j621.seed = seed * 0.0001;
_j614 = true;
_j615 = {
blendType: blendType,
iterations: iterations,
seed: seed,
bounds: {
...flowEffectStrokeBounds
}
};
console.log('🌊 replayFlowEffect: set pendingCommit with data:', _j615);
}
const _j928 = [{
flip1stX: false,
flip1stY: false
}, {
flip1stX: true,
flip1stY: false
}, {
flip1stX: false,
flip1stY: true
}, {
flip1stX: true,
flip1stY: true
}];
function _j54(buffer, _j939, _j940, brushColorMode, alpha) {
if (brushColorMode === 0) {
stroke(_j939, alpha);
} else if (brushColorMode === 1) {
stroke(150, alpha);
} else {
stroke(_j940, alpha);
}
}
function _j55(buffer, _j939, _j940, brushColorMode, alpha) {
if (brushColorMode === 0) {
fill(_j939, alpha);
} else if (brushColorMode === 1) {
fill(150, alpha);
} else {
fill(_j940, alpha);
}
}
function _j56(id, buffer, _j1022, x, y, _j983, _j984, _j976, _j977, _j997, sizeVariation, _j1016) {
let _j929 = _j997 * sizeVariation + _j1016;
const _j930 = (_j568 && typeof _j580 !== 'undefined' && _j580 !== null) ? _j580 : baseBrushSize;
const _j931 = _j930 < 0.25;
let _j932 = _j931 ? max(2.0, _j930 * 10) : 15;
if (_j929 > _j932) {
_j929 = crandom.random(_j931 ? 0.6 : 1, _j932);
}
let sw = max(_j931 ? 0.6 : 1, _j929);
if (sw < 3) sw *= 2.0;
const offsetX = _j1022.offsetX;
const offsetY = _j1022.offsetY;
if (brushModeSP) {
const _j933 = max(0.15, min(1.5, _j930));
let show = crandom.random(0, 1) > 0.8 ? 1 : 0;
let _j934 = crandom.random(0, 1) > 0.05 ? crandom.random(-6 * _j933, 6 * _j933) : crandom.random(-16 * _j933, 16 * _j933);
let _j935 = crandom.random(0, 1) > 0.05 ? crandom.random(-6 * _j933, 6 * _j933) : crandom.random(-16 * _j933, 16 * _j933);
if (show == 1) {
strokeWeight(crandom.random(0.5, 1.5))
line(
x + offsetX + _j976,
y + offsetY + _j977,
_j983 + offsetX + _j934,
_j984 + offsetY + _j935
);
} else {
sw = min(1, sw)
strokeWeight(sw + 0.5);
if (sw < 4) line(
x + offsetX + _j976,
y + offsetY + _j977,
_j983 + offsetX,
_j984 + offsetY
);
}
} else if (!brushModeSP) {
if (_j930 < 4.0) {
strokeWeight(sw);
} else {
strokeWeight(crandom.random(sw * 0.5, sw));
}
line(
x + offsetX + _j976,
y + offsetY + _j977,
_j983 + offsetX,
_j984 + offsetY
);
}
}
const _j936 = [{
offsetBase: 2,
signX: +1,
signY: +1,
randThreshold: 0.05,
pathProgressEnd: 0,
jitterIndex: 4
}, {
offsetBase: 1,
signX: -1,
signY: -1,
randThreshold: 0.1,
pathProgressEnd: 1,
jitterIndex: 5
}, {
offsetBase: 3,
signX: -1,
signY: -1,
randThreshold: 0.12,
pathProgressEnd: 2,
jitterIndex: 6
}, {
offsetBase: 1,
signX: +1,
signY: +1,
randThreshold: 0.08,
pathProgressEnd: 3,
jitterIndex: 7
}, {
offsetBase: 3,
signX: +1,
signY: +1,
randThreshold: 0.2,
pathProgressEnd: 4,
jitterIndex: 8
}];
const _j937 = [{
angle: 0,
radius: 1.6,
randThreshold: 0.065,
pathProgressEnd: 0,
jitterIndex: 9
}, {
angle: Math.PI / 4,
radius: 1.6,
randThreshold: 0.10,
pathProgressEnd: 1,
jitterIndex: 10
}, {
angle: Math.PI / 2,
radius: 1.6,
randThreshold: 0.125,
pathProgressEnd: 2,
jitterIndex: 11
}, {
angle: 3 * Math.PI / 4,
radius: 1.6,
randThreshold: 0.15,
pathProgressEnd: 3,
jitterIndex: 12
}, {
angle: Math.PI,
radius: 1.6,
randThreshold: 0.10,
pathProgressEnd: 4,
jitterIndex: 13
}, {
angle: 5 * Math.PI / 4,
radius: 1.6,
randThreshold: 0.125,
pathProgressEnd: 0,
jitterIndex: 14
}, {
angle: 3 * Math.PI / 2,
radius: 1.6,
randThreshold: 0.15,
pathProgressEnd: 1,
jitterIndex: 15
}, {
angle: 7 * Math.PI / 4,
radius: 1.6,
randThreshold: 0.18,
pathProgressEnd: 2,
jitterIndex: 16
}];
const _j938 = [{
angle: 0,
radius: 1.0,
randThreshold: 0.07,
pathProgressEnd: 0,
jitterIndex: 17
}, {
angle: Math.PI / 6,
radius: 1.0,
randThreshold: 0.08,
pathProgressEnd: 1,
jitterIndex: 18
}, {
angle: Math.PI / 3,
radius: 1.0,
randThreshold: 0.10,
pathProgressEnd: 2,
jitterIndex: 19
}, {
angle: Math.PI / 2,
radius: 1.0,
randThreshold: 0.13,
pathProgressEnd: 3,
jitterIndex: 20
}, {
angle: 2 * Math.PI / 3,
radius: 1.0,
randThreshold: 0.16,
pathProgressEnd: 4,
jitterIndex: 21
}, {
angle: 5 * Math.PI / 6,
radius: 1.0,
randThreshold: 0.10,
pathProgressEnd: 0,
jitterIndex: 22
}, {
angle: Math.PI,
radius: 1.0,
randThreshold: 0.13,
pathProgressEnd: 1,
jitterIndex: 23
}, {
angle: 7 * Math.PI / 6,
radius: 1.0,
randThreshold: 0.16,
pathProgressEnd: 2,
jitterIndex: 24
}, {
angle: 4 * Math.PI / 3,
radius: 1.0,
randThreshold: 0.19,
pathProgressEnd: 3,
jitterIndex: 25
}, {
angle: 3 * Math.PI / 2,
radius: 1.0,
randThreshold: 0.13,
pathProgressEnd: 4,
jitterIndex: 26
}, {
angle: 5 * Math.PI / 3,
radius: 1.0,
randThreshold: 0.16,
pathProgressEnd: 0,
jitterIndex: 27
}, {
angle: 11 * Math.PI / 6,
radius: 1.0,
randThreshold: 0.19,
pathProgressEnd: 1,
jitterIndex: 28
}];
function _j57(buffer, _j1561, _j1562) {
if (_j587 >= expectedStrokeLength) {
console.log("Brush not drawn: mouseCount >= expectedStrokeLength (", _j587, ">=", expectedStrokeLength, ")");
return;
}
buffer.begin();
push();
translate(-hw, -hh);
colorMode(RGB, 255);
noStroke();
let _j939 = _j60(_j526);
let _j940 = _j60(_j526);
const _j941 = _j646 ? _j652 : pmouseX;
const _j942 = _j646 ? _j653 : pmouseY;
let _j943 = 0.5 * initialSize * noise(_j1561 * 0.01, _j1562 * 0.01) * (abs(_j1561 - _j941) + abs(_j1562 - _j942));
const _j944 = (_j568 && typeof _j580 !== 'undefined' && _j580 !== null) ? _j580 : baseBrushSize;
let _j945 = 0;
_j945 = min(spraySize * _j944, _j943) * map(noise(_j1561, _j1562), 0, 1, 0.3, 1);
let _j946 = max(3, _j945);
if (_j587 < 5) {
let _j947 = map(_j587, 0, 5, -0.2, 1.0);
_j946 = max(2, _j945 * _j947);
} else if (_j587 >= (expectedStrokeLength - 5)) {
let _j948 = map(_j587, expectedStrokeLength - 5, expectedStrokeLength, 1.0, -0.2);
_j946 = max(2, _j945 * _j948);
}
for (let i = 0; i < _j594; i++) {
const _j949 = lerp(_j1561, _j941, i / _j594)
const lerpY = lerp(_j1562, _j942, i / _j594)
for (let j = 0; j < 10; j++) {
let _j934, _j935;
let _j950 = crandom.random(0, 1) > 0.1 ? 1 : 1.5;
const _j951 = crandom.random(TWO_PI);
const _j952 = crandom.random();
const _j953 = crandom.random(-_j946 * _j950, _j946 * _j950);
const _j954 = crandom.random(-_j946 * _j950, _j946 * _j950);
if (shapeType === 0) {
const angle = _j951;
const radius = sqrt(_j952) * _j946;
_j934 = radius * cos(angle);
_j935 = radius * sin(angle);
} else if (shapeType === 1) {
_j934 = sin(_j951) * _j953;
_j935 = cos(_j951) * _j954;
} else if (shapeType === 2) {
const u = _j951 / TWO_PI;
const v = _j952;
if (u + v > 1) {
_j934 = _j946 * (1 - u);
_j935 = _j946 * (1 - v);
} else {
_j934 = _j946 * u;
_j935 = _j946 * v;
}
_j934 -= _j946 * 0.5;
_j935 -= _j946 * 0.5;
} else {
const u = _j953 / _j946;
const v = _j954 / _j946;
const _j955 = abs(u) + abs(v);
if (_j955 > 1) {
_j934 = (u / _j955) * _j946;
_j935 = (v / _j955) * _j946;
} else {
_j934 = u * _j946;
_j935 = v * _j946;
}
}
let _j797 = crandom.random(0, 1);
let _j798 = crandom.random(0.2, 1);
let _j956 = crandom.random(1, 2);
let _j957 = _j944 < 0.25 ? 0.1 : 0.3;
_j798 = max(_j957, _j798 * _j944);
_j956 = max(_j957, _j956 * _j944);
let _j958 = crandom.random(100, 255);
let ss = _j797 > 0.1 ? _j798 : _j956;
if (brushMode == 3 || brushMode == 5) ss = ss * 2;
let _j959 = _j944 < 0.25 ? max(0.3, _j944 * 3) : 2;
let _j960 = _j944 < 0.25 ? _j944 * 5 : 20;
ss = max(_j959, min(_j960, ss));
_j55(buffer, _j939, _j940, brushColorMode, _j958);
noStroke();
ellipse(_j949 + _j934, lerpY + _j935, ss, ss)
}
}
pop();
buffer.end();
}
function _j58(buffer, _j1561, _j1562, _j816, _j538 = 0, _j1563 = 0) {
if (_j587 >= expectedStrokeLength) {
console.log("Brush not drawn: mouseCount >= expectedStrokeLength (", _j587, ">=", expectedStrokeLength, ")");
return;
}
buffer.begin();
push();
translate(-hw, -hh);
colorMode(RGB, 255);
let _j939 = _j60(_j526);
let _j940 = _j60(_j526);
const _j961 = (_j568 && typeof _j580 !== 'undefined' && _j580 !== null) ? _j580 : baseBrushSize;
const _j962 = _j568 ? (_j646 ? (typeof _playbackPenPressure !== 'undefined' ? _playbackPenPressure : -1) : _j578) : -1;
const _j963 = (_j962 >= 0) ? (0.7 + 0.4 * Math.min(_j962 / 0.7, 1.0)) : 1.0;
let _j931 = _j961 < 0.25;
let _j964 = 0.6;
let _j965 = _j931 ?
crandom.random(0.4, 0.8) :
crandom.random(baseBrushSize * 0.8, baseBrushSize * 2.0);
let swFloorTiny = max(_j964, baseBrushSize * 2);
let _j966 = max(_j964, baseBrushSize * 1.5);
let _j967 = _j931 ? swFloorTiny : _j966;
if (_j967 < 3) _j967 *= 2.0;
let _j968 = _j931 ?
swFloorTiny :
max(_j964, baseBrushSize * 1.2);
if (_j968 < 3) _j968 *= 2.0;
let _j969;
if (_j931) {
_j969 = max(2.0, _j961 * 10);
} else if (_j961 < 0.5) {
_j969 = 0.7;
} else {
_j969 = 9999;
}
_j555 = _j545 * 0.5;
let _j447 = _j1561;
let _j448 = _j1562;
if (!_j558) {
_j558 = 1;
x = _j447;
y = _j448;
}
_j542 += (_j447 - x) * _j539;
_j543 += (_j448 - y) * _j539;
_j542 *= _j540;
_j543 *= _j540;
let _j970 = sqrt(_j542 * _j542 + _j543 * _j543);
_j544 += _j970 - _j544;
if (baseBrushSize <= 1.0) {
_j544 *= 0.9;
} else if (baseBrushSize <= 2.0) {
_j544 *= 1.3;
} else if (baseBrushSize <= 3.0) {
_j544 *= 2.0;
} else {
_j544 *= 3.0;
}
_j545 = _j541 - _j544;
let _j971 = brushPaintCtlNoisebyFrame;
let _j972 = 1.0 * baseBrushSize * _j971 * _j963;
let _j973 = 2.0 * baseBrushSize * _j971 * _j963;
let _j974 = 3.0 * baseBrushSize * _j971 * _j963;
let showMainBrush = 0.1;
let _j975 = initialSize;
let _j976 = 0;
let _j977 = 0;
if (_j1563 == 0) showMainBrush = 0.08;
else if (_j1563 == 1) showMainBrush = 0.6;
else if (_j1563 == 2) showMainBrush = 0.2;
let _j978 = 1.0;
let _j979 = _j537 + brushPaintInterpolationOffset;
for (let i = 0; i < _j979; ++i) {
let _j980 = baseBrushSize >= 1.0 ? 5 : 3;
let _j981 = baseBrushSize >= 1.0 ? 2 : 0;
let _j982 = 0;
if (baseBrushSize < 1.5) _j982 = crandom.random(0, 1) > 0.4 ? 0 : crandom.random(0, 1) > 0.4 ? 1 : 2;
else if (baseBrushSize > 1.5 && baseBrushSize < 6.0) _j982 = crandom.random(0, 1) > 0.4 ? 2 : crandom.random(0, 1) > 0.6 ? 3 : 4;
else if (baseBrushSize > 6.0) _j982 = crandom.random(0, 1) > 0.3 ? 3 : 4;
if (brushModeSP) _j982 = crandom.random(0, 1) > 0.3 ? 3 : crandom.random(0, 1) > 0.5 ? 2 : 4
_j538 = _j982;
if (_j587 < 5) _j538 = crandom.random(0, 1) > 0.2 ? 5 : _j538;
let _j983 = x;
let _j984 = y;
x += _j542 / _j979;
y += _j543 / _j979;
let _j985 = crandom.random(0, 1);
let _j986 = crandom.random(0, 4);
let _j987 = crandom.random(0, 3);
let _j988 = crandom.random(-1, 1);
let _j989 = crandom.random(-1, 1);
let _j990 = crandom.random(-1, 1);
let _j991 = crandom.random(-1, 1);
let _j992 = showMainBrush;
let _j993 = 1.0;
if (_j538 == 3) {
_j992 *= 0.8;
_j993 *= 0.8;
} else if (_j538 == 4) {
_j992 *= 0.6;
_j993 *= 0.5;
}
if (_j961 < 0.25) {
_j992 = 0.18;
} else if (_j961 < 1.5) {
_j992 = 0.1;
}
_j549 = lerp(_j549, _j545, 0.5);
if (brushMode == 1) {
if (_j985 > 0.8 && _j555 < 2 && i == 0) {
_j555 = _j189(_j986);
}
} else {
_j555 += (_j549 - _j555) * 0.3;
}
let _j994;
if (brushMode == 1) {
_j994 = _j555;
} else {
if (_j587 < 5) {
let _j947 = map(_j587, 0, 5, 0.05, 1.0);
_j994 = max(_j931 ? 0.1 : 0.5, _j555 * _j947);
if (explodeStart) {
_j976 = _j988 * map(_j587, 0, 5, 10, 0);
_j977 = _j989 * map(_j587, 0, 5, 10, 0);
}
} else if (_j587 >= (expectedStrokeLength - 5)) {
let _j948 = map(_j587, expectedStrokeLength - 5, expectedStrokeLength, 1.0, 0.05);
_j994 = max(_j931 ? 0.1 : 0.5, _j555 * _j948);
if (explodeEnd) {
_j976 = _j990 * map(_j587, expectedStrokeLength - 5, expectedStrokeLength, 0, 10);
_j977 = _j991 * map(_j587, expectedStrokeLength - 5, expectedStrokeLength, 0, 10);
}
} else {
if (_j555 > 2) {
_j994 = max(_j931 ? 0.2 : 1, _j555);
} else {
let _j995 = (_j987 / 3) - 0.5;
_j994 = max(_j931 ? 0.1 : 0.5, _j555 + _j995);
}
}
}
let _j996 = _j994;
let _j997 = _j994 * 0.5;
if (_j538 == 3) {
_j996 *= 0.8;
_j997 *= 0.8;
} else if (_j538 == 4) {
_j996 *= 0.5;
_j997 *= 0.5;
}
let _j998 = crandom.random(0, 1);
let _j999 = crandom.random(150, 255);
let _j1000 = crandom.random(100, 255);
let _j1001 = crandom.random(100, 255);
let _j1002 = crandom.random(100, 255);
if (_j931) {
if (!brushModeSP && _j587 > 1) {
_j54(buffer, _j939, _j940, brushColorMode, _j999);
let kk = min(_j975, max(_j967, _j996));
strokeWeight(min(_j969, kk));
line(x + _j976, y + _j977, _j983, _j984);
}
} else if (_j998 > _j992) {
_j54(buffer, _j939, _j940, brushColorMode, _j999);
const _j1003 = !brushModeSP && _j587 > 3 && baseBrushSize < 4.0;
if (_j996 < 5) {
let kk = 0;
if (_j1563 == 0) kk = 1.5 * min(_j975, max(_j967, _j996));
else kk = min(_j975, max(_j967, _j996));
strokeWeight(min(_j969, kk));
if (_j1003) line(x + _j976, y + _j977, _j983, _j984)
} else {
let kk = _j993 * min(_j975, max(_j967, _j996));
if (kk > 15) kk = crandom.random(1.5, kk);
strokeWeight(min(_j969, kk));
if (_j1003) line(x + _j976, y + _j977, _j983, _j984)
}
}
const _j1004 = [];
const _j1005 = [];
for (let j = 0; j < 30; j++) {
_j1004.push(crandom.random(0, 1));
_j1005.push(crandom.random(-0.5, 0.5) * _j978);
}
if (_j1563 == 1) {
_j1004[0] = _j1004[0] * 2.0;
_j1004[1] = _j1004[1] * 0.5;
_j1004[2] = _j1004[2] * 0.5;
} else if (_j1563 == 2) {
_j1004[0] = _j1004[0] * 0.5;
_j1004[1] = _j1004[1] * 0.5;
_j1004[2] = _j1004[2] * 0.5;
}
const _j1006 = _j928[brushDir];
if (_j538 == 0) {
_j54(buffer, _j939, _j940, brushColorMode, _j1000);
if (_j1004[0] > 0.2) {
const _j1007 = _j1006.flip1stX ? -1 : +1;
const _j1008 = _j1006.flip1stY ? -1 : +1;
let sizeVariation = map(noise(x * 0.1, y * 0.1), 0, 1, 0.8, 1.2);
sizeVariation = max(1 + _j1005[0], sizeVariation);
if (_j997 * sizeVariation < 5) {
strokeWeight(min(_j969, noise(x * 0.1, y * 0.2) + 1.5 * max(_j968, _j997 * sizeVariation)));
} else {
strokeWeight(min(_j969, _j993 * max(_j965, _j997 * sizeVariation)));
}
line(x + _j1007 * _j973 + _j976, y + _j1008 * _j973 + _j977, _j983 + _j1007 * _j973, _j984 + _j1008 * _j973);
}
if (_j1004[1] > 0.3) {
const _j1009 = _j1006.flip1stX ? -1 : +1;
const _j1010 = _j1006.flip1stY ? +1 : -1;
_j54(buffer, _j939, _j940, brushColorMode, _j1001);
let sizeVariation = map(noise(x * 0.3 + 300, y * 0.3 + 300), 0, 1, 0.6, 1.5);
sizeVariation = max(1 + _j1005[1], sizeVariation);
strokeWeight(min(_j969, _j993 * max(_j965, _j997 * sizeVariation)));
line(x + _j1009 * _j973 + _j976, y + _j1010 * _j973 + _j977, _j983 + _j1009 * _j973, _j984 + _j1010 * _j973);
}
} else if (_j538 == 1) {
_j54(buffer, _j939, _j940, brushColorMode, _j1000);
if (_j1004[0] > 0.1) {
const _j1007 = _j1006.flip1stX ? -1 : +1;
const _j1008 = _j1006.flip1stY ? -1 : +1;
let sizeVariation = map(noise(x * 0.3 + 200, y * 0.1 + 100), 0, 1, 0.8, 1.2);
sizeVariation = max(1 + _j1005[0], sizeVariation);
strokeWeight(min(_j969, _j993 * max(_j965, _j997 * sizeVariation)));
line(x + _j1007 * _j973 + _j976, y + _j1008 * _j973 + _j977, _j983 + _j1007 * _j973, _j984 + _j1008 * _j973)
};
if (_j1004[1] > 0.05) {
const _j1009 = _j1006.flip1stX ? -1 : +1;
const _j1010 = _j1006.flip1stY ? +1 : -1;
_j54(buffer, _j939, _j940, brushColorMode, _j1001);
let sizeVariation = map(noise(x * 0.2 + 300, y * 0.2 + 200), 0, 1, 0.8, 1.2);
sizeVariation = max(1 + _j1005[1], sizeVariation);
strokeWeight(min(_j969, _j993 * max(_j965, _j997 * sizeVariation)));
line(x + _j1009 * _j972 + _j976, y + _j1010 * _j972 + _j977, _j983 + _j1009 * _j972, _j984 + _j1010 * _j972)
};
if (_j1004[2] > 0.15) {
const _j1011 = -1;
const _j1012 = -1;
_j54(buffer, _j939, _j940, brushColorMode, _j1002);
let sizeVariation = map(noise(x * 0.1 + 400, y * 0.3 + 300), 0, 1, 0.8, 1.2);
sizeVariation = max(1 + _j1005[2], sizeVariation);
if (_j997 * sizeVariation < 5) {
strokeWeight(min(_j969, noise(x * 1, y * 2) + 1.5 * max(_j968, _j997 * sizeVariation)));
} else {
strokeWeight(min(_j969, _j993 * max(_j965, _j997 * sizeVariation)));
}
line(x + _j1011 * _j974 + _j976, y + _j1012 * _j974 + _j977, _j983 + _j1011 * _j974, _j984 + _j1012 * _j974)
};
} else if (_j538 == 2) {
let sizeVariation = map(noise(x * 0.1 + 400, y * 0.1 + 200), 0, 1, 0.8, 1.2);
_j54(buffer, _j939, _j940, brushColorMode, _j1000);
const _j1013 = [_j1004[0], _j1004[1], _j1004[2], _j1004[3], _j1004[4]];
const _j1014 = [_j1005[3], _j1005[4], _j1005[5], _j1005[6], _j1005[7]];
for (let i = 0; i < _j936.length; i++) {
const _j277 = _j936[i];
const _j1015 = _j1013[i];
const _j1016 = _j1014[i];
if (_j1015 > _j277.randThreshold) {
let _j1017;
if (_j277.offsetBase === 1) {
_j1017 = _j972;
} else if (_j277.offsetBase === 2) {
_j1017 = _j973;
} else if (_j277.offsetBase === 3) {
_j1017 = _j974;
} else {
_j1017 = _j277.offsetBase * baseBrushSize * _j971;
}
let _j1018, _j1019;
if (i === 0) {
_j1018 = _j1006.flip1stX ? -_j277.signX : _j277.signX;
_j1019 = _j1006.flip1stY ? -_j277.signY : _j277.signY;
} else {
_j1018 = _j277.signX;
_j1019 = _j277.signY;
}
let _j1020 = _j1018 * _j1017;
let _j1021 = _j1019 * _j1017;
const _j1022 = {
offsetX: _j1020,
offsetY: _j1021,
randThreshold: _j277.randThreshold,
pathProgressEnd: _j277.pathProgressEnd,
jitterIndex: _j277.jitterIndex
};
_j56(
2, buffer, _j1022, x, y, _j983, _j984,
_j976, _j977, _j997, sizeVariation,
_j1016
);
}
}
} else if (_j538 == 3) {
let sizeVariation = map(noise(x * 0.1 + 400, y * 0.1 + 200), 0, 1, 0.85, 1.15);
_j54(buffer, _j939, _j940, brushColorMode, _j1000);
let _j1023 = baseBrushSize * _j971;
if (baseBrushSize > 4.0) _j1023 *= crandom.random(0.5, 2.5);
for (let i = 0; i < _j937.length; i++) {
let _j1024 = (baseBrushSize > 4.0) ? crandom.random(0, 6.28) : 0;
const _j277 = _j937[i];
const _j1015 = _j1004[i];
const _j1016 = _j1005[_j277.jitterIndex];
if (_j1015 > _j277.randThreshold) {
const _j1025 = cos(_j277.angle + _j1024) * _j277.radius * _j1023;
const _j1026 = sin(_j277.angle + _j1024) * _j277.radius * _j1023;
const _j1020 = (_j1006.flip1stX ? -1 : 1) * _j1025;
const _j1021 = (_j1006.flip1stY ? -1 : 1) * _j1026;
const _j1022 = {
offsetX: _j1020,
offsetY: _j1021,
randThreshold: _j277.randThreshold,
pathProgressEnd: _j277.pathProgressEnd,
jitterIndex: _j277.jitterIndex
};
_j56(
3, buffer, _j1022, x, y, _j983, _j984,
_j976, _j977, _j997, sizeVariation,
_j1016
);
}
}
} else if (_j538 == 4) {
let sizeVariation = map(noise(x * 0.1 + 400, y * 0.1 + 200), 0, 1, 0.9, 1.1);
_j54(buffer, _j939, brushColorMode, _j1000);
let _j1023 = baseBrushSize * _j971;
if (baseBrushSize > 4.0) _j1023 *= crandom.random(0.5, 2.5);
for (let i = 0; i < _j938.length; i++) {
let _j1024 = (baseBrushSize > 4.0) ? crandom.random(0, 6.28) : 0;
const _j277 = _j938[i];
const _j1015 = _j1004[i];
const _j1016 = _j1005[_j277.jitterIndex];
if (_j1015 > _j277.randThreshold) {
const _j1025 = cos(_j277.angle + _j1024) * _j277.radius * _j1023;
const _j1026 = sin(_j277.angle + _j1024) * _j277.radius * _j1023;
const _j1020 = (_j1006.flip1stX ? -1 : 1) * _j1025;
const _j1021 = (_j1006.flip1stY ? -1 : 1) * _j1026;
const _j1022 = {
offsetX: _j1020,
offsetY: _j1021,
randThreshold: _j277.randThreshold,
pathProgressEnd: _j277.pathProgressEnd,
jitterIndex: _j277.jitterIndex
};
_j56(
4, buffer, _j1022, x, y, _j983, _j984,
_j976, _j977, _j997, sizeVariation,
_j1016
);
}
}
}
}
pop();
buffer.end();
}
function _j59(buffer, _j1561, _j1562, _j1564 = null, _j1565 = null, n = 80, o = 2) {
buffer.begin();
push();
translate(-hw, -hh);
const _j941 = (_j1564 !== null && _j1565 !== null) ? _j1564 : (_j646 ? _j652 : pmouseX);
const _j942 = (_j1564 !== null && _j1565 !== null) ? _j1565 : (_j646 ? _j653 : pmouseY);
const _j1027 = (_j568 && typeof _j580 !== 'undefined' && _j580 !== null) ? _j580 : baseBrushSize;
const _j1028 = baseBrushSize;
const _j1029 = _j587;
const _j1030 = max(_j1027 < 0.25 ? 0.3 : 1, initialSize - (_j587 * randStep));
o = min(_j1028 * 2.0, 5 * _j1030 * penSketchNoiseBase * map(sin(_j1029 * 2), 0, 1, 0.5, 1.5));
const mouseMoved = abs(_j1561 - _j941) > 0.1 || abs(_j1562 - _j942) > 0.1;
let _j939 = _j60(_j526);
let _j940 = _j60(_j526);
const _j1031 = [];
for (let i = 0; i < n; i++) {
_j1031.push({
t: crandom.random(0, 1),
strokeWeight: max(_j1027 < 0.25 ? 0.1 : 0.3, min(_j1027 < 0.25 ? _j1028 * 5 : 2, _j1028 * crandom.random(-0.5, 1))),
angle: crandom.random(0, TWO_PI),
radius: sqrt(crandom.random(0, 1)) * o,
alpha: crandom.random(150, 255)
});
}
for (let i = 0; i < n; i++) {
const _j1032 = _j1031[i];
let t = _j1032.t;
strokeWeight(_j1032.strokeWeight);
const angle = _j1032.angle;
const radius = _j1032.radius;
let _j1033 = radius * cos(angle);
let _j1034 = radius * sin(angle);
let _j958 = _j1032.alpha;
let x, y;
if (mouseMoved) {
x = lerp(_j1561, _j941, t) + _j1033;
y = lerp(_j1562, _j942, t) + _j1034;
} else {
x = _j1561 + _j1033;
y = _j1562 + _j1034;
}
_j54(buffer, _j939, _j940, brushColorMode, _j958);
if (_j587 > 3) point(x, y);
}
pop();
buffer.end();
}
if (typeof _j61.lastAngle === 'undefined') {
_j61.lastAngle = 0;
}
if (typeof _j61.lastMovementAngle === 'undefined') {
_j61.lastMovementAngle = 0;
}
const _j1035 = [{
perpOffset: 1.5,
randThreshold: 0.7
}, {
perpOffset: -1.5,
randThreshold: 0.75
}, {
perpOffset: 3.0,
randThreshold: 0.8
}, {
perpOffset: -3.0,
randThreshold: 0.85
}, {
perpOffset: 5.0,
randThreshold: 0.9
}, ];
function _j60(_j939) {
if (brushColorMode === 0) {
return _j939 + crandom.random(10, 40);
} else {
return _j939 + crandom.random(30, 80);
}
}
function _j61(buffer, _j1561, _j1562, _j816, _j538 = 0, _j1563 = 0) {
if (_j587 >= expectedStrokeLength) {
console.log("Marker not drawn: mouseCount >= expectedStrokeLength (", _j587, ">=", expectedStrokeLength, ")");
return;
}
const _j1036 = (_j568 && typeof _j580 !== 'undefined' && _j580 !== null) ? _j580 : baseBrushSize;
let _j931 = _j1036 < 0.25;
let _j969 = _j931 ? _j1036 * 5 : 9999;
buffer.begin();
push();
translate(-hw, -hh);
colorMode(RGB, 255);
let _j939 = _j60(_j526);
let _j940 = _j60(_j526);
let _j975 = initialSize * 0.3;
let _j447 = _j1561;
let _j448 = _j1562;
if (!_j558) {
_j558 = 1;
x = _j447;
y = _j448;
}
_j542 += (_j447 - x) * _j539;
_j543 += (_j448 - y) * _j539;
_j542 *= _j540;
_j543 *= _j540;
_j544 += sqrt(_j542 * _j542 + _j543 * _j543) - _j544;
_j544 *= 1.2;
if (baseBrushSize <= 1.0) {
_j544 *= 0.9;
} else if (baseBrushSize <= 2.0) {
_j544 *= 1.3;
} else {
_j544 *= 1.5;
}
_j545 = _j541 - _j544;
let _j1037 = _j549;
let _j1038 = _j545;
let _j1039 = _j447 - x;
let _j1040 = _j448 - y;
let _j1041 = sqrt(_j1039 * _j1039 + _j1040 * _j1040);
let _j1042 = max(_j931 ? 0.1 : 0.5, _j1038 * 0.5);
let _j1043 = 1.5 * min(_j975, max(_j931 ? 0.5 : 4, _j1042));
let _j1044 = _j1043 * 0.6;
let _j1045 = 0.8;
let _j1046 = max(_j1044 * _j1045, 0.5);
let _j1047 = max(1, ceil(_j1041 / _j1046));
_j1047 = max(10, min(50, _j1047));
let _j1048 = _j1047 / _j537;
let _j976 = 0;
let _j977 = 0;
let _j1049 = min(1.0, _j1041 / 10);
let _j1050 = _j1049 > 0.3;
rectMode(CENTER);
let _j241 = crandom.random(50, 100);
const _j244 = [];
for (let i = 0; i < _j537; ++i) {
_j244.push({
explodeX1: crandom.random(-1, 1),
explodeY1: crandom.random(-1, 1),
explodeX2: crandom.random(-1, 1),
explodeY2: crandom.random(-1, 1),
showMainBrush: crandom.random(0, 1),
mainAlpha: crandom.random(80, 200),
rectWidthMult: crandom.random(0.8, 1.2),
flyWhiteRandoms: [
crandom.random(0, 1),
crandom.random(0, 1),
crandom.random(0, 1),
crandom.random(0, 1),
crandom.random(0, 1)
]
});
}
for (let i = 0; i < _j537; ++i) {
const _j1051 = _j244[i];
let _j983 = x;
let _j984 = y;
x += _j542 / _j537;
y += _j543 / _j537;
let _j438 = (i + 1) / _j537;
let _j1052 = lerp(_j1037, _j1038, _j438);
_j549 = lerp(_j549, _j1052, 0.5);
_j555 += (_j549 - _j555) * 0.8;
_j555 = max(_j931 ? 0.2 : 1.5, _j555);
let _j994;
let _j988 = _j1051.explodeX1;
let _j989 = _j1051.explodeY1;
let _j990 = _j1051.explodeX2;
let _j991 = _j1051.explodeY2;
if (_j587 < 5) {
let _j947 = map(_j587, 0, 5, 0.05, 1.0);
_j994 = max(_j931 ? 0.1 : 0.5, _j555 * _j947);
if (explodeStart) {
_j976 = _j988 * map(_j587, 0, 5, 10, 0);
_j977 = _j989 * map(_j587, 0, 5, 10, 0);
}
} else if (_j587 >= (expectedStrokeLength - 5)) {
let _j948 = map(_j587, expectedStrokeLength - 5, expectedStrokeLength, 1.0, 0.05);
_j994 = max(_j931 ? 0.1 : 0.5, _j555 * _j948);
if (explodeEnd) {
_j976 = _j990 * map(_j587, expectedStrokeLength - 5, expectedStrokeLength, 0, 10);
_j977 = _j991 * map(_j587, expectedStrokeLength - 5, expectedStrokeLength, 0, 10);
}
} else {
_j994 = max(_j931 ? 0.1 : 0.5, _j555);
}
let _j998 = _j1051.showMainBrush;
let _j999 = _j1051.mainAlpha;
let showMainBrush = 0.3;
let _j1053 = showMainBrush;
if (_j1048 > 1.0) {
_j1053 = showMainBrush / _j1048;
} else if (_j1048 < 1.0) {
_j1053 = showMainBrush * (2.0 - _j1048);
}
if (_j998 > _j1053 && _j587 > 5) {
noStroke();
_j54(buffer, _j939, _j940, brushColorMode, _j999);
let ss = min(_j969, 1.2 * min(_j975, max(3 * _j1036, _j994)));
let dx = x - _j983;
let dy = y - _j984;
let distance = sqrt(dx * dx + dy * dy);
let _j283;
const _j330 = 0.1;
if (distance < _j330) {
_j283 = _j61.lastAngle;
} else {
let _j1054 = atan2(dy, dx);
_j283 = _j1054 + PI / 2;
_j61.lastAngle = _j283;
_j61.lastMovementAngle = _j1054;
}
push();
translate(x, y);
rotate(_j283);
let _j1044 = ss * _j1051.rectWidthMult;
rect(0, 0, _j1044, _j1044 * (0.5 + noise(x * 0.1, y * 0.1) * 0.5));
pop();
}
if (_j1049 > 0.9 && _j587 > 5 && _j587 < (expectedStrokeLength - 5)) {
let _j1055 = -sin(_j61.lastMovementAngle);
let _j1056 = cos(_j61.lastMovementAngle);
for (let j = 0; j < _j1035.length; j++) {
let _j1057 = _j1035[j];
let _j1058 = _j1051.flyWhiteRandoms[j];
let _j1059 = _j1057.randThreshold - _j1049 * 0.3;
if (_j1058 > _j1059) {
let offsetX = _j1055 * _j1057.perpOffset * _j1036;
let offsetY = _j1056 * _j1057.perpOffset * _j1036;
stroke(_j241);
strokeWeight(min(_j969, max(_j931 ? 0.1 : 0.5, _j994 * 0.3)));
line(_j983 + offsetX, _j984 + offsetY, x + offsetX, y + offsetY);
}
}
}
}
pop();
buffer.end();
}
let _j1060 = [];
let _j1061 = 0;
function _j62(baseBrushSize, strokeSeed) {
let _j1062, _j1063;
if (baseBrushSize <= 0.1) {
_j1062 = 2;
_j1063 = 4;
} else if (baseBrushSize <= 0.25) {
_j1062 = 4;
_j1063 = 7;
} else if (baseBrushSize <= 0.5) {
_j1062 = 6;
_j1063 = 10;
} else if (baseBrushSize <= 2.0) {
_j1062 = 10;
_j1063 = 15;
} else if (baseBrushSize <= 3.0) {
_j1062 = 20;
_j1063 = 30;
} else {
_j1062 = 30;
_j1063 = 50;
}
let count;
if (_j1062 === _j1063) {
count = _j1062;
} else {
const _j1064 = strokeSeed + 50000;
randomSeed(_j1064);
count = Math.floor(crandom.random(_j1062, _j1063 + 1));
}
const _j1065 = [];
const _j1066 = strokeSeed + 60000;
for (let i = 0; i < count; i++) {
const _j1067 = _j1066 + i * 1000;
randomSeed(_j1067);
const perpOffset = crandom.random(-6, 6);
const _j1068 = _j1066 + i * 2000 + 1;
randomSeed(_j1068);
const randThreshold = crandom.random(0.5, 1.0);
const _j1069 = _j1066 + i * 3000 + 2;
randomSeed(_j1069);
const sizeMultiplier = crandom.random(1.0, 2.0);
const _j1070 = _j1066 + i * 4000 + 3;
randomSeed(_j1070);
const speedMultiplier = crandom.random(0.7, 1.3);
const _j1071 = _j1066 + i * 5000 + 4;
randomSeed(_j1071);
const minStrokeWeight = crandom.random(0.8, 1.2);
const _j1072 = _j1066 + i * 6000 + 5;
randomSeed(_j1072);
const startOffset = Math.floor(crandom.random(0, 6));
const _j1073 = _j1066 + i * 7000 + 6;
randomSeed(_j1073);
const endDistanceOffset = crandom.random(0, 8);
const _j1074 = _j1066 + i * 8000 + 7;
randomSeed(_j1074);
const brushSpeedMultiplier = crandom.random(1.0, 2.0);
const _j1075 = _j1066 + i * 9000 + 8;
randomSeed(_j1075);
const widthVariationFactor = crandom.random(0, 1);
const _j1076 = _j1066 + i * 10000 + 9;
randomSeed(_j1076);
const offsetVariationFactor = crandom.random(0, 1);
_j1065.push({
perpOffset: perpOffset,
randThreshold: randThreshold,
sizeMultiplier: sizeMultiplier,
speedMultiplier: speedMultiplier,
minStrokeWeight: minStrokeWeight,
startOffset: startOffset,
endDistanceOffset: endDistanceOffset,
brushSpeedMultiplier: brushSpeedMultiplier,
widthVariationFactor: widthVariationFactor,
offsetVariationFactor: offsetVariationFactor
});
}
_j1065.sort((a, b) => a.perpOffset - b.perpOffset);
return _j1065;
}
if (typeof _j65.lastAngle === 'undefined') {
_j65.lastAngle = 0;
}
if (typeof _j65.lastMovementAngle === 'undefined') {
_j65.lastMovementAngle = 0;
}
if (typeof _j65.lastStrokeWeights === 'undefined') {
_j65.lastStrokeWeights = {};
}
if (typeof _j65.configCache === 'undefined') {
_j65.configCache = {};
}
function _j63() {
if (typeof _j65 !== 'undefined' && _j65.configCache) {
_j65.configCache = {};
}
if (typeof _j65 !== 'undefined' && _j65.lastStrokeWeights) {
_j65.lastStrokeWeights = {};
}
}
function _j64(buffer, _j1561, _j1562, _j1564 = null, _j1565 = null) {
if (_j587 >= expectedStrokeLength) {
return;
}
buffer.begin();
push();
translate(-hw, -hh);
colorMode(RGB, 255);
noStroke();
const _j941 = (_j1564 !== null && _j1565 !== null) ? _j1564 : (_j646 ? _j652 : pmouseX);
const _j942 = (_j1565 !== null && _j1565 !== null) ? _j1565 : (_j646 ? _j653 : pmouseY);
const _j1077 = _j1561 - _j941;
const _j1078 = _j1562 - _j942;
const _j1079 = sqrt(_j1077 * _j1077 + _j1078 * _j1078);
const speedMultiplier = map(constrain(_j1079, 3, 50), 0, 50, 0.1, 5.0);
let _j1080 = 0,
_j1081 = 0;
let _j1082 = 0,
_j1083 = 0;
let _j1084 = 0,
_j1085 = 0;
if (_j1079 > 0.1) {
_j1080 = _j1077 / _j1079;
_j1081 = _j1078 / _j1079;
_j1082 = -_j1081;
_j1083 = _j1080;
_j1084 = _j1081;
_j1085 = -_j1080;
} else {
_j1082 = 0;
_j1083 = 1;
_j1084 = 0;
_j1085 = -1;
}
const _j1086 = _j587 < expectedStrokeLength;
const _j1087 = map(constrain(speedMultiplier, 0.1, 5.0), 0.1, 5.0, 20, 1);
const _j1088 = strokeSeed + _j587 * 10000 + 1;
randomSeed(_j1088);
const _j1089 = _j1086 ? Math.floor(crandom.random(0, _j1087)) : 0;
for (let i = 0; i < _j1089; i++) {
const _j1090 = strokeSeed + _j587 * 1000 + _j1061;
randomSeed(_j1090);
const _j1091 = crandom.random(5, 15) * baseBrushSize;
const _j1092 = _j1561 + crandom.random(-2, 2) * baseBrushSize;
const _j1093 = _j1562 + crandom.random(-2, 2) * baseBrushSize;
const sideDirection = crandom.random(0, 1) > 0.5 ? 1 : -1;
let _j1094, _j1095, _j1096;
if (brushColorMode === 0) {
_j1094 = _j1095 = _j1096 = _j526 * 0.3;
} else if (brushColorMode === 1) {
_j1094 = _j1095 = _j1096 = 150;
} else if (brushColorMode === 33 && typeof customBrushColor !== 'undefined') {
_j1094 = customBrushColor[0];
_j1095 = customBrushColor[1];
_j1096 = customBrushColor[2];
} else {
const color = _j224[brushColorMode];
if (color && color.rgb) {
_j1094 = color.rgb[0];
_j1095 = color.rgb[1];
_j1096 = color.rgb[2];
} else {
_j1094 = _j1095 = _j1096 = 26;
}
}
const _j1097 = {
id: _j1061++,
location: {
x: _j1092,
y: _j1093
},
prevLocation: {
x: _j1092,
y: _j1093
},
radius: _j1091,
r: _j1094,
g: _j1095,
b: _j1096,
xOff: 0.0,
yOff: 0.0,
sideDirection: sideDirection
};
_j1060.push(_j1097);
}
const _j1098 = map(constrain(baseBrushSize || 1.0, 0.1, 4.0), 0.1, 4.0, 0.01, 0.1);
const _j1099 = map(constrain(baseBrushSize || 1.0, 0.1, 4.0), 0.1, 4.0, 0.1, 0.5);
for (let i = _j1060.length - 1; i >= 0; i--) {
const _j1100 = _j1060[i];
if (_j1100.radius <= 0) {
continue;
}
const _j1101 = strokeSeed + _j587 * 1000 + _j1100.id * 100;
randomSeed(_j1101);
const _j1102 = crandom.random(_j1098, _j1099) * 3.0;
_j1100.radius -= _j1102;
const _j1103 = crandom.random(-0.5, 0.5) * speedMultiplier;
const _j1104 = crandom.random(-0.5, 0.5) * speedMultiplier;
_j1100.xOff += _j1103;
_j1100.yOff += _j1104;
const _j1105 = 2.0 * speedMultiplier;
let _j1106 = 0,
_j1107 = 0;
const _j1108 = crandom.random(0, 1);
const _j1109 = (_j1100.sideDirection !== undefined) ? _j1100.sideDirection : (_j1108 > 0.5 ? 1 : -1);
if (_j1109 === 1) {
_j1106 = _j1084 * _j1105;
_j1107 = _j1085 * _j1105;
} else {
_j1106 = _j1082 * _j1105;
_j1107 = _j1083 * _j1105;
}
const nX = noise(_j1100.location.x) * _j1100.xOff;
const nY = noise(_j1100.location.y) * _j1100.yOff;
if (!_j1100.prevLocation) {
_j1100.prevLocation = {
x: _j1100.location.x,
y: _j1100.location.y
};
} else {
_j1100.prevLocation.x = _j1100.location.x;
_j1100.prevLocation.y = _j1100.location.y;
}
_j1100.location.x += 2.0 * (_j1106 * 0.2 + nX * 0.8);
_j1100.location.y += 2.0 * (_j1107 * 0.2 + nY * 0.8);
if (brushColorMode >= 2) {
const _j1110 = noise(_j1100.location.x * 0.01, _j1100.location.y * 0.01) * 5;
_j1100.r = constrain(_j1100.r + _j1110, 0, 255);
_j1100.g = constrain(_j1100.g + _j1110, 0, 255);
_j1100.b = constrain(_j1100.b + _j1110, 0, 255);
} else if (brushColorMode == 0) {
const _j1110 = noise(_j1100.location.x * 0.01, _j1100.location.y * 0.01) * 2;
_j1100.r = constrain(_j1100.r + _j1110, 0, 200);
_j1100.g = constrain(_j1100.g + _j1110, 0, 200);
_j1100.b = constrain(_j1100.b + _j1110, 0, 200);
}
const _j1111 = crandom.random(0, 1) > 0.2;
const _j1112 = crandom.random(0, 1) > 0.99;
if (_j1100.radius > 0) {
stroke(_j1100.r, _j1100.g, _j1100.b, 200);
strokeWeight(max(1, _j1100.radius * 0.5));
if (_j1111) {
line(_j1100.prevLocation.x, _j1100.prevLocation.y, _j1100.location.x, _j1100.location.y);
}
if (_j1112) {
_j1100.radius = -1;
}
} else {
_j1100.radius = -1;
}
}
const _j1113 = _j1060.length;
let _j1114 = 0;
for (let i = 0; i < _j1060.length; i++) {
if (_j1060[i].radius > 0) {
if (_j1114 !== i) {
_j1060[_j1114] = _j1060[i];
}
_j1114++;
}
}
_j1060.length = _j1114;
const _j1115 = _j1060.length;
if (window.DEBUG_MODE && _j1113 > _j1115) {
const _j1116 = _j1113 - _j1115;
if (_j1116 > 50) {
console.log(`🧹 Gothic dots cleaned: ${_j1116} dead particles removed (${_j1113} → ${_j1115})`);
}
}
pop();
buffer.end();
}
function _j65(buffer, _j1561, _j1562, _j816, _j538 = 0, _j1563 = 0) {
if (_j587 >= expectedStrokeLength) {
console.log("Marker not drawn: mouseCount >= expectedStrokeLength (", _j587, ">=", expectedStrokeLength, ")");
return;
}
buffer.begin();
push();
translate(-hw, -hh);
colorMode(RGB, 255);
let _j939 = _j60(_j526);
let _j975 = initialSize * 0.3;
const _j1117 = (_j568 && typeof _j580 !== 'undefined' && _j580 !== null) ? _j580 : baseBrushSize;
let _j447 = _j1561;
let _j448 = _j1562;
if (!_j558) {
_j558 = 1;
x = _j447;
y = _j448;
}
_j542 += (_j447 - x) * _j539;
_j543 += (_j448 - y) * _j539;
_j542 *= _j540;
_j543 *= _j540;
_j544 += sqrt(_j542 * _j542 + _j543 * _j543) - _j544;
_j544 *= 0.7;
_j545 = _j541 - _j544;
let _j1037 = _j549;
let _j1038 = _j545;
let _j1039 = _j447 - x;
let _j1040 = _j448 - y;
let _j1041 = sqrt(_j1039 * _j1039 + _j1040 * _j1040);
const _j1118 = _j1117;
const _j1119 = _j1118 < 0.25;
const _j1120 = _j1118 < 1.0;
let _j1042 = max(_j1119 ? 0.05 : (_j1120 ? _j1118 * 0.5 : 0.5), _j1038 * 0.5);
let _j1043 = 1.5 * min(_j975, max(_j1120 ? _j1118 * 4 : 4, _j1042));
let _j1044 = _j1043 * 0.6;
let _j1045 = 0.8;
let _j1046 = max(_j1044 * _j1045, 0.5);
let _j1047 = max(1, ceil(_j1041 / _j1046));
_j1047 = max(10, min(50, _j1047));
let _j1048 = _j1047 / _j537;
let _j976 = 0;
let _j977 = 0;
let _j1049 = min(1.0, _j1041 / 10);
let _j1050 = _j1049 > 0.3;
rectMode(CENTER);
let _j241 = crandom.random(30, 70);
const _j1121 = `flyBrush_${_j1117}_${strokeSeed}`;
let _j1122;
if (_j65.configCache[_j1121]) {
_j1122 = _j65.configCache[_j1121];
} else {
_j1122 = _j62(_j1117, strokeSeed);
_j65.configCache[_j1121] = _j1122;
}
const _j1123 = map(_j241, 30, 70, 0, _j1122.length);
const _j1124 = _j1122.length;
const _j1125 = 40;
const _j244 = [];
for (let i = 0; i < _j537; ++i) {
const flyWhiteRandoms = [];
const flyWhiteOffsetNoises = [];
const flyWhiteWidthNoises = [];
for (let j = 0; j < _j1125; j++) {
flyWhiteRandoms.push(crandom.random(0.3, 1.2));
const _j1126 = _j587 * 0.08 + j * 0.15;
const _j1127 = _j587 * 0.08 + j * 0.15 + i * 0.01;
flyWhiteOffsetNoises.push(noise(_j1126, _j1127));
const _j1128 = _j587 * 0.1 + j * 0.1;
const _j1129 = _j587 * 0.1 + j * 0.1 + i * 0.01;
flyWhiteWidthNoises.push(noise(_j1128, _j1129));
}
_j244.push({
explodeX1: crandom.random(-1, 1),
explodeY1: crandom.random(-1, 1),
explodeX2: crandom.random(-1, 1),
explodeY2: crandom.random(-1, 1),
showMainBrush: crandom.random(0, 1),
mainAlpha: crandom.random(80, 200),
rectWidthMult: crandom.random(0.8, 1.2),
flyWhiteRandoms: flyWhiteRandoms,
flyWhiteOffsetNoises: flyWhiteOffsetNoises,
flyWhiteWidthNoises: flyWhiteWidthNoises
});
}
for (let i = 0; i < _j537; ++i) {
const _j1051 = _j244[i];
let _j983 = x;
let _j984 = y;
x += _j542 / _j537;
y += _j543 / _j537;
let _j438 = (i + 1) / _j537;
let _j1052 = lerp(_j1037, _j1038, _j438);
_j549 = lerp(_j549, _j1052, 0.5);
_j555 += (_j549 - _j555) * 0.8;
_j555 = max(_j1120 ? _j1118 * 1.5 : 1.5, _j555);
let _j994;
_j994 = max(_j1119 ? _j1118 * 0.5 : (_j1120 ? _j1118 : 0.5), _j555);
let dx = x - _j983;
let dy = y - _j984;
let distance = sqrt(dx * dx + dy * dy);
let _j1054;
const _j330 = 0.1;
if (distance < _j330) {
_j1054 = _j65.lastMovementAngle;
} else {
_j1054 = atan2(dy, dx);
let _j283 = _j1054 + PI / 2;
_j65.lastAngle = _j283;
_j65.lastMovementAngle = _j1054;
}
let _j998 = _j1051.showMainBrush;
let _j999 = _j1051.mainAlpha;
let showMainBrush = 0.3;
let _j1053 = showMainBrush;
if (_j1048 > 1.0) {
_j1053 = showMainBrush / _j1048;
} else if (_j1048 < 1.0) {
_j1053 = showMainBrush * (2.0 - _j1048);
}
let _j1055 = -sin(_j1054);
let _j1056 = cos(_j1054);
const _j1130 = max(_j1119 ? _j1118 * 0.4 : (_j1120 ? _j1118 * 0.5 : 0.5), _j541 * 0.5);
const _j1131 = _j544 * 0.5;
const _j1132 = _j587 < (expectedStrokeLength - 5);
const _j1133 = _j587 >= (expectedStrokeLength - 5);
const _j1134 = _j1133 ? 0.7 : 1.0;
const _j1135 = _j587 >= expectedStrokeLength;
let _j1136, _j1137, _j1138, _j1139, _j1140;
if (_j1133) {
_j1136 = expectedStrokeLength - 5;
_j1137 = _j587 - _j1136;
_j1138 = min(1.0, _j1137 / 5.0);
_j1139 = cos(_j1054);
_j1140 = sin(_j1054);
}
for (let j = 0; j < _j1122.length; j++) {
let _j1057 = _j1122[j];
const _j1141 = _j587 >= _j1057.startOffset;
if (!_j1141 || _j1135) {
continue;
}
let _j1058 = _j1051.flyWhiteRandoms[j];
let _j1059 = _j1057.randThreshold * _j1134;
if (_j1058 > _j1059) {
const _j1142 = _j1051.flyWhiteOffsetNoises[j];
const _j1023 = map(_j1142, 0, 1, 1.0, 2.0);
const _j1143 = 1.0 + (_j1023 - 1.0) * _j1057.offsetVariationFactor;
const _j1144 = _j1120 ? max(0.3, _j1118 * 3) : _j1118;
const _j1145 = _j1057.perpOffset * _j1144 * _j1143;
let offsetX = _j1055 * _j1145;
let offsetY = _j1056 * _j1145;
let _j281 = x;
let _j282 = y;
let _j1146 = _j983;
let _j1147 = _j984;
if (_j1133) {
const _j1148 = _j1057.endDistanceOffset * _j1138 * _j1117;
const _j1149 = _j1139 * _j1148;
const _j1150 = _j1140 * _j1148;
_j281 = x + _j1149;
_j282 = y + _j1150;
if (_j1137 === 0) {
_j1146 = _j983;
_j1147 = _j984;
} else {
const _j1151 = min(1.0, (_j1137 - 1) / 5.0);
const _j1152 = _j1057.endDistanceOffset * _j1151 * _j1117;
const _j1153 = _j1139 * _j1152;
const _j1154 = _j1140 * _j1152;
_j1146 = x + _j1153;
_j1147 = y + _j1154;
}
}
const _j1155 = _j1131 * _j1057.brushSpeedMultiplier * _j1057.speedMultiplier;
const _j1156 = max(_j1119 ? _j1118 * 0.3 : (_j1120 ? _j1118 * 0.3 : 0.5), _j1130 - _j1155);
const _j1157 = _j1156 * 0.6;
const _j1158 = _j1051.flyWhiteWidthNoises[j];
const _j1159 = map(_j1158, 0, 1, 0.8, 1.2);
const _j1160 = 1.0 + (_j1159 - 1.0) * _j1057.widthVariationFactor;
let _j1161 = max(0, map(j, 0, _j1122.length, 80, 230) - noise(i * 0.5, j * 0.5) * 30);
let kk = min(200, _j1161) + random(-50, 50);
stroke(_j939, kk);
const _j1162 = _j1157 * _j1057.sizeMultiplier * _j1160;
const _j1163 = max(1, _j1162);
const _j1164 = `${_j1121}_${j}`;
let _j1165 = _j65.lastStrokeWeights[_j1164];
if (typeof _j1165 === 'undefined') {
_j1165 = _j1163;
}
const _j1166 = _j1165;
let _j1167;
if (_j1166 < 3.0) {
_j1167 = 0.15;
} else if (_j1166 >= 5.0) {
_j1167 = 0.3;
} else {
const t = (_j1166 - 3.0) / (5.0 - 3.0);
_j1167 = lerp(0.15, 0.3, t);
}
const _j1168 = lerp(_j1165, _j1163, _j1167);
_j65.lastStrokeWeights[_j1164] = _j1168;
strokeWeight(_j1168);
line(_j1146 + offsetX, _j1147 + offsetY, _j281 + offsetX, _j282 + offsetY);
}
}
}
pop();
buffer.end();
}
let _j1169 = null;
function _j66() {
return typeof window !== 'undefined' && window.__INKFIELD_BUILD__ === true;
}
function _j67() {
if (_j1169) return _j1169;
_j1169 = {
messageOverlay: document.getElementById('message-overlay'),
recordingStatus: document.getElementById('recording-status'),
playbackStatus: document.getElementById('playback-status'),
countdownStatus: document.getElementById('countdown-status'),
countdownText: document.getElementById('countdown-text'),
countdownCircle: document.getElementById('countdown-circle'),
progressFill: document.getElementById('progress-fill'),
progressText: document.getElementById('progress-text'),
recordBtn: document.getElementById('record-btn'),
stopBtn: document.getElementById('stop-btn'),
playBtn: document.getElementById('play-btn'),
loadBtn: document.getElementById('load-recording'),
controlPanel: document.getElementById('control-panel'),
effectControlPanel: document.getElementById('effect-control-panel'),
flowEffectPanel: document.getElementById('flow-effect-panel'),
maskPanel: document.getElementById('mask-panel'),
messageContainer: document.getElementById('message-container'),
brushHint: document.getElementById('brush-hint'),
effectHint: document.getElementById('effect-hint'),
flowHint: document.getElementById('flow-hint'),
maskHint: document.getElementById('mask-hint'),
screenTextToggle: document.getElementById('screen-text-toggle'),
referenceImage: document.getElementById('reference-image'),
referenceContainer: document.getElementById('reference-image-container')
};
return _j1169;
}
function _j68(key) {
if (!_j1169) {
_j67();
}
return _j1169[key];
}
function _j69(e) {
if (e.target.closest('.control-btn')) return;
isDragging = true;
const overlay = _j68('messageOverlay');
if (!overlay) return;
const rect = overlay.getBoundingClientRect();
_j697.x = e.clientX - rect.left - rect.width / 2;
_j697.y = e.clientY - rect.top - rect.height / 2;
overlay.classList.add('dragging');
e.preventDefault();
}
function _j70(e) {
if (!isDragging) return;
const overlay = _j68('messageOverlay');
if (!overlay) return;
const x = ((e.clientX - _j697.x) / window.innerWidth) * 100;
const y = ((e.clientY - _j697.y) / window.innerHeight) * 100;
_j698.x = x;
_j698.y = y;
_j72(overlay, _j698, _j75);
}
function _j71() {
if (!isDragging) return;
isDragging = false;
const overlay = _j68('messageOverlay');
if (overlay) {
overlay.classList.remove('dragging');
_j72(overlay, _j698, _j75);
}
_j111();
}
function _j72(panel, pos, _j1566) {
if (!panel) return;
_j1566();
const _j1170 = panel.querySelector('.control-btn');
if (!_j1170) return;
const rect = _j1170.getBoundingClientRect();
const vw = window.innerWidth;
const vh = window.innerHeight;
let dx = 0, dy = 0;
if (rect.right > vw) dx = vw - rect.right;
if (rect.left < 0) dx = -rect.left;
if (rect.bottom > vh) dy = vh - rect.bottom;
if (rect.top < 0) dy = -rect.top;
if (dx !== 0 || dy !== 0) {
pos.x += (dx / vw) * 100;
pos.y += (dy / vh) * 100;
_j1566();
}
}
function _j73(_j1567) {
if (!_j1567) return;
const _j925 = [
document.getElementById('message-overlay'),
_j68('controlPanel'),
_j68('effectControlPanel'),
_j68('flowEffectPanel'),
_j68('maskPanel')
];
_j925.forEach(p => {
if (p) p.classList.remove('panel-front');
});
_j1567.classList.add('panel-front');
}
function _j74() {
const _j925 = [
document.getElementById('message-overlay'),
_j68('controlPanel'),
_j68('effectControlPanel'),
_j68('flowEffectPanel'),
_j68('maskPanel')
];
_j925.forEach(panel => {
if (!panel) return;
panel.addEventListener('mousedown', () => _j73(panel));
panel.addEventListener('touchstart', (e) => {
if (e.touches.length === 1) _j73(panel);
}, {
passive: true
});
});
}
function _j75() {
const overlay = _j68('messageOverlay');
if (!overlay) return;
overlay.style.left = _j698.x + '%';
overlay.style.top = _j698.y + '%';
const s = (typeof window !== 'undefined' && window.panelScale !== undefined) ? window.panelScale : 0.8;
overlay.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
}
function _j76(e) {
if (e.target.closest('.control-btn') || e.target.closest('.color-swatch')) return;
_j699 = true;
const panel = _j68('controlPanel');
if (!panel) return;
const rect = panel.getBoundingClientRect();
_j700.x = e.clientX - rect.left - rect.width / 2;
_j700.y = e.clientY - rect.top - rect.height / 2;
panel.classList.add('dragging');
panel.style.transition = 'none';
e.preventDefault();
}
function _j77(e) {
if (!_j699) return;
const panel = _j68('controlPanel');
if (!panel) return;
const x = ((e.clientX - _j700.x) / window.innerWidth) * 100;
const y = ((e.clientY - _j700.y) / window.innerHeight) * 100;
_j701.x = x;
_j701.y = y;
_j72(panel, _j701, _j79);
}
function _j78(e) {
if (!_j699) return;
_j699 = false;
const panel = _j68('controlPanel');
if (!panel) return;
panel.classList.remove('dragging');
panel.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
_j72(panel, _j701, _j79);
_j111();
}
function _j79() {
const panel = _j68('controlPanel');
if (!panel) return;
panel.style.left = _j701.x + '%';
panel.style.top = _j701.y + '%';
const s = (typeof window !== 'undefined' && window.panelScale !== undefined) ? window.panelScale : 0.8;
panel.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
}
function _j80(e) {
if (e.target.closest('.control-btn')) return;
_j703 = true;
const panel = _j68('effectControlPanel');
if (!panel) return;
const rect = panel.getBoundingClientRect();
_j704.x = e.clientX - rect.left - rect.width / 2;
_j704.y = e.clientY - rect.top - rect.height / 2;
panel.classList.add('dragging');
panel.style.transition = 'none';
e.preventDefault();
}
function _j81(e) {
if (!_j703) return;
const panel = _j68('effectControlPanel');
if (!panel) return;
const x = ((e.clientX - _j704.x) / window.innerWidth) * 100;
const y = ((e.clientY - _j704.y) / window.innerHeight) * 100;
_j705.x = x;
_j705.y = y;
_j72(panel, _j705, _j83);
}
function _j82(e) {
if (!_j703) return;
_j703 = false;
const panel = _j68('effectControlPanel');
if (!panel) return;
panel.classList.remove('dragging');
panel.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
_j72(panel, _j705, _j83);
_j111();
}
function _j83() {
const panel = _j68('effectControlPanel');
if (!panel) return;
panel.style.left = _j705.x + '%';
panel.style.top = _j705.y + '%';
const s = (typeof window !== 'undefined' && window.panelScale !== undefined) ? window.panelScale : 0.8;
panel.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
}
function _j84(e) {
if (e.target.closest('.control-btn')) return;
_j707 = true;
const panel = _j68('flowEffectPanel');
if (!panel) return;
const rect = panel.getBoundingClientRect();
_j708.x = e.clientX - rect.left - rect.width / 2;
_j708.y = e.clientY - rect.top - rect.height / 2;
panel.classList.add('dragging');
panel.style.transition = 'none';
e.preventDefault();
}
function _j85(e) {
if (!_j707) return;
const panel = _j68('flowEffectPanel');
if (!panel) return;
const x = ((e.clientX - _j708.x) / window.innerWidth) * 100;
const y = ((e.clientY - _j708.y) / window.innerHeight) * 100;
_j709.x = x;
_j709.y = y;
_j72(panel, _j709, _j87);
}
function _j86(e) {
if (!_j707) return;
_j707 = false;
const panel = _j68('flowEffectPanel');
if (!panel) return;
panel.classList.remove('dragging');
panel.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
_j72(panel, _j709, _j87);
_j111();
}
function _j87() {
const panel = _j68('flowEffectPanel');
if (!panel) return;
panel.style.left = _j709.x + '%';
panel.style.top = _j709.y + '%';
const s = (typeof window !== 'undefined' && window.panelScale !== undefined) ? window.panelScale : 0.8;
panel.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
}
function _j88(e) {
if (e.target.closest('.control-btn') || e.target.closest('.toggle-label')) return;
_j711 = true;
const panel = _j68('maskPanel');
if (!panel) return;
const rect = panel.getBoundingClientRect();
_j712.x = e.clientX - rect.left - rect.width / 2;
_j712.y = e.clientY - rect.top - rect.height / 2;
panel.classList.add('dragging');
panel.style.transition = 'none';
e.preventDefault();
}
function _j89(e) {
if (!_j711) return;
const panel = _j68('maskPanel');
if (!panel) return;
const x = ((e.clientX - _j712.x) / window.innerWidth) * 100;
const y = ((e.clientY - _j712.y) / window.innerHeight) * 100;
_j713.x = x;
_j713.y = y;
_j72(panel, _j713, _j91);
}
function _j90(e) {
if (!_j711) return;
_j711 = false;
const panel = _j68('maskPanel');
if (!panel) return;
panel.classList.remove('dragging');
panel.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
_j72(panel, _j713, _j91);
_j111();
}
function _j91() {
const panel = _j68('maskPanel');
if (!panel) return;
panel.style.left = _j713.x + '%';
panel.style.top = _j713.y + '%';
const s = (typeof window !== 'undefined' && window.panelScale !== undefined) ? window.panelScale : 0.8;
panel.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
}
function _j92() {
const _j1171 = document.getElementById('mask-rect-btn');
const _j1172 = document.getElementById('mask-poly-btn');
if (_j1171) _j1171.classList.toggle('active', _j572 === 'rect');
if (_j1172) _j1172.classList.toggle('active', _j572 === 'polygon');
}
function _j93() {
const _j1173 = document.getElementById('mask-status');
if (!_j1173) return;
if (_j570) {
_j1173.textContent = _j572 === 'rect' ? 'Draw rect mask' : 'Click to add points, press Polygon again to close';
} else if (_j571) {
_j1173.textContent = 'Mask active';
} else {
_j1173.textContent = 'No mask';
}
const c = document.querySelector('canvas');
if (c) {
c.classList.toggle('mask-cursor', _j570);
}
}
function _j94() {
return _j68('controlPanel');
}
let _j1174 = {};
let _j1175 = {
hint: null,
startX: 0,
startY: 0,
offsetX: 0,
offsetY: 0,
isDragging: false,
hasMoved: false,
lastDragTime: 0
};
function _j95() {
return Date.now() - _j1175.lastDragTime < 200;
}
function _j96(hint, _j1568) {
const button = document.getElementById(_j1568);
if (!hint || !button) return;
const rect = button.getBoundingClientRect();
hint.style.top = rect.top + 'px';
hint.style.left = rect.left + 'px';
}
function _j97(e, hint) {
const rect = hint.getBoundingClientRect();
_j1175.hint = hint;
_j1175.startX = e.clientX;
_j1175.startY = e.clientY;
_j1175.offsetX = e.clientX - rect.left;
_j1175.offsetY = e.clientY - rect.top;
_j1175.isDragging = true;
_j1175.hasMoved = false;
}
function _j98(e) {
if (!_j1175.isDragging || !_j1175.hint) return;
const dx = Math.abs(e.clientX - _j1175.startX);
const dy = Math.abs(e.clientY - _j1175.startY);
if (dx > 5 || dy > 5) {
_j1175.hasMoved = true;
_j1175.hint.style.transition = 'none';
}
if (_j1175.hasMoved) {
const x = e.clientX - _j1175.offsetX;
const y = e.clientY - _j1175.offsetY;
_j1175.hint.style.left = x + 'px';
_j1175.hint.style.top = y + 'px';
}
}
function _j99(e) {
if (!_j1175.isDragging || !_j1175.hint) return;
const hint = _j1175.hint;
if (_j1175.hasMoved) {
_j1174[hint.id] = {
top: parseInt(hint.style.top),
left: parseInt(hint.style.left)
};
localStorage.setItem('hintPositions', JSON.stringify(_j1174));
hint.style.transition = '';
_j1175.lastDragTime = Date.now();
if (e.preventDefault) e.preventDefault();
if (e.stopPropagation) e.stopPropagation();
}
_j1175.hint = null;
_j1175.isDragging = false;
_j1175.hasMoved = false;
}
function _j100() {
const _j1176 = localStorage.getItem('hintPositions');
if (_j1176) {
_j1174 = JSON.parse(_j1176);
}
}
function _j101() {
const _j1177 = [{
hint: document.getElementById('toggle-hint'),
btn: document.getElementById('toggle-hint-btn')
}, {
hint: document.getElementById('brush-hint'),
btn: document.getElementById('brush-hint-btn')
}, {
hint: document.getElementById('effect-hint'),
btn: document.getElementById('effect-hint-btn')
}, {
hint: document.getElementById('flow-hint'),
btn: document.getElementById('flow-hint-btn')
}, {
hint: document.getElementById('mask-hint'),
btn: document.getElementById('mask-hint-btn')
}];
_j1177.forEach(({
hint,
btn
}) => {
if (!hint || !btn) return;
btn.addEventListener('mousedown', (e) => {
_j97(e, hint);
});
btn.addEventListener('touchstart', (e) => {
if (e.touches.length === 1) {
const _j1178 = e.touches[0];
_j97({
clientX: _j1178.clientX,
clientY: _j1178.clientY
}, hint);
}
}, {
passive: true
});
});
document.addEventListener('mousemove', _j98);
document.addEventListener('mouseup', _j99);
document.addEventListener('touchmove', (e) => {
if (_j1175.isDragging && e.touches.length === 1) {
_j98({
clientX: e.touches[0].clientX,
clientY: e.touches[0].clientY
});
if (_j1175.hasMoved) e.preventDefault();
}
}, {
passive: false
});
document.addEventListener('touchend', (e) => {
_j99({
preventDefault: () => {},
stopPropagation: () => {}
});
});
}
function _j102() {
_j100();
const _j925 = [{
panel: document.getElementById('message-overlay'),
hint: document.getElementById('toggle-hint'),
button: 'toggle-overlay',
visible: _j694
}, {
panel: _j68('controlPanel'),
hint: _j68('brushHint'),
button: 'toggle-control-panel',
visible: _j702
}, {
panel: _j68('effectControlPanel'),
hint: _j68('effectHint'),
button: 'toggle-effect-control-panel',
visible: _j706
}, {
panel: _j68('flowEffectPanel'),
hint: _j68('flowHint'),
button: 'toggle-flow-effect-panel',
visible: _j710
}, {
panel: _j68('maskPanel'),
hint: _j68('maskHint'),
button: 'toggle-mask-panel',
visible: _j714
}];
_j925.forEach(({
panel,
hint,
button,
visible
}) => {
if (!panel || !hint) return;
if (!visible) {
panel.style.display = 'block';
panel.style.opacity = '0';
panel.style.pointerEvents = 'none';
requestAnimationFrame(() => {
_j96(hint, button);
panel.style.display = 'none';
panel.style.opacity = '';
panel.style.pointerEvents = '';
});
}
});
}
function _j103() {
_j702 = !_j702;
const panel = _j94();
const brushHint = _j68('brushHint');
if (!panel) return;
if (_j702) {
panel.style.display = 'block';
panel.style.opacity = '1';
if (brushHint) {
brushHint.classList.add('hidden');
}
} else {
if (brushHint) {
_j96(brushHint, 'toggle-control-panel');
brushHint.classList.remove('hidden');
}
panel.style.opacity = '0';
setTimeout(() => {
if (!_j702) {
panel.style.display = 'none';
}
}, 300);
}
localStorage.setItem('controlPanelVisible', _j702.toString());
}
function _j104() {
_j706 = !_j706;
const panel = _j68('effectControlPanel');
const effectHint = _j68('effectHint');
if (!panel) return;
if (_j706) {
panel.style.display = 'block';
panel.style.opacity = '1';
if (effectHint) {
effectHint.classList.add('hidden');
}
} else {
if (effectHint) {
_j96(effectHint, 'toggle-effect-control-panel');
effectHint.classList.remove('hidden');
}
panel.style.opacity = '0';
setTimeout(() => {
if (!_j706) {
panel.style.display = 'none';
}
}, 300);
}
_j109();
}
function _j105() {
_j710 = !_j710;
const panel = _j68('flowEffectPanel');
const flowHint = _j68('flowHint');
if (!panel) return;
if (_j710) {
panel.style.display = 'block';
panel.style.opacity = '1';
if (flowHint) {
flowHint.classList.add('hidden');
}
} else {
if (flowHint) {
_j96(flowHint, 'toggle-flow-effect-panel');
flowHint.classList.remove('hidden');
}
panel.style.opacity = '0';
setTimeout(() => {
if (!_j710) {
panel.style.display = 'none';
}
}, 300);
}
_j109();
}
function _j106() {
_j714 = !_j714;
const panel = _j68('maskPanel');
const maskHint = _j68('maskHint');
if (!panel) return;
if (_j714) {
panel.style.display = 'block';
panel.style.opacity = '1';
if (maskHint) {
maskHint.classList.add('hidden');
}
} else {
if (maskHint) {
_j96(maskHint, 'toggle-mask-panel');
maskHint.classList.remove('hidden');
}
panel.style.opacity = '0';
setTimeout(() => {
if (!_j714) {
panel.style.display = 'none';
}
}, 300);
}
_j109();
}
function _j107() {
const _j1179 = _j68('screenTextToggle');
if (_j1179) {
screenText = _j1179.checked;
} else {
screenText = !screenText;
}
if (!screenText) {
_j149();
}
_j112('ui', 'Screen Text Display', {
Status: screenText ? "Show ✅" : "Hide ❌"
});
}
function _j108() {
const _j1180 = localStorage.getItem('controlPanelVisible');
if (_j1180 !== null) {
_j702 = _j1180 === 'true';
}
const _j1181 = localStorage.getItem('effectControlPanelVisible');
if (_j1181 !== null) {
_j706 = _j1181 === 'true';
}
const _j1182 = localStorage.getItem('flowEffectPanelVisible');
if (_j1182 !== null) {
_j710 = _j1182 === 'true';
}
}
function _j109() {
localStorage.setItem('controlPanelVisible', _j702);
localStorage.setItem('effectControlPanelVisible', _j706);
localStorage.setItem('flowEffectPanelVisible', _j710);
localStorage.setItem('maskPanelVisible', _j714);
}
function _j110() {
const _j1183 = localStorage.getItem('overlayPosition');
const _j1184 = localStorage.getItem('controlPanelPosition');
const _j1185 = localStorage.getItem('effectControlPanelPosition');
const _j1186 = localStorage.getItem('flowEffectPanelPosition');
if (_j1183) {
_j698 = JSON.parse(_j1183);
}
if (_j1184) {
_j701 = JSON.parse(_j1184);
}
if (_j1185) {
_j705 = JSON.parse(_j1185);
}
if (_j1186) {
_j709 = JSON.parse(_j1186);
}
const _j1187 = localStorage.getItem('maskPanelPosition');
if (_j1187) {
_j713 = JSON.parse(_j1187);
}
const _j1188 = localStorage.getItem('maskPanelVisible');
if (_j1188 !== null) {
_j714 = _j1188 === 'true';
}
}
function _j111() {
localStorage.setItem('overlayPosition', JSON.stringify(_j698));
localStorage.setItem('controlPanelPosition', JSON.stringify(_j701));
localStorage.setItem('effectControlPanelPosition', JSON.stringify(_j705));
localStorage.setItem('flowEffectPanelPosition', JSON.stringify(_j709));
localStorage.setItem('maskPanelPosition', JSON.stringify(_j713));
}
function _j112(type, message, data = {}) {
const timestamp = new Date().toLocaleTimeString('en-US', {
hour12: false,
hour: '2-digit',
minute: '2-digit',
second: '2-digit',
fractionalSecondDigits: 3
});
const _j1189 = {
recording: '🔴',
playback: '▶️',
system: '⚙️',
art: '🎨'
};
const icon = _j1189[type] || '⚙️';
if (Object.keys(data).length > 0) {} else {}
if (typeof screenText !== 'undefined' && screenText) {
_j113(type, message, data);
}
}
function _j113(type, message, data = {}) {
const timestamp = new Date().toLocaleTimeString('en-US', {
hour12: false,
hour: '2-digit',
minute: '2-digit',
second: '2-digit',
fractionalSecondDigits: 3
});
const _j1189 = {
recording: '🔴',
playback: '▶️',
system: '⚙️',
art: '🎨'
};
const icon = _j1189[type] || '⚙️';
let _j1190 = '';
if (Object.keys(data).length > 0) {
_j1190 = ' ' + JSON.stringify(data);
}
const _j1191 = `${icon} [${timestamp}] ${message}${_j1190}`;
_j716.push({
type: type,
text: _j1191,
timestamp: timestamp
});
if (_j716.length >= _j723) {
_j716 = [];
_j718 = 0;
}
}
function _j114(type, message, data, timestamp, icon) {
const _j1192 = {
id: Date.now() + Math.random(),
type: type,
message: message,
data: data,
timestamp: timestamp,
icon: icon
};
_j695.push(_j1192);
if (_j695.length > _j696) {
_j695.shift();
}
_j115();
}
function _j115() {
const _j1193 = _j68('messageContainer');
if (!_j1193) return;
_j1193.innerHTML = '';
_j695.forEach(_j1571 => {
const _j1194 = _j147(_j1571);
_j1193.appendChild(_j1194);
});
_j1193.scrollTop = _j1193.scrollHeight;
}
function _j116() {
const _j1195 = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
for (const type of _j1195) {
if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
return type;
}
}
return '';
}
let _j1196 = null;
let _j1197 = [];
let _j1198 = null;
function _j117() {
const canvas = document.querySelector('canvas');
if (!canvas || typeof canvas.captureStream !== 'function') {
console.warn('[Record Video] Canvas captureStream not supported');
return false;
}
const mimeType = _j116();
if (!mimeType) {
console.warn('[Record Video] MediaRecorder not supported in this browser');
return false;
}
_j1197 = [];
_j1198 = canvas.captureStream(30);
_j1196 = new MediaRecorder(_j1198, { mimeType });
_j1196.ondataavailable = (e) => {
if (e.data && e.data.size > 0) _j1197.push(e.data);
};
_j1196.start(200);
return true;
}
function _j118() {
return new Promise((resolve) => {
if (!_j1196 || _j1196.state === 'inactive') {
resolve({ ok: false, error: 'not recording' });
return;
}
_j1196.onstop = () => {
const mimeType = _j1196.mimeType || 'video/webm';
const blob = new Blob(_j1197, { type: mimeType });
const _j1199 = mimeType.includes('mp4') ? 'mp4' : 'webm';
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const filename = `inkfield-${timestamp}.${_j1199}`;
const _j1200 = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = _j1200;
a.download = filename;
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
URL.revokeObjectURL(_j1200);
if (_j1198) {
_j1198.getTracks().forEach((track) => track.stop());
}
_j1196 = null;
_j1197 = [];
_j1198 = null;
resolve({ ok: true, filename });
};
_j1196.stop();
});
}
function _j119() {
return _j1196 && _j1196.state === 'recording';
}
function _j120() {
const _j1201 = recordingData.events.length > 0;
const _j1202 = `${_j638}-${_j646}-${_j1201}`;
if (_j1202 === _j1209) {
return;
}
_j1209 = _j1202;
const recordBtn = _j68('recordBtn');
const stopBtn = _j68('stopBtn');
const playBtn = _j68('playBtn');
const loadBtn = _j68('loadBtn');
if (recordBtn && stopBtn && playBtn && loadBtn) {
if (_j638) {
recordBtn.disabled = true;
stopBtn.disabled = false;
playBtn.disabled = true;
loadBtn.disabled = true;
} else if (_j646) {
recordBtn.disabled = true;
stopBtn.disabled = false;
playBtn.disabled = true;
loadBtn.disabled = true;
} else if (_j1201) {
recordBtn.disabled = false;
stopBtn.disabled = true;
playBtn.disabled = false;
loadBtn.disabled = false;
} else {
recordBtn.disabled = false;
stopBtn.disabled = true;
playBtn.disabled = true;
loadBtn.disabled = false;
}
const _j1203 = document.getElementById('record-video-btn');
if (_j1203) _j1203.disabled = playBtn.disabled;
}
}
let _j1204 = false;
let _j1205 = -1;
let _j1206 = 0;
const _j1207 = 100;
let _j1208 = -1;
let _j1209 = null;
let _j1210 = null;
let _j1211 = null;
let _j1212 = 'edge';
function _j121(_j517) {
const cw = _j517.naturalWidth;
const ch = _j517.naturalHeight;
const c = document.createElement('canvas');
c.width = cw; c.height = ch;
const _j1213 = c.getContext('2d');
_j1213.drawImage(_j517, 0, 0);
const src = _j1213.getImageData(0, 0, cw, ch);
const _j1214 = _j1213.createImageData(cw, ch);
const s = src.data, d = _j1214.data;
const _j241 = new Float32Array(cw * ch);
for (let i = 0; i < _j241.length; i++) {
_j241[i] = s[i*4] * 0.299 + s[i*4+1] * 0.587 + s[i*4+2] * 0.114;
}
for (let y = 1; y < ch - 1; y++) {
for (let x = 1; x < cw - 1; x++) {
const tl = _j241[(y-1)*cw+(x-1)], tc = _j241[(y-1)*cw+x], tr = _j241[(y-1)*cw+(x+1)];
const ml = _j241[y*cw+(x-1)],                              mr = _j241[y*cw+(x+1)];
const bl = _j241[(y+1)*cw+(x-1)], bc = _j241[(y+1)*cw+x], br = _j241[(y+1)*cw+(x+1)];
const gx = -tl - 2*ml - bl + tr + 2*mr + br;
const gy = -tl - 2*tc - tr + bl + 2*bc + br;
const mag = Math.min(255, Math.sqrt(gx*gx + gy*gy));
const _j1215 = (y * cw + x) * 4;
const v = 255 - mag;
d[_j1215] = v; d[_j1215+1] = v; d[_j1215+2] = v; d[_j1215+3] = 255;
}
}
for (let x = 0; x < cw; x++) {
d[x*4] = d[x*4+1] = d[x*4+2] = 255; d[x*4+3] = 255;
const i = ((ch-1)*cw+x)*4;
d[i] = d[i+1] = d[i+2] = 255; d[i+3] = 255;
}
for (let y = 0; y < ch; y++) {
d[y*cw*4] = d[y*cw*4+1] = d[y*cw*4+2] = 255; d[y*cw*4+3] = 255;
const i = (y*cw+(cw-1))*4;
d[i] = d[i+1] = d[i+2] = 255; d[i+3] = 255;
}
_j1213.putImageData(_j1214, 0, 0);
return c.toDataURL();
}
function _j122() {
const referenceImage = document.getElementById('reference-image');
if (!referenceImage || !_j1210) return;
if (_j1212 === 'edge') {
_j1212 = 'original';
referenceImage.src = _j1210;
referenceImage.style.filter = 'grayscale(1) contrast(2.0)';
} else {
_j1212 = 'edge';
referenceImage.src = _j1211;
referenceImage.style.filter = 'none';
}
}
function _j123(_j1391) {
const _j1216 = new FileReader();
const referenceImage = document.getElementById('reference-image');
const referenceContainer = document.getElementById('reference-image-container');
if (!referenceImage || !referenceContainer) {
_j112('system', '❌ Reference image elements not found', {
Status: 'Error'
});
return;
}
_j1216.onload = (e) => {
_j1210 = e.target.result;
const _j1217 = new Image();
_j1217.onload = () => {
_j1211 = _j121(_j1217);
_j1212 = 'edge';
referenceImage.src = _j1211;
referenceImage.style.filter = 'none';
if (typeof width !== 'undefined' && typeof height !== 'undefined') {
referenceContainer.style.width = (width * 1.0) + 'px';
referenceContainer.style.height = (height * 1.0) + 'px';
}
referenceImage.style.width = '100%';
referenceImage.style.height = '100%';
referenceImage.style.objectFit = 'cover';
referenceImage.style.opacity = '1';
referenceContainer.style.opacity = '0.3';
referenceContainer.classList.remove('hidden');
_j1204 = true;
_j112('system', '📷 Reference image loaded (edge mode)', {
Status: 'Tracing mode ON',
FileName: _j1391.name,
FileSize: (_j1391.size / 1024).toFixed(2) + ' KB',
Size: width + 'x' + height + 'px'
});
};
_j1217.src = e.target.result;
};
_j1216.onerror = () => {
_j112('system', '❌ Failed to read file', {
Status: 'Error',
FileName: _j1391.name
});
};
_j1216.readAsDataURL(_j1391);
}
function _j124() {
const referenceContainer = document.getElementById('reference-image-container');
const referenceImage = document.getElementById('reference-image');
if (referenceContainer && referenceImage) {
const _j1218 = referenceImage.src;
const _j1219 = _j1218 && _j1218 !== '' &&
(_j1218.startsWith('data:') ||
(referenceImage.complete && referenceImage.naturalWidth > 0));
if (_j1219) {
referenceContainer.classList.remove('hidden');
referenceContainer.style.opacity = '0.3';
_j1204 = true;
const _j1220 = document.getElementById('ref-image-toggle-btn');
if (_j1220) _j1220.classList.add('ref-active');
_j112('system', 'Reference image shown', {
Status: 'Tracing mode ON',
Opacity: '30%'
});
} else {
_j112('system', 'No image loaded', {
Status: 'Please load an image first'
});
}
}
}
function _j125() {
const referenceContainer = document.getElementById('reference-image-container');
if (referenceContainer) {
referenceContainer.classList.add('hidden');
referenceContainer.style.opacity = '0';
_j1204 = false;
const _j1220 = document.getElementById('ref-image-toggle-btn');
if (_j1220) _j1220.classList.remove('ref-active');
_j112('system', 'Reference image hidden', {
Status: 'Tracing mode OFF'
});
}
}
function _j126() {
const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
const filename = `artwork-${timestamp}.png`;
saveCanvas(filename);
_j182('💾 Canvas Saved as PNG');
}
function _j127(_j1261) {
_j550 = _j1261;
switch (_j1261) {
case 'ultra-small':
baseBrushSize = 0.1;
break;
case 'extra-small':
baseBrushSize = 0.25;
break;
case 'small':
baseBrushSize = 0.5;
break;
case 'medium':
baseBrushSize = 1.0;
break;
case 'large':
baseBrushSize = 2.0;
break;
case 'extra-large':
baseBrushSize = 3.0;
break;
case 'extra-extra-large':
baseBrushSize = 5.0;
break;
case 'huge':
baseBrushSize = 10.0;
break;
}
if (typeof _j580 !== 'undefined') _j580 = baseBrushSize;
_j128();
_j140();
_j112('ui', 'Brush size changed', {
Mode: _j1261.toUpperCase(),
Multiplier: baseBrushSize + 'x'
});
}
function _j128() {
const _j1221 = document.querySelectorAll('.brush-size-btn');
if (_j1221.length === 0) {
console.log('⚠️ Brush size buttons not found, skipping update');
return;
}
_j1221.forEach(btn => {
btn.classList.remove('active');
if (btn.dataset.size === _j550) {
btn.classList.add('active');
}
});
}
function _j129(mode) {
brushMode = parseInt(mode);
_j131();
_j140();
_j112('ui', 'Brush mode changed', {
Mode: `Brush ${mode}`,
Description: _j130(mode)
});
}
function _j130(mode) {
const _j1222 = {
1: 'Large brush (20-30)',
2: 'Small brush (5-10)',
3: 'Extra large brush (80-120)',
4: 'Pen sketch mode (2-4)',
5: 'Dot paint mode (8-15)',
6: 'Fly brush mode',
7: 'Brush mode 7'
};
return _j1222[mode] || 'Unknown mode';
}
function _j131() {
const _j1221 = document.querySelectorAll('.brush-mode-btn');
if (_j1221.length === 0) {
console.log('⚠️ Brush mode buttons not found, skipping update');
return;
}
_j1221.forEach(btn => {
btn.classList.remove('active');
if (parseInt(btn.dataset.mode) === brushMode) {
btn.classList.add('active');
}
});
}
function _j132(effect) {
const _j1223 = parseInt(effect);
const _j1224 = useSharpen;
_j112('ui', '🎨 Ink effect switching', {
From: _j1224,
To: _j1223,
Note: 'Buffer preserved to keep existing content'
});
useSharpen = _j1223;
if (typeof _j551 !== 'undefined') {
_j551 = _j1224;
}
_j135();
_j140();
const _j1225 = {
0: 'Mix Diffusion',
1: 'Sharpen Edge',
2: 'Flying White',
3: 'Wet Ink',
4: 'Effect 4',
5: 'Hair Texture'
};
_j112('ui', '✨ Ink effect changed', {
Effect: _j1225[_j1223] || 'Unknown',
ShaderValue: useSharpen
});
}
function _j133(mode) {
const _j1226 = parseInt(mode);
if (_j1226 === 3) {
window.spectral = true;
} else {
if (typeof keyBlendMode !== 'undefined') {
keyBlendMode = _j1226;
}
window.spectral = false;
}
_j134();
const _j1227 = {
0: 'Mix',
1: 'Multiply',
2: 'Darken',
3: 'Spectral'
};
_j112('ui', '🎨 BlendMode changed', {
Mode: _j1227[_j1226] || 'Unknown'
});
}
function _j134() {
const _j1221 = document.querySelectorAll('.blendmode-btn');
if (_j1221.length === 0) {
return;
}
const _j1228 = typeof useSpectralMix !== 'undefined' && useSpectralMix > 0;
_j1221.forEach(btn => {
const _j1226 = parseInt(btn.dataset.mode);
if (_j1228 && _j1226 === 3) {
btn.classList.add('active');
} else if (!_j1228 && _j1226 === keyBlendMode) {
btn.classList.add('active');
} else {
btn.classList.remove('active');
}
});
}
function _j135() {
const _j1221 = document.querySelectorAll('.ink-effect-btn');
if (_j1221.length === 0) {
console.log('⚠️ Ink effect buttons not found, skipping update');
return;
}
_j1221.forEach(btn => {
btn.classList.remove('active');
const _j1223 = parseInt(btn.dataset.effect);
const _j1229 = _j1223;
if (_j1229 === useSharpen) {
btn.classList.add('active');
}
});
}
function _j136(color) {
_j527 = color === 'metal_gold' ? 1 : color === 'metal_silver' ? 2 : 0;
const _j1230 = _j527 ? color : null;
if (_j527) color = 'white';
whiteBrushMode = (color === 'white');
const _j1231 = {
'black': 0,
'white': 1,
'dark_gray': 2,
'medium_gray_new': 3,
'light_gray_new': 4,
'green': 5,
'orange': 6,
'brown': 7,
'green_dark': 8,
'blue_dark': 9,
'purple': 10,
'lime': 11,
'light_gray': 12,
'blue_gray': 13,
'terra_cotta': 14,
'olive_green': 15,
'pink': 16,
'wine_red': 17,
'gold_orange': 18,
'gray_brown': 19,
'sage_gray': 20,
'brick_red': 21,
'silver': 22,
'beige': 23,
'gray_green': 24,
'tan': 25,
'khaki': 26,
'dusty_rose': 27,
'mauve_gray': 28,
'medium_gray': 29,
'red': 30,
'yellow': 31,
'blue': 32,
'custom': 33,
'coral': 34,
'mint': 35
};
brushColorMode = _j1231[color] !== undefined ? _j1231[color] : 0;
_j137();
_j140();
const _j1232 = {
'black': 'Black',
'white': 'White',
'dark_gray': 'Dark Gray',
'medium_gray_new': 'Medium Gray',
'light_gray_new': 'Light Gray',
'green': 'Green',
'orange': 'Orange',
'brown': 'Brown',
'green_dark': 'Dark Green',
'blue_dark': 'Dark Blue',
'purple': 'Purple',
'lime': 'Lime',
'light_gray': 'Light Gray',
'blue_gray': 'Blue Gray',
'terra_cotta': 'Terra Cotta',
'olive_green': 'Olive Green',
'pink': 'Pink',
'wine_red': 'Wine Red',
'gold_orange': 'Gold Orange',
'gray_brown': 'Gray Brown',
'sage_gray': 'Sage Gray',
'brick_red': 'Brick Red',
'silver': 'Silver',
'beige': 'Beige',
'gray_green': 'Gray Green',
'tan': 'Tan',
'khaki': 'Khaki',
'dusty_rose': 'Dusty Rose',
'mauve_gray': 'Mauve Gray',
'medium_gray': 'Medium Gray',
'red': 'Red',
'yellow': 'Yellow',
'blue': 'Blue',
'coral': 'Coral',
'mint': 'Mint'
};
if (typeof _j8 === 'function') {
const _j1233 = _j8(color);
if (_j1233) {
const _j1234 = document.getElementById('custom-brush-color');
const _j1235 = document.getElementById('custom-brush-color-text');
if (_j1234) _j1234.value = _j1233.hex;
if (_j1235) _j1235.value = _j1233.displayName + ' ' + _j1233.hex;
if (typeof customBrushColor !== 'undefined') {
customBrushColor[0] = _j1233.rgb[0];
customBrushColor[1] = _j1233.rgb[1];
customBrushColor[2] = _j1233.rgb[2];
}
}
}
_j112('ui', '🎨 Brush color changed', {
Color: _j1230 ? (_j527 === 1 ? 'Gold (metal)' : 'Silver (metal)') : (_j1232[color] || color),
Mode: `${_j1232[color] || color} brush mode`,
ColorCode: brushColorMode
});
}
function _j137() {
const _j1236 = document.querySelectorAll('.brush-color-btn');
const _j1237 = document.querySelectorAll('.color-swatch');
if (_j1236.length === 0 && _j1237.length === 0) {
console.log('⚠️ Brush color buttons not found, skipping update');
return;
}
const _j1238 = {
0: 'black',
1: 'white',
29: 'medium_gray',
2: 'dark_gray',
3: 'medium_gray_new',
4: 'light_gray_new',
12: 'light_gray',
22: 'silver',
13: 'blue_gray',
19: 'gray_brown',
26: 'khaki',
20: 'sage_gray',
24: 'gray_green',
28: 'mauve_gray',
23: 'beige',
25: 'tan',
14: 'terra_cotta',
21: 'brick_red',
7: 'brown',
8: 'green_dark',
5: 'green',
15: 'olive_green',
11: 'lime',
9: 'blue_dark',
32: 'blue',
10: 'purple',
17: 'wine_red',
27: 'dusty_rose',
16: 'pink',
30: 'red',
18: 'gold_orange',
6: 'orange',
31: 'yellow',
34: 'coral',
35: 'mint'
};
const _j1239 = (brushColorMode === 33);
const _j1240 = (brushColorMode === 1 && typeof _j527 !== 'undefined') ? _j527 : 0;
const _j1241 = _j1239 ? null : _j1240 === 1 ? 'metal_gold' : _j1240 === 2 ? 'metal_silver' : (_j1238[brushColorMode] || 'black');
_j1236.forEach(btn => {
btn.classList.remove('active');
if (!_j1239 && btn.dataset.color === _j1241) {
btn.classList.add('active');
}
});
_j1237.forEach(btn => {
btn.classList.remove('active');
if (!_j1239 && btn.dataset.color === _j1241) {
btn.classList.add('active');
}
});
}
function _j138(_j1267) {
_j593 = parseInt(_j1267);
_j139();
_j140();
const _j1242 = {
1: '2-6',
2: '10-20',
3: '20-40'
};
_j112('ui', '🔄 Path rotation changed', {
Mode: _j1267,
Range: _j1242[_j1267] || 'Unknown'
});
}
function _j139() {
const _j1221 = document.querySelectorAll('.path-rotation-btn');
if (_j1221.length === 0) {
console.log('⚠️ Path rotation buttons not found, skipping update');
return;
}
_j1221.forEach(btn => {
btn.classList.remove('active');
if (parseInt(btn.dataset.rotation) === _j593) {
btn.classList.add('active');
}
});
}
function _j140() {
const _j1243 = document.getElementById('current-brush-mode');
if (_j1243) {
_j1243.textContent = brushMode;
}
const _j1244 = document.getElementById('current-brush-size');
if (_j1244) {
const _j1245 = {
'extra-small': 'XS',
'small': 'S',
'medium': 'M',
'large': 'L',
'extra-large': 'XL',
'extra-extra-large': 'XXL',
'huge': '10'
};
_j1244.textContent = _j1245[_j550] || 'M';
}
const _j1246 = document.getElementById('current-ink-effect');
if (_j1246) {
const _j1247 = {
0: 'MIX',
1: 'SHARP',
2: 'FLYING',
3: 'WET',
4: 'EFFECT4',
5: 'HAIR'
};
_j1246.textContent = _j1247[useSharpen] || 'MIX';
}
const _j1248 = document.getElementById('current-brush-color');
if (_j1248) {
const _j1249 = {
0: 'Black',
1: 'White',
29: 'Medium Gray',
2: 'Dark Gray',
3: 'Medium Gray',
4: 'Light Gray',
12: 'Light Gray',
22: 'Silver',
13: 'Blue Gray',
19: 'Gray Brown',
26: 'Khaki',
20: 'Sage Gray',
24: 'Gray Green',
28: 'Mauve Gray',
23: 'Beige',
25: 'Tan',
14: 'Terra Cotta',
21: 'Brick Red',
7: 'Brown',
8: 'Dark Green',
5: 'Green',
15: 'Olive Green',
11: 'Lime',
9: 'Dark Blue',
32: 'Blue',
10: 'Purple',
17: 'Wine Red',
27: 'Dusty Rose',
16: 'Pink',
30: 'Red',
18: 'Gold Orange',
6: 'Orange',
31: 'Yellow',
34: 'Coral',
35: 'Mint'
};
_j1248.textContent = _j1249[brushColorMode] || 'Black';
}
}
function _j141() {
brushMode = 1;
_j550 = 'large';
baseBrushSize = 2.0;
useSharpen = 0;
whiteBrushMode = false;
_j527 = 0;
_j593 = 1;
if (typeof keyBlendMode !== 'undefined') {
keyBlendMode = 0;
}
_j131();
_j128();
_j135();
_j137();
_j139();
_j134();
_j140();
_j112('ui', 'Brush settings reset', {
Status: 'All settings restored to default',
Mode: 'Brush 1',
Size: 'large (1.0x)',
Effect: 'Mix Diffusion',
Color: 'Black',
PathRotation: '2-6'
});
}
function _j142(_j1569, _j1570) {
if (!_j1569) return;
if (!window._elementLastTriggerTime) {
window._elementLastTriggerTime = new WeakMap();
}
if (!window._elementTouchHandled) {
window._elementTouchHandled = new WeakMap();
}
const _j1250 = 300;
_j1569.addEventListener('touchstart', (e) => {
const now = Date.now();
const _j1251 = window._elementLastTriggerTime.get(_j1569) || 0;
if (now - _j1251 < _j1250) {
e.preventDefault();
e.stopPropagation();
return;
}
window._elementTouchHandled.set(_j1569, true);
setTimeout(() => {
window._elementTouchHandled.delete(_j1569);
}, _j1250);
window._elementLastTriggerTime.set(_j1569, now);
e.stopPropagation();
e.preventDefault();
_j1570(e);
}, {
passive: false
});
_j1569.addEventListener('click', (e) => {
if (window._elementTouchHandled && window._elementTouchHandled.get(_j1569)) {
e.preventDefault();
e.stopPropagation();
return;
}
const now = Date.now();
const _j1251 = window._elementLastTriggerTime.get(_j1569) || 0;
if (now - _j1251 < _j1250) {
e.preventDefault();
e.stopPropagation();
return;
}
window._elementLastTriggerTime.set(_j1569, now);
e.stopPropagation();
e.preventDefault();
_j1570(e);
});
_j1569.addEventListener('mousedown', (e) => {
if (e.button === 0) {
e.stopPropagation();
}
});
}
function _j143() {
const _j1252 = document.getElementById('canvas-background-color');
const _j1253 = document.getElementById('canvas-background-color-text');
if (!_j1252 || !_j1253) {
return;
}
if (typeof canvasBackgroundColor !== 'undefined') {
const r = canvasBackgroundColor[0].toString(16).padStart(2, '0');
const g = canvasBackgroundColor[1].toString(16).padStart(2, '0');
const b = canvasBackgroundColor[2].toString(16).padStart(2, '0');
const _j1254 = `#${r}${g}${b}`.toUpperCase();
_j1252.value = _j1254;
_j1253.value = _j1254;
}
}
function _j144() {
const _j1255 = document.getElementById('canvas-width');
const _j1256 = document.getElementById('canvas-height');
if (!_j1255 || !_j1256) {
return;
}
if (typeof _j514 !== 'undefined' && typeof _j515 !== 'undefined') {
_j1255.value = _j514;
_j1256.value = _j515;
}
}
function _j145() {
const _j1257 = typeof window !== 'undefined' && window.APP_MODE ? window.APP_MODE : 'artist';
const _j1258 = _j1257 === 'collector';
if (_j1258) {
const controlPanel = _j68('controlPanel');
if (controlPanel) {
controlPanel.style.display = 'none';
}
return;
}
const _j1259 = document.querySelectorAll('.brush-mode-btn');
_j1259.forEach(btn => {
_j142(btn, () => {
const mode = btn.dataset.mode;
_j129(mode);
});
});
const _j1260 = document.querySelectorAll('.brush-size-btn');
_j1260.forEach(btn => {
_j142(btn, () => {
const _j1261 = btn.dataset.size;
_j127(_j1261);
});
});
const _j1262 = document.querySelectorAll('.ink-effect-btn');
_j1262.forEach(btn => {
_j142(btn, () => {
const effect = btn.dataset.effect;
_j132(effect);
});
});
const _j1263 = document.querySelectorAll('.brush-color-btn, .color-swatch');
_j1263.forEach(btn => {
_j142(btn, () => {
const color = btn.dataset.color;
if (color) {
_j136(color);
_j163();
}
});
});
const _j1264 = document.getElementById('custom-brush-color');
const _j1265 = document.getElementById('custom-brush-color-text');
if (_j1264 && _j1265) {
_j1264.addEventListener('input', (e) => {
_j1265.value = e.target.value.toUpperCase();
_j169();
});
_j1264.addEventListener('change', (e) => {
_j1265.value = e.target.value.toUpperCase();
_j169();
});
_j1265.addEventListener('input', (e) => {
const _j1254 = e.target.value.trim();
if (/^#[0-9A-Fa-f]{6}$/.test(_j1254)) {
_j1264.value = _j1254.toUpperCase();
}
});
_j1265.addEventListener('keypress', (e) => {
if (e.key === 'Enter') {
_j169();
}
});
}
const _j1266 = document.querySelectorAll('.path-rotation-btn');
_j1266.forEach(btn => {
_j142(btn, () => {
const _j1267 = btn.dataset.rotation;
_j138(_j1267);
});
});
const _j1268 = document.querySelectorAll('.blendmode-btn');
_j1268.forEach(btn => {
_j142(btn, () => {
const mode = btn.dataset.mode;
_j133(mode);
});
});
const _j1269 = document.getElementById('clear-canvas');
if (_j1269) {
const _j1270 = _j1269.textContent;
let _j1271 = false;
let _j1272 = null;
const _j1273 = () => {
_j1271 = false;
_j1269.classList.remove('armed');
_j1269.textContent = _j1270;
if (_j1272) { clearTimeout(_j1272); _j1272 = null; }
};
_j142(_j1269, () => {
if (!_j1271) {
_j1271 = true;
_j1269.classList.add('armed');
_j1269.textContent = 'Press again to clear';
_j1272 = setTimeout(_j1273, 2000);
return;
}
_j1273();
_j175();
if (typeof _j242 !== 'undefined') {
_j242 = [];
}
if (typeof window !== 'undefined') {
window.bugsDataTextureCache = null;
window.bugsMaskTextureCache = null;
}
_j112('ui', '🧹 Canvas cleared', {
Status: 'All drawings removed'
});
});
}
const _j1274 = document.getElementById('test-mode-btn');
if (_j1274) {
_j142(_j1274, () => {
if (typeof _j564 !== 'undefined' && _j564) return;
if (window.testMode) {
if (typeof exitTestMode === 'function') exitTestMode();
_j1274.classList.remove('active');
_j1274.textContent = 'testMode';
_j112('ui', '🧪 Test mode OFF', { Status: 'Canvas restored' });
} else {
if (typeof enterTestMode === 'function') enterTestMode();
_j1274.classList.add('active');
_j1274.textContent = 'testMode (exit)';
_j112('ui', '🧪 Test mode ON', { Status: 'Strokes will not be recorded' });
}
});
}
const _j1252 = document.getElementById('canvas-background-color');
const _j1253 = document.getElementById('canvas-background-color-text');
const _j1255 = document.getElementById('canvas-width');
const _j1256 = document.getElementById('canvas-height');
if (_j1252 && _j1253) {
_j1252.addEventListener('input', (e) => {
_j1253.value = e.target.value.toUpperCase();
});
_j1252.addEventListener('change', (e) => {
_j1253.value = e.target.value.toUpperCase();
_j170();
});
_j1253.addEventListener('input', (e) => {
const _j1254 = e.target.value.trim();
if (/^#[0-9A-Fa-f]{6}$/.test(_j1254)) {
_j1252.value = _j1254.toUpperCase();
}
});
_j1253.addEventListener('keypress', (e) => {
if (e.key === 'Enter') {
_j170();
}
});
if (typeof _j143 === 'function') {
_j143();
} else {
setTimeout(() => {
if (typeof _j143 === 'function') {
_j143();
}
}, 100);
}
}
if (_j1255 && _j1256) {
_j1255.addEventListener('keypress', (e) => {
if (e.key === 'Enter') {
_j170();
}
});
_j1256.addEventListener('keypress', (e) => {
if (e.key === 'Enter') {
_j170();
}
});
if (typeof _j144 === 'function') {
_j144();
} else {
setTimeout(() => {
if (typeof _j144 === 'function') {
_j144();
}
}, 100);
}
}
const _j1275 = document.getElementById('panel-scale-slider');
if (_j1275) {
_j1275.value = (typeof window.panelScale !== 'undefined') ? window.panelScale : 0.8;
_j1275.addEventListener('input', (e) => {
window.panelScale = parseFloat(e.target.value);
_j75();
_j79();
_j83();
_j87();
});
}
const _j1220 = document.getElementById('toggle-control-panel');
if (_j1220) {
_j142(_j1220, _j103);
}
const controlPanel = _j68('controlPanel');
const _j1170 = controlPanel?.querySelector('.control-panel-header');
if (_j1170) {
_j1170.addEventListener('mousedown', _j76);
_j1170.addEventListener('touchstart', (e) => {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY,
target: e.target,
preventDefault: () => e.preventDefault()
};
_j76(_j1276);
});
}
const effectControlPanel = _j68('effectControlPanel');
const _j1277 = effectControlPanel?.querySelector('.effect-control-panel-header');
if (_j1277) {
_j1277.addEventListener('mousedown', _j80);
_j1277.addEventListener('touchstart', (e) => {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY,
target: e.target,
preventDefault: () => e.preventDefault()
};
_j80(_j1276);
});
}
const _j1278 = document.getElementById('toggle-effect-control-panel');
if (_j1278) {
_j142(_j1278, _j104);
}
const flowEffectPanel = _j68('flowEffectPanel');
const _j1279 = flowEffectPanel?.querySelector('.flow-effect-panel-header');
if (_j1279) {
_j1279.addEventListener('mousedown', _j84);
_j1279.addEventListener('touchstart', (e) => {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY,
target: e.target,
preventDefault: () => e.preventDefault()
};
_j84(_j1276);
});
}
const _j1280 = document.getElementById('toggle-flow-effect-panel');
if (_j1280) {
_j142(_j1280, _j105);
}
const maskPanel = _j68('maskPanel');
const _j1281 = maskPanel?.querySelector('.mask-panel-header');
if (_j1281) {
_j1281.addEventListener('mousedown', _j88);
_j1281.addEventListener('touchstart', (e) => {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY,
target: e.target,
preventDefault: () => e.preventDefault()
};
_j88(_j1276);
});
}
const _j1282 = document.getElementById('toggle-mask-panel');
if (_j1282) {
_j142(_j1282, function() {
_j106();
});
}
const _j1283 = document.getElementById('mask-mode-toggle');
if (_j1283) {
_j1283.addEventListener('change', function() {
if (!this.checked && _j572 === 'polygon' && _j574.length >= 3) {
drawMaskPolygon(_j574);
_j575 = { action: "polygon", points: _j574.map(p => ({ x: p.x, y: p.y })) };
}
const _j1284 = !this.checked;
_j570 = this.checked;
_j92();
_j93();
if (_j1284 && typeof window.resetBrushPositionToMouse === 'function') {
window.resetBrushPositionToMouse();
}
});
}
const _j1285 = document.getElementById('mask-rect-btn');
if (_j1285) {
_j142(_j1285, function() {
_j572 = 'rect';
_j570 = true;
if (_j1283) _j1283.checked = true;
_j92();
_j93();
});
}
const _j1286 = document.getElementById('mask-poly-btn');
if (_j1286) {
_j142(_j1286, function() {
if (_j570 && _j572 === 'polygon') {
if (_j574.length >= 3) {
drawMaskPolygon(_j574);
_j575 = { action: "polygon", points: _j574.map(p => ({ x: p.x, y: p.y })) };
}
_j570 = false;
if (_j1283) _j1283.checked = false;
if (typeof window.resetBrushPositionToMouse === 'function') {
window.resetBrushPositionToMouse();
}
} else {
_j572 = 'polygon';
_j570 = true;
_j574 = [];
if (_j1283) _j1283.checked = true;
}
_j92();
_j93();
});
}
const _j1287 = document.getElementById('mask-clear-btn');
if (_j1287) {
_j142(_j1287, function() {
clearMask();
_j575 = null;
_j570 = false;
_j572 = null;
if (_j1283) _j1283.checked = false;
_j92();
_j93();
});
}
if (maskPanel && !_j714) {
maskPanel.style.display = 'none';
}
_j91();
const screenTextToggle = document.getElementById('screen-text-toggle');
if (screenTextToggle) {
screenTextToggle.addEventListener('change', _j107);
}
_j131();
_j128();
_j135();
_j137();
_j139();
_j134();
_j140();
if (screenTextToggle) {
screenTextToggle.checked = screenText;
}
}
function _j146() {
const now = millis();
const _j1288 = (now - _j1206) >= _j1207;
const recordingStatus = _j68('recordingStatus');
if (recordingStatus) {
if (_j638) {
recordingStatus.classList.remove('hidden');
} else {
recordingStatus.classList.add('hidden');
}
}
const playbackStatus = _j68('playbackStatus');
const countdownStatus = _j68('countdownStatus');
if (_j646) {
if (isWaitingToLoop) {
if (playbackStatus) playbackStatus.classList.add('hidden');
if (countdownStatus) countdownStatus.classList.remove('hidden');
if (_j1288) {
const _j1289 = loopWaitDuration - (millis() - _j655);
const _j1290 = Math.ceil(_j1289 / 1000);
const _j846 = _j1289 / loopWaitDuration;
if (window.DEBUG_MODE && _j1290 !== _j1205) {
console.log(`Countdown: ${_j1290}s remaining (${Math.floor(_j846 * 100)}%)`);
_j1205 = _j1290;
}
const countdownText = _j68('countdownText');
if (countdownText) {
countdownText.textContent = `Waiting ${_j1290}s`;
}
const countdownCircle = _j68('countdownCircle');
if (countdownCircle) {
const _j1291 = 62.83;
const offset = _j1291 * (1 - _j846);
countdownCircle.style.strokeDashoffset = offset;
}
}
} else {
_j1205 = -1;
if (countdownStatus) countdownStatus.classList.add('hidden');
if (playbackStatus) playbackStatus.classList.remove('hidden');
if (_j1288) {
const _j438 = recordingData.events.length > 0 ?
_j648 / recordingData.events.length : 0;
const _j1292 = Math.round(_j438 * 100);
if (_j1292 !== _j1208) {
const progressFill = _j68('progressFill');
const progressText = _j68('progressText');
if (progressFill) progressFill.style.width = `${_j1292}%`;
if (progressText) progressText.textContent = `${_j1292}%`;
_j1208 = _j1292;
}
}
}
} else {
_j1205 = -1;
if (playbackStatus) playbackStatus.classList.add('hidden');
if (countdownStatus) countdownStatus.classList.add('hidden');
}
if (_j1288) {
_j1206 = now;
}
if (typeof _j120 === 'function') {
_j120();
}
}
function _j147(_j1571) {
const _j1293 = document.createElement('div');
_j1293.className = 'message-item new-message';
const _j1294 = document.createElement('span');
_j1294.className = 'message-icon';
_j1294.textContent = _j1571.icon;
const _j1295 = document.createElement('div');
_j1295.className = 'message-content';
const _j1296 = document.createElement('div');
_j1296.className = 'message-header';
const _j1297 = document.createElement('span');
_j1297.className = 'message-timestamp';
_j1297.textContent = _j1571.timestamp;
const _j1298 = document.createElement('span');
_j1298.className = `message-type ${_j1571.type}`;
_j1298.textContent = _j1571.type.toUpperCase();
_j1296.appendChild(_j1297);
_j1296.appendChild(_j1298);
const _j1299 = document.createElement('p');
_j1299.className = 'message-text';
_j1299.textContent = _j1571.message;
_j1295.appendChild(_j1296);
_j1295.appendChild(_j1299);
if (Object.keys(_j1571.data).length > 0) {
const _j1300 = document.createElement('div');
_j1300.className = 'message-data';
_j1300.textContent = JSON.stringify(_j1571.data, null, 2);
_j1295.appendChild(_j1300);
}
_j1293.appendChild(_j1294);
_j1293.appendChild(_j1295);
setTimeout(() => {
_j1293.classList.remove('new-message');
}, 300);
return _j1293;
}
function _j148() {
_j694 = !_j694;
const overlay = document.getElementById('message-overlay');
const hint = document.getElementById('toggle-hint');
if (overlay && hint) {
if (_j694) {
overlay.style.display = 'block';
overlay.classList.remove('hidden');
hint.classList.add('hidden');
_j75();
} else {
_j96(hint, 'toggle-overlay');
overlay.classList.add('hidden');
hint.classList.remove('hidden');
setTimeout(() => {
if (!_j694) {
overlay.style.display = 'none';
}
}, 300);
}
}
localStorage.setItem('overlayVisible', _j694.toString());
}
function _j149() {
_j695 = [];
_j115();
}
function _j150() {
const _j1301 = document.getElementById('record-status-text');
if (_j1301) {
if (_j645 == 1) {
_j1301.textContent = 'ON';
_j1301.classList.add('active');
} else {
_j1301.textContent = 'OFF';
_j1301.classList.remove('active');
}
}
}
function _j151() {
const _j1302 = {};
const _j1303 = window.location.search;
if (!_j1303 || _j1303.length <= 1) {
return _j1302;
}
const _j1304 = _j1303.substring(1);
const _j1032 = _j1304.split('_');
const _j1305 = {
'wd': true,
'gr': true
};
for (const _j1306 of _j1032) {
if (!_j1306) continue;
const _j1307 = _j1306.indexOf(':');
if (_j1307 === -1) continue;
const key = _j1306.substring(0, _j1307);
const value = _j1306.substring(_j1307 + 1);
if (key) {
if (key === 'w' || key === 'h') {
const _j1308 = parseInt(value);
if (!isNaN(_j1308) && _j1308 > 0) {
_j1302[key] = _j1308;
}
continue;
}
if (_j1305[key]) {
const _j1309 = parseFloat(value);
if (!isNaN(_j1309) && _j1309 > 0) {
_j1302[key] = true;
_j1302[key + '_val'] = _j1309;
} else {
_j1302[key] = false;
}
} else {
_j1302[key] = value === '1';
}
}
}
return _j1302;
}
function _j152(state) {
const _j1310 = {
'path': 'future-path-preview-toggle',
'grid': 'grid-overlay-toggle',
'console': 'screen-text-toggle',
'paper': 'paper-texture-toggle',
'camera': 'camera-moving-toggle',
'loop': 'loop-toggle',
'distort': 'distort-shader-toggle',
'rs': 'rs-toggle',
'cl': 'cellular-toggle',
'wd': 'white-dot-toggle',
'gr': 'grain-toggle'
};
for (const [_j1306, toggleId] of Object.entries(_j1310)) {
if (state.hasOwnProperty(_j1306)) {
if (_j1306 === 'loop' && window.APP_MODE === 'collector') {
if (window.DEBUG_MODE) console.log('🔒 Collector 模式：忽略 URL 参数中的 loop 设置，保持 loopToggle = 1');
continue;
}
const _j1311 = state[_j1306];
const toggle = document.getElementById(toggleId);
if (toggle) {
toggle.checked = _j1311;
toggle.dispatchEvent(new Event('change'));
if (_j1306 === 'rs') {
const _j1312 = document.getElementById('rs-sliders-section');
if (_j1312) {
_j1312.style.display = _j1311 ? 'flex' : 'none';
}
} else if (_j1306 === 'distort') {
const _j1313 = document.getElementById('distort-sliders-section');
if (_j1313) {
_j1313.style.display = _j1311 ? 'flex' : 'none';
}
} else if (_j1306 === 'cl') {
const _j1314 = document.getElementById('cellular-sliders-section');
if (_j1314) {
_j1314.style.display = _j1311 ? 'flex' : 'none';
}
} else if (_j1306 === 'wd') {
const _j1315 = document.getElementById('white-dot-sliders-section');
if (_j1315) {
_j1315.style.display = _j1311 ? 'flex' : 'none';
}
if (_j1311 && state['wd_val'] !== undefined) {
const _j1316 = document.getElementById('white-dot-density');
const _j1317 = document.getElementById('white-dot-density-value');
if (_j1316) _j1316.value = state['wd_val'];
if (_j1317) _j1317.textContent = state['wd_val'].toFixed(2);
}
} else if (_j1306 === 'gr') {
const _j1318 = document.getElementById('grain-sliders-section');
if (_j1318) {
_j1318.style.display = _j1311 ? 'flex' : 'none';
}
if (_j1311 && state['gr_val'] !== undefined) {
const _j1319 = document.getElementById('grain-amount');
const _j1320 = document.getElementById('grain-amount-value');
if (_j1319) _j1319.value = state['gr_val'];
if (_j1320) _j1320.textContent = state['gr_val'].toFixed(2);
}
}
} else {
console.warn(`  ⚠️ Toggle not found: ${toggleId} for param: ${_j1306}`);
}
}
}
}
function _j153() {
_j67();
const _j1321 = _j151();
const _j1322 = {
'path': 'showFuturePathPreview',
'grid': 'showGridOverlay',
'console': 'screenText',
'paper': 'showPaperTexture',
'camera': 'doMoving',
'loop': 'loopToggle',
'distort': 'distortShaderEnabled',
'rs': 'rsEnabled',
'cl': 'cellularEnabled',
'wd': 'whiteDotEnabled',
'gr': 'grainEnabled'
};
if (_j1321['w']) window._urlCanvasWidth = _j1321['w'];
if (_j1321['h']) window._urlCanvasHeight = _j1321['h'];
if (Object.keys(_j1321).length > 0) {
console.log('🔗 檢測到 URL 參數，只設定 URL 有指定的開關');
for (const [_j1306, _j1311] of Object.entries(_j1321)) {
const globalVarName = _j1322[_j1306];
if (globalVarName && typeof window[globalVarName] !== 'undefined') {
if (_j1306 === 'loop') {
window[globalVarName] = _j1311 ? 1 : 0;
} else {
window[globalVarName] = _j1311;
}
}
}
const _j1323 = {
'wd': 'whiteDotDensity',
'gr': 'grainAmount'
};
const _j1324 = {
'wd': '_urlParamWdVal',
'gr': '_urlParamGrVal'
};
for (const [_j1306, globalVarName] of Object.entries(_j1323)) {
const valKey = _j1306 + '_val';
if (_j1321[valKey] !== undefined) {
window[globalVarName] = _j1321[valKey];
window[_j1324[_j1306]] = _j1321[valKey];
}
}
window._initialConsoleFromURL = _j1321.hasOwnProperty('console') ? _j1321.console : false;
}
const _j1257 = typeof window !== 'undefined' && window.APP_MODE ? window.APP_MODE : 'artist';
const _j1258 = _j1257 === 'collector';
const _j1220 = document.getElementById('toggle-overlay');
const _j1325 = document.getElementById('toggle-hint-btn');
const _j1326 = document.getElementById('clear-bite-points');
const _j1327 = document.getElementById('scan-global');
const _j1328 = document.getElementById('scan-current');
const _j1329 = document.getElementById('scan-random');
const _j1330 = document.getElementById('scan-current-random');
const _j1331 = document.getElementById('brush-hint-btn');
const _j1332 = document.querySelectorAll('input[name="pixel-density"]');
if (_j1332.length > 0) {
let _j1333 = 2;
if (typeof _j516 !== 'undefined') {
_j1333 = _j516;
}
const _j1334 = document.querySelector(`input[name="pixel-density"][value="${_j1333}"]`);
if (_j1334) {
_j1334.checked = true;
}
_j1332.forEach(_j1578 => {
_j1578.addEventListener('change', (e) => {
if (e.target.checked) {
const _j739 = parseInt(e.target.value);
if (typeof _j516 !== 'undefined') {
_j516 = _j739;
try {
sessionStorage.setItem('pendingPixelDensity', _j739.toString());
if (typeof _j638 !== 'undefined' && _j638 && typeof recordingData !== 'undefined' && recordingData) {
sessionStorage.setItem('pendingRecordingData', JSON.stringify(recordingData));
sessionStorage.setItem('shouldAutoPlay', 'true');
}
_j112('system', '🎨 Pixel density changed - reloading page', {
Value: _j739,
Status: 'Page will reload to recreate canvas with new pixel density',
Note: 'Current drawing will be cleared'
});
setTimeout(() => {
window.location.reload();
}, 300);
} catch (error) {
_j112('system', '❌ Failed to update pixel density', {
Error: error.message,
Status: 'Error'
});
}
} else {
_j112('system', '⚠️ Pixel variable not found', {
Status: 'Error: Variable not defined'
});
}
}
});
});
}
const recordBtn = document.getElementById('record-btn');
const stopBtn = document.getElementById('stop-btn');
const playBtn = document.getElementById('play-btn');
const loadBtn = document.getElementById('load-recording');
if (_j1258) {
if (_j1331) _j1331.style.display = 'none';
}
const _j1335 = document.getElementById('record-toggle');
const _j1301 = document.getElementById('record-status-text');
const _j1336 = document.getElementById('realtime-drawing-toggle');
const _j1337 = document.getElementById('realtime-drawing-status-text');
const _j1338 = document.getElementById('grid-overlay-toggle');
const _j1339 = document.getElementById('paper-texture-toggle');
const _j1340 = document.getElementById('camera-moving-toggle');
const _j1341 = document.getElementById('loop-toggle');
const overlay = document.getElementById('message-overlay');
const hint = document.getElementById('toggle-hint');
const brushHint = document.getElementById('brush-hint');
const _j1170 = overlay?.querySelector('.overlay-header');
if (overlay && hint) {
if (_j694) {
overlay.style.display = 'block';
overlay.classList.remove('hidden');
hint.classList.add('hidden');
_j75();
} else {
overlay.classList.add('hidden');
overlay.style.display = 'none';
hint.classList.remove('hidden');
}
}
const controlPanel = _j68('controlPanel');
if (controlPanel && brushHint) {
if (_j702) {
controlPanel.style.display = 'block';
brushHint.classList.add('hidden');
} else {
controlPanel.style.display = 'none';
brushHint.classList.remove('hidden');
}
}
if (_j1220) {
_j142(_j1220, _j148);
}
if (_j1325) {
_j142(_j1325, () => {
if (!_j95()) _j148();
});
}
if (_j1331) {
_j142(_j1331, () => {
if (!_j95()) _j103();
});
}
const _j1342 = document.getElementById('effect-hint-btn');
if (_j1342) {
_j142(_j1342, () => {
if (!_j95()) _j104();
});
}
const _j1343 = document.getElementById('flow-hint-btn');
if (_j1343) {
_j142(_j1343, () => {
if (!_j95()) _j105();
});
}
const _j1344 = document.getElementById('mask-hint-btn');
if (_j1344) {
_j142(_j1344, () => {
if (!_j95()) _j106();
});
}
const _j1345 = document.getElementById('agent-toggle-btn');
if (_j1345) {
_j142(_j1345, function() {
_j584 = !_j584;
if (_j584) {
_j582 = true;
_j585 = [];
_j1345.classList.add('agent-active');
_j1345.textContent = 'Agent ●';
console.log('[Agent] ON — recording paths with timestamps');
} else {
_j582 = false;
_j1345.classList.remove('agent-active');
_j1345.textContent = 'Agent';
console.log('[Agent] OFF — ' + _j585.length + ' points recorded');
}
});
}
if (_j1327) {
_j142(_j1327, () => {
if (typeof _j18 === 'function') {
const shapeType = _j164();
let scanSeed = null;
if (typeof crandom !== 'undefined' && typeof crandom.random === 'function') {
scanSeed = int(crandom.random(100000000, 999999999));
} else if (typeof random === 'function') {
scanSeed = int(random(100000000, 999999999));
}
const _j824 = (typeof seed !== 'undefined') ? seed : null;
if (scanSeed && typeof randomSeed === 'function' && typeof noiseSeed === 'function') {
randomSeed(scanSeed);
noiseSeed(scanSeed);
}
if (typeof window !== 'undefined') {
window.currentScanEvent = {
action: 'scan-global',
shapeType: shapeType,
scanSeed: scanSeed
};
}
_j18(null, null, shapeType);
let recordedRandomCount = 0;
if (typeof window !== 'undefined' && window.currentScanEvent && window.currentScanEvent.recordedRandomCount !== undefined) {
recordedRandomCount = window.currentScanEvent.recordedRandomCount;
}
if (_j824 && typeof randomSeed === 'function' && typeof noiseSeed === 'function') {
randomSeed(_j824);
noiseSeed(_j824);
}
if (typeof _j190 === 'function' && typeof _j638 !== 'undefined' && _j638) {
const targetPoints = (window.currentScanEvent && window.currentScanEvent.targetPoints) ? window.currentScanEvent.targetPoints : null;
_j190('ec', {
action: 'scan-global',
shapeType: shapeType,
bugsSize: (typeof window.bugsSize !== 'undefined') ? window.bugsSize : 10.0,
scanSeed: scanSeed,
randomCount: recordedRandomCount,
targetPoints: targetPoints
});
}
if (typeof window !== 'undefined') {
window.currentScanEvent = null;
}
} else {
console.error('scanAndMarkDarkPoints 函数未定义');
}
});
}
function _j154(strokeIndex = null) {
if (typeof _j18 !== 'function') {
console.error('scanAndMarkDarkPoints 函数未定义');
return;
}
const shapeType = _j164();
let scanBounds = null;
let _j325 = null;
if (typeof allBrushStrokes !== 'undefined' && allBrushStrokes.length > 0) {
if (strokeIndex !== null) {
_j325 = Math.max(0, Math.min(strokeIndex, allBrushStrokes.length - 1));
} else {
const _j1346 = document.getElementById('stroke-select-slider');
if (_j1346) {
_j325 = parseInt(_j1346.value) || 0;
_j325 = Math.max(0, Math.min(_j325, allBrushStrokes.length - 1));
}
}
if (_j325 !== null) {
const selectedStroke = allBrushStrokes[_j325];
if (selectedStroke) {
if (selectedStroke.gridParams && selectedStroke.gridParams.left !== undefined) {
scanBounds = {
minX: selectedStroke.gridParams.left,
maxX: selectedStroke.gridParams.right,
minY: selectedStroke.gridParams.top,
maxY: selectedStroke.gridParams.bottom
};
_j112('system', `🎯 EACH: 使用笔画 #${_j325} 的网格区域`, {
Index: _j325,
GridArea: `${Math.round(scanBounds.maxX - scanBounds.minX)}x${Math.round(scanBounds.maxY - scanBounds.minY)}`,
TotalStrokes: allBrushStrokes.length
});
} else if (selectedStroke.bounds) {
scanBounds = {
...selectedStroke.bounds
};
_j112('system', `🎯 EACH: 使用笔画 #${_j325} 的边界框（无网格数据）`, {
Index: _j325,
TotalStrokes: allBrushStrokes.length
});
}
}
}
}
if (!scanBounds) {
if (typeof pendingBugBounds !== 'undefined' && pendingBugBounds !== null) {
scanBounds = pendingBugBounds;
} else if (typeof allBrushStrokes !== 'undefined' && allBrushStrokes.length > 0) {
const lastStroke = allBrushStrokes[allBrushStrokes.length - 1];
if (lastStroke.bounds) {
scanBounds = {
...lastStroke.bounds
};
}
}
}
let scanSeed = null;
if (typeof crandom !== 'undefined' && typeof crandom.random === 'function') {
scanSeed = int(crandom.random(100000000, 999999999));
} else if (typeof random === 'function') {
scanSeed = int(random(100000000, 999999999));
}
const _j824 = (typeof seed !== 'undefined') ? seed : null;
if (scanSeed && typeof randomSeed === 'function' && typeof noiseSeed === 'function') {
randomSeed(scanSeed);
noiseSeed(scanSeed);
}
if (typeof window !== 'undefined') {
window.currentScanEvent = {
action: 'scan-current',
shapeType: shapeType,
scanSeed: scanSeed
};
}
_j18(null, scanBounds, shapeType);
let recordedRandomCount = 0;
if (typeof window !== 'undefined' && window.currentScanEvent && window.currentScanEvent.recordedRandomCount !== undefined) {
recordedRandomCount = window.currentScanEvent.recordedRandomCount;
}
if (_j824 && typeof randomSeed === 'function' && typeof noiseSeed === 'function') {
randomSeed(_j824);
noiseSeed(_j824);
}
if (typeof _j190 === 'function' && typeof _j638 !== 'undefined' && _j638) {
const targetPoints = (window.currentScanEvent && window.currentScanEvent.targetPoints) ? window.currentScanEvent.targetPoints : null;
_j190('ec', {
action: 'scan-current',
shapeType: shapeType,
bugsSize: (typeof window.bugsSize !== 'undefined') ? window.bugsSize : 10.0,
scanBounds: scanBounds,
scanSeed: scanSeed,
randomCount: recordedRandomCount,
strokeIndex: _j325,
targetPoints: targetPoints
});
}
if (typeof window !== 'undefined') {
window.currentScanEvent = null;
}
}
if (_j1328) {
_j142(_j1328, () => {
_j154();
});
}
if (_j1330) {
_j142(_j1330, () => {
if (typeof allBrushStrokes !== 'undefined' && allBrushStrokes.length > 0) {
const _j1347 = Math.floor(Math.random() * allBrushStrokes.length);
const _j1346 = document.getElementById('stroke-select-slider');
const _j1348 = document.getElementById('stroke-index-display');
const _j1349 = document.getElementById('stroke-select-value');
if (_j1346) {
_j1346.value = _j1347;
_j1346.dispatchEvent(new Event('input', {
bubbles: true
}));
}
if (_j1348) {
_j1348.textContent = _j1347;
}
if (_j1349) {
_j1349.textContent = _j1347;
}
_j112('system', `🎲 EACHR: 随机选择笔画 #${_j1347}`, {
RandomIndex: _j1347,
TotalStrokes: allBrushStrokes.length
});
_j154(_j1347);
} else {
_j112('system', '⚠️ EACHR: 没有可用的笔画', {});
}
});
}
if (_j1329) {
_j142(_j1329, () => {
if (typeof _j19 === 'function') {
const shapeType = _j164();
_j19(10, shapeType);
if (typeof _j190 === 'function' && typeof _j638 !== 'undefined' && _j638) {
_j190('ec', {
action: 'scan-random',
shapeType: shapeType,
bugsSize: (typeof window.bugsSize !== 'undefined') ? window.bugsSize : 10.0
});
}
} else {
console.error('generateRandomBitePointsAnywhere 函数未定义');
}
});
}
if (_j1326) {
_j142(_j1326, () => {
if (typeof _j242 !== 'undefined' && _j242.length > 0) {
let pointCount = typeof _j242 !== 'undefined' ? _j242.length : 0;
if (typeof _j242 !== 'undefined') {
_j242 = [];
}
if (typeof window !== 'undefined') {
window.bugsDataTextureCache = null;
window.bugsMaskTextureCache = null;
}
_j112('system', '🧹 清除虫咬点', {
'虫咬点': pointCount
});
} else {
_j112('system', '⚠️ 没有虫咬点可清除', {});
}
});
}
if (_j1335) {
_j1335.checked = (_j645 == 1);
_j150();
_j1335.addEventListener('change', (e) => {
_j645 = e.target.checked ? 1 : 0;
_j150();
_j112('system', `Record mode ${_j645 ? 'enabled' : 'disabled'}`, {
Status: _j645 ? 'ON' : 'OFF'
});
});
}
if (_j1336) {
_j1336.disabled = true;
if (_j1337) {
_j1337.textContent = 'DISABLED';
}
_j1336.addEventListener('change', (e) => {
e.target.checked = false;
_j112('system', '⚠️ Realtime drawing mode is disabled', {
Status: 'Feature removed'
});
});
}
if (_j1338) {
try {
if (typeof showGridOverlay !== 'undefined') {
_j1338.checked = !!showGridOverlay;
}
} catch (e) {}
_j1338.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
showGridOverlay = enabled;
} catch (_j1582) {}
_j112('system', '📐 Grid overlay', {
Status: enabled ? 'Show ✅' : 'Hide ❌'
});
});
}
if (_j1339) {
try {
if (typeof showPaperTexture !== 'undefined') {
_j1339.checked = !!showPaperTexture;
} else {
_j1339.checked = true;
}
} catch (e) {
_j1339.checked = true;
}
_j1339.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
showPaperTexture = enabled;
} catch (_j1582) {}
_j112('system', '🧻 Paper texture', {
Status: enabled ? 'Show ✅' : 'Hide ❌'
});
});
}
const _j1350 = document.getElementById('fit-canvas-toggle');
if (_j1350) {
_j1350.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
if (typeof window.toggleFitMode === 'function') {
window.toggleFitMode(enabled);
_j112('system', '🎨 Fit canvas', {
Status: enabled ? 'Enabled ✅' : 'Disabled ❌'
});
} else {
_j112('system', '⚠️ Fit mode function not available', {
Status: 'Error'
});
}
});
}
if (_j1340) {
try {
if (typeof doMoving !== 'undefined') {
_j1340.checked = !!doMoving;
} else {
_j1340.checked = false;
}
} catch (e) {
_j1340.checked = false;
}
_j1340.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
doMoving = enabled;
} catch (_j1582) {}
_j112('system', '🎥 Camera moving', {
Status: enabled ? 'Enabled ✅' : 'Disabled ❌'
});
});
}
if (_j1341) {
try {
if (typeof loopToggle !== 'undefined') {
_j1341.checked = (loopToggle === 1);
} else {
_j1341.checked = false;
}
} catch (e) {
_j1341.checked = false;
}
_j1341.addEventListener('change', (e) => {
if (window.APP_MODE === 'collector') {
if (window.DEBUG_MODE) console.log('🔒 Collector 模式：loopToggle 强制保持为 1，忽略 UI 修改');
loopToggle = 1;
e.target.checked = true;
return;
}
const enabled = !!e.target.checked;
if (window.DEBUG_MODE) {
console.log('🔍 loopToggle UI 修改:', {
from: loopToggle,
to: enabled ? 1 : 0,
APP_MODE: window.APP_MODE,
checked: e.target.checked
});
}
try {
if (typeof loopToggle !== 'undefined') {
loopToggle = enabled ? 1 : 0;
_j112('system', '🔁 Loop playback', {
Status: enabled ? 'Enabled ✅ (Auto repeat after 5s)' : 'Disabled ❌ (Single playback)'
});
} else {
console.warn('⚠️ loopToggle variable not found');
}
} catch (_j1582) {
console.error('Error setting loopToggle:', _j1582);
}
});
}
const _j1351 = document.getElementById('playback-offset-x');
const _j1352 = document.getElementById('playback-offset-y');
if (_j1351) {
if (typeof _j658 !== 'undefined') {
_j1351.value = _j658;
}
_j1351.addEventListener('input', (e) => {
const value = parseFloat(e.target.value) || 0;
if (typeof _j658 !== 'undefined') {
_j658 = value;
_j112('system', '📍 Playback offset X updated', {
OffsetX: value
});
}
});
}
if (_j1352) {
if (typeof _j659 !== 'undefined') {
_j1352.value = _j659;
}
_j1352.addEventListener('input', (e) => {
const value = parseFloat(e.target.value) || 0;
if (typeof _j659 !== 'undefined') {
_j659 = value;
_j112('system', '📍 Playback offset Y updated', {
OffsetY: value
});
}
});
}
const _j1353 = document.getElementById('distort-shader-toggle');
const _j1313 = document.getElementById('distort-sliders-section');
if (_j1353) {
try {
if (typeof distortShaderEnabled !== 'undefined') {
_j1353.checked = !!distortShaderEnabled;
if (_j1313) {
_j1313.style.display = distortShaderEnabled ? 'flex' : 'none';
}
} else {
_j1353.checked = false;
if (_j1313) {
_j1313.style.display = 'none';
}
}
} catch (e) {
_j1353.checked = false;
if (_j1313) {
_j1313.style.display = 'none';
}
}
_j1353.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
if (typeof distortShaderEnabled !== 'undefined') {
distortShaderEnabled = enabled;
if (_j1313) {
_j1313.style.display = enabled ? 'flex' : 'none';
}
_j112('system', '🌀 Distort shader', {
Status: enabled ? 'Enabled ✅' : 'Disabled ❌'
});
} else {
console.warn('⚠️ distortShaderEnabled variable not found');
}
} catch (_j1582) {
console.error('Error setting distortShaderEnabled:', _j1582);
}
});
}
const _j1354 = document.getElementById('distort-displacement-b');
const _j1355 = document.getElementById('distort-displacement-b-value');
if (_j1354 && _j1355) {
const _j1356 = parseFloat(_j1354.value);
if (typeof distortDisplacementB !== 'undefined') {
distortDisplacementB = _j1356;
}
_j1355.textContent = Math.round(_j1356);
_j1354.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof distortDisplacementB !== 'undefined') {
distortDisplacementB = value;
}
_j1355.textContent = Math.round(value);
});
}
const _j1357 = document.getElementById('distort-displacement-c');
const _j1358 = document.getElementById('distort-displacement-c-value');
if (_j1357 && _j1358) {
const _j1356 = parseFloat(_j1357.value);
if (typeof distortDisplacementC !== 'undefined') {
distortDisplacementC = _j1356;
}
_j1358.textContent = Math.round(_j1356);
_j1357.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof distortDisplacementC !== 'undefined') {
distortDisplacementC = value;
}
_j1358.textContent = Math.round(value);
});
}
const _j1359 = document.getElementById('distort-fbm-preview-toggle');
if (_j1359) {
try {
if (typeof distortShowFbmMask !== 'undefined') {
_j1359.checked = (distortShowFbmMask > 0.5);
} else {
_j1359.checked = false;
}
} catch (e) {
_j1359.checked = false;
}
_j1359.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
if (typeof distortShowFbmMask !== 'undefined') {
distortShowFbmMask = enabled ? 1.0 : 0.0;
_j112('system', '🎨 fBM Mask Preview', {
Status: enabled ? 'Enabled ✅' : 'Disabled ❌'
});
} else {
console.warn('⚠️ distortShowFbmMask variable not found');
}
} catch (_j1582) {
console.error('Error setting distortShowFbmMask:', _j1582);
}
});
}
const _j1360 = document.getElementById('rs-toggle');
const _j1312 = document.getElementById('rs-sliders-section');
if (_j1360) {
try {
if (typeof rsEnabled !== 'undefined') {
_j1360.checked = !!rsEnabled;
if (_j1312) {
_j1312.style.display = rsEnabled ? 'flex' : 'none';
}
} else {
_j1360.checked = false;
if (_j1312) {
_j1312.style.display = 'none';
}
}
} catch (e) {
_j1360.checked = false;
if (_j1312) {
_j1312.style.display = 'none';
}
}
_j1360.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
if (typeof rsEnabled !== 'undefined') {
rsEnabled = enabled;
if (_j1312) {
_j1312.style.display = enabled ? 'flex' : 'none';
}
_j112('system', '🌊 Resonances', {
Status: enabled ? 'Enabled ✅' : 'Disabled ❌'
});
} else {
console.warn('⚠️ rsEnabled variable not found');
}
} catch (_j1582) {
console.error('Error setting rsEnabled:', _j1582);
}
});
}
const _j1361 = document.getElementById('rs-frequency');
const _j1362 = document.getElementById('rs-frequency-value');
if (_j1361 && _j1362) {
const _j1356 = parseFloat(_j1361.value);
if (typeof _j598 !== 'undefined') {
_j598 = _j1356;
}
_j1362.textContent = Math.round(_j1356);
_j1361.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof _j598 !== 'undefined') {
_j598 = value;
}
_j1362.textContent = Math.round(value);
});
}
const _j1363 = document.getElementById('rs-wave-speed');
const _j1364 = document.getElementById('rs-wave-speed-value');
if (_j1363 && _j1364) {
const _j1356 = parseFloat(_j1363.value);
if (typeof _j599 !== 'undefined') {
_j599 = _j1356;
}
_j1364.textContent = _j1356.toFixed(1);
_j1363.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof _j599 !== 'undefined') {
_j599 = value;
}
_j1364.textContent = value.toFixed(1);
});
}
const _j1365 = document.getElementById('rs-strength');
const _j1366 = document.getElementById('rs-strength-value');
if (_j1365 && _j1366) {
const _j1356 = parseFloat(_j1365.value);
if (typeof _j600 !== 'undefined') {
_j600 = _j1356;
}
_j1366.textContent = _j1356.toFixed(1);
_j1365.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof _j600 !== 'undefined') {
_j600 = value;
}
_j1366.textContent = value.toFixed(1);
});
}
const _j1367 = document.getElementById('rs-gradient-mix');
const _j1368 = document.getElementById('rs-gradient-mix-value');
if (_j1367 && _j1368) {
const _j1356 = parseFloat(_j1367.value);
if (typeof _j601 !== 'undefined') {
_j601 = _j1356;
}
_j1368.textContent = _j1356.toFixed(1);
_j1367.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof _j601 !== 'undefined') {
_j601 = value;
}
_j1368.textContent = value.toFixed(1);
});
}
const _j1369 = document.getElementById('rs-scale');
const _j1370 = document.getElementById('rs-scale-value');
if (_j1369 && _j1370) {
const _j1356 = parseFloat(_j1369.value);
if (typeof _j602 !== 'undefined') {
_j602 = _j1356;
}
_j1370.textContent = Math.round(_j1356);
_j1369.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof _j602 !== 'undefined') {
_j602 = value;
}
_j1370.textContent = Math.round(value);
});
}
const _j1371 = document.getElementById('cellular-toggle');
const _j1314 = document.getElementById('cellular-sliders-section');
if (_j1371) {
try {
if (typeof cellularEnabled !== 'undefined') {
_j1371.checked = !!cellularEnabled;
if (_j1314) {
_j1314.style.display = cellularEnabled ? 'flex' : 'none';
}
} else {
_j1371.checked = false;
if (_j1314) _j1314.style.display = 'none';
}
} catch (e) {
_j1371.checked = false;
if (_j1314) _j1314.style.display = 'none';
}
_j1371.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
if (typeof cellularEnabled !== 'undefined') {
cellularEnabled = enabled;
if (_j1314) {
_j1314.style.display = enabled ? 'flex' : 'none';
}
_j112('system', 'Cellular texture', {
Status: enabled ? 'Enabled' : 'Disabled'
});
}
} catch (_j1582) {
console.error('Error setting cellularEnabled:', _j1582);
}
});
}
const _j1372 = document.getElementById('cellular-scale');
const _j1373 = document.getElementById('cellular-scale-value');
if (_j1372 && _j1373) {
const _j1356 = parseFloat(_j1372.value);
if (typeof _j603 !== 'undefined') _j603 = _j1356;
_j1373.textContent = _j1356.toFixed(1);
_j1372.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof _j603 !== 'undefined') _j603 = value;
_j1373.textContent = value.toFixed(1);
});
}
const _j1374 = document.getElementById('cellular-seed');
const _j1375 = document.getElementById('cellular-seed-value');
if (_j1374 && _j1375) {
const _j1356 = parseFloat(_j1374.value);
if (typeof _j604 !== 'undefined') _j604 = _j1356;
_j1375.textContent = _j1356.toFixed(1);
_j1374.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof _j604 !== 'undefined') _j604 = value;
_j1375.textContent = value.toFixed(1);
});
}
const _j1376 = document.getElementById('white-dot-toggle');
const _j1377 = document.getElementById('white-dot-sliders-section');
if (_j1376) {
try {
if (typeof whiteDotEnabled !== 'undefined') {
_j1376.checked = !!whiteDotEnabled;
if (_j1377) _j1377.style.display = whiteDotEnabled ? 'flex' : 'none';
} else {
_j1376.checked = false;
if (_j1377) _j1377.style.display = 'none';
}
} catch (e) {
_j1376.checked = false;
if (_j1377) _j1377.style.display = 'none';
}
_j1376.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
if (typeof whiteDotEnabled !== 'undefined') {
whiteDotEnabled = enabled;
if (_j1377) _j1377.style.display = enabled ? 'flex' : 'none';
_j112('system', 'White Dot', {
Status: enabled ? 'Enabled' : 'Disabled'
});
}
} catch (_j1582) {
console.error('Error setting whiteDotEnabled:', _j1582);
}
});
}
const _j1378 = document.getElementById('white-dot-density');
const _j1379 = document.getElementById('white-dot-density-value');
if (_j1378 && _j1379) {
if (window._urlParamWdVal !== undefined) {
const _j1380 = window._urlParamWdVal;
_j605 = _j1380 * 0.1;
_j1378.value = _j1380;
_j1379.textContent = _j1380.toFixed(2);
} else {
const _j1380 = parseFloat(_j1378.value);
if (typeof _j605 !== 'undefined') _j605 = _j1380 * 0.1;
_j1379.textContent = _j1380.toFixed(2);
}
_j1378.addEventListener('input', (e) => {
const _j1380 = parseFloat(e.target.value);
if (typeof _j605 !== 'undefined') _j605 = _j1380 * 0.1;
_j1379.textContent = _j1380.toFixed(2);
});
}
const _j1381 = document.getElementById('grain-toggle');
const _j1382 = document.getElementById('grain-sliders-section');
if (_j1381) {
try {
if (typeof grainEnabled !== 'undefined') {
_j1381.checked = !!grainEnabled;
if (_j1382) _j1382.style.display = grainEnabled ? 'flex' : 'none';
} else {
_j1381.checked = false;
if (_j1382) _j1382.style.display = 'none';
}
} catch (e) {
_j1381.checked = false;
if (_j1382) _j1382.style.display = 'none';
}
_j1381.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
if (typeof grainEnabled !== 'undefined') {
grainEnabled = enabled;
if (_j1382) _j1382.style.display = enabled ? 'flex' : 'none';
_j112('system', 'Grain', {
Status: enabled ? 'Enabled' : 'Disabled'
});
}
} catch (_j1582) {
console.error('Error setting grainEnabled:', _j1582);
}
});
}
const _j1383 = document.getElementById('grain-amount');
const _j1384 = document.getElementById('grain-amount-value');
if (_j1383 && _j1384) {
if (window._urlParamGrVal !== undefined) {
const _j1380 = window._urlParamGrVal;
_j606 = _j1380 * 0.1;
_j1383.value = _j1380;
_j1384.textContent = _j1380.toFixed(2);
} else {
const _j1380 = parseFloat(_j1383.value);
if (typeof _j606 !== 'undefined') _j606 = _j1380 * 0.1;
_j1384.textContent = _j1380.toFixed(2);
}
_j1383.addEventListener('input', (e) => {
const _j1380 = parseFloat(e.target.value);
if (typeof _j606 !== 'undefined') _j606 = _j1380 * 0.1;
_j1384.textContent = _j1380.toFixed(2);
});
}
const _j1385 = document.getElementById('future-path-preview-toggle');
if (_j1385) {
try {
if (typeof showFuturePathPreview !== 'undefined') {
_j1385.checked = !!showFuturePathPreview;
} else {
_j1385.checked = true;
}
} catch (e) {
_j1385.checked = true;
}
_j1385.addEventListener('change', (e) => {
const enabled = !!e.target.checked;
try {
showFuturePathPreview = enabled;
_j112('system', '🔮 Future Path Preview', {
Status: enabled ? 'Show ✅' : 'Hide ❌'
});
} catch (_j1582) {
console.error('Error setting showFuturePathPreview:', _j1582);
}
});
}
if (recordBtn) {
_j142(recordBtn, () => {
if (!_j638 && !_j646) {
_j191();
_j120();
}
});
}
if (stopBtn) {
_j142(stopBtn, () => {
if (_j638) {
_j192();
} else if (_j646) {
_j195();
}
_j120();
});
}
if (playBtn) {
_j142(playBtn, () => {
if (!_j638 && !_j646 && recordingData.events.length > 0) {
startPlayback();
_j120();
}
});
}
if (loadBtn) {
_j142(loadBtn, () => {
if (!_j638 && !_j646) {
_j194();
}
});
}
const _j1386 = document.getElementById('record-video-btn');
if (_j1386) {
_j142(_j1386, () => {
if (!_j638 && !_j646 && recordingData.events.length > 0) {
startVideoFrameCapture();
_j120();
}
});
}
const _j1387 = document.getElementById('load-image');
const _j1388 = document.getElementById('image-file-input');
const _j1389 = _j1258 || _j66();
const _j1390 = _j1387 ? _j1387.closest('.panel-section') : null;
if (_j1389) {
if (_j1390) _j1390.style.display = 'none';
if (_j1387) _j1387.style.display = 'none';
} else if (_j1387 && _j1388) {
_j142(_j1387, () => {
_j1388.click();
});
_j1388.addEventListener('change', (e) => {
const _j1391 = e.target.files[0];
if (_j1391 && _j1391.type.startsWith('image/')) {
_j123(_j1391);
}
});
}
const _j1392 = document.getElementById('show-reference-image');
if (_j1392 && !_j1389) {
_j142(_j1392, () => {
_j124();
});
}
const _j1393 = document.getElementById('hide-reference-image');
if (_j1393 && !_j1389) {
_j142(_j1393, () => {
_j125();
});
}
if (_j1170) {
_j1170.addEventListener('mousedown', _j69);
_j1170.addEventListener('touchstart', (e) => {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY,
target: e.target,
preventDefault: () => e.preventDefault()
};
_j69(_j1276);
});
}
_j74();
const _j1394 = _j68('flowEffectPanel');
if (_j1394 && !_j1394.querySelector('.panel-drag-handle')) {
const dh = document.createElement('div');
dh.className = 'panel-drag-handle';
dh.setAttribute('data-panel', 'flow');
dh.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M12 0 L12 12 L0 12 Z" fill="currentColor"></path></svg>';
_j1394.appendChild(dh);
}
document.querySelectorAll('.panel-drag-handle').forEach(_j1581 => {
const _j1395 = _j1581.getAttribute('data-panel');
const _j1396 = {
overlay: _j69,
control: _j76,
effect: _j80,
flow: _j84
};
const fn = _j1396[_j1395];
if (!fn) return;
_j1581.addEventListener('mousedown', (e) => {
e.preventDefault();
fn(e);
});
_j1581.addEventListener('touchstart', (e) => {
const _j1178 = e.touches[0];
fn({ clientX: _j1178.clientX, clientY: _j1178.clientY, target: _j1581, closest: () => null, preventDefault: () => e.preventDefault() });
}, { passive: false });
});
_j73(document.getElementById('message-overlay'));
document.addEventListener('mousemove', _j70);
document.addEventListener('mouseup', _j71);
document.addEventListener('touchmove', (e) => {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY
};
_j70(_j1276);
});
document.addEventListener('touchend', _j71);
document.addEventListener('mousemove', _j77);
document.addEventListener('mouseup', _j78);
document.addEventListener('touchmove', (e) => {
if (e.touches.length > 0) {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY
};
_j77(_j1276);
}
});
document.addEventListener('touchend', _j78);
document.addEventListener('mousemove', _j81);
document.addEventListener('mouseup', _j82);
document.addEventListener('touchmove', (e) => {
if (e.touches.length > 0) {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY
};
_j81(_j1276);
}
});
document.addEventListener('touchend', _j82);
document.addEventListener('mousemove', _j85);
document.addEventListener('mouseup', _j86);
document.addEventListener('touchmove', (e) => {
if (e.touches.length > 0) {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY
};
_j85(_j1276);
}
});
document.addEventListener('touchend', _j86);
document.addEventListener('mousemove', _j89);
document.addEventListener('mouseup', _j90);
document.addEventListener('touchmove', (e) => {
if (e.touches.length > 0) {
const _j1178 = e.touches[0];
const _j1276 = {
clientX: _j1178.clientX,
clientY: _j1178.clientY
};
_j89(_j1276);
}
});
document.addEventListener('touchend', _j90);
if (hint && !_j694) {
hint.classList.remove('hidden');
}
_j120();
_j162();
_j166();
_j171();
_j167();
_j83();
_j87();
const effectControlPanel = _j68('effectControlPanel');
const effectHint = _j68('effectHint');
const _j1278 = document.getElementById('toggle-effect-control-panel');
if (effectControlPanel && effectHint) {
if (_j706) {
effectControlPanel.style.display = 'block';
effectHint.classList.add('hidden');
} else {
effectControlPanel.style.display = 'none';
effectHint.classList.remove('hidden');
}
if (_j1278) {
_j1278.textContent = _j706 ? 'Hide' : 'Show';
}
}
const flowEffectPanel = _j68('flowEffectPanel');
const flowHint = _j68('flowHint');
const _j1280 = document.getElementById('toggle-flow-effect-panel');
if (flowEffectPanel && flowHint) {
if (_j710) {
flowEffectPanel.style.display = 'block';
flowHint.classList.add('hidden');
} else {
flowEffectPanel.style.display = 'none';
flowHint.classList.remove('hidden');
}
if (_j1280) {
_j1280.textContent = _j710 ? 'Hide' : 'Show';
}
}
if (Object.keys(_j1321).length > 0) {
setTimeout(() => {
_j152(_j1321);
_j112('system', '🔗 URL Configuration Loaded', {
Parameters: Object.keys(_j1321).length
});
}, 200);
}
setTimeout(() => {
_j102();
_j101();
}, 100);
_j155();
}
let _j1397 = false;
let _j1398 = null;
function _j155() {
if (document.getElementById('zen-mode-btn')) return;
const btn = document.createElement('button');
btn.id = 'zen-mode-btn';
btn.innerHTML = '<span class="zen-bars"><span class="zen-bar"></span><span class="zen-bar"></span><span class="zen-bar"></span></span><span class="zen-asterisk" aria-hidden="true">＊</span>';
btn.title = 'Zen Mode — hide all panels';
document.body.appendChild(btn);
_j142(btn, _j160);
_j157();
if (!_j66()) {
_j158();
}
_j156();
}
function _j156() {
if (document.getElementById('gallery-link-btn')) return;
if (window._renderMode) return;
const a = document.createElement('a');
a.id = 'gallery-link-btn';
a.href = 'https://ileivoivm.github.io/inkField/gallery/index.html';
a.target = '_blank';
a.rel = 'noopener';
a.title = 'Gallery — browse works made with inkField';
a.setAttribute('aria-label', 'Open the inkField Gallery');
a.innerHTML = '<span class="gallery-grid" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
const _j1399 = ['zen-mode-btn', 'collect-panels-btn', 'ref-image-toggle-btn', 'panels-dock-btn']
.filter((id) => document.getElementById(id)).length;
a.style.left = (50 + 60 * _j1399) + 'px';
document.body.appendChild(a);
}
function _j157() {
if (document.getElementById('collect-panels-btn')) return;
const btn = document.createElement('button');
btn.id = 'collect-panels-btn';
btn.innerHTML = '◎';
btn.title = 'Collect all panels here';
document.body.appendChild(btn);
_j142(btn, _j159);
}
function _j158() {
if (document.getElementById('ref-image-toggle-btn')) return;
const btn = document.createElement('button');
btn.id = 'ref-image-toggle-btn';
btn.innerHTML = '⬒';
btn.title = 'Toggle reference image (tap: show/hide, long press: switch edge/photo)';
document.body.appendChild(btn);
let _j1400 = null;
let _j1401 = false;
const _j1402 = () => {
_j1401 = false;
_j1400 = setTimeout(() => {
_j1401 = true;
_j122();
}, 500);
};
const _j1403 = () => {
clearTimeout(_j1400);
if (!_j1401) {
if (_j1204) {
_j125();
} else {
_j124();
}
}
};
btn.addEventListener('pointerdown', _j1402);
btn.addEventListener('pointerup', _j1403);
btn.addEventListener('pointercancel', () => clearTimeout(_j1400));
}
const _j1404 = [
{
overlay:       { x: 53.58, y: 30.93 },
control:       { x: 39.73, y: 38.41 },
effectControl: { x: 67.54, y: 60.80 },
flowEffect:    { x: 67.49, y: 27.29 },
mask:          { x: 53.44, y: 54.91 },
},
{
overlay:       { x: 51.91, y: 23.66 },
control:       { x: 24.13, y: 31.07 },
effectControl: { x: 80.01, y: 21.19 },
flowEffect:    { x: 66.02, y: 20.02 },
mask:          { x: 37.97, y:  8.25 },
},
{
overlay:       { x:  6.92, y: 78.02 },
control:       { x:  6.96, y: 31.22 },
effectControl: { x: 92.84, y: 63.85 },
flowEffect:    { x: 92.91, y: 30.19 },
mask:          { x: 92.93, y:  9.48 },
},
];
let _j1405 = 0;
function _j159() {
const d = _j1404[_j1405];
_j1405 = (_j1405 + 1) % _j1404.length;
if (typeof _j698 !== 'undefined') { _j698.x = d.overlay.x; _j698.y = d.overlay.y; }
if (typeof _j701 !== 'undefined') { _j701.x = d.control.x; _j701.y = d.control.y; }
if (typeof _j705 !== 'undefined') { _j705.x = d.effectControl.x; _j705.y = d.effectControl.y; }
if (typeof _j709 !== 'undefined') { _j709.x = d.flowEffect.x; _j709.y = d.flowEffect.y; }
if (typeof _j713 !== 'undefined') { _j713.x = d.mask.x; _j713.y = d.mask.y; }
if (typeof _j75 === 'function') _j75();
if (typeof _j79 === 'function') _j79();
if (typeof _j83 === 'function') _j83();
if (typeof _j87 === 'function') _j87();
if (typeof _j91 === 'function') _j91();
if (typeof _j111 === 'function') _j111();
}
function _j160() {
const overlay = document.getElementById('message-overlay');
const controlPanel = document.getElementById('control-panel');
const _j1406 = document.getElementById('effect-control-panel');
const _j1394 = document.getElementById('flow-effect-panel');
const maskPanel = document.getElementById('mask-panel');
const _j1407 = document.querySelectorAll('#toggle-hint, #brush-hint, #effect-hint, #flow-hint, #mask-hint');
const btn = document.getElementById('zen-mode-btn');
if (!_j1397) {
_j1398 = {
overlay: _j694,
control: _j702,
effect: _j706,
flow: _j710,
mask: _j714
};
if (overlay) overlay.style.display = 'none';
if (controlPanel) controlPanel.style.display = 'none';
if (_j1406) _j1406.style.display = 'none';
if (_j1394) _j1394.style.display = 'none';
if (maskPanel) maskPanel.style.display = 'none';
_j1407.forEach(h => h.style.display = 'none');
_j694 = false;
_j702 = false;
_j706 = false;
_j710 = false;
_j714 = false;
_j1397 = true;
if (btn) btn.classList.add('zen-active');
btn.title = 'Exit Zen Mode — restore panels';
} else {
const s = _j1398 || { overlay: true, control: true, effect: true, flow: true, mask: true };
_j694 = s.overlay;
_j702 = s.control;
_j706 = s.effect;
_j710 = s.flow;
_j714 = s.mask !== undefined ? s.mask : true;
if (overlay) overlay.style.display = s.overlay ? '' : 'none';
if (controlPanel) controlPanel.style.display = s.control ? 'block' : 'none';
if (_j1406) _j1406.style.display = s.effect ? 'block' : 'none';
if (_j1394) _j1394.style.display = s.flow ? 'block' : 'none';
if (maskPanel) maskPanel.style.display = _j714 ? 'block' : 'none';
_j1407.forEach(h => h.style.display = '');
if (s.overlay) {
if (overlay) overlay.classList.remove('hidden');
const hint = document.getElementById('toggle-hint');
if (hint) hint.classList.add('hidden');
}
if (s.control) {
const brushHint = document.getElementById('brush-hint');
if (brushHint) brushHint.classList.add('hidden');
}
if (s.effect) {
const effectHint = document.getElementById('effect-hint');
if (effectHint) effectHint.classList.add('hidden');
}
if (s.flow) {
const flowHint = document.getElementById('flow-hint');
if (flowHint) flowHint.classList.add('hidden');
}
if (s.mask) {
const maskHint = document.getElementById('mask-hint');
if (maskHint) maskHint.classList.add('hidden');
}
_j1397 = false;
_j1398 = null;
if (btn) btn.classList.remove('zen-active');
btn.title = 'Zen Mode — hide all panels';
_j161();
}
}
function _j161() {
const _j1408 = [
{ panel: _j68('messageOverlay'), pos: _j698, update: _j75, defaultPos: { x: 50, y: 50 } },
{ panel: _j68('controlPanel'), pos: _j701, update: _j79, defaultPos: { x: 85, y: 50 } },
{ panel: _j68('effectControlPanel'), pos: _j705, update: _j83, defaultPos: { x: 15, y: 50 } },
{ panel: _j68('flowEffectPanel'), pos: _j709, update: _j87, defaultPos: { x: 50, y: 85 } }
];
_j1408.forEach(({ panel, pos, update, defaultPos }) => {
if (!panel || panel.style.display === 'none') return;
const _j1170 = panel.querySelector('.control-btn');
if (!_j1170) return;
const rect = _j1170.getBoundingClientRect();
const vw = window.innerWidth;
const vh = window.innerHeight;
if (rect.right < 0 || rect.left > vw || rect.bottom < 0 || rect.top > vh) {
pos.x = defaultPos.x;
pos.y = defaultPos.y;
update();
}
});
_j111();
}
function activateZenMode() {
if (_j1397) return;
_j160();
}
window.activateZenMode = activateZenMode;
function scheduleMobilePhoneZenMode() {
if (!window._inkMobilePhone) return;
const go = () => {
if (!document.getElementById('control-panel')) return false;
activateZenMode();
return true;
};
if (go()) return;
let _j1409 = false;
const _j1410 = new MutationObserver(() => {
if (_j1409) return;
if (go()) {
_j1409 = true;
_j1410.disconnect();
}
});
_j1410.observe(document.body, {
childList: true,
subtree: true
});
setTimeout(() => {
if (!_j1409) _j1410.disconnect();
}, 15000);
}
window.scheduleMobilePhoneZenMode = scheduleMobilePhoneZenMode;
function _j162() {
const _j1411 = document.getElementById('metallic-strength');
const _j1412 = document.getElementById('metallic-strength-value');
if (_j1411 && _j1412) {
const _j1356 = parseFloat(_j1411.value);
if (typeof window.metallicStrength !== 'undefined') {
window.metallicStrength = _j1356 / 100;
}
_j1412.textContent = _j1356;
_j1411.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof window.metallicStrength !== 'undefined') {
window.metallicStrength = value / 100;
}
_j1412.textContent = value;
if (typeof _j190 === 'function' && typeof _j638 !== 'undefined' && _j638) {
_j190('ec', {
action: 'metallic-strength',
value: value
});
}
});
}
const _j1413 = document.getElementById('metallic-flow');
const _j1414 = document.getElementById('metallic-flow-value');
const _j1415 = document.getElementById('flow-auto-random');
let _j1416 = null;
if (_j1413 && _j1414) {
const _j1356 = parseFloat(_j1413.value);
if (typeof window.metallicFlowSpeed !== 'undefined') {
window.metallicFlowSpeed = _j1356 / 100;
}
_j1414.textContent = _j1356;
_j1413.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
if (typeof window.metallicFlowSpeed !== 'undefined') {
window.metallicFlowSpeed = value / 100;
}
_j1414.textContent = value;
if (typeof _j190 === 'function' && typeof _j638 !== 'undefined' && _j638) {
_j190('ec', {
action: 'metallic-flow',
value: value
});
}
});
}
if (_j1415 && _j1413 && _j1414) {
_j1415.addEventListener('click', () => {
const isActive = _j1415.getAttribute('data-active') === 'true';
if (isActive) {
_j1415.setAttribute('data-active', 'false');
_j1415.classList.remove('active');
if (_j1416) {
clearInterval(_j1416);
_j1416 = null;
}
console.log('🎲 Flow 自动随机：关闭');
} else {
_j1415.setAttribute('data-active', 'true');
_j1415.classList.add('active');
_j1416 = setInterval(() => {
const _j324 = Math.floor(Math.random() * (300 - 10 + 1)) + 10;
_j1413.value = _j324;
_j1414.textContent = _j324;
if (typeof window.metallicFlowSpeed !== 'undefined') {
window.metallicFlowSpeed = _j324 / 50;
}
}, 100);
console.log('🎲 Flow 自动随机：开启（每 100ms）');
}
});
}
const tintButtons = {
'metal-gold': [0.88, 0.72, 0.52],
'metal-silver': [0.75, 0.75, 0.75],
'metal-copper': [0.72, 0.50, 0.35],
'metal-rose': [0.88, 0.65, 0.70],
'metal-black': [0.15, 0.12, 0.08],
'metal-diamond': [0.95, 0.95, 1.0]
};
Object.keys(tintButtons).forEach(id => {
const btn = document.getElementById(id);
if (btn) {
btn.addEventListener('click', () => {
if (typeof window.metallicTint !== 'undefined') {
window.metallicTint = [...tintButtons[id]];
Object.keys(tintButtons).forEach(_j1474 => {
const _j1417 = document.getElementById(_j1474);
if (_j1417) {
_j1417.classList.remove('active');
}
});
btn.classList.add('active');
const _j1418 = btn.textContent.trim();
_j112('system', '🎨 Metal tint changed', {
Tint: _j1418,
RGB: `[${tintButtons[id].join(', ')}]`
});
if (typeof _j190 === 'function' && typeof _j638 !== 'undefined' && _j638) {
const tintType = id.replace('metal-', '');
_j190('ec', {
action: 'metal-tint',
tintType: tintType
});
}
}
});
}
});
}
function _j163() {
_j131();
_j128();
_j135();
_j137();
_j139();
_j134();
}
function _j164() {
const _j1419 = document.querySelector('.shape-type-btn.active');
if (_j1419) {
return parseInt(_j1419.dataset.type);
}
return 0;
}
function _j165(type) {
const _j1221 = document.querySelectorAll('.shape-type-btn');
_j1221.forEach(btn => {
const _j1420 = parseInt(btn.dataset.type);
if (_j1420 === type) {
btn.classList.add('active');
} else {
btn.classList.remove('active');
}
});
}
function _j166() {
const _j822 = document.getElementById('bugs-size');
const _j1421 = document.getElementById('bugs-size-value');
if (_j822 && _j1421) {
const _j1356 = parseFloat(_j822.value);
if (typeof window.bugsSize !== 'undefined') {
window.bugsSize = _j1356;
}
_j1421.textContent = _j1356;
_j822.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
window.bugsSize = value;
_j1421.textContent = value;
if (typeof _j190 === 'function' && typeof _j638 !== 'undefined' && _j638) {
_j190('ec', {
action: 'bugs-size',
value: value
});
}
});
}
const _j1422 = document.querySelectorAll('.shape-type-btn');
_j1422.forEach(btn => {
_j142(btn, () => {
const type = parseInt(btn.dataset.type);
_j165(type);
});
});
}
function _j167() {
const _j1346 = document.getElementById('stroke-select-slider');
const _j1348 = document.getElementById('stroke-index-display');
const _j1423 = document.getElementById('stroke-total-display');
const _j1349 = document.getElementById('stroke-select-value');
if (!_j1346 || !_j1348 || !_j1423 || !_j1349) {
return;
}
function _j168(_j1572 = false) {
const strokeCount = (typeof allBrushStrokes !== 'undefined' && Array.isArray(allBrushStrokes)) ?
allBrushStrokes.length :
0;
const _j1424 = Math.max(0, strokeCount - 1);
_j1346.max = _j1424;
_j1423.textContent = strokeCount;
if (_j1572 || parseInt(_j1346.value) > _j1424) {
_j1346.value = _j1424;
}
const _j1425 = parseInt(_j1346.value) || 0;
_j1348.textContent = _j1425;
_j1349.textContent = _j1425;
}
_j168();
_j1346.addEventListener('input', (e) => {
const value = parseInt(e.target.value) || 0;
_j1348.textContent = value;
_j1349.textContent = value;
let gridParams = null;
let points = null;
if (typeof allBrushStrokes !== 'undefined' && Array.isArray(allBrushStrokes) && allBrushStrokes.length > 0) {
const _j1426 = Math.max(0, Math.min(value, allBrushStrokes.length - 1));
const selectedStroke = allBrushStrokes[_j1426];
if (selectedStroke && selectedStroke.gridParams) {
gridParams = selectedStroke.gridParams;
points = selectedStroke.points ? [...selectedStroke.points] : null;
}
}
if (gridParams && typeof window !== 'undefined') {
const startTime = (typeof millis === 'function') ? millis() : Date.now();
window.currentStrokeHighlight = {
gridParams: {
...gridParams
},
points: points,
startTime: startTime
};
}
});
let _j1427 = 0;
setInterval(() => {
const _j1428 = (typeof allBrushStrokes !== 'undefined' && Array.isArray(allBrushStrokes)) ?
allBrushStrokes.length :
0;
if (_j1428 !== _j1427) {
const _j566 = _j1428 > _j1427;
_j168(_j566);
_j1427 = _j1428;
}
}, 500);
window.updateStrokeSelector = _j168;
}
function _j169() {
const _j1264 = document.getElementById('custom-brush-color');
const _j1265 = document.getElementById('custom-brush-color-text');
if (!_j1264 || !_j1265) {
console.error('Custom brush color inputs not found');
return;
}
let _j1254 = _j1265.value.trim();
if (!_j1254 || !/^#[0-9A-Fa-f]{6}$/.test(_j1254)) {
_j1254 = _j1264.value;
}
const r = parseInt(_j1254.slice(1, 3), 16);
const g = parseInt(_j1254.slice(3, 5), 16);
const b = parseInt(_j1254.slice(5, 7), 16);
if (isNaN(r) || isNaN(g) || isNaN(b)) {
_j112('ui', '❌ Invalid custom brush color', {
Color: _j1254,
Status: 'Please use format #RRGGBB'
});
return;
}
if (typeof customBrushColor !== 'undefined') {
customBrushColor[0] = r;
customBrushColor[1] = g;
customBrushColor[2] = b;
} else {
console.error('customBrushColor is undefined');
return;
}
brushColorMode = 33;
whiteBrushMode = false;
_j527 = 0;
_j137();
_j140();
_j1264.value = _j1254.toUpperCase();
_j1265.value = _j1254.toUpperCase();
_j112('ui', '🎨 Custom brush color applied', {
Color: _j1254,
RGB: `(${r}, ${g}, ${b})`,
ColorCode: 33
});
}
function _j170() {
const _j1252 = document.getElementById('canvas-background-color');
const _j1253 = document.getElementById('canvas-background-color-text');
const _j1255 = document.getElementById('canvas-width');
const _j1256 = document.getElementById('canvas-height');
let _j1429 = false;
if (_j1252 && _j1253) {
let _j1254 = _j1253.value.trim();
if (!_j1254 || !/^#[0-9A-Fa-f]{6}$/.test(_j1254)) {
_j1254 = _j1252.value;
}
const r = parseInt(_j1254.slice(1, 3), 16);
const g = parseInt(_j1254.slice(3, 5), 16);
const b = parseInt(_j1254.slice(5, 7), 16);
if (isNaN(r) || isNaN(g) || isNaN(b)) {
_j112('ui', '❌ Invalid background color', {
Color: _j1254,
Status: 'Please use format #RRGGBB'
});
return;
}
if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) {
_j112('ui', '❌ Color values out of range', {
RGB: `(${r}, ${g}, ${b})`,
Status: 'Values must be 0-255'
});
return;
}
if (typeof canvasBackgroundColor !== 'undefined') {
canvasBackgroundColor[0] = r;
canvasBackgroundColor[1] = g;
canvasBackgroundColor[2] = b;
} else {
console.error('❌ canvasBackgroundColor is undefined!');
_j112('ui', '❌ canvasBackgroundColor not found', {
Status: 'Error: Variable not defined'
});
return;
}
if (typeof _j635 !== 'undefined' && _j635) {
_j635.begin();
background(r, g, b);
_j635.end();
}
if (typeof _j31 === 'function') {
_j31();
}
if (typeof _j583 !== 'undefined') {
_j583 = true;
}
_j1252.value = _j1254.toUpperCase();
_j1253.value = _j1254.toUpperCase();
_j112('ui', '🎨 Background color changed', {
Color: _j1254,
RGB: `(${r}, ${g}, ${b})`
});
}
if (_j1255 && _j1256) {
const _j1430 = parseInt(_j1255.value);
const _j1431 = parseInt(_j1256.value);
if (isNaN(_j1430) || isNaN(_j1431)) {
_j112('ui', '❌ Invalid canvas size', {
Width: _j1255.value,
Height: _j1256.value,
Status: 'Please enter valid numbers'
});
return;
}
if (_j1430 < 100 || _j1430 > 4000 || _j1431 < 100 || _j1431 > 4000) {
_j112('ui', '❌ Canvas size out of range', {
Width: _j1430,
Height: _j1431,
Status: 'Size must be between 100 and 4000 pixels'
});
return;
}
if (typeof _j514 !== 'undefined' && typeof _j515 !== 'undefined') {
if (_j514 !== _j1430 || _j515 !== _j1431) {
_j514 = _j1430;
_j515 = _j1431;
_j1429 = true;
_j112('ui', '📐 Canvas size changed', {
Width: `${_j1430}px`,
Height: `${_j1431}px`,
Status: 'Page will reload to apply changes'
});
}
}
}
if (_j1429) {
sessionStorage.setItem('pendingCanvasWidth', _j514.toString());
sessionStorage.setItem('pendingCanvasHeight', _j515.toString());
sessionStorage.setItem('pendingCanvasBackgroundColor', JSON.stringify(canvasBackgroundColor));
setTimeout(() => {
window.location.reload();
}, 300);
}
}
let _j1432 = null;
let _j1433 = null;
function _j171() {
const _j1434 = document.querySelectorAll('.flow-effect-btn');
const _j1435 = document.getElementById('flow-strength');
const _j1436 = document.getElementById('flow-strength-value');
if (_j1435 && _j1436) {
_j1435.addEventListener('input', (e) => {
const value = parseFloat(e.target.value);
_j1436.textContent = value;
if (typeof _j621 !== 'undefined') {
_j621.blendVol = value;
}
});
}
const _j1437 = document.getElementById('flow-last-stroke-only');
if (_j1437) {
_j1437.addEventListener('change', (e) => {
if (typeof _j622 !== 'undefined') {
_j622 = e.target.checked;
_j112('ui', '🌊 Flow Effect Last Stroke Only:', {
enabled: _j622
});
}
});
}
_j1434.forEach(btn => {
const blendType = parseInt(btn.dataset.type);
btn.addEventListener('mousedown', (e) => {
e.preventDefault();
_j172(btn, blendType);
});
btn.addEventListener('mouseup', (e) => {
e.preventDefault();
_j173(btn, blendType);
});
btn.addEventListener('mouseleave', (e) => {
if (_j1432 === btn) {
_j173(btn, blendType);
}
});
btn.addEventListener('touchstart', (e) => {
e.preventDefault();
_j172(btn, blendType);
}, {
passive: false
});
btn.addEventListener('touchend', (e) => {
e.preventDefault();
_j173(btn, blendType);
}, {
passive: false
});
btn.addEventListener('touchcancel', (e) => {
_j173(btn, blendType);
});
});
document.addEventListener('mouseup', () => {
if (_j1432) {
const blendType = parseInt(_j1432.dataset.type);
_j173(_j1432, blendType);
}
});
}
function _j172(btn, blendType) {
if (_j1432) return;
const bounds = typeof _j49 === 'function' ? _j49() : null;
if (!bounds) {
_j112('warning', '🌊 No stroke to apply Flow effect', {
Status: 'Draw a stroke first'
});
return;
}
_j1432 = btn;
btn.classList.add('active', 'running');
if (typeof flowEffectStrokeBounds !== 'undefined') {
flowEffectStrokeBounds = bounds;
}
if (typeof window !== 'undefined') {
window.flowEffectStrokeBounds = bounds;
}
const flowSeed = Math.floor(Math.random() * 1000000);
if (typeof _j50 === 'function') {
_j50(blendType, flowSeed);
}
if (typeof _j190 === 'function' && typeof _j638 !== 'undefined' && _j638) {
if (typeof _j641 !== 'undefined' && _j641 > 0 && typeof _j643 !== 'undefined') {
const _j828 = millis() - _j641;
if (_j828 > 0) {
_j643 += _j828;
_j641 = millis();
console.log('🎬 Flow recording: accumulated pause time updated', {
_j828,
total: _j643
});
}
}
const _j1438 = {
action: 'start',
blendType: blendType,
flowSeed: flowSeed,
strokeBounds: bounds,
strength: (typeof _j621 !== 'undefined') ? _j621.blendVol : 100,
lastStrokeOnly: (typeof _j622 !== 'undefined') ? _j622 : false
};
console.log('🎬 Recording flow start event:', _j1438);
_j190('flow', _j1438);
}
_j1433 = setInterval(() => {
const _j927 = document.getElementById('flow-iteration-count');
if (_j927 && typeof _j611 !== 'undefined') {
_j927.textContent = _j611;
}
}, 50);
_j112('ui', '🌊 Flow Effect Button Pressed', {
BlendType: blendType,
Seed: flowSeed
});
}
function _j173(btn, blendType) {
if (_j1432 !== btn) return;
btn.classList.remove('active', 'running');
_j1432 = null;
if (_j1433) {
clearInterval(_j1433);
_j1433 = null;
}
let _j1439 = null;
if (typeof _j51 === 'function') {
_j1439 = _j51();
}
if (typeof _j190 === 'function' && typeof _j638 !== 'undefined' && _j638 && _j1439) {
const _j1440 = {
action: 'end',
blendType: blendType,
flowSeed: (typeof _j613 !== 'undefined') ? _j613 : 0,
duration: _j1439.duration,
iterations: _j1439.iterations,
totalFrames: _j1439.frames
};
console.log('🎬 Recording flow end event:', _j1440);
_j190('flow', _j1440);
if (typeof _j641 !== 'undefined') {
_j641 = millis();
}
}
_j112('ui', '🌊 Flow Effect Button Released', {
BlendType: blendType,
Duration: _j1439 ? Math.round(_j1439.duration) + 'ms' : 'unknown',
Iterations: _j1439 ? _j1439.iterations : 'unknown',
Frames: _j1439 ? _j1439.frames : 'unknown'
});
}
let _j1441 = {
enabled: true,
logFpsToConsole: false,
frameRateThreshold: 30,
checkInterval: 60,
frameCount: 0,
lastCheckFrame: 0,
lastFrameTime: 0,
_frBuf: new Float64Array(60),
_frIdx: 0,
_frLen: 0,
_frSum: 0,
_pushFR: function(_j1573) {
if (this._frLen === 60) {
this._frSum -= this._frBuf[this._frIdx];
} else {
this._frLen++;
}
this._frBuf[this._frIdx] = _j1573;
this._frSum += _j1573;
this._frIdx = (this._frIdx + 1) % 60;
},
_avgFR: function() {
return this._frLen > 0 ? this._frSum / this._frLen : 0;
},
performanceData: {
drawTotal: 0,
updatePlayback: 0,
updateCompositeBuffer: 0,
updateEasyCamAutoTracking: 0,
drawCursorToBuffer: 0,
updateBlurEffect: 0,
applyCameraProjection: 0,
drawLayersWithBlur: 0,
other: 0
},
performanceDataAccumulated: {
drawTotal: 0,
updatePlayback: 0,
updateCompositeBuffer: 0,
updateEasyCamAutoTracking: 0,
drawCursorToBuffer: 0,
updateBlurEffect: 0,
applyCameraProjection: 0,
drawLayersWithBlur: 0,
other: 0,
sampleCount: 0
},
lastPerformanceLog: 0,
logCooldown: 5000,
test: function() {
console.log('🎯 性能监控测试');
try {
console.log('当前 frameRate():', frameRate());
} catch (e) {
console.log('frameRate() 不可用:', e);
}
console.log('监控状态:', this.enabled ? '启用' : '禁用');
console.log('帧计数:', this.frameCount);
console.log('阈值:', this.frameRateThreshold);
console.log('历史记录数量:', this._frLen);
if (this._frLen > 0) {
const _j1442 = this._avgFR();
console.log('平均 frameRate:', _j1442.toFixed(2));
console.log('是否触发警告:', _j1442 < this.frameRateThreshold ? '是' : '否');
} else {
console.log('⚠️ 历史记录为空，可能需要等待几秒');
}
console.log('性能数据:', this.performanceData);
console.log('累积数据:', this.performanceDataAccumulated);
const _j1443 = this.logCooldown;
this.logCooldown = 0;
const _j1444 = this._frLen > 0 ?
this._avgFR() :
(() => {
try {
return frameRate();
} catch (e) {
return 60;
}
})();
console.log('强制触发检查，使用平均帧率:', _j1444.toFixed(2));
_j36(_j1444);
this.logCooldown = _j1443;
},
forceLowFrameRate: function() {
console.log('⚠️ 强制设置低帧率测试（仅用于调试）');
this._frIdx = 0;
this._frLen = 0;
this._frSum = 0;
for (let i = 0; i < 60; i++) {
this._pushFR(20);
}
console.log('已设置历史记录为 20 fps');
const _j1442 = this._avgFR();
console.log('平均帧率:', _j1442);
const _j1443 = this.logCooldown;
this.logCooldown = 0;
this.lastCheckFrame = this.frameCount - this.checkInterval - 1;
_j36(_j1442);
this.logCooldown = _j1443;
},
triggerNow: function() {
console.log('🎯 立即触发性能警告测试');
const _j1443 = this.logCooldown;
this.logCooldown = 0;
const _j1445 = this.frameRateThreshold - 10;
console.log('使用测试帧率:', _j1445);
_j36(_j1445);
this.logCooldown = _j1443;
}
};
window.testPerformanceMonitor = function() {
if (typeof _j1441 === 'undefined') {
console.error('❌ performanceMonitor 未定义！请刷新页面。');
return;
}
console.log('✅ performanceMonitor 已定义');
console.log('可用方法:', Object.keys(_j1441).filter(k => typeof _j1441[k] === 'function'));
_j36(50);
};
function _j174() {
_j521 = _j1('./shaders/base.vert', './shaders/encode.frag');
_j522 = _j1('./shaders/base.vert', './shaders/composite.frag');
_j524 = _j1('./shaders/base.vert', './shaders/typeMapEncode.frag');
}
function _j175() {
if (typeof _j532 !== 'undefined') _j532 = false;
const _j488 = typeof canvasBackgroundColor !== 'undefined' ? canvasBackgroundColor : [255, 255, 255];
background(_j488[0], _j488[1], _j488[2]);
if (typeof oldBuffer !== 'undefined' && oldBuffer) {
oldBuffer.begin();
clear();
background(255);
oldBuffer.end();
}
if (typeof newBufferBlack !== 'undefined' && newBufferBlack) {
newBufferBlack.begin();
clear();
background(255);
newBufferBlack.end();
}
if (typeof _j629 !== 'undefined' && _j629) {
_j629.clear();
}
if (typeof finalBuffer !== 'undefined' && finalBuffer) {
finalBuffer.begin();
clear();
background(255);
finalBuffer.end();
}
if (typeof _j631 !== 'undefined' && _j631) {
_j631.clear();
_j631.background(255);
}
if (typeof _j633 !== 'undefined' && _j633) {
_j633.begin();
clear();
_j633.end();
}
if (typeof typeMapBuffer !== 'undefined' && typeMapBuffer) {
typeMapBuffer.begin();
clear();
background(0);
typeMapBuffer.end();
}
_j564 = false;
_j565 = false;
_j586 = 0;
force = 1.0;
_j566 = false;
_j567 = false;
_j558 = 0;
x = hw;
y = hh;
_j542 = 0;
_j543 = 0;
_j544 = 0;
initialSize = 0;
_j547 = 0;
_j588 = 0;
pathPoints = [];
_j592 = false;
if (typeof allBrushStrokes !== 'undefined') {
allBrushStrokes = [];
}
if (typeof currentStrokeHighlight !== 'undefined') {
currentStrokeHighlight = null;
}
if (typeof pendingBugBounds !== 'undefined') {
pendingBugBounds = null;
}
if (typeof _j591 !== 'undefined') {
_j591 = null;
}
if (typeof totalStrokeCount !== 'undefined') {
totalStrokeCount = 0;
}
if (typeof window.__lastGridParams !== 'undefined') {
window.__lastGridParams = null;
}
if (typeof _j383 !== 'undefined') {
_j383 = null;
}
if (typeof window.updateStrokeSelector === 'function') {
window.updateStrokeSelector();
}
if (typeof window.bugsMaskTexture !== 'undefined' && window.bugsMaskTexture) {
window.bugsMaskTexture.clear();
}
if (typeof window.bugsDataTexture !== 'undefined' && window.bugsDataTexture) {
window.bugsDataTexture.clear();
}
_j181();
_j178();
_j583 = true;
}
function _j176() {
_j112('system', '🎬 Initializing playback environment', {
Status: 'Setting up shaders and buffers'
});
_j177();
_j178();
_j180();
_j179();
_j112('system', '✅ Playback environment ready', {
Status: 'All systems initialized'
});
}
function _j177() {
oldBuffer.begin();
clear();
background(255);
oldBuffer.end();
newBufferBlack.begin();
clear();
background(255);
newBufferBlack.end();
_j629.clear();
finalBuffer.begin();
clear();
background(255);
finalBuffer.end();
_j631.clear();
_j631.background(255);
pingPongBuffer.begin();
clear();
background(255);
pingPongBuffer.end();
if (typeof _j636 !== 'undefined' && _j636) {
_j636.begin();
clear();
_j636.end();
}
_j633.begin();
clear();
_j633.end();
if (typeof typeMapBuffer !== 'undefined' && typeMapBuffer) {
typeMapBuffer.begin();
clear();
background(0);
typeMapBuffer.end();
}
_j629.blendMode(BLEND);
_j631.blendMode(BLEND);
_j583 = true;
}
function _j178() {
if (!pingPongBuffer || !_j519) return;
if (_j519) {
pingPongBuffer.begin();
if (_j607) {
image(newBufferBlack, 0, 0, width, height);
resetShader();
pingPongBuffer.end();
return;
}
shader(_j519);
_j519.setUniform("rect", [0, 0, width * _j516, height * _j516]);
_j519.setUniform("tex0", newBufferBlack);
_j519.setUniform("brushMode", (typeof brushMode !== 'undefined' ? brushMode : 1) * 1.0);
_j519.setUniform("forceMap", _j517);
_j519.setUniform("baseBrushSize", typeof baseBrushSize !== 'undefined' ? baseBrushSize : 1.0);
_j519.setUniform("force", 1.0);
_j519.setUniform("useSharpen", typeof useSharpen !== 'undefined' ? useSharpen : 0.0);
_j519.setUniform("effect3Brightness", typeof effect3Brightness !== 'undefined' ? effect3Brightness : 0.2);
_j519.setUniform("indiffusionStrength", typeof indiffusionStrength !== 'undefined' ? indiffusionStrength : 0.3);
_j519.setUniform("brushColorMode", (typeof brushColorMode !== 'undefined' ? brushColorMode : 0) * 1.0);
_j519.setUniform("brushCategory", (typeof brushColorMode !== 'undefined' && brushColorMode === 1) ? 1.0 : 0.0);
_j519.setUniform("mouseCount", 0.0);
rectMode(CENTER);
rect(0, 0, width, height);
resetShader();
pingPongBuffer.end();
}
}
function _j179() {
_j564 = false;
_j565 = false;
_j586 = 0;
force = 1.0;
_j566 = false;
_j567 = false;
_j558 = 0;
x = hw;
y = hh;
_j542 = 0;
_j543 = 0;
_j544 = 0;
initialSize = 0;
_j547 = 0;
_j545 = 0;
_j526 = 0;
_j587 = 0;
_j588 = 0;
pathPoints = [];
_j592 = false;
startX = hw;
startY = hh;
_j447 = hw;
_j448 = hh;
_j546 = 0;
_j555 = 0;
_j553 = hw;
_j554 = hh;
_j552 = [];
flyBrushEnd = [];
_j549 = 0;
_j650 = hw;
_j651 = hh;
_j652 = hw;
_j653 = hh;
_j654 = false;
_j656 = 0;
_j657 = false;
}
function _j180() {
_j517.begin();
shader(_j518);
_j518.setUniform("randomSeed1", _j623[0] || 100);
_j518.setUniform("randomSeed2", _j623[1] || 200);
_j518.setUniform("randomSeed3", _j623[2] || 300);
_j518.setUniform("randomSeed4", _j623[3] || 400);
_j518.setUniform("scale1", _j624[0] || 0.002);
_j518.setUniform("scale2", _j624[1] || 0.005);
_j518.setUniform("scale3", _j624[2] || 0.015);
_j518.setUniform("amplitude1", _j625[0] || 0.6);
_j518.setUniform("amplitude2", _j625[1] || 0.4);
_j518.setUniform("amplitude3", _j625[2] || 0.3);
_j518.setUniform("phase1", _j626[0] || 0);
_j518.setUniform("phase2", _j626[1] || 0);
_j518.setUniform("phase3", _j626[2] || 0);
_j518.setUniform("vortexScale1", _j627[0] || 0.008);
_j518.setUniform("vortexScale2", _j627[1] || 0.012);
_j518.setUniform("clusterScale1", _j628[0] || 0.001);
_j518.setUniform("clusterScale2", _j628[1] || 0.0008);
_j518.setUniform("canvasCenter", [hw, hh]);
_j518.setUniform("time", millis() * 0.001);
rectMode(CENTER);
imageMode(CENTER);
rect(0, 0, width, height);
resetShader();
_j517.end();
}
function _j181() {
for (let i = 0; i < 4; i++) {
_j623[i] = crandom.random(100 + i * 100, 200 + i * 100);
}
for (let i = 0; i < 3; i++) {
_j624[i] = crandom.random(0.001 + i * 0.002, 0.003 + i * 0.005);
_j625[i] = crandom.random(0.1 + i * 0.1, 0.4 + i * 0.2);
_j626[i] = crandom.random(0, TWO_PI);
}
for (let i = 0; i < 2; i++) {
_j627[i] = crandom.random(0.005 + i * 0.003, 0.015 + i * 0.003);
_j628[i] = crandom.random(0.0005 + i * 0.0003, 0.002 + i * 0.0005);
}
_j180();
}
function _j182(title = '') {}
function _j183() {
_j184();
}
function _j184() {
_j181();
const _j1446 = brushMode;
brushMode = 1;
initialSize = 20;
_j547 = initialSize;
_j541 = _j547;
_j545 = _j541;
_j564 = true;
_j565 = false;
_j586 = 0;
_j566 = true;
_j567 = false;
mousePressed();
for (let i = 0; i < 5; i++) {
_j30(newBufferBlack, 1.0);
}
mouseReleased();
_j565 = true;
_j586 = 0;
for (let i = 0; i < 10; i++) {
force = map(i, 0, 10, 1.0, 0.0);
_j30(newBufferBlack, force);
}
_j39();
brushMode = _j1446;
_j175();
}
function _j185() {
if (_j689) {
_j112('system', '⚠️ Frame recording already in progress', {
Status: 'Warning'
});
return;
}
_j689 = true;
_j690 = millis();
frameCount = 0;
_j691 = [];
_j182('🎬 Start Frame Recording');
}
function _j186() {
if (!_j689) {
_j112('system', '⚠️ No frame recording in progress', {
Status: 'Warning'
});
return;
}
_j689 = false;
const _j1447 = millis() - _j690;
_j182('🎬 Frame Recording Complete');
_j188();
}
function _j187() {
if (!_j689) return;
if (frameCount % _j692 !== 0) {
frameCount++;
return;
}
const _j1448 = String(frameCount + 1).padStart(5, '0');
const filename = `$seed_${_j1448}.png`;
saveCanvas(filename, 'png');
_j691.push({
frame: frameCount,
timestamp: millis() - _j690,
filename: filename
});
frameCount++;
if (frameCount % 30 === 0) {
_j112('recording', '📸 Frame captured', {
Frame: frameCount,
Total: _j691.length,
Progress: `${((frameCount / 1000) * 100).toFixed(1)}%`
});
}
}
function _j188() {
if (_j691.length === 0) {
_j112('system', '⚠️ No frame data to save', {
Status: 'Warning'
});
return;
}
_j112('art', '💾 Frame sequence saved', {
Format: 'PNG images',
Frames: `${_j691.length} frames`,
Method: 'Direct save with saveCanvas()',
Location: 'Downloads folder'
});
}
function _j189(_j1574) {
return Math.round(_j1574 * 100) / 100;
}
function _j190(type, data = {}) {
if (window.testMode) return;
if (!_j638) return;
if (_j639 === 0) return;
const _j1449 = typeof recordingData.timeOffset !== 'undefined' ? recordingData.timeOffset : 0;
const _j1450 = _j1449 + (millis() - _j639 - _j643);
const event = {
m: type,
t: Math.round(_j1450),
...data
};
recordingData.events.push(event);
if (type !== 'md' && type !== 'mouseDragged') {
const _j1451 = {
'mp': '🖱️',
'mousePressed': '🖱️',
'mr': '✋',
'mouseReleased': '✋',
'kp': '⌨️',
'keyPressed': '⌨️',
'ec': '✨',
'effectControl': '✨'
};
const _j1452 = {
'mp': 'mousePressed',
'mr': 'mouseReleased',
'md': 'mouseDragged',
'kp': 'keyPressed',
'ec': 'Effect Control',
'effectControl': 'Effect Control'
};
_j112('recording', `${_j1451[type] || '📝'} Event recorded`, {
Type: _j1452[type] || type,
Time: `${_j1450.toFixed(0)}ms`,
Position: (type.includes('m') || type.includes('mouse')) ? `(${data.x?.toFixed(0)}, ${data.y?.toFixed(0)})` : data.key || '',
EffectControl: (type === 'ec' || type === 'effectControl') ? `${data.action || 'Unknown'}` : undefined
});
}
}
function _j191() {
_j638 = true;
_j639 = 0;
_j641 = 0;
_j643 = 0;
_j644 = true;
_j526 = 0;
const _j1453 = seed;
const _j1454 = (typeof _j164 === 'function') ? _j164() : 0;
const _j1455 = (typeof window.metallicStrength !== 'undefined') ?
Math.round(window.metallicStrength * 100) : 85;
const _j1456 = (typeof window.metallicFlowSpeed !== 'undefined') ?
Math.round(window.metallicFlowSpeed * 100) : 200;
const _j1457 = (typeof window.metallicTint !== 'undefined' && Array.isArray(window.metallicTint)) ?
[...window.metallicTint] : [0.72, 0.50, 0.35];
const tintButtons = {
'gold': [0.88, 0.72, 0.52],
'silver': [0.75, 0.75, 0.75],
'copper': [0.72, 0.50, 0.35],
'rose': [0.88, 0.65, 0.70],
'black': [0.15, 0.12, 0.08],
'diamond': [0.95, 0.95, 1.0]
};
let _j1458 = 'copper';
for (const [type, rgb] of Object.entries(tintButtons)) {
if (Math.abs(_j1457[0] - rgb[0]) < 0.01 &&
Math.abs(_j1457[1] - rgb[1]) < 0.01 &&
Math.abs(_j1457[2] - rgb[2]) < 0.01) {
_j1458 = type;
break;
}
}
recordingData = {
version: "1.0",
engineVersion: (typeof window !== 'undefined' && typeof window.__INKFIELD_ENGINE_VERSION__ === 'string')
? window.__INKFIELD_ENGINE_VERSION__
: 'dev',
startTime: _j639,
randomSeed: _j1453,
initialPathToggle: _j582,
initialWhiteBrushMode: whiteBrushMode,
initialBrushColorMode: brushColorMode,
initialMetalInk: (brushColorMode === 1 && _j527) ? _j527 : 0,
canvasSize: {
width: width,
height: height
},
canvasBackgroundColor: typeof canvasBackgroundColor !== 'undefined' ? [canvasBackgroundColor[0], canvasBackgroundColor[1], canvasBackgroundColor[2]] : [255, 255, 255],
events: [],
strokes: [],
timeOffset: 0,
initialEffectControl: {
shapeType: _j1454,
metallicStrength: _j1455,
metallicFlow: _j1456,
metallicTint: _j1457,
metallicTintType: _j1458
}
};
randomSeed(_j1453);
noiseSeed(_j1453);
_j182('🎬 Start Art Creation Recording');
if (typeof _j120 === 'function') {
_j120();
}
}
function _j192() {
if (!_j638) return;
_j638 = false;
randomSeed(seed);
noiseSeed(seed);
_j182('✨ Art Creation Recording Complete');
const _j1459 = recordingData.events.length > 0 ?
(recordingData.events[recordingData.events.length - 1].t ?? recordingData.events[recordingData.events.length - 1].time ?? 0) :
0;
recordingData.initialFlowEffect = {
flowStrength: typeof _j621 !== 'undefined' ? _j621.blendVol : 100,
distortShaderEnabled: typeof distortShaderEnabled !== 'undefined' ? distortShaderEnabled : false,
cellularEnabled: typeof cellularEnabled !== 'undefined' ? cellularEnabled : false,
rsEnabled: typeof rsEnabled !== 'undefined' ? rsEnabled : false,
whiteDotEnabled: typeof whiteDotEnabled !== 'undefined' ? whiteDotEnabled : false,
grainEnabled: typeof grainEnabled !== 'undefined' ? grainEnabled : false,
distortShowFbmMask: typeof distortShowFbmMask !== 'undefined' ? distortShowFbmMask : 0.0,
distortDisplacementB: typeof distortDisplacementB !== 'undefined' ? distortDisplacementB : 20,
distortDisplacementC: typeof distortDisplacementC !== 'undefined' ? distortDisplacementC : 100
};
recordingData.initialPanelToggles = {
showPaperTexture: typeof showPaperTexture !== 'undefined' ? showPaperTexture : false,
showGridOverlay: typeof showGridOverlay !== 'undefined' ? showGridOverlay : true,
showFuturePathPreview: typeof showFuturePathPreview !== 'undefined' ? showFuturePathPreview : false,
screenText: typeof screenText !== 'undefined' ? screenText : false,
doMoving: typeof doMoving !== 'undefined' ? doMoving : false,
loopToggle: typeof loopToggle !== 'undefined' ? loopToggle : 0
};
_j193();
setTimeout(() => {
_j126();
}, 300);
if (typeof _j120 === 'function') {
_j120();
}
}
function _j193() {
if (recordingData.events.length === 0) {
_j112('system', '⚠️ No recording data to save', {
Status: 'Warning'
});
return;
}
const _j1460 = {
...recordingData,
savedAt: new Date().toISOString(),
canvasSize: {
width: width,
height: height
},
canvasBackgroundColor: typeof canvasBackgroundColor !== 'undefined' ? [canvasBackgroundColor[0], canvasBackgroundColor[1], canvasBackgroundColor[2]] : [255, 255, 255]
};
const _j1461 = JSON.stringify(_j1460, null, 2);
const blob = new Blob([_j1461], {
type: 'application/json'
});
const _j1200 = URL.createObjectURL(blob);
const _j1462 = document.createElement('a');
const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
_j1462.download = `drawing-recording-${timestamp}.json`;
_j1462.href = _j1200;
_j1462.click();
URL.revokeObjectURL(_j1200);
_j112('art', '💾 Art recording saved', {
File: _j1462.download,
Size: `${(_j1461.length / 1024).toFixed(2)} KB`,
Events: `${recordingData.events.length} events`,
Strokes: `${recordingData.strokes.length} strokes`
});
if (typeof _j120 === 'function') {
_j120();
}
}
function _j194() {
const input = document.createElement('input');
input.type = 'file';
input.accept = '.json';
input.onchange = (event) => {
const _j1391 = event.target.files[0];
if (!_j1391) return;
const _j1216 = new FileReader();
_j1216.onload = (e) => {
try {
const loadedData = JSON.parse(e.target.result);
if (!loadedData.version || !loadedData.events) {
_j112('system', '❌ Invalid recording file format', {
Status: 'Error'
});
return;
}
if (typeof window !== 'undefined') {
window.loadedRecordingData = JSON.parse(JSON.stringify(loadedData));
window.loadedRecordingFileName = _j1391.name;
}
recordingData = loadedData;
if (typeof allBrushStrokes !== 'undefined') {
allBrushStrokes = [];
}
if (typeof pendingBugBounds !== 'undefined') {
pendingBugBounds = null;
}
if (typeof _j591 !== 'undefined') {
_j591 = null;
}
if (typeof totalStrokeCount !== 'undefined') {
totalStrokeCount = 0;
}
if (typeof _j242 !== 'undefined') {
_j242 = [];
}
if (typeof window !== 'undefined') {
window.bugsDataTextureCache = null;
window.bugsMaskTextureCache = null;
}
_j182('📂 Recording File Loaded Successfully');
if (recordingData.canvasSize && recordingData.canvasSize.width && recordingData.canvasSize.height) {
const _j1463 = _j200(recordingData.canvasSize.width, recordingData.canvasSize.height);
if (_j1463) {
if (recordingData.canvasBackgroundColor && Array.isArray(recordingData.canvasBackgroundColor)) {
sessionStorage.setItem('pendingCanvasBackgroundColor', JSON.stringify(recordingData.canvasBackgroundColor));
}
sessionStorage.setItem('pendingLoadedRecordingData', JSON.stringify(loadedData));
sessionStorage.setItem('pendingLoadedRecordingFileName', _j1391.name);
return;
}
}
if (recordingData.canvasBackgroundColor && Array.isArray(recordingData.canvasBackgroundColor) && recordingData.canvasBackgroundColor.length === 3) {
if (typeof canvasBackgroundColor !== 'undefined') {
canvasBackgroundColor[0] = recordingData.canvasBackgroundColor[0];
canvasBackgroundColor[1] = recordingData.canvasBackgroundColor[1];
canvasBackgroundColor[2] = recordingData.canvasBackgroundColor[2];
}
if (typeof _j635 !== 'undefined' && _j635) {
_j635.begin();
background(recordingData.canvasBackgroundColor[0], recordingData.canvasBackgroundColor[1], recordingData.canvasBackgroundColor[2]);
_j635.end();
}
if (typeof _j31 === 'function') {
_j31();
}
if (typeof _j143 === 'function') {
_j143();
}
_j112('system', '🎨 Background color restored from recording', {
RGB: `(${recordingData.canvasBackgroundColor[0]}, ${recordingData.canvasBackgroundColor[1]}, ${recordingData.canvasBackgroundColor[2]})`
});
}
setTimeout(() => {
startPlayback();
}, 500);
} catch (error) {
_j112('system', '❌ Failed to load recording', {
Error: error.message,
Status: 'Error'
});
}
};
_j1216.readAsText(_j1391);
};
input.click();
}
function startPlayback() {
if (window._fxFastCapture && typeof $fx !== 'undefined' && typeof $fx.preview === 'function' && !window._fxPreviewTriggered) {
window._fxPreviewTriggered = true;
console.log('[fxhash] fast-capture: triggering $fx.preview() immediately (no GPU, 1s limit)');
$fx.preview();
return;
}
window.showStrokeDivider = true;
if (recordingData.events.length === 0) {
_j112('system', '⚠️ No recording data to play', {
Status: 'Error'
});
return;
}
if (_j646) {
_j112('system', '⚠️ Already playing', {
Status: 'Warning'
});
return;
}
if (typeof _j1060 !== 'undefined') {
_j1060 = [];
}
if (typeof _j1061 !== 'undefined') {
_j1061 = 0;
}
if (recordingData.canvasBackgroundColor && Array.isArray(recordingData.canvasBackgroundColor) && recordingData.canvasBackgroundColor.length === 3) {
if (typeof canvasBackgroundColor !== 'undefined') {
canvasBackgroundColor[0] = recordingData.canvasBackgroundColor[0];
canvasBackgroundColor[1] = recordingData.canvasBackgroundColor[1];
canvasBackgroundColor[2] = recordingData.canvasBackgroundColor[2];
}
}
const _j1464 = window.location.search || '';
const _j1465 = (key) => _j1464.includes('_' + key + ':') || _j1464.includes('?' + key + ':');
const _j1466 = [
{ jsonKey: 'showPaperTexture',       setter: (v) => { showPaperTexture = v; },       toggleId: 'paper-texture-toggle',       defaultVal: false },
{ jsonKey: 'showGridOverlay',        setter: (v) => { showGridOverlay = v; },        toggleId: 'grid-overlay-toggle',        defaultVal: true },
{ jsonKey: 'showFuturePathPreview',  setter: (v) => { showFuturePathPreview = v; },  toggleId: 'future-path-preview-toggle', defaultVal: false },
{ jsonKey: 'screenText',             setter: (v) => { screenText = v; },             toggleId: 'screen-text-toggle',         defaultVal: false },
{ jsonKey: 'doMoving',               setter: (v) => { doMoving = v; },               toggleId: 'camera-moving-toggle',       defaultVal: false },
{ jsonKey: 'loopToggle',             setter: (v) => { loopToggle = v; },             toggleId: 'loop-toggle',                defaultVal: 0, isNumeric: true }
];
const _j1467 = {
'showPaperTexture': 'paper', 'showGridOverlay': 'grid', 'showFuturePathPreview': 'path',
'screenText': 'console', 'doMoving': 'camera', 'loopToggle': 'loop'
};
const _j1468 = recordingData.initialPanelToggles;
for (const _j1469 of _j1466) {
const urlKey = _j1467[_j1469.jsonKey];
if (urlKey && _j1465(urlKey)) continue;
const value = _j1468 ? _j1468[_j1469.jsonKey] : undefined;
const _j1470 = value !== undefined ? value : _j1469.defaultVal;
_j1469.setter(_j1470);
const _j1471 = document.getElementById(_j1469.toggleId);
if (_j1471) {
_j1471.checked = _j1469.isNumeric ? (_j1470 === 1) : !!_j1470;
}
}
const _j1472 = recordingData.events.filter(e => e.m === 'mp').length;
const _j1473 = recordingData.events.filter(e => e.m === 'md').length;
if (window.skipClearCanvasOnNextPlayback) {
window.skipClearCanvasOnNextPlayback = false;
console.log('[append] ✅ skip clearCanvas, overlay playback', { mp: _j1472, md: _j1473, totalEvents: recordingData.events.length });
} else {
console.log('[startPlayback] ❌ standard mode, will clear canvas', { mp: _j1472, md: _j1473, totalEvents: recordingData.events.length });
_j175();
if (typeof clearMask === 'function') clearMask();
}
if (recordingData.canvasBackgroundColor && Array.isArray(recordingData.canvasBackgroundColor) && recordingData.canvasBackgroundColor.length === 3) {
if (typeof _j635 !== 'undefined' && _j635) {
_j635.begin();
background(canvasBackgroundColor[0], canvasBackgroundColor[1], canvasBackgroundColor[2]);
_j635.end();
}
if (typeof _j31 === 'function') {
_j31();
}
if (typeof _j583 !== 'undefined') {
_j583 = true;
}
if (typeof _j143 === 'function') {
_j143();
}
_j112('playback', '🎨 Background color restored', {
RGB: `(${recordingData.canvasBackgroundColor[0]}, ${recordingData.canvasBackgroundColor[1]}, ${recordingData.canvasBackgroundColor[2]})`
});
}
if (recordingData.randomSeed) {
randomSeed(recordingData.randomSeed);
noiseSeed(recordingData.randomSeed);
if (typeof boidsSeed !== 'undefined') {
boidsSeed = floor(crandom.random(1, 10000));
}
_j112('playback', 'Random seed reset', {
Seed: recordingData.randomSeed
});
} else {
_j112('system', '⚠️ No seed info in recording, playback may be inaccurate', {
Status: 'Warning'
});
}
_j646 = true;
_j647 = millis();
if (window._fxContext) {
window._fxVirtualTime = 0;
}
_j648 = 0;
playbackLastStrokeEndTime = 0;
playbackLastStrokeEndEventTime = 0;
if (typeof totalStrokeCount !== 'undefined') {
totalStrokeCount = 0;
}
playbackStrokeIndex = 0;
playbackLastStrokeBrushMode = undefined;
if (typeof _j665 !== 'undefined') {
_j665 = 0;
}
_j654 = false;
_j650 = hw;
_j651 = hh;
_j652 = hw;
_j653 = hh;
_j588 = 0;
if (typeof _j688 !== 'undefined') {
_j688 = false;
}
if (typeof pathPoints !== 'undefined') {
pathPoints = [];
}
if (typeof _j591 !== 'undefined') {
_j591 = null;
}
if (typeof _j592 !== 'undefined') {
_j592 = false;
}
if (typeof allBrushStrokes !== 'undefined') {
allBrushStrokes = [];
}
if (typeof pendingBugBounds !== 'undefined') {
pendingBugBounds = null;
}
if (typeof _j242 !== 'undefined') {
_j242 = [];
}
if (typeof window !== 'undefined') {
window.bugsDataTextureCache = null;
window.bugsMaskTextureCache = null;
}
if (typeof _j683 !== 'undefined') {
_j683 = {
0: 0,
40: 0,
80: 0,
120: 0
};
}
if (typeof _j684 !== 'undefined') {
_j684 = {
0: 0,
40: 0,
80: 0,
120: 0
};
}
_j526 = 0;
_j656 = 0;
_j657 = false;
if (recordingData.initialPathToggle !== undefined) {
_j582 = recordingData.initialPathToggle;
_j112('playback', 'Path toggle restored', {
Status: _j582 ? "ON ✅" : "OFF ❌"
});
}
if (recordingData.initialBrushColorMode !== undefined) {
brushColorMode = recordingData.initialBrushColorMode;
whiteBrushMode = (brushColorMode === 1);
const _j1232 = ['Black ⚫', 'White ⚪', 'Red 🔴'];
_j112('playback', 'Brush color restored', {
Mode: _j1232[brushColorMode] || 'Unknown'
});
} else if (recordingData.initialWhiteBrushMode !== undefined) {
whiteBrushMode = recordingData.initialWhiteBrushMode;
brushColorMode = whiteBrushMode ? 1 : 0;
_j112('playback', 'Brush color restored (legacy)', {
Mode: whiteBrushMode ? "White ⚪" : "Black ⚫"
});
} else {
whiteBrushMode = false;
brushColorMode = 0;
}
_j527 = (brushColorMode === 1 && (recordingData.initialMetalInk === 1 || recordingData.initialMetalInk === 2)) ? recordingData.initialMetalInk : 0;
_j182('🎭 Start Art Reproduction');
if (typeof window !== 'undefined') {
window._scanGlobalPlaybackCount = 0;
window._scanCurrentPlaybackCount = 0;
}
if (recordingData.initialEffectControl) {
const ec = recordingData.initialEffectControl;
if (ec.shapeType !== undefined) {
if (typeof _j165 === 'function') {
_j165(ec.shapeType);
}
}
if (ec.metallicStrength !== undefined) {
if (typeof window !== 'undefined') {
window.metallicStrength = ec.metallicStrength / 100;
}
const _j1411 = document.getElementById('metallic-strength');
const _j1412 = document.getElementById('metallic-strength-value');
if (_j1411 && _j1412) {
_j1411.value = ec.metallicStrength;
_j1412.textContent = ec.metallicStrength;
}
}
if (ec.metallicFlow !== undefined) {
if (typeof window !== 'undefined') {
window.metallicFlowSpeed = ec.metallicFlow / 100;
}
const _j1413 = document.getElementById('metallic-flow');
const _j1414 = document.getElementById('metallic-flow-value');
if (_j1413 && _j1414) {
_j1413.value = ec.metallicFlow;
_j1414.textContent = ec.metallicFlow;
}
}
if (ec.metallicTintType !== undefined) {
const tintButtons = {
'gold': [0.88, 0.72, 0.52],
'silver': [0.75, 0.75, 0.75],
'copper': [0.72, 0.50, 0.35],
'rose': [0.88, 0.65, 0.70],
'black': [0.15, 0.12, 0.08],
'diamond': [0.95, 0.95, 1.0]
};
if (tintButtons[ec.metallicTintType]) {
if (typeof window !== 'undefined') {
window.metallicTint = [...tintButtons[ec.metallicTintType]];
}
const _j1474 = `metal-${ec.metallicTintType}`;
const btn = document.getElementById(_j1474);
if (btn) {
document.querySelectorAll('.metal-tint-btn').forEach(b => b.classList.remove('active'));
btn.classList.add('active');
}
}
}
_j112('playback', '✨ Effect Control restored', {
ShapeType: ec.shapeType !== undefined ? ec.shapeType : 'Unknown',
Strength: ec.metallicStrength !== undefined ? ec.metallicStrength : 'Unknown',
Flow: ec.metallicFlow !== undefined ? ec.metallicFlow : 'Unknown',
Tint: ec.metallicTintType || 'Unknown'
});
}
const _j1475 = [
{ jsonKey: 'distortShaderEnabled', setter: (v) => { distortShaderEnabled = v; }, toggleId: 'distort-shader-toggle', urlKey: 'distort', slidersId: 'distort-sliders-section' },
{ jsonKey: 'cellularEnabled',      setter: (v) => { cellularEnabled = v; },      toggleId: 'cellular-toggle',       urlKey: 'cl',      slidersId: 'cellular-sliders-section' },
{ jsonKey: 'rsEnabled',            setter: (v) => { rsEnabled = v; },            toggleId: 'rs-toggle',             urlKey: 'rs',      slidersId: 'rs-sliders-section' },
{ jsonKey: 'whiteDotEnabled',      setter: (v) => { whiteDotEnabled = v; },      toggleId: 'white-dot-toggle',      urlKey: 'wd',      slidersId: 'white-dot-sliders-section' },
{ jsonKey: 'grainEnabled',         setter: (v) => { grainEnabled = v; },         toggleId: 'grain-toggle',          urlKey: 'gr',      slidersId: 'grain-sliders-section' }
];
const _j1476 = window.location.search || '';
const _j1477 = (key) => _j1476.includes('_' + key + ':') || _j1476.includes('?' + key + ':');
for (const _j1469 of _j1475) {
if (_j1477(_j1469.urlKey)) continue;
_j1469.setter(false);
const _j1471 = document.getElementById(_j1469.toggleId);
if (_j1471) {
_j1471.checked = false;
}
const _j1478 = document.getElementById(_j1469.slidersId);
if (_j1478) {
_j1478.style.display = 'none';
}
}
if (typeof distortShowFbmMask !== 'undefined') {
distortShowFbmMask = 0.0;
const _j1479 = document.getElementById('distort-fbm-preview-toggle');
if (_j1479) _j1479.checked = false;
}
if (recordingData.initialFlowEffect) {
const fe = recordingData.initialFlowEffect;
const _j1480 = {
isDistortShader: 'distortShaderEnabled',
isCellular: 'cellularEnabled',
isRS: 'rsEnabled',
isWhiteDot: 'whiteDotEnabled',
isGrain: 'grainEnabled'
};
for (const [oldKey, newKey] of Object.entries(_j1480)) {
if (fe[oldKey] !== undefined && fe[newKey] === undefined) {
fe[newKey] = fe[oldKey];
_j112('playback', `🔄 Legacy key ${oldKey} → ${newKey}`, {});
}
}
if (fe.flowStrength !== undefined && typeof _j621 !== 'undefined') {
_j621.blendVol = fe.flowStrength;
const _j1481 = document.getElementById('flow-strength');
const _j1482 = document.getElementById('flow-strength-value');
if (_j1481) _j1481.value = fe.flowStrength;
if (_j1482) _j1482.textContent = fe.flowStrength;
}
for (const _j1469 of _j1475) {
const value = fe[_j1469.jsonKey];
if (value === undefined) continue;
if (_j1477(_j1469.urlKey)) {
_j112('playback', `⏭️ Flow Effect: ${_j1469.jsonKey} skipped (URL override)`, {});
continue;
}
_j1469.setter(!!value);
const _j1471 = document.getElementById(_j1469.toggleId);
if (_j1471) {
_j1471.checked = !!value;
}
const _j1478 = document.getElementById(_j1469.slidersId);
if (_j1478) {
_j1478.style.display = value ? 'flex' : 'none';
}
}
if (fe.distortShowFbmMask !== undefined) {
distortShowFbmMask = fe.distortShowFbmMask;
const _j1479 = document.getElementById('distort-fbm-preview-toggle');
if (_j1479) _j1479.checked = fe.distortShowFbmMask > 0.5;
}
if (fe.distortDisplacementB !== undefined) {
distortDisplacementB = fe.distortDisplacementB;
const _j1483 = document.getElementById('distort-displacement-b');
const _j1484 = document.getElementById('distort-displacement-b-value');
if (_j1483) _j1483.value = fe.distortDisplacementB;
if (_j1484) _j1484.textContent = fe.distortDisplacementB;
}
if (fe.distortDisplacementC !== undefined) {
distortDisplacementC = fe.distortDisplacementC;
const _j1485 = document.getElementById('distort-displacement-c');
const _j1486 = document.getElementById('distort-displacement-c-value');
if (_j1485) _j1485.value = fe.distortDisplacementC;
if (_j1486) _j1486.textContent = fe.distortDisplacementC;
}
_j112('playback', '✨ Flow Effect restored', {
Strength: fe.flowStrength,
Distort: !!fe.distortShaderEnabled ? 'ON' : 'OFF',
Cellular: !!fe.cellularEnabled ? 'ON' : 'OFF',
RS: !!fe.rsEnabled ? 'ON' : 'OFF',
WhiteDot: !!fe.whiteDotEnabled ? 'ON' : 'OFF',
Grain: !!fe.grainEnabled ? 'ON' : 'OFF'
});
} else {
_j112('playback', '🔄 Flow Effect: reset to defaults (no initialFlowEffect in JSON)', {});
}
if (_j1468) {
_j112('playback', '✨ Panel toggles restored', {
Paper: _j1468.showPaperTexture ? 'ON' : 'OFF',
Grid: _j1468.showGridOverlay ? 'ON' : 'OFF',
Path: _j1468.showFuturePathPreview ? 'ON' : 'OFF',
Console: _j1468.screenText ? 'ON' : 'OFF',
Camera: _j1468.doMoving ? 'ON' : 'OFF',
Loop: _j1468.loopToggle === 1 ? 'ON' : 'OFF'
});
} else {
_j112('playback', '🔄 Panel toggles: reset to defaults (no initialPanelToggles in JSON)', {});
}
_j181();
_j178();
const _j1487 = recordingData.events[0];
if (_j1487 && _j1487.strokeData) {
const strokeData = _j1487.strokeData;
_j547 = strokeData.initialSize || 20;
initialSize = strokeData.initialSize || 20;
size = _j547;
nowSize = size;
}
_j30(newBufferBlack, 1.0);
if (typeof doMoving !== 'undefined' && doMoving) {
if (typeof _j661 === 'undefined' || !_j661) {
_j661 = true;
}
_j662 = true;
if (_j661 && _j660 !== null) {
easycamInitialCenter = [0, 0, 0];
const _j430 = Math.PI / 3;
easycamInitialDistance = height / (2 * Math.tan(_j430 / 2));
_j660.setAutoUpdate(true);
if (typeof _j660.setPanScale === 'function') {
_j660.setPanScale(0);
}
if (typeof _j660.setZoomScale === 'function') {
_j660.setZoomScale(0);
}
_j660.setCenter([0, 0, 0], 0);
_j660.setDistance(easycamInitialDistance, 0);
if (typeof _j667 !== 'undefined') {
_j667 = 1;
}
_j112('system', '🎥 EasyCam ready', {
Status: 'Auto-tracking enabled',
Controls: 'Camera automatically follows grid center'
});
}
} else {
_j662 = false;
_j661 = false;
}
if (typeof _j120 === 'function') {
_j120();
}
}
function _j195() {
if (!_j646) return;
_j646 = false;
_j654 = false;
_j648 = 0;
isWaitingToLoop = false;
_j656 = 0;
_j657 = false;
randomSeed(seed);
noiseSeed(seed);
_j182('⏹️ Playback Ended');
_j198();
_j662 = false;
if (_j661 && _j660 !== null) {
try {
const _j429 = (typeof easycamInitialCenter !== 'undefined' && easycamInitialCenter) ?
easycamInitialCenter :
[0, 0, 0];
const _j432 = (typeof easycamInitialDistance !== 'undefined' && easycamInitialDistance > 0) ?
easycamInitialDistance :
Math.max(width, height) * 1.0;
const _j433 = _j660.getCenter();
const _j434 = _j660.getDistance();
_j112('system', '📊 Playback complete - Camera position logged', {
Current: `Center: [${_j433[0].toFixed(2)}, ${_j433[1].toFixed(2)}, ${_j433[2].toFixed(2)}], Distance: ${_j434.toFixed(2)}`,
Target: `Center: [${_j429[0].toFixed(2)}, ${_j429[1].toFixed(2)}, ${_j429[2].toFixed(2)}], Distance: ${_j432.toFixed(2)}`
});
_j673 = true;
_j674 = millis();
_j671 = [_j433[0], _j433[1], _j433[2]];
_j675 = _j434;
_j672 = _j429;
_j676 = _j432;
setTimeout(() => {
if (_j660 !== null) {
_j660.setAutoUpdate(false);
const _j441 = _j660.getCenter();
const _j442 = _j660.getDistance();
const _j435 = 0.1;
const _j436 = 1.0;
const centerDiff = Math.sqrt(
Math.pow(_j441[0] - _j429[0], 2) +
Math.pow(_j441[1] - _j429[1], 2) +
Math.pow(_j441[2] - _j429[2], 2)
);
const distanceDiff = Math.abs(_j442 - _j432);
_j112('system', '📊 After 2s animation - Camera position logged', {
Final: `Center: [${_j441[0].toFixed(2)}, ${_j441[1].toFixed(2)}, ${_j441[2].toFixed(2)}], Distance: ${_j442.toFixed(2)}`,
Target: `Center: [${_j429[0].toFixed(2)}, ${_j429[1].toFixed(2)}, ${_j429[2].toFixed(2)}], Distance: ${_j432.toFixed(2)}`,
Diff: `Center: ${centerDiff.toFixed(3)}, Distance: ${distanceDiff.toFixed(3)}`,
Status: (centerDiff <= _j435 && distanceDiff <= _j436) ? '✅ At target' : '❌ Not at target'
});
if (centerDiff > _j435 || distanceDiff > _j436) {
console.warn('⚠️ Camera not at initial position after 2s, forcing reset:', {
centerDiff: centerDiff.toFixed(3),
distanceDiff: distanceDiff.toFixed(3),
beforeReset: {
center: `[${_j441[0].toFixed(3)}, ${_j441[1].toFixed(3)}, ${_j441[2].toFixed(3)}]`,
distance: _j442.toFixed(3)
}
});
_j660.setCenter(_j429, 0);
_j660.setDistance(_j432, 0);
const _j1488 = _j660.getCenter();
const _j1489 = _j660.getDistance();
_j112('system', '📊 After force reset - Camera position logged', {
Center: `[${_j1488[0].toFixed(2)}, ${_j1488[1].toFixed(2)}, ${_j1488[2].toFixed(2)}]`,
Distance: _j1489.toFixed(2)
});
}
_j673 = false;
}
_j661 = false;
}, 2100);
_j112('system', '🎥 EasyCam disabled', {
Status: 'Playback stopped, camera reset and disabled',
Center: _j429,
Distance: _j432.toFixed(2)
});
} catch (error) {
console.warn('⚠️ EasyCam cleanup error:', error);
_j661 = false;
}
} else {
_j661 = false;
}
if (typeof _j120 === 'function') {
_j120();
}
try {
window.dispatchEvent(new CustomEvent('inkfield:playbackEnded', {
detail: {
strokeCount: (recordingData && recordingData.events) ? recordingData.events.length : 0
}
}));
} catch (e) {}
}
window.startPlayback = startPlayback;
function _j196(event) {
const _j877 = event.m || event.type;
switch (_j877) {
case 'mp':
case 'mousePressed':
crandom.reset();
crandomDebugger.resetStroke();
window.drawLoopCount = 0;
window.playbackMouseDraggedCount = 0;
window.playbackMultiEventFrames = 0;
window.playbackDelayedReleaseCount = 0;
crandomDebugger.checkpoint('playback_mousePressed_start', 'mousePressed');
const _j1490 = _j565;
const _j1491 = event.t !== undefined ? event.t : event.time;
if (_j565) {
const _j786 = _j647;
if (window._fxVirtualTime === undefined) {
_j647 = millis() - _j1491 / _j649;
}
const _j1492 = _j786 - _j647;
const _j785 = (typeof _j656 !== 'undefined' && _j656 > 0) ?
(millis() - _j656) :
0;
if (typeof _j657 !== 'undefined') {
_j657 = false;
}
if (typeof _j656 !== 'undefined') {
_j656 = 0;
}
_j39();
_j565 = false;
_j586 = 0;
}
if (typeof playbackLastStrokeEndEventTime !== 'undefined' && playbackLastStrokeEndEventTime > 0) {
const _j1493 = _j1491 - playbackLastStrokeEndEventTime;
const _j1494 = event.strokeData ? event.strokeData.brushMode : brushMode;
const _j1495 = typeof playbackLastStrokeBrushMode !== 'undefined' ? playbackLastStrokeBrushMode : 'unknown';
}
_j40();
if (typeof _j1060 !== 'undefined') {
_j1060 = [];
}
if (typeof _j1061 !== 'undefined') {
_j1061 = 0;
}
if (typeof _j665 !== 'undefined') {
_j665++;
if (typeof _j668 !== 'undefined' && typeof _j666 !== 'undefined') {
_j668 = random(0, 1) > 0.7;
_j666 = _j665;
}
}
_j650 = event.x + (typeof _j658 !== 'undefined' ? _j658 : 0);
_j651 = event.y + (typeof _j659 !== 'undefined' ? _j659 : 0);
_j652 = _j650;
_j653 = _j651;
if (false) {
_j654 = true;
} else {
_j654 = false;
}
if (typeof _j688 !== 'undefined') {
_j688 = true;
}
if (event.strokeData) {
const sd = event.strokeData;
if (typeof playbackLastStrokeBrushMode !== 'undefined') {
playbackLastStrokeBrushMode = sd.brushMode;
}
if (sd.strokeSeed) {
strokeSeed = sd.strokeSeed;
randomSeed(sd.strokeSeed);
noiseSeed(sd.strokeSeed);
if (sd.mouseCountStart !== undefined) {
_j589 = sd.mouseCountStart;
} else {
_j589 = 0;
}
_j587 = 0;
const offsetX = typeof _j658 !== 'undefined' ? _j658 : 0;
const offsetY = typeof _j659 !== 'undefined' ? _j659 : 0;
const _j1496 = event.x + offsetX;
const _j1497 = event.y + offsetY;
_j112('playback', 'Reproducing', {
Seed: sd.strokeSeed,
Mode: `Brush mode ${sd.brushMode}`,
Color: whiteBrushMode ? "White ⚪" : "Black ⚫",
Position: `(${_j1496.toFixed(0)}, ${_j1497.toFixed(0)})`
});
_j112('system', '|--------------------------------', {});
} else {
_j112('system', '⚠️ Warning: No strokeSeed found!', {
Status: 'Error'
});
_j587 = 0;
}
_j526 = 0;
_j558 = 0;
x = _j650;
y = _j651;
_j542 = 0;
_j543 = 0;
_j544 = 0;
_j555 = 0;
_j549 = 0;
_j588 = 0;
_j586 = 0;
_j565 = false;
if (sd.brushModeSP !== undefined) {
brushModeSP = sd.brushModeSP;
}
if (typeof _j1060 !== 'undefined') {
_j1060 = [];
}
if (typeof _j556 !== 'undefined') {
_j556 = _j650;
_j557 = _j651;
}
colorIndex = sd.colorIndex;
shapeType = sd.shapeType;
useSharpen = sd.useSharpen;
brushMode = sd.brushMode;
if (sd.brushColorMode !== undefined) {
brushColorMode = sd.brushColorMode;
whiteBrushMode = (brushColorMode === 1);
} else {
whiteBrushMode = sd.whiteBrushMode !== undefined ? sd.whiteBrushMode : false;
brushColorMode = whiteBrushMode ? 1 : 0;
}
_j527 = (brushColorMode === 1 && (sd.metalInk === 1 || sd.metalInk === 2)) ? sd.metalInk : 0;
if (sd.customBrushColor && Array.isArray(sd.customBrushColor) && sd.customBrushColor.length >= 3 && typeof customBrushColor !== 'undefined') {
customBrushColor[0] = sd.customBrushColor[0];
customBrushColor[1] = sd.customBrushColor[1];
customBrushColor[2] = sd.customBrushColor[2];
}
phasorVel = sd.phasorVel !== undefined ? sd.phasorVel : 0;
explodeStart = sd.explodeStart !== undefined ? sd.explodeStart : 0;
explodeEnd = sd.explodeEnd !== undefined ? sd.explodeEnd : 0;
targetflyBrushType = sd.targetflyBrushType !== undefined ? sd.targetflyBrushType : 0;
targetmainStrokeDir = sd.targetmainStrokeDir !== undefined ? sd.targetmainStrokeDir : 0;
brushDir = sd.brushDir !== undefined ? sd.brushDir : 0;
ctlNoise = sd.ctlNoise !== undefined ? sd.ctlNoise : 1.0;
if (sd.brushMode === 4) {
penSketchNoiseBase = sd.penSketchNoiseBase !== undefined ? sd.penSketchNoiseBase : 0.5;
penSketchStrokeWeight = sd.penSketchStrokeWeight !== undefined ? sd.penSketchStrokeWeight : 0.8;
}
brushPaintCtlNoisebyFrame = sd.brushPaintCtlNoisebyFrame !== undefined ? sd.brushPaintCtlNoisebyFrame : 0.5;
brushPaintInterpolationOffset = sd.brushPaintInterpolationOffset !== undefined ? sd.brushPaintInterpolationOffset : 0;
brushPaintOldRInitial = sd.brushPaintOldRInitial !== undefined ? sd.brushPaintOldRInitial : 0.5;
initialSize = sd.initialSize !== undefined ? sd.initialSize : (sd.baseBrushSize || 20);
spraySize = sd.spraySize !== undefined ? sd.spraySize : 10;
_j537 = sd.step !== undefined ? sd.step : 4;
_j594 = sd.step2 !== undefined ? sd.step2 : 2;
randStep = sd.randStep !== undefined ? sd.randStep : 0;
maxUpdates = sd.maxUpdates !== undefined ? sd.maxUpdates : 30;
pathRotation = sd.pathRotation !== undefined ? sd.pathRotation : 0;
_j539 = sd.spring !== undefined ? sd.spring : 0.6;
_j540 = sd.friction !== undefined ? sd.friction : 0.5;
baseBrushSize = sd.baseBrushSize || 1.0;
if (_j568) {
_j580 = baseBrushSize;
window._strokeStartBaseBrushSize = baseBrushSize;
}
if (sd.expectedStrokeLength !== undefined) {
expectedStrokeLength = sd.expectedStrokeLength;
} else {
if (brushMode === 3) {
expectedStrokeLength = 100;
} else {
expectedStrokeLength = 100;
}
}
if (sd.effect3Brightness !== undefined) {
effect3Brightness = sd.effect3Brightness;
} else {
effect3Brightness = 0.7;
}
if (sd.indiffusionStrength !== undefined) {
indiffusionStrength = sd.indiffusionStrength;
} else {
indiffusionStrength = 0.3;
}
if (sd.whiteMaxOpacity !== undefined) {
_j533 = sd.whiteMaxOpacity;
} else {
_j533 = 0.95;
}
if (sd.hueShift !== undefined) {
_j534 = sd.hueShift;
} else {
_j534 = 0.0;
}
if (sd.satShift !== undefined) {
_j535 = sd.satShift;
} else {
_j535 = 0.0;
}
if (sd.briShift !== undefined) {
_j536 = sd.briShift;
} else {
_j536 = 0.0;
}
if (sd.keyBlendMode !== undefined) {
keyBlendMode = sd.keyBlendMode;
} else {
keyBlendMode = 0;
}
if (sd.useSpectralMix !== undefined) {
useSpectralMix = sd.useSpectralMix;
} else {
useSpectralMix = false;
}
if (sd.maskData) {
_j575 = sd.maskData;
if (sd.maskData.action === 'rect') {
drawMaskRect(sd.maskData.x1, sd.maskData.y1, sd.maskData.x2, sd.maskData.y2);
} else if (sd.maskData.action === 'polygon') {
drawMaskPolygon(sd.maskData.points);
}
} else {
_j575 = null;
if (_j571) clearMask();
}
if (brushMode === 4) {}
if (brushColorMode > 1) {} else if (brushColorMode === 1) {}
if (sd.forceMapParams) {
const fm = sd.forceMapParams;
_j623[0] = fm.randomSeed1;
_j623[1] = fm.randomSeed2;
_j623[2] = fm.randomSeed3;
_j623[3] = fm.randomSeed4;
_j624[0] = fm.scale1;
_j624[1] = fm.scale2;
_j624[2] = fm.scale3;
_j625[0] = fm.amplitude1;
_j625[1] = fm.amplitude2;
_j625[2] = fm.amplitude3;
_j626[0] = fm.phase1;
_j626[1] = fm.phase2;
_j626[2] = fm.phase3;
_j627[0] = fm.vortexScale1;
_j627[1] = fm.vortexScale2;
_j628[0] = fm.clusterScale1;
_j628[1] = fm.clusterScale2;
_j180();
} else {
if (typeof _j181 === 'function') {
_j181();
}
}
if (sd.drawingSeed) {
drawingSeed = sd.drawingSeed;
randomSeed(sd.drawingSeed);
noiseSeed(sd.drawingSeed);
} else {}
}
_j547 = initialSize;
_j541 = _j547;
_j545 = _j541;
_j558 = 0;
x = _j650;
y = _j651;
_j542 = 0;
_j543 = 0;
_j544 = 0;
_j555 = 0;
_j549 = 0;
_j564 = true;
_j565 = false;
_j586 = 0;
_j566 = true;
_j567 = false;
_j588 = 0;
startX = _j650;
startY = _j651;
pathPoints = [{
x: _j650,
y: _j651
}];
_j592 = true;
_j654 = true;
if (_j568) window._playbackPenPressure = -1;
_j30(newBufferBlack, 1.0);
crandomDebugger.checkpoint('playback_mousePressed_end', 'mousePressed');
break;
case 'md':
case 'mouseDragged':
if (typeof window.playbackMouseDraggedCount !== 'undefined') {
window.playbackMouseDraggedCount++;
}
_j650 = event.x + (typeof _j658 !== 'undefined' ? _j658 : 0);
_j651 = event.y + (typeof _j659 !== 'undefined' ? _j659 : 0);
if (_j568 && event.p !== undefined) {
window._playbackPenPressure = event.p;
}
break;
case 'mr':
case 'mouseReleased':
if (_j568) window._playbackPenPressure = -1;
const _j831 = crandom.getCount();
const _j1498 = event.t !== undefined ? event.t : event.time;
if (typeof playbackLastStrokeEndTime !== 'undefined') {
playbackLastStrokeEndTime = millis();
}
if (typeof playbackLastStrokeEndEventTime !== 'undefined') {
playbackLastStrokeEndEventTime = _j1498;
}
if (typeof playbackStrokeIndex !== 'undefined') {
playbackStrokeIndex++;
}
crandomDebugger.checkpoint('playback_mouseReleased', 'mouseReleased');
const _j1499 = crandom.getCount();
const _j836 = _j1499 - _j831;
const _j1500 = typeof playbackStrokeIndex !== 'undefined' ? playbackStrokeIndex : '?';
const _j868 = recordingData && recordingData.events ?
recordingData.events.filter(e => {
const _j877 = e.m || e.type;
return _j877 === 'mr' || _j877 === 'mouseReleased';
}).length :
'?';
const _j837 = window.drawLoopCount || 0;
const _j1501 = window.playbackMouseDraggedCount || 0;
console.log(`🎬 playback [stroke ${_j1500}/${_j868}] | Draw: ${_j837} | Seed: ${_j1499}`);
window.drawLoopCount = 0;
window.playbackMouseDraggedCount = 0;
window.playbackMultiEventFrames = 0;
window.playbackDelayedReleaseCount = 0;
crandomDebugger.saveStroke('playback', _j1500);
crandomDebugger.compareStroke(_j1500);
_j650 = event.x + (typeof _j658 !== 'undefined' ? _j658 : 0);
_j651 = event.y + (typeof _j659 !== 'undefined' ? _j659 : 0);
_j654 = false;
if (!_j565) {
_j565 = true;
_j586 = 0;
if (typeof _j656 !== 'undefined') {
_j656 = millis();
}
if (typeof _j657 !== 'undefined') {
_j657 = true;
}
_j112('playback', 'Starting countdown', {
MaxUpdates: maxUpdates
});
}
_j112('playback', 'Stroke reproduction complete', {
FinalSize: _j547.toFixed(2),
CountdownStatus: _j565 ? 'In progress' : 'Not started'
});
break;
case 'md':
case 'mouseDragged':
if (!_j654) {
_j654 = true;
} else {
_j652 = _j650;
_j653 = _j651;
}
_j650 = event.x + (typeof _j658 !== 'undefined' ? _j658 : 0);
_j651 = event.y + (typeof _j659 !== 'undefined' ? _j659 : 0);
break;
case 'kp':
case 'keyPressed':
const k = event.key;
if (k === ' ') {} else if (k === '1' || k === 'ㄅ') {
brushMode = 1;
} else if (k === '2' || k === 'ㄉ') {
brushMode = 2;
} else if (k === '3' || k === 'ˇ') {
brushMode = 3;
} else if (k === '4') {
brushMode = 4;
} else if (k === 'r' || k === 'R') {
useSharpen = 3;
_j163();
_j112('playback', '⌨️ Simulate key: R', {
'Effect': 'Wet Ink'
});
} else if (k === 'p' || k === 'P') {} else if (k === 'o' || k === 'O') {
_j112('playback', '⌨️ Simulate key: O', {
'Loop toggle': 'Ignored during playback'
});
}
break;
case 'ec':
case 'effectControl':
const action = event.action;
if (action === 'scan-global' || action === 'scan-current') {
const _j1502 = action === 'scan-global' ? 'GLOBAL' : 'EACH';
const _j1503 = event.shapeType !== undefined ? event.shapeType : null;
const scanSeed = event.scanSeed !== undefined ? event.scanSeed : null;
const _j1421 = event.bugsSize !== undefined ? event.bugsSize : 10.0;
if (typeof window !== 'undefined') {
window.bugsSize = _j1421;
const _j822 = document.getElementById('bugs-size');
const _j823 = document.getElementById('bugs-size-value');
if (_j822 && _j823) {
_j822.value = _j1421;
_j823.textContent = _j1421;
}
}
const _j821 = {
action: action,
shapeType: _j1503,
bugsSize: _j1421,
scanBounds: (action === 'scan-current' && event.scanBounds) ? {
...event.scanBounds
} : null,
scanSeed: scanSeed,
recordedRandomCount: event.randomCount !== undefined ? event.randomCount : null,
targetPoints: event.targetPoints || null,
eventTime: event.t
};
let _j1504 = null;
let _j1505 = null;
if (typeof window !== 'undefined') {
if (!window.pendingEffectControlScanQueue) {
window.pendingEffectControlScanQueue = [];
}
window.pendingEffectControlScanQueue.push(_j821);
window.lastEffectControlProcessTime = millis();
if (action === 'scan-global') {
window._scanGlobalPlaybackCount = (window._scanGlobalPlaybackCount || 0) + 1;
} else if (action === 'scan-current') {
window._scanCurrentPlaybackCount = (window._scanCurrentPlaybackCount || 0) + 1;
}
_j1504 = window._scanGlobalPlaybackCount || 0;
_j1505 = window._scanCurrentPlaybackCount || 0;
} else {
if (typeof window !== 'undefined') {
window.bugsSize = _j1421;
}
const _j824 = seed;
if (scanSeed) {
randomSeed(scanSeed);
noiseSeed(scanSeed);
}
if (typeof _j18 === 'function') {
if (action === 'scan-global') {
_j18(null, null, _j1503);
} else if (action === 'scan-current') {
const scanBounds = event.scanBounds || null;
_j18(null, scanBounds, _j1503);
}
}
if (_j824) {
randomSeed(_j824);
noiseSeed(_j824);
}
}
_j112('playback', '✨ Effect Control: Scan (queued)', {
Mode: _j1502,
ShapeType: _j1503 !== null ? _j1503 : 'Unknown',
BugsSize: _j1421,
Action: action,
Status: (typeof window !== 'undefined' && window.pendingEffectControlScanQueue) ? `Queued (${window.pendingEffectControlScanQueue.length} in queue)` : 'Immediate',
GlobalCount: _j1504,
CurrentCount: _j1505
});
} else if (action === 'scan-random') {
const _j1503 = event.shapeType !== undefined ? event.shapeType : null;
const _j1421 = event.bugsSize !== undefined ? event.bugsSize : 10.0;
if (typeof window !== 'undefined') {
window.bugsSize = _j1421;
const _j822 = document.getElementById('bugs-size');
const _j823 = document.getElementById('bugs-size-value');
if (_j822 && _j823) {
_j822.value = _j1421;
_j823.textContent = _j1421;
}
}
if (typeof _j19 === 'function') {
_j19(10, _j1503);
}
_j112('playback', '✨ Effect Control: Scan RANDOM', {
ShapeType: _j1503 !== null ? _j1503 : 'Unknown',
BugsSize: _j1421
});
} else if (action === 'metallic-strength') {
const _j1412 = event.value !== undefined ? event.value : 85;
if (typeof window !== 'undefined') {
window.metallicStrength = _j1412 / 100;
}
const _j1411 = document.getElementById('metallic-strength');
const _j1506 = document.getElementById('metallic-strength-value');
if (_j1411 && _j1506) {
_j1411.value = _j1412;
_j1506.textContent = _j1412;
}
_j112('playback', '✨ Effect Control: Metallic Strength', {
Value: _j1412
});
} else if (action === 'bugs-size') {
const _j1421 = event.value !== undefined ? event.value : 10;
const _j822 = document.getElementById('bugs-size');
const _j823 = document.getElementById('bugs-size-value');
if (_j822 && _j823) {
_j822.value = _j1421;
window.bugsSize = _j1421;
_j823.textContent = _j1421;
_j112('system', '🐛 Bugs Size updated during playback', {
Value: _j1421
});
}
} else if (action === 'metallic-flow') {
const _j1414 = event.value !== undefined ? event.value : 200;
if (typeof window !== 'undefined') {
window.metallicFlowSpeed = _j1414 / 100;
}
const _j1413 = document.getElementById('metallic-flow');
const _j1507 = document.getElementById('metallic-flow-value');
if (_j1413 && _j1507) {
_j1413.value = _j1414;
_j1507.textContent = _j1414;
}
_j112('playback', '✨ Effect Control: Metallic Flow', {
Value: _j1414
});
} else if (action === 'metal-tint') {
const tintType = event.tintType || 'copper';
const tintButtons = {
'gold': [0.88, 0.72, 0.52],
'silver': [0.75, 0.75, 0.75],
'copper': [0.72, 0.50, 0.35],
'rose': [0.88, 0.65, 0.70],
'black': [0.15, 0.12, 0.08],
'diamond': [0.95, 0.95, 1.0]
};
if (typeof window !== 'undefined' && typeof window.metallicTint === 'undefined') {
window.metallicTint = [0.72, 0.50, 0.35];
}
if (tintButtons[tintType]) {
if (typeof window !== 'undefined') {
window.metallicTint = [...tintButtons[tintType]];
}
const _j1474 = `metal-${tintType}`;
const btn = document.getElementById(_j1474);
if (btn) {
document.querySelectorAll('.metal-tint-btn').forEach(b => b.classList.remove('active'));
btn.classList.add('active');
}
_j112('playback', '✨ Effect Control: Metal Tint', {
Tint: tintType,
RGB: `[${tintButtons[tintType].join(', ')}]`,
Applied: true
});
} else {
_j112('playback', '⚠️ Effect Control: Metal Tint (Unknown)', {
Tint: tintType,
Status: 'Unknown tint type, skipped'
});
}
}
break;
case 'flow':
if (event.action === 'start') {
if (typeof _j608 !== 'undefined' && _j608) {
if (typeof _j51 === 'function') {
_j51();
}
_j112('playback', '🌊 Flow Effect: previous effect forced to complete');
}
window.pendingFlowEvent = {
blendType: event.blendType,
flowSeed: event.flowSeed,
strokeBounds: event.strokeBounds,
strength: event.strength,
totalFrames: 0,
iterations: 0
};
window.flowEffectStrokeBounds = event.strokeBounds;
if (event.strength !== undefined && typeof _j621 !== 'undefined') {
_j621.blendVol = event.strength;
}
if (typeof _j622 !== 'undefined') {
_j622 = event.lastStrokeOnly || false;
}
if (typeof _j50 === 'function') {
_j50(event.blendType, event.flowSeed, true);
}
_j112('playback', '🌊 Flow Effect: Start (preview)', {
BlendType: event.blendType,
Seed: event.flowSeed,
Bounds: event.strokeBounds ? `[${event.strokeBounds.minX.toFixed(2)}, ${event.strokeBounds.minY.toFixed(2)}, ${event.strokeBounds.maxX.toFixed(2)}, ${event.strokeBounds.maxY.toFixed(2)}]` : 'None'
});
} else if (event.action === 'end') {
const _j1508 = window.pendingFlowEvent;
if (_j1508) {
if (typeof _j617 !== 'undefined') {
_j617 = event.totalFrames || (event.iterations * 3) || 30;
_j618 = event.iterations || 10;
}
_j112('playback', '🌊 Flow Effect: End (target set, wait for preview)', {
BlendType: _j1508.blendType,
TargetFrames: event.totalFrames,
TargetIterations: event.iterations
});
}
window.pendingFlowEvent = null;
}
break;
case 'mask':
if (event.action === 'rect') {
drawMaskRect(event.x1, event.y1, event.x2, event.y2);
_j112('playback', '🎭 Mask rect applied', {
Region: `(${event.x1.toFixed(0)},${event.y1.toFixed(0)})→(${event.x2.toFixed(0)},${event.y2.toFixed(0)})`
});
} else if (event.action === 'polygon') {
drawMaskPolygon(event.points);
_j112('playback', '🎭 Mask polygon applied', {
Points: event.points.length
});
} else if (event.action === 'clear') {
clearMask();
_j112('playback', '🎭 Mask cleared');
}
break;
}
}
function updatePlayback() {
if (!_j646) return;
const _j1509 = 200;
if (typeof window !== 'undefined') {
const _j1510 = window.pendingEffectControlScanQueue && window.pendingEffectControlScanQueue.length > 0;
if (window.lastEffectControlProcessTime) {
const _j1511 = millis() - window.lastEffectControlProcessTime;
if (_j1511 < _j1509) {
return;
} else {
window.lastEffectControlProcessTime = null;
}
}
if (_j1510 && !window.lastEffectControlProcessTime) {}
}
if (isWaitingToLoop) {
const _j1512 = millis() - _j655;
const _j1513 = Math.floor(_j1512 / 1000);
if (!window._lastLoggedWaitSecond || window._lastLoggedWaitSecond !== _j1513) {}
if (_j1512 >= loopWaitDuration) {
if (window.DEBUG_MODE) console.log('✅ Countdown finished, preparing replay');
window._lastLoggedWaitSecond = null;
if (loopToggle === 1) {
_j112('playback', 'Loop playback', {
Status: 'Restarting'
});
if (_j661 && _j660 !== null) {
const _j429 = (typeof easycamInitialCenter !== 'undefined' && easycamInitialCenter) ?
easycamInitialCenter :
[0, 0, 0];
const _j432 = (typeof easycamInitialDistance !== 'undefined' && easycamInitialDistance > 0) ?
easycamInitialDistance :
Math.max(width, height) * 1.0;
_j660.setCenter(_j429, 0);
_j660.setDistance(_j432, 0);
_j673 = false;
_j112('system', '🎥 Camera reset for loop', {
Center: `[${_j429[0].toFixed(2)}, ${_j429[1].toFixed(2)}, ${_j429[2].toFixed(2)}]`,
Distance: _j432.toFixed(2)
});
}
_j175();
if (typeof _j1060 !== 'undefined') {
_j1060 = [];
}
if (typeof _j1061 !== 'undefined') {
_j1061 = 0;
}
if (recordingData.randomSeed) {
randomSeed(recordingData.randomSeed);
noiseSeed(recordingData.randomSeed);
if (typeof boidsSeed !== 'undefined') {
boidsSeed = floor(crandom.random(1, 10000));
}
}
_j647 = millis();
if (window._fxVirtualTime !== undefined) {
window._fxVirtualTime = 0;
}
_j648 = 0;
_j654 = false;
_j650 = hw;
_j651 = hh;
_j652 = hw;
_j653 = hh;
isWaitingToLoop = false;
_j588 = 0;
_j526 = 0;
_j656 = 0;
_j657 = false;
if (typeof pathPoints !== 'undefined') {
pathPoints = [];
}
if (typeof _j591 !== 'undefined') {
_j591 = null;
}
if (typeof _j592 !== 'undefined') {
_j592 = false;
}
if (typeof _j683 !== 'undefined') {
_j683 = {
0: 0,
40: 0,
80: 0,
120: 0
};
}
if (typeof _j684 !== 'undefined') {
_j684 = {
0: 0,
40: 0,
80: 0,
120: 0
};
}
if (typeof totalStrokeCount !== 'undefined') {
totalStrokeCount = 0;
}
if (window._initialConsoleFromURL === true && typeof window.screenText !== 'undefined') {
window.screenText = true;
const screenTextToggle = typeof document !== 'undefined' && document.getElementById ? document.getElementById('screen-text-toggle') : null;
if (screenTextToggle) {
screenTextToggle.checked = true;
}
}
window.showStrokeDivider = true;
_j112('playback', '🔁 Loop restart', {
Status: 'New round playback'
});
} else {
_j112('playback', '⏹️ Playback ended', {
Status: 'Single playback complete, no more loops'
});
_j195();
}
}
return;
}
if (_j648 >= recordingData.events.length && !isWaitingToLoop) {
if (_j654) {
_j654 = false;
if (!_j565) {
_j565 = true;
_j586 = 0;
_j583 = true;
}
}
if (_j565) {
if (_j586 < maxUpdates) {
return;
}
}
if (_j564) {
return;
}
console.log('🔍 Playback end check:', {
loopToggle: loopToggle,
loopToggleType: typeof loopToggle,
loopWaitDuration: loopWaitDuration,
loopWaitDurationType: typeof loopWaitDuration,
isWaitingToLoop: isWaitingToLoop
});
if (window._fxDebug) {
window._fxDebug.playbackEndFrame = window._fxDebug.totalFrames;
window._fxDebug.playbackEndVirtualTime = window._fxVirtualTime || 0;
window._fxDebug.playbackEndRealTime = performance.now() - window._fxDebug.startTime;
window._fxDebug.eventsProcessed = _j648;
window._fxDebug.totalEvents = recordingData ? recordingData.events.length : 0;
}
if (loopToggle === 1) {
if (typeof window.screenText !== 'undefined') {
window.screenText = false;
}
const screenTextToggle = typeof document !== 'undefined' && document.getElementById ? document.getElementById('screen-text-toggle') : null;
if (screenTextToggle) {
screenTextToggle.checked = false;
}
window.showStrokeDivider = false;
if (typeof $fx !== 'undefined' && typeof $fx.preview === 'function' && !window._fxPreviewTriggered) {
window._fxPreviewTriggered = true;
function _j197() {
console.log('[fxhash] Forcing final composite + capture...');
_j583 = true;
setTimeout(function() {
window._fxCapturePhase = 1;
console.log('[fxhash] _fxCapturePhase=1 set, waiting for next draw frame | context:', window._fxContext || 'unknown');
}, 500);
}
if (_j661 && _j660 !== null) {
_j673 = true;
_j674 = millis();
_j671 = [_j660.getCenter()[0], _j660.getCenter()[1], _j660.getCenter()[2]];
_j675 = _j660.getDistance();
_j672 = (typeof easycamInitialCenter !== 'undefined' && easycamInitialCenter) ? easycamInitialCenter : [0, 0, 0];
_j676 = (typeof easycamInitialDistance !== 'undefined' && easycamInitialDistance > 0) ? easycamInitialDistance : Math.max(width, height) * 1.0;
var _j1514 = _j677 + 500;
console.log('[fxhash] Waiting ' + _j1514 + 'ms for camera reset before capture...');
setTimeout(_j197, _j1514);
} else {
_j197();
}
}
_j112('playback', 'Playback complete', {
Status: 'Waiting 30 seconds before loop'
});
if (window.DEBUG_MODE) console.log('✅ Starting countdown:', {
loopWaitDuration: loopWaitDuration,
startTime: millis()
});
isWaitingToLoop = true;
_j655 = millis();
} else {
_j112('playback', 'Playback complete', {
Status: 'Single playback complete, stopping immediately'
});
if (window.DEBUG_MODE) console.log('❌ loopToggle is not 1, stopping playback');
_j195();
}
return;
}
var _j791;
if (window._fxVirtualTime !== undefined) {
window._fxVirtualTime += 16.67;
_j791 = window._fxVirtualTime * _j649;
} else {
_j791 = (millis() - _j647) * _j649;
}
let _j1515 = 0;
const _j1516 = 100;
let _j1517 = 0;
const _j1518 = 1;
if (typeof window.playbackMultiEventFrames === 'undefined') {
window.playbackMultiEventFrames = 0;
}
let _j1519 = false;
while (_j648 < recordingData.events.length && _j1515 < _j1516) {
if (typeof _j608 !== 'undefined' && _j608 &&
typeof _j617 !== 'undefined' && _j617 > 0) {
break;
}
const event = recordingData.events[_j648];
const eventTime = event.t !== undefined ? event.t : event.time;
const _j877 = event.m || event.type;
const _j1520 = _j877 === 'mp' || _j877 === 'mousePressed';
const _j1521 = _j877 === 'mr' || _j877 === 'mouseReleased';
const _j1522 = _j877 === 'ec' || _j877 === 'effectControl';
const _j1523 = _j877 === 'flow';
const _j1524 = _j877 === 'mask';
const _j792 = eventTime - _j791;
if (!_j1522 && !_j1523 && !_j1524 && eventTime > _j791 && _j648 + 1 < recordingData.events.length) {
const _j787 = recordingData.events[_j648 + 1];
const _j788 = _j787.m || _j787.type;
const _j789 = _j788 === 'mp' || _j788 === 'mousePressed';
if (_j789) {
if (_j1521) {
if (_j1519) {
break;
}
_j196(event);
_j648++;
_j1515++;
continue;
} else {
_j648++;
continue;
}
}
}
if (eventTime <= _j791) {
const _j1525 = _j877 === 'md' || _j877 === 'mouseDragged';
if (_j1525 && _j1517 >= _j1518) {
break;
}
if (_j1521 && _j1519) {
if (typeof window.playbackDelayedReleaseCount === 'undefined') {
window.playbackDelayedReleaseCount = 0;
}
window.playbackDelayedReleaseCount++;
break;
}
if (_j1522 || _j1524 || !_j565 || (_j565 && _j654)) {
if (_j1522) {
const action = event.action;
if (action === 'scan-global' || action === 'scan-current') {
if (typeof window !== 'undefined') {
window.lastEffectControlProcessTime = millis();
}
}
}
_j196(event);
_j648++;
_j1515++;
if (_j1525) {
_j1517++;
_j1519 = true;
}
} else {
break;
}
} else {
const _j1525 = _j877 === 'md' || _j877 === 'mouseDragged';
if (_j1525 && _j1517 >= _j1518) {
break;
}
if (_j1521 && _j1519) {
break;
}
if (_j1522 || _j1523 || _j1524 || (_j1520 && !_j565) || _j792 < 100) {
if (_j1522) {
const action = event.action;
if (action === 'scan-global' || action === 'scan-current') {
if (typeof window !== 'undefined') {
window.lastEffectControlProcessTime = millis();
}
}
}
_j196(event);
_j648++;
_j1515++;
if (_j1525) {
_j1517++;
_j1519 = true;
}
} else {
break;
}
}
if (_j1517 > 1) {
window.playbackMultiEventFrames++;
}
}
}
function _j198() {
if (typeof loopToggle !== 'undefined' && loopToggle === 1) {
return;
}
const _j1526 = (typeof window !== 'undefined' && window.skipContinueRecordingDialog) ||
sessionStorage.getItem('pendingSkipContinueDialog') === '1';
if (_j1526) {
if (typeof window !== 'undefined') window.skipContinueRecordingDialog = false;
sessionStorage.removeItem('pendingSkipContinueDialog');
if (typeof window !== 'undefined') {
window.loadedRecordingData = null;
window.loadedRecordingFileName = null;
}
sessionStorage.removeItem('pendingLoadedRecordingData');
sessionStorage.removeItem('pendingLoadedRecordingFileName');
return;
}
const loadedData = (typeof window !== 'undefined' && window.loadedRecordingData) ?
window.loadedRecordingData :
(sessionStorage.getItem('pendingLoadedRecordingData') ?
JSON.parse(sessionStorage.getItem('pendingLoadedRecordingData')) :
null);
const _j1527 = (typeof window !== 'undefined' && window.loadedRecordingFileName) ?
window.loadedRecordingFileName :
(sessionStorage.getItem('pendingLoadedRecordingFileName') || 'Unknown');
if (!loadedData || !loadedData.events || loadedData.events.length === 0) {
return;
}
setTimeout(() => {
const _j1528 = confirm(
`Playback complete.\n\n` +
`Events played: ${loadedData.events.length}\n` +
`File: ${_j1527}\n\n` +
`Continue recording and append new strokes?\n\n` +
`OK — continue recording\n` +
`Cancel — stop`
);
if (_j1528) {
_j199(loadedData, _j1527);
if (typeof window !== 'undefined') {
window.loadedRecordingData = null;
window.loadedRecordingFileName = null;
}
sessionStorage.removeItem('pendingLoadedRecordingData');
sessionStorage.removeItem('pendingLoadedRecordingFileName');
} else {
if (typeof window !== 'undefined') {
window.loadedRecordingData = null;
window.loadedRecordingFileName = null;
}
sessionStorage.removeItem('pendingLoadedRecordingData');
sessionStorage.removeItem('pendingLoadedRecordingFileName');
}
}, 500);
}
function _j199(loadedData, originalFileName = '') {
if (!loadedData || !loadedData.events || loadedData.events.length === 0) {
_j112('system', '⚠️ No events in loaded recording, starting fresh recording', {
Status: 'Warning'
});
_j191();
return;
}
const _j1529 = loadedData.events[loadedData.events.length - 1];
const _j1459 = _j1529.t !== undefined ? _j1529.t : (_j1529.time !== undefined ? _j1529.time : 0);
_j638 = true;
_j639 = millis();
_j641 = 0;
_j643 = 0;
_j644 = true;
_j526 = 0;
recordingData = {
...loadedData,
engineVersion: loadedData.engineVersion || (
(typeof window !== 'undefined' && typeof window.__INKFIELD_ENGINE_VERSION__ === 'string')
? window.__INKFIELD_ENGINE_VERSION__
: 'dev'
),
events: [...loadedData.events],
strokes: loadedData.strokes ? [...loadedData.strokes] : [],
timeOffset: _j1459,
canvasSize: {
width: width,
height: height
},
canvasBackgroundColor: typeof canvasBackgroundColor !== 'undefined' ? [canvasBackgroundColor[0], canvasBackgroundColor[1], canvasBackgroundColor[2]] : [255, 255, 255],
originalFileName: originalFileName,
continuedAt: new Date().toISOString()
};
const _j1453 = seed;
randomSeed(_j1453);
noiseSeed(_j1453);
_j182('🔄 Continue Recording from Loaded File');
_j112('recording', '📂 Loaded recording data', {
OriginalFile: originalFileName || 'Unknown',
ExistingEvents: `${loadedData.events.length} events`,
TimeOffset: `${_j1459}ms`,
Status: 'Ready to continue recording'
});
if (typeof _j120 === 'function') {
_j120();
}
}
function _j200(_j1575, _j1576) {
if (!_j1575 || !_j1576) {
_j112('system', '⚠️ No canvas size info in recording', {
Status: 'Warning'
});
return false;
}
if (width === _j1575 && height === _j1576) {
_j112('system', '✅ Canvas size matches recording', {
Width: `${_j1575}px`,
Height: `${_j1576}px`
});
return false;
}
if (window.APP_MODE === 'collector') {
_j112('system', '⚠️ Canvas size mismatch in collector mode — continuing without reload', {
Current: `${width}x${height}`,
Target: `${_j1575}x${_j1576}`
});
return false;
}
_j112('system', '🔄 Canvas size mismatch detected', {
Current: `${width}x${height}`,
Target: `${_j1575}x${_j1576}`,
Action: 'Auto-reloading page to restore canvas size'
});
sessionStorage.setItem('pendingCanvasWidth', _j1575.toString());
sessionStorage.setItem('pendingCanvasHeight', _j1576.toString());
sessionStorage.setItem('pendingRecordingData', JSON.stringify(recordingData));
sessionStorage.setItem('shouldAutoPlay', 'true');
_j112('system', '🔄 Reloading page to restore canvas size...', {
TargetSize: `${_j1575}x${_j1576}`
});
window.location.reload();
return true;
}
let _j1530 = null;
function startVideoFrameCapture() {
if (_j638 || _j646) return;
if (recordingData.events.length === 0) {
_j112('system', '⚠️ No recording data for video capture', {
Status: 'Record or load a JSON first'
});
return;
}
const _j1057 = window._videoCaptureConfig || {};
_j1530 = {
frames: [],
skip: Math.max(1, Math.round(_j1057.frameSkip || 1)),
quality: _j1057.quality !== undefined ? _j1057.quality : 0.92,
maxFrames: _j1057.maxFrames || 10800,
frameCounter: 0,
maxFramesWarned: false,
capCanvas: null,
capCtx: null
};
window._videoFrameCaptureActive = true;
window.addEventListener('inkfield:playbackEnded', _j202, { once: true });
startPlayback();
loopToggle = 0;
const _j1531 = document.getElementById('loop-toggle');
if (_j1531) _j1531.checked = false;
window._fxVirtualTime = 0;
const btn = document.getElementById('record-video-btn');
if (btn) {
btn.classList.add('active');
btn.textContent = 'Capturing…';
}
_j182('🎞️ Start Video Frame Capture');
_j112('recording', '🎞️ Frame capture started', {
FPS: `${Math.round(60 / _j1530.skip)}`,
Quality: _j1530.quality,
MaxFrames: _j1530.maxFrames
});
}
function _j201() {
const st = _j1530;
if (!st || !_j646) return;
st.frameCounter++;
if ((st.frameCounter - 1) % st.skip !== 0) return;
if (st.frames.length >= st.maxFrames) {
if (!st.maxFramesWarned) {
st.maxFramesWarned = true;
console.warn(`[Record Video] maxFrames (${st.maxFrames}) reached — later frames are not captured. Raise window._videoCaptureConfig.maxFrames if needed.`);
}
return;
}
const src = document.getElementById('defaultCanvas0');
if (!src) return;
if (!st.capCanvas) {
st.capCanvas = document.createElement('canvas');
st.capCanvas.width = src.width;
st.capCanvas.height = src.height;
st.capCtx = st.capCanvas.getContext('2d');
}
st.capCtx.drawImage(src, 0, 0);
st.frames.push(new Promise((resolve) => st.capCanvas.toBlob(resolve, 'image/jpeg', st.quality)));
if (st.frames.length % 60 === 0) {
const btn = document.getElementById('record-video-btn');
if (btn) btn.textContent = `Capturing ${st.frames.length}f`;
}
}
async function _j202() {
const st = _j1530;
if (!st) return;
window._videoFrameCaptureActive = false;
if (!window._fxContext) window._fxVirtualTime = undefined;
const btn = document.getElementById('record-video-btn');
if (btn) btn.textContent = 'Zipping…';
try {
const _j1532 = [];
for (const p of st.frames) {
const b = await p;
if (b) _j1532.push(b);
}
if (_j1532.length === 0) {
_j112('system', '⚠️ No frames captured', { Status: 'Nothing to save' });
return;
}
const _j1533 = Math.round(60 / st.skip);
const _j1534 = [
'InkField frame sequence',
`frames: ${_j1532.length}`,
`fps: ${_j1533} (frameSkip=${st.skip})`,
`size: ${st.capCanvas ? st.capCanvas.width + 'x' + st.capCanvas.height : 'unknown'}`,
`engineVersion: ${(typeof window.__INKFIELD_ENGINE_VERSION__ === 'string') ? window.__INKFIELD_ENGINE_VERSION__ : 'dev'}`,
'',
'Assemble into a video with ffmpeg:',
`ffmpeg -framerate ${_j1533} -i frame_%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 output.mp4`,
''
].join('\n');
const files = _j1532.map((b, i) => ({
name: `frame_${String(i + 1).padStart(5, '0')}.jpg`,
blob: b
}));
files.push({ name: 'README.txt', blob: new Blob([_j1534], { type: 'text/plain' }) });
const _j1535 = await _j204(files);
const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
const filename = `inkfield-frames-${timestamp}-${_j1532.length}f.zip`;
const _j1200 = URL.createObjectURL(_j1535);
const a = document.createElement('a');
a.href = _j1200;
a.download = filename;
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
setTimeout(() => URL.revokeObjectURL(_j1200), 10000);
_j182('🎞️ Video Frame Capture Complete');
_j112('recording', '🎞️ Frame sequence saved', {
File: filename,
Frames: _j1532.length,
Size: `${(_j1535.size / 1048576).toFixed(1)} MB`
});
} catch (e) {
console.error('[Record Video] zip failed:', e);
_j112('system', '❌ Frame capture zip failed', { Error: e.message });
} finally {
_j1530 = null;
if (btn) {
btn.classList.remove('active');
btn.textContent = 'Record Video';
}
}
}
let _j1536 = null;
function _j203(_j1577) {
if (!_j1536) {
_j1536 = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
let c = i;
for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
_j1536[i] = c;
}
}
let crc = 0xFFFFFFFF;
for (let i = 0; i < _j1577.length; i++) {
crc = _j1536[(crc ^ _j1577[i]) & 0xFF] ^ (crc >>> 8);
}
return (crc ^ 0xFFFFFFFF) >>> 0;
}
async function _j204(files) {
const _j1537 = new TextEncoder();
const now = new Date();
const _j1538 = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
const _j1539 = ((((now.getFullYear() - 1980) & 0x7F) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
const _j745 = [];
const _j1540 = [];
let offset = 0;
for (const f of files) {
const nameBytes = _j1537.encode(f.name);
const data = new Uint8Array(await f.blob.arrayBuffer());
const crc = _j203(data);
const size = data.length;
const lh = new DataView(new ArrayBuffer(30));
lh.setUint32(0, 0x04034B50, true);
lh.setUint16(4, 20, true);
lh.setUint16(6, 0, true);
lh.setUint16(8, 0, true);
lh.setUint16(10, _j1538, true);
lh.setUint16(12, _j1539, true);
lh.setUint32(14, crc, true);
lh.setUint32(18, size, true);
lh.setUint32(22, size, true);
lh.setUint16(26, nameBytes.length, true);
lh.setUint16(28, 0, true);
_j745.push(lh.buffer, nameBytes, f.blob);
_j1540.push({ nameBytes, crc, size, offset });
offset += 30 + nameBytes.length + size;
}
const _j1541 = offset;
let _j1542 = 0;
for (const e of _j1540) {
const cd = new DataView(new ArrayBuffer(46));
cd.setUint32(0, 0x02014B50, true);
cd.setUint16(4, 20, true);
cd.setUint16(6, 20, true);
cd.setUint16(8, 0, true);
cd.setUint16(10, 0, true);
cd.setUint16(12, _j1538, true);
cd.setUint16(14, _j1539, true);
cd.setUint32(16, e.crc, true);
cd.setUint32(20, e.size, true);
cd.setUint32(24, e.size, true);
cd.setUint16(28, e.nameBytes.length, true);
cd.setUint16(30, 0, true);
cd.setUint16(32, 0, true);
cd.setUint16(34, 0, true);
cd.setUint16(36, 0, true);
cd.setUint32(38, 0, true);
cd.setUint32(42, e.offset, true);
_j745.push(cd.buffer, e.nameBytes);
_j1542 += 46 + e.nameBytes.length;
}
const _j1543 = new DataView(new ArrayBuffer(22));
_j1543.setUint32(0, 0x06054B50, true);
_j1543.setUint16(4, 0, true);
_j1543.setUint16(6, 0, true);
_j1543.setUint16(8, _j1540.length, true);
_j1543.setUint16(10, _j1540.length, true);
_j1543.setUint32(12, _j1542, true);
_j1543.setUint32(16, _j1541, true);
_j1543.setUint16(20, 0, true);
_j745.push(_j1543.buffer);
return new Blob(_j745, { type: 'application/zip' });
}
window.startVideoFrameCapture = startVideoFrameCapture;