/* SECTION: data
 * 车型、地图、赛道生成、景物布局。
 * 全部逻辑自 v1 基线原样移植：宽路面、无障碍物、路外不减速。
 */
'use strict';

var TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function angDiff(a, b) { var d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function fmtTime(ms, dec) {
  if (!isFinite(ms) || ms < 0) ms = 0;
  var m = Math.floor(ms / 60000), s = Math.floor(ms % 60000 / 1000);
  var base = m + ':' + (s < 10 ? '0' + s : '' + s);
  return dec ? base + '.' + Math.floor(ms % 1000 / 100) : base;
}
function roundRect(c, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

/* SECTION: cars */
var CARS = [
  { id: 'gt', name: '疾风 GT', tag: '超级跑车', desc: '低趴楔形车身，双出排气与大型尾翼，极速最高。',
    body: '#e63946', body2: '#8c1420', accent: '#ffd166', glass: '#101a2b', rim: '#f2f4f8',
    shape: 'wedge', spoiler: 2, stripes: 2, lights: 4,
    stats: { top: 9.4, accel: 8.2, grip: 7.4, nitro: 8.0, drift: 7.6 } },
  { id: 'muscle', name: '雷霆 V8', tag: '美式肌肉', desc: '宽体方头造型，双白条纹与镀铬轮毂，扭矩暴力。',
    body: '#1d3557', body2: '#0b1729', accent: '#f1faee', glass: '#16233a', rim: '#c9d3e0',
    shape: 'box', spoiler: 1, stripes: 3, lights: 2,
    stats: { top: 8.6, accel: 9.2, grip: 6.6, nitro: 7.4, drift: 8.8 } },
  { id: 'rally', name: '荒野拉力', tag: '拉力赛车', desc: '短轴两厢加顶灯组与泥地胎，弯道抓地最稳。',
    body: '#f4a261', body2: '#b45f16', accent: '#2a9d8f', glass: '#132030', rim: '#2b2b2b',
    shape: 'hatch', spoiler: 2, stripes: 1, lights: 4, roof: true,
    stats: { top: 7.8, accel: 8.6, grip: 9.4, nitro: 7.8, drift: 8.2 } },
  { id: 'buggy', name: '沙暴越野', tag: '越野皮卡', desc: '外露防滚架与巨齿轮胎，宽体车身过弯稳健。',
    body: '#2a9d8f', body2: '#14544c', accent: '#e9c46a', glass: '#0f1c22', rim: '#3a3a3a',
    shape: 'buggy', spoiler: 0, stripes: 0, lights: 3, cage: true,
    stats: { top: 7.4, accel: 7.8, grip: 8.8, nitro: 8.6, drift: 7.0 } },
  { id: 'formula', name: '银翼方程式', tag: '开轮方程', desc: '开轮单座加前后翼，加速与氮气效率顶尖。',
    body: '#c8d6e5', body2: '#6b7c93', accent: '#ff3b6b', glass: '#0c1220', rim: '#1a1a1a',
    shape: 'open', spoiler: 2, stripes: 1, lights: 0,
    stats: { top: 9.8, accel: 9.6, grip: 8.6, nitro: 9.4, drift: 6.4 } },
  { id: 'neon', name: '霓虹概念', tag: '电动概念', desc: '胶囊车身与全域光带，漂移充能最快，手感轻盈。',
    body: '#7b2ff7', body2: '#3a1078', accent: '#22e6ff', glass: '#0a0f24', rim: '#e6f7ff',
    shape: 'capsule', spoiler: 1, stripes: 0, lights: 2, neon: true,
    stats: { top: 8.8, accel: 8.8, grip: 8.0, nitro: 9.8, drift: 9.6 } }
];

function carPhys(c) {
  return {
    maxSpeed: 400 + c.stats.top * 34,
    accel: 250 + c.stats.accel * 46,
    brake: 700 + c.stats.grip * 40,
    grip: 4.6 + c.stats.grip * 0.62,
    steer: 1.55 + c.stats.grip * 0.075,
    nitroMul: 1.34 + c.stats.nitro * 0.022,
    nitroAcc: 1.35 + c.stats.nitro * 0.07,
    driftGain: 0.7 + c.stats.drift * 0.14
  };
}

/* SECTION: maps */
var MAPS = [
  {
    id: 'plain', name: '翠风平原', tag: '第 1 关 · 入门', seed: 20261101, laps: 2,
    desc: '缓弯长直道，风车与麦田相伴，适合熟悉漂移节奏。',
    theme: { bg: '#4e8b3a', bg2: '#5f9e46', patch: ['#69ab4c', '#437c31', '#7cbb59'],
      road: '#3c4048', road2: '#33373e', edge: '#e9eef5', dash: '#f7d774', dirt: '#a8894f' },
    ctrl: [[0,0],[900,-160],[1750,-60],[2350,420],[2500,1150],[2100,1750],[1350,1950],
           [650,1780],[120,1980],[-560,1820],[-1050,1250],[-1150,520],[-780,-40],[-350,140]],
    width: 250, limit: 210,
    decor: { trees: ['round','round','pine'], rocks: 0.3, fields: 16, water: 2, buildings: ['windmill','barn','silo'], landmarks: 5,
      curb: 'post', fill: 300, fieldStyle: 'crop', waterColor: '#3f7fbf' }
  },
  {
    id: 'desert', name: '赤金沙海', tag: '第 2 关 · 进阶', seed: 77120345, laps: 2,
    desc: '沙丘与巨岩夹道，发夹弯连发，宽阔路面任你切弯。',
    theme: { bg: '#d9a441', bg2: '#e6b95c', patch: ['#e8c477', '#c78f33', '#f0d49a'],
      road: '#4a4038', road2: '#3e352e', edge: '#f6e7c8', dash: '#ffd98a', dirt: '#c99a4a' },
    ctrl: [[0,0],[1000,-220],[1900,-380],[2700,-40],[3050,700],[2600,1150],[3050,1700],
           [2750,2400],[1900,2600],[1150,2300],[600,2650],[-250,2500],[-900,1950],
           [-1250,1150],[-900,420],[-1350,-150],[-700,-500],[-200,-260]],
    width: 236, limit: 250,
    decor: { trees: ['cactus','palmDry'], rocks: 1.6, fields: 8, water: 1, buildings: ['pyramid','tent','arch'], landmarks: 6,
      curb: 'rocksmall', fill: 200, fieldStyle: 'dune', waterColor: '#3f8f9e' }
  },
  {
    id: 'rain', name: '幽碧雨林', tag: '第 3 关 · 挑战', seed: 51508822, laps: 2,
    desc: '湿滑林道穿梭藤蔓与瀑布，连续 S 弯考验回正与惯性控制。',
    theme: { bg: '#1f5136', bg2: '#2a6644', patch: ['#317a4f', '#17422c', '#3f8f5c'],
      road: '#38423c', road2: '#2e3731', edge: '#cfe8d4', dash: '#a8e6a1', dirt: '#6b5a3a' },
    ctrl: [[0,0],[760,-300],[1500,-120],[1900,-620],[2650,-520],[3000,120],[2600,620],
           [3050,1250],[2500,1800],[2900,2500],[2100,2900],[1350,2500],[800,2950],
           [50,2700],[-500,2950],[-1150,2400],[-800,1750],[-1400,1200],[-1000,520],
           [-1450,-100],[-750,-520],[-250,-200]],
    width: 224, limit: 300,
    decor: { trees: ['jungle','jungle','fern','pine'], rocks: 0.8, fields: 6, water: 5, buildings: ['temple','hut','bridge'], landmarks: 6,
      curb: 'post', fill: 420, fieldStyle: 'swamp', waterColor: '#2b6f6a' }
  },
  {
    id: 'beach', name: '碧波沙滩', tag: '第 4 关 · 大师', seed: 90330714, laps: 3,
    desc: '一侧碧海一侧椰林，超长高速弧线，三圈定胜负。',
    theme: { bg: '#e8d5a3', bg2: '#f2e3bb', patch: ['#f6ecd2', '#dcc794', '#cfe9f2'],
      road: '#4c4a52', road2: '#403e46', edge: '#ffffff', dash: '#7fd8ff', dirt: '#e0cb9a' },
    ctrl: [[0,0],[1200,-260],[2300,-120],[3200,-460],[4000,120],[4200,900],[3600,1400],
           [4100,2100],[3400,2700],[2400,2500],[1600,2900],[700,2650],[-100,2950],
           [-1000,2600],[-1700,1900],[-1500,1050],[-2000,350],[-1300,-260],[-500,-100]],
    width: 244, limit: 330,
    decor: { trees: ['palm','palm','bush'], rocks: 0.5, fields: 4, water: 7, buildings: ['lighthouse','pier','umbrella'], landmarks: 7,
      curb: 'buoy', fill: 200, fieldStyle: 'sand', waterColor: '#2fa8d8', waterEdge: 'rgba(255,255,255,.6)' }
  },
  {
    id: 'snow', name: '霜雪冰峰', tag: '第 5 关 · 巅峰', seed: 20261201, laps: 2,
    desc: '雪峰冰湖之间超长环线，雪松、冰晶与木屋点缀，两圈征服冰峰。',
    theme: { bg: '#dfe9f4', bg2: '#eef4fb', patch: ['#f7fbff', '#c9d9ec', '#e4eef8'],
      road: '#475061', road2: '#3d4553', edge: '#ffffff', dash: '#7fd0ff', dirt: '#f2f7fc' },
    ctrl: [[0,0],[1100,-240],[2200,-120],[3300,-420],[4300,60],[4700,800],[4100,1300],
           [4600,2000],[3900,2600],[4300,3300],[3400,3700],[2500,3400],[1700,3800],
           [800,3500],[-100,3800],[-1000,3400],[-1600,2700],[-1200,2000],[-1900,1400],
           [-1500,700],[-2100,100],[-1400,-300],[-600,-140]],
    width: 244, limit: 400,
    decor: { trees: ['snowpine','snowpine','snowround','crystal'], rocks: 0.9, fields: 12, water: 4, buildings: ['chalet','snowlodge','cablecar','snowman','icearch'], landmarks: 8,
      curb: 'snowpost', fill: 380, fieldStyle: 'snow', waterColor: '#a9cfe8', ice: true }
  }
];

/* SECTION: track */
function catmull(pts, per) {
  var n = pts.length, out = [];
  for (var i = 0; i < n; i++) {
    var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (var j = 0; j < per; j++) {
      var t = j / per, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        y: 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
      });
    }
  }
  return out;
}

function buildTrack(map) {
  map = normalizeMap(map);
  var pts = catmull(map.ctrl, 22);
  var n = pts.length, len = 0, i;
  for (i = 0; i < n; i++) {
    var a = pts[i], b = pts[(i + 1) % n];
    a.seg = Math.hypot(b.x - a.x, b.y - a.y); a.s = len; len += a.seg;
    a.ang = Math.atan2(b.y - a.y, b.x - a.x);
    a.nx = -Math.sin(a.ang); a.ny = Math.cos(a.ang);
  }
  for (i = 0; i < n; i++) {
    var pa = pts[(i - 3 + n) % n], pb = pts[(i + 3) % n];
    pts[i].curv = Math.abs(angDiff(pb.ang, pa.ang));
  }
  var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (i = 0; i < n; i++) {
    minX = Math.min(minX, pts[i].x); maxX = Math.max(maxX, pts[i].x);
    minY = Math.min(minY, pts[i].y); maxY = Math.max(maxY, pts[i].y);
  }
  var pad = map.width * 6 + 320;
  var bounds = { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
  var gates = [], GN = 12;
  for (i = 0; i < GN; i++) {
    var idx = Math.floor(i * n / GN);
    gates.push({ idx: idx, x: pts[idx].x, y: pts[idx].y, ang: pts[idx].ang, nx: pts[idx].nx, ny: pts[idx].ny });
  }
  // 小游戏环境 Path2D 支持不稳定，改用点数组 + 逐段描边
  var hw = map.width / 2;
  var edgeL = [], edgeR = [];
  for (i = 0; i < n; i++) {
    var p = pts[i];
    edgeL.push({ x: p.x + p.nx * hw, y: p.y + p.ny * hw });
    edgeR.push({ x: p.x - p.nx * hw, y: p.y - p.ny * hw });
  }
  return { pts: pts, n: n, len: len, bounds: bounds, gates: gates, edgeL: edgeL, edgeR: edgeR, hw: hw, map: map };
}

function nearestIdx(track, x, y, hint) {
  var pts = track.pts, n = track.n, best = -1, bd = Infinity, i, d;
  if (hint >= 0) {
    for (var k = -26; k <= 26; k++) {
      i = (hint + k + n * 2) % n;
      d = dist2(x, y, pts[i].x, pts[i].y);
      if (d < bd) { bd = d; best = i; }
    }
    if (bd < 360 * 360) return { i: best, d: Math.sqrt(bd) };
  }
  bd = Infinity;
  for (i = 0; i < n; i += 2) {
    d = dist2(x, y, pts[i].x, pts[i].y);
    if (d < bd) { bd = d; best = i; }
  }
  return { i: best, d: Math.sqrt(bd) };
}

/* SECTION: scenery */
// 补齐地图配置缺省值：新增地图即使漏写 decor 字段也不会崩溃，
// 而是退化为通用样式。所有硬编码的 map.id 判断已改为读这些字段。
function normalizeMap(map) {
  var m = map;
  m.decor = m.decor || {};
  var d = m.decor;
  if (!Array.isArray(d.trees) || !d.trees.length) d.trees = ['round'];
  if (!Array.isArray(d.buildings) || !d.buildings.length) d.buildings = ['windmill'];
  if (typeof d.rocks !== 'number') d.rocks = 0.5;
  if (typeof d.fields !== 'number') d.fields = 6;
  if (typeof d.water !== 'number') d.water = 2;
  if (typeof d.landmarks !== 'number') d.landmarks = 4;
  if (typeof d.curb !== 'string') d.curb = 'post';
  if (typeof d.fill !== 'number') d.fill = 240;
  if (typeof d.fieldStyle !== 'string') d.fieldStyle = 'crop';
  if (typeof d.waterColor !== 'string') d.waterColor = '#3f7fbf';
  if (typeof d.waterEdge !== 'string') d.waterEdge = 'rgba(220,240,255,.35)';
  d.ice = !!d.ice;
  var t = m.theme || (m.theme = {});
  // 冰面/雪地标记同时挂在主题上，绘制层通过 theme 也能读到
  t.ice = d.ice;
  if (!Array.isArray(t.patch) || t.patch.length < 3) t.patch = ['#7cbb59', '#437c31', '#69ab4c'];
  if (typeof t.bg !== 'string') t.bg = '#4e8b3a';
  if (typeof t.road !== 'string') t.road = '#3c4048';
  if (typeof t.road2 !== 'string') t.road2 = '#33373e';
  if (typeof t.edge !== 'string') t.edge = '#e9eef5';
  if (typeof t.dash !== 'string') t.dash = '#f7d774';
  if (typeof t.dirt !== 'string') t.dirt = '#a8894f';
  if (typeof m.width !== 'number') m.width = 230;
  if (typeof m.laps !== 'number' || m.laps < 1) m.laps = 2;
  if (typeof m.limit !== 'number') m.limit = 240;
  if (typeof m.seed !== 'number') m.seed = 12345;
  if (!m.ctrl || m.ctrl.length < 3) m.ctrl = [[0,0],[800,-100],[1200,500],[600,900],[-200,600]];
  return m;
}

function buildScenery(track, map) {
  map = normalizeMap(map);
  var rnd = mulberry32(map.seed);
  var items = [], patches = [], fields = [], waters = [], landmarks = [];
  var pts = track.pts, n = track.n, hw = track.hw, B = track.bounds;
  function awayFromRoad(x, y, min) { return nearestIdx(track, x, y, -1).d > min; }
  var i, x, y, ok, tries;

  for (i = 0; i < 190; i++) {
    x = lerp(B.minX, B.maxX, rnd()); y = lerp(B.minY, B.maxY, rnd());
    patches.push({ x: x, y: y, r: 130 + rnd() * 420, c: map.theme.patch[(rnd() * 3) | 0], a: 0.25 + rnd() * 0.35 });
  }
  for (i = 0; i < map.decor.fields; i++) {
    ok = false; tries = 0;
    while (!ok && tries++ < 60) {
      x = lerp(B.minX + 200, B.maxX - 200, rnd()); y = lerp(B.minY + 200, B.maxY - 200, rnd());
      ok = awayFromRoad(x, y, hw + 260);
    }
    if (ok) fields.push({ x: x, y: y, w: 380 + rnd() * 620, h: 260 + rnd() * 420, rot: rnd() * TAU, v: rnd() });
  }
  for (i = 0; i < map.decor.water; i++) {
    ok = false; tries = 0;
    while (!ok && tries++ < 70) {
      x = lerp(B.minX + 260, B.maxX - 260, rnd()); y = lerp(B.minY + 260, B.maxY - 260, rnd());
      ok = awayFromRoad(x, y, hw + 300);
    }
    if (ok) waters.push({ x: x, y: y, rx: 220 + rnd() * 460, ry: 150 + rnd() * 300, rot: rnd() * TAU });
  }
  for (i = 0; i < n; i += 3) {
    var p = pts[i];
    for (var s = 0; s < 2; s++) {
      var side = s === 0 ? 1 : -1;
      if (rnd() < 0.55) {
        var off = hw + 34 + rnd() * 300;
        var tx = p.x + p.nx * off * side + (rnd() - .5) * 40;
        var ty = p.y + p.ny * off * side + (rnd() - .5) * 40;
        var kinds = map.decor.trees;
        items.push({ x: tx, y: ty, kind: kinds[(rnd() * kinds.length) | 0], sc: 0.75 + rnd() * 0.75, rot: rnd() * TAU, v: rnd() });
      }
      if (i % 9 === 0) {
        var o2 = hw + 16;
        // 路缘装饰由地图配置决定，不再按 id 写死
        items.push({ x: p.x + p.nx * o2 * side, y: p.y + p.ny * o2 * side, kind: map.decor.curb, sc: 1, rot: p.ang, v: rnd() });
      }
    }
    if (rnd() < 0.05 * map.decor.rocks) {
      var rs = rnd() < .5 ? 1 : -1, ro = hw + 90 + rnd() * 420;
      items.push({ x: p.x + p.nx * ro * rs, y: p.y + p.ny * ro * rs, kind: 'rock', sc: 1 + rnd() * 2.2, rot: rnd() * TAU, v: rnd() });
    }
  }
  var fill = map.decor.fill;
  for (i = 0; i < fill; i++) {
    x = lerp(B.minX, B.maxX, rnd()); y = lerp(B.minY, B.maxY, rnd());
    if (!awayFromRoad(x, y, hw + 120)) continue;
    var kd = map.decor.trees;
    items.push({ x: x, y: y, kind: kd[(rnd() * kd.length) | 0], sc: 0.6 + rnd() * 0.9, rot: rnd() * TAU, v: rnd() });
  }
  var LM = map.decor.buildings;
  for (i = 0; i < map.decor.landmarks; i++) {
    var li = Math.floor((i + 0.5) * n / map.decor.landmarks);
    var lp = pts[li];
    var ls = i % 2 === 0 ? 1 : -1;
    var lo = hw + 210 + rnd() * 160;
    landmarks.push({
      x: lp.x + lp.nx * lo * ls, y: lp.y + lp.ny * lo * ls,
      kind: LM[i % LM.length], rot: lp.ang + (ls > 0 ? Math.PI / 2 : -Math.PI / 2),
      sc: 1 + rnd() * .4, v: rnd()
    });
  }

  // 渲染分桶：只遍历视野覆盖的格子，移动端帧率关键优化
  var cell = 420, buckets = new Map();
  function bucketOf(x2, y2) { return ((x2 / cell) | 0) + ',' + ((y2 / cell) | 0); }
  function push(key, obj) {
    var arr = buckets.get(key);
    if (!arr) { arr = []; buckets.set(key, arr); }
    arr.push(obj);
  }
  for (i = 0; i < items.length; i++) push(bucketOf(items[i].x, items[i].y), items[i]);
  for (i = 0; i < landmarks.length; i++) push(bucketOf(landmarks[i].x, landmarks[i].y), landmarks[i]);
  for (i = 0; i < patches.length; i++) push(bucketOf(patches[i].x, patches[i].y), { patch: patches[i] });
  for (i = 0; i < fields.length; i++) push(bucketOf(fields[i].x, fields[i].y), { field: fields[i] });
  for (i = 0; i < waters.length; i++) push(bucketOf(waters[i].x, waters[i].y), { water: waters[i] });

  return { items: items, patches: patches, fields: fields, waters: waters, landmarks: landmarks, buckets: buckets, cell: cell };
}

module.exports = {
  TAU: TAU, clamp: clamp, lerp: lerp, dist2: dist2, angDiff: angDiff,
  mulberry32: mulberry32, fmtTime: fmtTime, roundRect: roundRect,
  CARS: CARS, MAPS: MAPS, carPhys: carPhys,
  catmull: catmull, buildTrack: buildTrack, nearestIdx: nearestIdx, buildScenery: buildScenery
};
