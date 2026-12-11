/* SECTION: main
 * 极速环游 · 四境闯关 —— 微信小游戏版
 * 玩法基线：宽路面 / 无障碍物 / 路外不减速（用户认可版本 v1 移植）
 * 横屏由 game.json deviceOrientation=landscape 保证。
 */
'use strict';

var plat = require('./js/platform.js');
var D = require('./js/data.js');
var SP = require('./js/sprites.js');
var IN = require('./js/input.js');

var P = plat.P;
var canvas = plat.canvas;
var ctx = canvas.getContext('2d');
var TAU = D.TAU, clamp = D.clamp, lerp = D.lerp, dist2 = D.dist2, angDiff = D.angDiff;
var fmtTime = D.fmtTime, roundRect = D.roundRect;
var CARS = D.CARS, MAPS = D.MAPS;

/* SECTION: state */
var save = plat.loadSave();
save.car = clamp(save.car | 0, 0, CARS.length - 1);
save.map = clamp(save.map | 0, 0, MAPS.length - 1);
save.unlocked = clamp(save.unlocked | 0, 1, MAPS.length);
if (save.map >= save.unlocked) save.map = save.unlocked - 1;
plat.setSoundOn(save.sound !== false);
plat.preloadAudio();
plat.initBGM();
plat.playBGM('menu');

var G = {
  state: 'menu',            // menu | help | countdown | racing | paused | result
  track: null, scenery: null, mapIdx: save.map, carIdx: save.car, phys: null,
  car: null, cam: { x: 0, y: 0, ang: 0, zoom: 1, shake: 0 },
  laps: 0, needLaps: 2, nextGate: 1, gateArmed: false,
  raceMs: 0, lapMs: 0, bestLap: Infinity, limitMs: 0,
  nitro: 100, nitroOn: false, driftScore: 0, driftTime: 0,
  particles: [], skids: [], cd: 0, cdShown: -1,
  wrongWay: 0, finishInfo: null, menuS: 0,
  toasts: [], flash: 0,
  carScroll: 0, mapScroll: 0, helpScroll: 0,
  miniBase: null, mapPreviews: [],
  pausedFrom: null, time: 0
};

var VW = P.screenWidth, VH = P.screenHeight, DPR = P.pixelRatio;
var U = 1; // UI 缩放系数

function relayout() {
  VW = P.screenWidth; VH = P.screenHeight; DPR = P.pixelRatio;
  canvas.width = Math.round(VW * DPR);
  canvas.height = Math.round(VH * DPR);
  U = clamp(VH / 400, 0.78, 1.5);
}
plat.onResize(relayout);
relayout();

/* SECTION: toast */
function toast(text, cls, ms) {
  G.toasts.push({ text: text, cls: cls || '', life: (ms || 1400) / 1000, max: (ms || 1400) / 1000 });
  if (G.toasts.length > 3) G.toasts.shift();
}

/* SECTION: race-setup */
function makeCarAt(p) {
  return { x: p.x, y: p.y, ang: p.ang, vx: 0, vy: 0, yaw: 0, steer: 0,
    speed: 0, slip: 0, drifting: false, brake: false, throttle: 0,
    offroad: false, trackIdx: 0, lateral: 0 };
}

function ensureWorld(mapIdx) {
  if (G.track && G.mapIdx === mapIdx) return;
  G.mapIdx = mapIdx;
  var map = MAPS[mapIdx];
  G.track = D.buildTrack(map);
  G.scenery = D.buildScenery(G.track, map);
  var p0 = G.track.pts[0];
  G.car = makeCarAt(p0);
  G.cam.x = p0.x; G.cam.y = p0.y; G.cam.ang = p0.ang; G.cam.zoom = 1; G.cam.shake = 0;
  G.menuS = 0;
  buildMiniBase();
}

function buildMiniBase() {
  var w = Math.round(150 * U), h = Math.round(104 * U);
  var c = plat.createOffscreen(w * 2, h * 2);
  var m = c.getContext('2d');
  m.scale(2, 2);
  var T = G.track, B = T.bounds, pad = 8;
  var sc = Math.min((w - pad * 2) / (B.maxX - B.minX), (h - pad * 2) / (B.maxY - B.minY));
  var ox = (w - (B.maxX - B.minX) * sc) / 2 - B.minX * sc;
  var oy = (h - (B.maxY - B.minY) * sc) / 2 - B.minY * sc;
  m.lineJoin = m.lineCap = 'round';
  m.strokeStyle = 'rgba(255,255,255,.25)'; m.lineWidth = Math.max(5, T.hw * 2 * sc + 3);
  m.beginPath();
  for (var i = 0; i < T.n; i++) {
    var p = T.pts[i];
    if (i) m.lineTo(p.x * sc + ox, p.y * sc + oy); else m.moveTo(p.x * sc + ox, p.y * sc + oy);
  }
  m.closePath(); m.stroke();
  m.strokeStyle = MAPS[G.mapIdx].theme.road; m.lineWidth = Math.max(3, T.hw * 2 * sc);
  m.stroke();
  var s0 = T.gates[0];
  m.fillStyle = '#fff';
  m.fillRect(s0.x * sc + ox - 2.5, s0.y * sc + oy - 2.5, 5, 5);
  G.miniBase = { canvas: c, w: w, h: h, sc: sc, ox: ox, oy: oy };
}

function buildMapPreviews() {
  G.mapPreviews = [];
  for (var mi = 0; mi < MAPS.length; mi++) {
    var m = MAPS[mi];
    var w = 190, h = 64;
    var c = plat.createOffscreen(w * 2, h * 2);
    var g2 = c.getContext('2d');
    g2.scale(2, 2);
    var pts = D.catmull(m.ctrl, 10);
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (var i = 0; i < pts.length; i++) {
      minX = Math.min(minX, pts[i].x); maxX = Math.max(maxX, pts[i].x);
      minY = Math.min(minY, pts[i].y); maxY = Math.max(maxY, pts[i].y);
    }
    var pad = 10;
    var sc = Math.min((w - pad * 2) / (maxX - minX), (h - pad * 2) / (maxY - minY));
    var ox = (w - (maxX - minX) * sc) / 2 - minX * sc;
    var oy = (h - (maxY - minY) * sc) / 2 - minY * sc;
    var grad = g2.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, m.theme.bg); grad.addColorStop(1, m.theme.bg2);
    g2.fillStyle = grad; g2.fillRect(0, 0, w, h);
    var rnd = D.mulberry32(m.seed);
    g2.globalAlpha = .35;
    for (i = 0; i < 22; i++) {
      g2.fillStyle = m.theme.patch[(rnd() * 3) | 0];
      g2.beginPath(); g2.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 34, 7 + rnd() * 20, rnd() * TAU, 0, TAU); g2.fill();
    }
    g2.globalAlpha = 1;
    g2.lineJoin = g2.lineCap = 'round';
    g2.strokeStyle = 'rgba(0,0,0,.28)'; g2.lineWidth = m.width * sc + 4;
    g2.beginPath();
    for (i = 0; i < pts.length; i++) {
      if (i) g2.lineTo(pts[i].x * sc + ox, pts[i].y * sc + oy); else g2.moveTo(pts[i].x * sc + ox, pts[i].y * sc + oy);
    }
    g2.closePath(); g2.stroke();
    g2.strokeStyle = m.theme.road; g2.lineWidth = m.width * sc; g2.stroke();
    g2.strokeStyle = m.theme.dash; g2.lineWidth = 1.2; g2.setLineDash([5, 7]); g2.stroke(); g2.setLineDash([]);
    g2.fillStyle = '#fff'; g2.beginPath(); g2.arc(pts[0].x * sc + ox, pts[0].y * sc + oy, 3.4, 0, TAU); g2.fill();
    G.mapPreviews.push(c);
  }
}
buildMapPreviews();

function startRace(mapIdx, carIdx) {
  G.mapIdx = -1; // 强制重建
  ensureWorld(mapIdx);
  G.carIdx = carIdx;
  var map = MAPS[mapIdx];
  G.phys = D.carPhys(CARS[carIdx]);
  var p0 = G.track.pts[0];
  G.car = makeCarAt(p0);
  G.cam.x = p0.x; G.cam.y = p0.y; G.cam.ang = p0.ang; G.cam.zoom = 1; G.cam.shake = 0;
  G.needLaps = map.laps;
  G.laps = 0; G.nextGate = 1; G.gateArmed = false;
  G.raceMs = 0; G.lapMs = 0; G.bestLap = Infinity;
  var refSpeed = G.phys.maxSpeed * 0.58;
  var oneLap = G.track.len / refSpeed;
  G.limitMs = Math.round((oneLap * map.laps * 1.75 + 22) * 1000);
  G.limitMs = Math.max(G.limitMs, map.limit * 1000);
  G.nitro = 100; G.nitroOn = false; G.driftScore = 0; G.driftTime = 0;
  G.particles.length = 0; G.skids.length = 0;
  G.wrongWay = 0; G.finishInfo = null; G.flash = 0;
  G.cd = 3.2; G.cdShown = -1;
  G.toasts.length = 0;
  G.state = 'countdown';
  IN.resetState();
  plat.playBGM('race');
}

function pauseGame() {
  if (G.state !== 'racing' && G.state !== 'countdown') return;
  G.pausedFrom = G.state;
  G.state = 'paused';
  IN.resetState();
  plat.pauseBGM();
}
function resumeGame() {
  if (G.state !== 'paused') return;
  G.state = G.pausedFrom || 'racing';
  plat.resumeBGM();
}
function toMenu() {
  G.state = 'menu';
  IN.resetState();
  G.toasts.length = 0;
  ensureWorld(save.map);
  plat.playBGM('menu');
}

function finishRace(win) {
  G.state = 'result';
  IN.resetState();
  var map = MAPS[G.mapIdx];
  var left = Math.max(0, G.limitMs - G.raceMs);
  var stars = 0, isRecord = false;
  if (win) {
    var ratio = left / G.limitMs;
    stars = ratio > 0.34 ? 3 : ratio > 0.16 ? 2 : 1;
    var prev = save.best[map.id];
    isRecord = !prev || G.raceMs < prev;
    if (isRecord) save.best[map.id] = Math.round(G.raceMs);
    save.stars[map.id] = Math.max(save.stars[map.id] || 0, stars);
    if (G.mapIdx + 1 >= save.unlocked && G.mapIdx + 1 < MAPS.length) save.unlocked = G.mapIdx + 2;
    plat.writeSave(save);
    plat.playSound('win');
    plat.vibrate(false);
  } else {
    plat.playSound('fail');
  }
  G.finishInfo = { win: win, stars: stars, record: isRecord, left: left };
}

/* SECTION: lifecycle */
plat.onHide(function () {
  if (G.state === 'racing' || G.state === 'countdown') pauseGame();
  else plat.pauseBGM();
});
plat.onShow(function () {
  // 留在暂停界面，等玩家手动继续；音乐按当前状态恢复
  if (G.state === 'paused') { /* 等待玩家点继续 */ }
  else plat.resumeBGM();
});

/* SECTION: physics */
function stepCar(dt) {
  var car = G.car, Ph = G.phys;
  var heldBrake = IN.isHeld('brake');
  var heldNitro = IN.isHeld('nitro');
  var inp = {
    steer: (IN.isHeld('right') ? 1 : 0) - (IN.isHeld('left') ? 1 : 0),
    // 按住氮气即自动给油：单手拇指按住氮气时无需再腾出手按油门。
    // 刹车优先，避免氮气与刹车同按时互相打架。
    gas: (IN.isHeld('gas') || heldNitro) && !heldBrake,
    brake: heldBrake,
    drift: IN.isHeld('drift'), nitro: heldNitro
  };
  var cosA = Math.cos(car.ang), sinA = Math.sin(car.ang);
  var vf = car.vx * cosA + car.vy * sinA;
  var vl = -car.vx * sinA + car.vy * cosA;

  var target = inp.steer;
  var rate = target === 0 ? 7.2 : 5.4;
  car.steer += (target - car.steer) * clamp(rate * dt, 0, 1);
  if (Math.abs(car.steer) < 0.002) car.steer = 0;

  var wantNitro = inp.nitro && G.nitro > 1 && vf > 30;
  G.nitroOn = wantNitro;
  if (wantNitro) G.nitro = Math.max(0, G.nitro - 26 * dt);
  else G.nitro = Math.min(100, G.nitro + 2.6 * dt);

  // 路外与路面性能完全一致：不做任何减速（基线设定）
  var maxS = Ph.maxSpeed * (wantNitro ? Ph.nitroMul : 1);

  car.throttle = 0; car.brake = false;
  if (inp.gas) {
    var a = Ph.accel * (wantNitro ? Ph.nitroAcc : 1) * (1 - clamp(vf / maxS, 0, 1) * 0.72);
    vf += a * dt; car.throttle = 1;
  }
  if (inp.brake) {
    car.brake = true;
    if (vf > 6) vf -= Ph.brake * dt;
    else vf = Math.max(vf - Ph.accel * 0.45 * dt, -Ph.maxSpeed * 0.28);
  }
  if (!inp.gas && !inp.brake) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 120 * dt);
  var drag = 0.55 + (inp.drift ? 0.9 : 0);
  vf -= vf * drag * dt * 0.35;
  vf = clamp(vf, -Ph.maxSpeed * 0.3, maxS);

  var steerAuth = clamp(Math.abs(vf) / 150, 0, 1) * (1 - clamp(Math.abs(vf) / Ph.maxSpeed, 0, 1) * 0.42);
  var driftBoost = inp.drift ? 1.55 : 1;
  var targetYaw = car.steer * Ph.steer * steerAuth * driftBoost * Math.sign(vf || 1);
  var yawResp = inp.drift ? 4.6 : 6.4;
  car.yaw += (targetYaw - car.yaw) * clamp(yawResp * dt, 0, 1);
  car.ang += car.yaw * dt;
  if (car.ang > Math.PI) car.ang -= TAU; if (car.ang < -Math.PI) car.ang += TAU;

  var grip = Ph.grip;
  if (inp.drift && Math.abs(vf) > 90) grip *= 0.24;
  if (wantNitro) grip *= 0.92;
  vl -= vl * clamp(grip * dt, 0, 1);
  vl += -car.yaw * vf * dt * (inp.drift ? 0.95 : 0.42);

  car.slip = Math.abs(vl);
  car.drifting = car.slip > 46 && Math.abs(vf) > 110;
  if (car.drifting) {
    G.driftTime += dt;
    G.driftScore += car.slip * dt * 0.5;
    G.nitro = Math.min(100, G.nitro + Ph.driftGain * car.slip * dt * 0.16);
  } else if (G.driftTime > 0) {
    if (G.driftTime > 0.7) {
      var gain = Math.round(G.driftScore);
      if (gain > 20) toast('漂移 +' + gain + ' 氮气', 'nitro', 900);
    }
    G.driftTime = 0; G.driftScore = 0;
  }

  var nc = Math.cos(car.ang), ns = Math.sin(car.ang);
  car.vx = nc * vf - ns * vl;
  car.vy = ns * vf + nc * vl;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);

  var near = D.nearestIdx(G.track, car.x, car.y, car.trackIdx);
  car.trackIdx = near.i;
  var tp = G.track.pts[near.i];
  car.lateral = (car.x - tp.x) * tp.nx + (car.y - tp.y) * tp.ny;
  // 仅用于扬尘特效，路外不减速不掉抓地
  car.offroad = Math.abs(car.lateral) > G.track.hw + 6;

  // 世界硬边界（仅防止驶出地图范围）
  var B = G.track.bounds;
  if (car.x < B.minX) { car.x = B.minX; car.vx = Math.abs(car.vx) * .3; }
  if (car.x > B.maxX) { car.x = B.maxX; car.vx = -Math.abs(car.vx) * .3; }
  if (car.y < B.minY) { car.y = B.minY; car.vy = Math.abs(car.vy) * .3; }
  if (car.y > B.maxY) { car.y = B.maxY; car.vy = -Math.abs(car.vy) * .3; }

  var fwdDot = Math.cos(car.ang) * Math.cos(tp.ang) + Math.sin(car.ang) * Math.sin(tp.ang);
  if (fwdDot < -0.25 && car.speed > 70) {
    G.wrongWay += dt;
    if (G.wrongWay > 1.1) { toast('逆行！请按箭头方向行驶', 'bad', 1200); G.wrongWay = -1.6; }
  } else if (G.wrongWay > 0) G.wrongWay = Math.max(0, G.wrongWay - dt * 2);

  if (car.drifting || (car.brake && car.speed > 220)) {
    var bx = car.x - nc * 15, by = car.y - ns * 15;
    G.skids.push({ x: bx - ns * 11, y: by + nc * 11, a: car.ang, life: 4.5 });
    G.skids.push({ x: bx + ns * 11, y: by - nc * 11, a: car.ang, life: 4.5 });
    if (G.skids.length > 700) G.skids.splice(0, G.skids.length - 700);
    if (Math.random() < 0.7) {
      G.particles.push({ x: bx + (Math.random() - .5) * 18, y: by + (Math.random() - .5) * 18,
        vx: -car.vx * .12 + (Math.random() - .5) * 40, vy: -car.vy * .12 + (Math.random() - .5) * 40,
        life: .55 + Math.random() * .5, max: 1.05, r: 6 + Math.random() * 9, c: car.offroad ? 'dust' : 'smoke' });
    }
  }
  if (car.offroad && car.speed > 90 && Math.random() < 0.5) {
    G.particles.push({ x: car.x - nc * 16 + (Math.random() - .5) * 16, y: car.y - ns * 16 + (Math.random() - .5) * 16,
      vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 60,
      life: .5 + Math.random() * .4, max: .9, r: 5 + Math.random() * 7, c: 'dust' });
  }
  if (wantNitro && Math.random() < 0.85) {
    G.particles.push({ x: car.x - nc * 24, y: car.y - ns * 24,
      vx: -nc * 120 + (Math.random() - .5) * 50, vy: -ns * 120 + (Math.random() - .5) * 50,
      life: .3 + Math.random() * .25, max: .55, r: 3 + Math.random() * 5, c: 'nitro' });
  }
  if (G.particles.length > 320) G.particles.splice(0, G.particles.length - 320);
}

/* SECTION: laps */
function stepLaps() {
  var car = G.car, T = G.track;
  var g = T.gates[G.nextGate];
  var gateR = T.hw + 60;
  if (dist2(car.x, car.y, g.x, g.y) < gateR * gateR) {
    if (G.nextGate === 0) {
      if (G.gateArmed) {
        var lapTime = G.lapMs;
        G.laps++;
        if (lapTime < G.bestLap) G.bestLap = lapTime;
        G.lapMs = 0;
        G.gateArmed = false;
        G.nextGate = 1;
        if (G.laps >= G.needLaps) { finishRace(true); return; }
        toast('第 ' + G.laps + ' 圈完成 · ' + fmtTime(lapTime, true), 'good', 1600);
        plat.playSound('lap');
        plat.vibrate(true);
      }
    } else {
      G.nextGate = (G.nextGate + 1) % T.gates.length;
      if (G.nextGate === 0) G.gateArmed = true;
    }
  }
}

/* SECTION: camera */
function stepCamera(dt) {
  var car = G.car, cam = G.cam;
  var sr = clamp(car.speed / G.phys.maxSpeed, 0, 1.3);
  cam.ang += angDiff(car.ang, cam.ang) * clamp(6.5 * dt, 0, 1);
  var look = 60 + sr * 130;
  var tx = car.x + Math.cos(car.ang) * look;
  var ty = car.y + Math.sin(car.ang) * look;
  var pk = clamp(9 * dt, 0, 1);
  cam.x += (tx - cam.x) * pk;
  cam.y += (ty - cam.y) * pk;
  var baseZoom = clamp(Math.min(VW, VH * 1.55) / 900, 0.52, 1.35);
  var tz = baseZoom * (1 - sr * 0.2);
  cam.zoom += (tz - cam.zoom) * clamp(3.2 * dt, 0, 1);
  cam.shake *= Math.pow(0.0016, dt);
  if (cam.shake < 0.2) cam.shake = 0;
}

/* SECTION: render-world */
function strokePolyline(c, pts, close) {
  c.beginPath();
  c.moveTo(pts[0].x, pts[0].y);
  for (var i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
  if (close) c.closePath();
  c.stroke();
}

function renderWorld() {
  var map = MAPS[G.mapIdx], T = G.track, S = G.scenery, car = G.car, cam = G.cam;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = map.theme.bg;
  ctx.fillRect(0, 0, VW, VH);
  var shakeX = cam.shake ? (Math.random() - .5) * cam.shake : 0;
  var shakeY = cam.shake ? (Math.random() - .5) * cam.shake : 0;
  ctx.save();
  ctx.translate(VW / 2 + shakeX, VH * 0.62 + shakeY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.rotate(-cam.ang - Math.PI / 2);
  ctx.translate(-cam.x, -cam.y);

  var viewR = Math.hypot(VW, VH) / cam.zoom * 0.62 + 300;
  var cell = S.cell;
  var gx0 = Math.floor((cam.x - viewR) / cell), gx1 = Math.floor((cam.x + viewR) / cell);
  var gy0 = Math.floor((cam.y - viewR) / cell), gy1 = Math.floor((cam.y + viewR) / cell);
  var vr2 = viewR * viewR;
  var bucketsToDraw = [];
  for (var gx = gx0; gx <= gx1; gx++) {
    for (var gy = gy0; gy <= gy1; gy++) {
      var arr = S.buckets.get(gx + ',' + gy);
      if (arr) bucketsToDraw.push(arr);
    }
  }
  var bi, ai, obj, it;
  // 地形色块
  for (bi = 0; bi < bucketsToDraw.length; bi++) {
    arr = bucketsToDraw[bi];
    for (ai = 0; ai < arr.length; ai++) {
      obj = arr[ai];
      if (!obj.patch) continue;
      var pa = obj.patch;
      if (dist2(pa.x, pa.y, cam.x, cam.y) > vr2 + pa.r * pa.r) continue;
      ctx.globalAlpha = pa.a; ctx.fillStyle = pa.c;
      ctx.beginPath(); ctx.ellipse(pa.x, pa.y, pa.r, pa.r * .68, pa.x * .001, 0, TAU); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // 田块 / 沙丘
  for (bi = 0; bi < bucketsToDraw.length; bi++) {
    arr = bucketsToDraw[bi];
    for (ai = 0; ai < arr.length; ai++) {
      obj = arr[ai];
      if (!obj.field) continue;
      var f = obj.field;
      if (dist2(f.x, f.y, cam.x, cam.y) > vr2 + f.w * f.w) continue;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      // 地块样式由地图配置 fieldStyle 决定，新增地图无需改代码
      var fstyle = map.decor.fieldStyle;
      if (fstyle === 'dune') {
        ctx.fillStyle = 'rgba(255,235,190,.35)';
        ctx.beginPath(); ctx.ellipse(0, 0, f.w / 2, f.h / 2, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(170,120,50,.25)'; ctx.lineWidth = 3;
        for (var fi = 1; fi < 4; fi++) { ctx.beginPath(); ctx.ellipse(0, 0, f.w / 2 * fi / 4, f.h / 2 * fi / 4, 0, 0, TAU); ctx.stroke(); }
      } else if (fstyle === 'sand') {
        ctx.fillStyle = 'rgba(255,255,255,.28)';
        ctx.beginPath(); ctx.ellipse(0, 0, f.w / 2, f.h / 2, 0, 0, TAU); ctx.fill();
      } else if (fstyle === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,.5)';
        ctx.beginPath(); ctx.ellipse(0, 0, f.w / 2, f.h / 2, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(160,190,225,.35)'; ctx.lineWidth = 2.5;
        for (var si = 0; si < 3; si++) {
          ctx.beginPath();
          ctx.moveTo(-f.w * .32, -f.h * .2 + si * f.h * .2);
          ctx.quadraticCurveTo(0, -f.h * .32 + si * f.h * .2, f.w * .32, -f.h * .2 + si * f.h * .2);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = fstyle === 'swamp' ? 'rgba(30,90,55,.5)' : (f.v > .5 ? 'rgba(196,178,74,.55)' : 'rgba(120,170,70,.5)');
        roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 18); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.10)'; ctx.lineWidth = 3;
        for (var fy = -f.h / 2 + 16; fy < f.h / 2; fy += 22) { ctx.beginPath(); ctx.moveTo(-f.w / 2 + 6, fy); ctx.lineTo(f.w / 2 - 6, fy); ctx.stroke(); }
      }
      ctx.restore();
    }
  }
  // 水域
  for (bi = 0; bi < bucketsToDraw.length; bi++) {
    arr = bucketsToDraw[bi];
    for (ai = 0; ai < arr.length; ai++) {
      obj = arr[ai];
      if (!obj.water) continue;
      var w = obj.water;
      if (dist2(w.x, w.y, cam.x, cam.y) > vr2 + w.rx * w.rx * 1.4) continue;
      ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.rot);
      // 水体颜色与冰面细节由地图配置决定，不再按 id 写死
      ctx.fillStyle = map.decor.waterColor;
      ctx.beginPath(); ctx.ellipse(0, 0, w.rx, w.ry, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.ellipse(-w.rx * .2, -w.ry * .25, w.rx * .55, w.ry * .3, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = map.decor.waterEdge;
      ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, w.rx - 3, w.ry - 3, 0, 0, TAU); ctx.stroke();
      if (map.decor.ice) {
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-w.rx * .5, -w.ry * .1); ctx.lineTo(-w.rx * .1, w.ry * .15); ctx.lineTo(w.rx * .3, -w.ry * .2); ctx.lineTo(w.rx * .55, w.ry * .1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-w.rx * .1, w.ry * .15); ctx.lineTo(w.rx * .05, w.ry * .5); ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 赛道（多层描边）
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = map.theme.dirt; ctx.lineWidth = T.hw * 2 + 46; strokePolyline(ctx, T.pts, true);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = T.hw * 2 + 10; strokePolyline(ctx, T.pts, true);
  ctx.strokeStyle = map.theme.road; ctx.lineWidth = T.hw * 2; strokePolyline(ctx, T.pts, true);
  ctx.save();
  ctx.globalAlpha = .35; ctx.strokeStyle = map.theme.road2; ctx.lineWidth = T.hw * 0.9;
  strokePolyline(ctx, T.pts, true); ctx.restore();
  ctx.strokeStyle = map.theme.edge; ctx.lineWidth = 5;
  strokePolyline(ctx, T.edgeL, true); strokePolyline(ctx, T.edgeR, true);
  ctx.save();
  ctx.strokeStyle = map.theme.dash; ctx.lineWidth = 4; ctx.setLineDash([34, 40]);
  ctx.globalAlpha = .85; strokePolyline(ctx, T.pts, true); ctx.restore();

  // 方向箭头
  var pts = T.pts, n = T.n, i, p;
  ctx.fillStyle = 'rgba(255,255,255,.30)';
  for (i = 0; i < n; i += 16) {
    p = pts[i];
    if (dist2(p.x, p.y, cam.x, cam.y) > vr2) continue;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang + Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(11, 6); ctx.lineTo(0, 0); ctx.lineTo(-11, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // 检查点
  for (i = 1; i < T.gates.length; i++) {
    var g = T.gates[i];
    if (dist2(g.x, g.y, cam.x, cam.y) > vr2) continue;
    var isNext = i === G.nextGate;
    ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.ang);
    ctx.globalAlpha = isNext ? .85 : .3;
    ctx.fillStyle = isNext ? '#66e0ff' : '#ffffff';
    ctx.fillRect(-3, -T.hw, 6, T.hw * 2);
    ctx.restore();
  }
  // 起跑线
  var s0 = T.gates[0];
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(s0.ang);
  var cols = 8, cw = (T.hw * 2) / cols;
  for (var r = 0; r < 2; r++) for (var ci = 0; ci < cols; ci++) {
    ctx.fillStyle = (r + ci) % 2 ? '#f4f7fb' : '#1b1f27';
    ctx.fillRect(-14 + r * 14, -T.hw + ci * cw, 14, cw);
  }
  ctx.restore();

  // 胎痕
  for (i = 0; i < G.skids.length; i++) {
    var k = G.skids[i];
    if (dist2(k.x, k.y, cam.x, cam.y) > vr2) continue;
    ctx.globalAlpha = clamp(k.life / 4.5, 0, 1) * .32;
    ctx.fillStyle = '#14161a';
    ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.a);
    ctx.fillRect(-7, -2.6, 14, 5.2); ctx.restore();
  }
  ctx.globalAlpha = 1;

  drawParticles(false);

  // 景物与地标（分桶遍历）
  for (bi = 0; bi < bucketsToDraw.length; bi++) {
    arr = bucketsToDraw[bi];
    for (ai = 0; ai < arr.length; ai++) {
      it = arr[ai];
      if (it.patch || it.field || it.water) continue;
      if (dist2(it.x, it.y, cam.x, cam.y) > vr2 + 20000) continue;
      if (it.kind && (it.kind === 'windmill' || it.kind === 'barn' || it.kind === 'silo' || it.kind === 'pyramid' ||
          it.kind === 'tent' || it.kind === 'arch' || it.kind === 'temple' || it.kind === 'hut' ||
          it.kind === 'bridge' || it.kind === 'lighthouse' || it.kind === 'pier' || it.kind === 'umbrella' ||
          it.kind === 'chalet' || it.kind === 'snowlodge' || it.kind === 'cablecar' || it.kind === 'snowman' || it.kind === 'icearch')) {
        SP.drawLandmark(ctx, it);
      } else {
        ctx.save(); ctx.translate(it.x, it.y);
        if (it.kind === 'post' || it.kind === 'buoy') ctx.rotate(it.rot);
        SP.drawTree(ctx, it.kind, it.sc, it.v, map.theme);
        ctx.restore();
      }
    }
  }

  // 车
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.ang + Math.PI / 2);
  SP.drawCar(ctx, CARS[G.carIdx], { steer: car.steer, brake: car.brake, nitro: G.nitroOn });
  ctx.restore();

  drawParticles(true);
  ctx.restore();

  // 暗角
  var vg = ctx.createRadialGradient(VW / 2, VH * .58, Math.min(VW, VH) * .32, VW / 2, VH * .58, Math.max(VW, VH) * .78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  if (G.nitroOn) {
    ctx.save();
    ctx.globalAlpha = .16 + Math.random() * .05;
    var ng = ctx.createRadialGradient(VW / 2, VH * .62, Math.min(VW, VH) * .2, VW / 2, VH * .62, Math.max(VW, VH) * .7);
    ng.addColorStop(0, 'rgba(80,200,255,0)'); ng.addColorStop(1, 'rgba(120,90,255,.9)');
    ctx.fillStyle = ng; ctx.fillRect(0, 0, VW, VH);
    ctx.restore();
  }
}

function drawParticles(top) {
  for (var i = 0; i < G.particles.length; i++) {
    var p = G.particles[i];
    var isTop = p.c === 'spark' || p.c === 'nitro';
    if (isTop !== top) continue;
    var a = clamp(p.life / p.max, 0, 1);
    if (p.c === 'smoke') ctx.fillStyle = 'rgba(225,228,235,' + (a * .42).toFixed(3) + ')';
    else if (p.c === 'dust') ctx.fillStyle = (MAPS[G.mapIdx].id === 'snow' ? 'rgba(240,248,255,' : 'rgba(200,175,120,') + (a * .5).toFixed(3) + ')';
    else ctx.fillStyle = 'rgba(150,220,255,' + (a * .8).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.c === 'smoke' || p.c === 'dust' ? (2 - a) : a), 0, TAU); ctx.fill();
  }
}

/* SECTION: ui-helpers */
function txt(str, x, y, size, color, align, weight) {
  ctx.font = (weight || 600) + ' ' + Math.round(size) + 'px sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function panel(x, y, w, h, r, alpha) {
  ctx.fillStyle = 'rgba(12,18,30,' + (alpha || 0.82) + ')';
  roundRect(ctx, x, y, w, h, r || 12 * U); ctx.fill();
  ctx.strokeStyle = 'rgba(140,190,255,.22)'; ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, r || 12 * U); ctx.stroke();
}
function button(zones, id, x, y, w, h, label, primary, disabled) {
  var g;
  if (primary) {
    g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, disabled ? '#3a5a80' : '#22a7ff'); g.addColorStop(1, disabled ? '#4a4a70' : '#6d5bff');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = 'rgba(255,255,255,.08)';
  }
  roundRect(ctx, x, y, w, h, 12 * U); ctx.fill();
  if (!primary) { ctx.strokeStyle = 'rgba(160,200,255,.24)'; ctx.lineWidth = 1; roundRect(ctx, x, y, w, h, 12 * U); ctx.stroke(); }
  txt(label, x + w / 2, y + h / 2 + 1, 15 * U, disabled ? 'rgba(255,255,255,.4)' : '#fff', 'center', 800);
  if (!disabled) zones.push({ x: x, y: y, w: w, h: h, tap: id });
}
function stars(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆'; return s; }

/* SECTION: ui-menu */
function drawMenu(zones) {
  ctx.fillStyle = 'rgba(4,7,14,.78)';
  ctx.fillRect(0, 0, VW, VH);
  // 左右统一留白：屏幕两侧各留出约 5.5% 宽度（并保证最小像素），
  // 让标题、卡片、底部按钮都不贴边，视觉更舒展，也避开圆角屏裁切。
  var pad = Math.max(24 * U, VW * 0.055);
  var y = pad * 0.6;
  // 标题行
  var tg = ctx.createLinearGradient(pad, 0, pad + 240 * U, 0);
  tg.addColorStop(0, '#7ee8ff'); tg.addColorStop(.5, '#7aa2ff'); tg.addColorStop(1, '#c98bff');
  ctx.font = '800 ' + Math.round(24 * U) + 'px sans-serif';
  ctx.fillStyle = tg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('极速环游 · 四境闯关', pad, y + 14 * U);
  txt('FOUR REALMS RACING', pad + 250 * U, y + 16 * U, 10 * U, '#8fa6c6', 'left', 600);
  // 顶部按钮：右边界让开微信胶囊按钮，避免被压住点不到
  var capM = P.capsule || { left: VW - 94 * U };
  var rightEdge = Math.min(VW - pad, capM.left - 10 * U);
  var bw = 86 * U, bh = 32 * U;
  button(zones, 'help', rightEdge - bw * 2 - 8 * U, y, bw, bh, '操作说明', false);
  button(zones, 'sound', rightEdge - bw, y, bw, bh, save.sound ? '音效：开' : '音效：关', false);
  y += 38 * U;

  // 选车条
  txt('选择座驾（左右滑动）', pad, y + 7 * U, 11 * U, '#8fa6c6', 'left', 700);
  y += 16 * U;
  var carH = 108 * U, carW = 148 * U, gap = 10 * U;
  var carViewX = pad, carViewW = VW - pad * 2;
  var carsTotal = CARS.length * (carW + gap) - gap;
  var maxCarScroll = Math.max(0, carsTotal - carViewW);
  G.carScroll = clamp(G.carScroll, 0, maxCarScroll);
  // 滑动热区只在留白内侧生效，两侧留白不响应拖动
  zones.push({ x: carViewX, y: y, w: carViewW, h: carH, scroll: 'cars' });
  ctx.save();
  ctx.beginPath(); ctx.rect(carViewX, y, carViewW, carH); ctx.clip();
  for (var i = 0; i < CARS.length; i++) {
    var cx = carViewX - G.carScroll + i * (carW + gap);
    if (cx + carW < 0 || cx > VW) continue;
    var sel = i === save.car;
    ctx.fillStyle = sel ? 'rgba(60,160,255,.18)' : 'rgba(255,255,255,.05)';
    roundRect(ctx, cx, y, carW, carH, 12 * U); ctx.fill();
    ctx.strokeStyle = sel ? '#66d9ff' : 'rgba(160,200,255,.16)';
    ctx.lineWidth = sel ? 2 : 1;
    roundRect(ctx, cx, y, carW, carH, 12 * U); ctx.stroke();
    ctx.save();
    ctx.translate(cx + carW / 2, y + 30 * U); ctx.rotate(-Math.PI / 2);
    SP.drawCar(ctx, CARS[i], { scale: 1.15 * U });
    ctx.restore();
    txt(CARS[i].name, cx + 10 * U, y + 62 * U, 13 * U, '#eef3fb', 'left', 800);
    txt(CARS[i].tag, cx + carW - 10 * U, y + 62 * U, 9.5 * U, '#8fdcff', 'right', 700);
    var st = CARS[i].stats;
    var labels = [['速', st.top], ['加', st.accel], ['抓', st.grip], ['氮', st.nitro]];
    for (var j = 0; j < 4; j++) {
      var ay = y + (74 + j * 8) * U;
      txt(labels[j][0], cx + 10 * U, ay, 8 * U, '#8fa6c6', 'left', 600);
      ctx.fillStyle = 'rgba(255,255,255,.1)';
      ctx.fillRect(cx + 24 * U, ay - 2.4 * U, carW - 36 * U, 4.8 * U);
      var bg = ctx.createLinearGradient(cx + 24 * U, 0, cx + carW - 12 * U, 0);
      bg.addColorStop(0, '#4fd1ff'); bg.addColorStop(1, '#8b7bff');
      ctx.fillStyle = bg;
      ctx.fillRect(cx + 24 * U, ay - 2.4 * U, (carW - 36 * U) * labels[j][1] / 10, 4.8 * U);
    }
    zones.push({ x: cx, y: y, w: carW, h: carH, tap: 'car:' + i });
  }
  ctx.restore();
  // 左右滑动提示：贴住留白边界绘制，遮罩只覆盖卡片区，不压到留白外侧
  if (maxCarScroll > 0) {
    var fadeW = 44 * U;
    var fgr = ctx.createLinearGradient(carViewX + carViewW - fadeW, 0, carViewX + carViewW, 0);
    fgr.addColorStop(0, 'rgba(4,7,14,0)'); fgr.addColorStop(1, 'rgba(4,7,14,.9)');
    ctx.fillStyle = fgr; ctx.fillRect(carViewX + carViewW - fadeW, y, fadeW, carH);
    var atEnd = G.carScroll >= maxCarScroll - 2;
    ctx.globalAlpha = atEnd ? .3 : .95;
    txt('▶', carViewX + carViewW - 18 * U, y + carH / 2, 17 * U, '#8fdcff', 'center', 800);
    ctx.globalAlpha = 1;
    if (G.carScroll > 2) {
      var fgl = ctx.createLinearGradient(carViewX, 0, carViewX + fadeW, 0);
      fgl.addColorStop(0, 'rgba(4,7,14,.9)'); fgl.addColorStop(1, 'rgba(4,7,14,0)');
      ctx.fillStyle = fgl; ctx.fillRect(carViewX, y, fadeW, carH);
      txt('◀', carViewX + 18 * U, y + carH / 2, 17 * U, '#8fdcff', 'center', 800);
    }
  }
  y += carH + 8 * U;

  // 选图条
  txt('选择关卡（依次解锁，左右滑动）', pad, y + 7 * U, 11 * U, '#8fa6c6', 'left', 700);
  y += 16 * U;
  var mapH = 100 * U, mapW = 196 * U;
  var mapsTotal = MAPS.length * (mapW + gap) - gap;
  var maxMapScroll = Math.max(0, mapsTotal - carViewW);
  G.mapScroll = clamp(G.mapScroll, 0, maxMapScroll);
  zones.push({ x: carViewX, y: y, w: carViewW, h: mapH, scroll: 'maps' });
  ctx.save();
  ctx.beginPath(); ctx.rect(carViewX, y, carViewW, mapH); ctx.clip();
  for (i = 0; i < MAPS.length; i++) {
    var mx = carViewX - G.mapScroll + i * (mapW + gap);
    if (mx + mapW < 0 || mx > VW) continue;
    var locked = i >= save.unlocked;
    var msel = i === save.map;
    ctx.fillStyle = msel ? 'rgba(60,160,255,.18)' : 'rgba(255,255,255,.05)';
    roundRect(ctx, mx, y, mapW, mapH, 12 * U); ctx.fill();
    ctx.strokeStyle = msel ? '#66d9ff' : 'rgba(160,200,255,.16)';
    ctx.lineWidth = msel ? 2 : 1;
    roundRect(ctx, mx, y, mapW, mapH, 12 * U); ctx.stroke();
    ctx.save();
    roundRect(ctx, mx + 6 * U, y + 6 * U, mapW - 12 * U, 40 * U, 8 * U); ctx.clip();
    ctx.drawImage(G.mapPreviews[i], mx + 6 * U, y + 6 * U, mapW - 12 * U, 40 * U);
    ctx.restore();
    if (locked) {
      ctx.fillStyle = 'rgba(4,7,14,.55)';
      roundRect(ctx, mx, y, mapW, mapH, 12 * U); ctx.fill();
    }
    txt(MAPS[i].name, mx + 10 * U, y + 58 * U, 13 * U, locked ? '#7a8aa0' : '#eef3fb', 'left', 800);
    txt(locked ? '未解锁' : MAPS[i].tag, mx + mapW - 10 * U, y + 58 * U, 9.5 * U, locked ? '#7a8aa0' : '#8fdcff', 'right', 700);
    var rec = save.best[MAPS[i].id];
    var stn = save.stars[MAPS[i].id] || 0;
    txt((rec ? '最佳 ' + fmtTime(rec, true) : '暂无成绩') + '  ' + stars(stn), mx + 10 * U, y + 78 * U, 10 * U, rec ? '#7ef0c0' : '#8fa6c6', 'left', 600);
    if (!locked) zones.push({ x: mx, y: y, w: mapW, h: mapH, tap: 'map:' + i });
  }
  ctx.restore();
  y += mapH + 10 * U;

  // 底部操作行
  var startW = 170 * U, startH = 42 * U;
  button(zones, 'start', pad, y, startW, startH, '开始比赛', true);
  var infoX = pad + startW + 14 * U;
  var infoMaxW = VW - pad - infoX;
  var progText = '已解锁 ' + save.unlocked + '/' + MAPS.length + ' 关 · 进度保存在本机';
  ctx.font = '600 ' + Math.round(11 * U) + 'px sans-serif';
  var progW = ctx.measureText(progText).width;
  var noticeText = '适龄提示：8+ ｜ 适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。';
  ctx.font = '600 ' + Math.round(9.5 * U) + 'px sans-serif';
  var noticeW = ctx.measureText(noticeText).width;
  if (progW + noticeW + 24 * U <= infoMaxW) {
    txt(progText, infoX, y + startH / 2, 11 * U, '#8fa6c6', 'left', 600);
    txt(noticeText, VW - pad, y + startH / 2, 9.5 * U, '#6d7f99', 'right', 600);
  } else {
    // 窄屏放不下时，合规提示独占下方一行居中，保证文字完整可读
    txt(progText, infoX, y + startH / 2, 11 * U, '#8fa6c6', 'left', 600);
    txt(noticeText, VW / 2, y + startH + 13 * U, 9 * U, '#6d7f99', 'center', 600);
  }
}

/* SECTION: ui-help */
function drawHelp(zones) {
  ctx.fillStyle = 'rgba(4,7,14,.9)';
  ctx.fillRect(0, 0, VW, VH);
  var pad = 16 * U;
  txt('操作说明与规则', pad, 22 * U, 20 * U, '#7ee8ff', 'left', 800);
  var colW = (VW - pad * 3) / 2;
  var lx = pad, rx = pad * 2 + colW;
  var y1 = 48 * U, lh = 22 * U;
  txt('触屏操作', lx, y1, 12 * U, '#8fa6c6', 'left', 700);
  var rows = [
    '左下 ◀ ▶ ：左右转向，松开自动回正',
    '右下 油门：加速；刹车：减速 / 停稳后倒车',
    '右下 漂移：手刹甩尾，积攒氮气',
    '右下 氮气：冲刺，按住自动给油无需再按油门',
    '右上 II ：暂停 / 继续',
    '多指同时按住，滑出按钮不松手；刹车优先于氮气'
  ];
  for (var i = 0; i < rows.length; i++) txt(rows[i], lx, y1 + lh * (i + 1), 11.5 * U, '#c6d6ec', 'left', 600);
  txt('比赛规则', rx, y1, 12 * U, '#8fa6c6', 'left', 700);
  var rules = [
    '沿箭头方向依次通过检查点，冲线计 1 圈',
    '逆行或漏点不计圈；限时内跑满圈数即通关',
    '剩余时间越多星级越高，通关解锁下一地图',
    '赛道加宽，全程无障碍物',
    '驶出路面也不会减速，可自由切弯',
    '时间耗尽即失败，可立即重玩'
  ];
  for (i = 0; i < rules.length; i++) txt(rules[i], rx, y1 + lh * (i + 1), 11.5 * U, '#c6d6ec', 'left', 600);
  var hy = y1 + lh * 7 + 8 * U;
  txt('健康游戏忠告：抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。', pad, hy, 10 * U, '#6d7f99', 'left', 600);
  txt('适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。本游戏为单机免费作品，无任何付费内容。', pad, hy + 16 * U, 10 * U, '#6d7f99', 'left', 600);
  button(zones, 'helpBack', VW / 2 - 80 * U, VH - 52 * U, 160 * U, 40 * U, '返回', true);
}

/* SECTION: ui-hud */
function drawHUD(zones) {
  var pad = 10 * U;
  var map = MAPS[G.mapIdx];
  // 左上信息面板
  var pw = 320 * U, ph = 46 * U;
  panel(pad, pad, pw, ph);
  var left = Math.max(0, G.limitMs - G.raceMs);
  var cols = [
    ['关卡', map.name],
    ['圈数', G.laps + '/' + G.needLaps],
    ['剩余', fmtTime(left)],
    ['本圈', fmtTime(G.lapMs, true)],
    ['最佳圈', isFinite(G.bestLap) ? fmtTime(G.bestLap, true) : '--:--']
  ];
  var cw = pw / cols.length;
  for (var i = 0; i < cols.length; i++) {
    var cx = pad + cw * i + cw / 2;
    txt(cols[i][0], cx, pad + 12 * U, 8.5 * U, '#8fa6c6', 'center', 700);
    var warn = i === 2 && left < 15000;
    txt(cols[i][1], cx, pad + 31 * U, 13 * U, warn ? '#ff6b6b' : '#eef3fb', 'center', 800);
  }
  // 右上角是微信胶囊按钮（关闭/更多）的地盘，自绘控件必须整体避让。
  // 小地图移到胶囊左侧，暂停与音效移到信息面板右侧的顶部空档。
  var cap = P.capsule || { left: VW - 94 * U, top: 8 * U, bottom: 40 * U, right: VW - 7 * U };
  var mb = G.miniBase;
  var mx = Math.max(pad + 330 * U, cap.left - 10 * U - mb.w);
  var my = pad;
  panel(mx - 6 * U, my - 4 * U, mb.w + 12 * U, mb.h + 8 * U);
  ctx.drawImage(mb.canvas, mx, my, mb.w, mb.h);
  var g = G.track.gates[G.nextGate];
  ctx.fillStyle = '#66e0ff';
  ctx.beginPath(); ctx.arc(mx + g.x * mb.sc + mb.ox, my + g.y * mb.sc + mb.oy, 3 * U, 0, TAU); ctx.fill();
  ctx.save();
  ctx.translate(mx + G.car.x * mb.sc + mb.ox, my + G.car.y * mb.sc + mb.oy);
  ctx.rotate(G.car.ang);
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath(); ctx.moveTo(6 * U, 0); ctx.lineTo(-4 * U, 4 * U); ctx.lineTo(-4 * U, -4 * U); ctx.closePath(); ctx.fill();
  ctx.restore();
  var ib = 40 * U;
  var bx = pad + pw + 8 * U;
  button(zones, 'pause', bx, pad, ib, ib, 'II', false);
  button(zones, 'sound', bx + ib + 6 * U, pad, ib, ib, save.sound ? '♪' : '×', false);

  // 速度表与氮气条放到底部正中的空档：左右两侧完全留给方向键与动作键，
  // 避免与左转/右转、漂移/氮气按钮抢位置。
  var midW = 150 * U;
  var midX = VW / 2 - midW / 2;
  var sy = VH - pad - 40 * U;
  panel(midX, sy, midW, 40 * U);
  var vf = G.car.vx * Math.cos(G.car.ang) + G.car.vy * Math.sin(G.car.ang);
  var gear = vf < -5 ? 'R' : G.nitroOn ? 'N2O' : G.car.drifting ? 'DRIFT' : G.car.speed < 8 ? 'N' : String(clamp(Math.floor(G.car.speed / (G.phys.maxSpeed / 5)) + 1, 1, 6));
  txt(String(Math.round(G.car.speed * 0.28)), midX + 12 * U, sy + 20 * U, 24 * U, '#eef3fb', 'left', 800);
  txt('KM/H', midX + 84 * U, sy + 26 * U, 9 * U, '#8fa6c6', 'left', 600);
  txt(gear, midX + midW - 12 * U, sy + 20 * U, 11 * U, '#8fdcff', 'right', 800);
  var ny = sy - 20 * U;
  panel(midX, ny, midW, 14 * U, 7 * U);
  var ng = ctx.createLinearGradient(midX, 0, midX + midW, 0);
  ng.addColorStop(0, '#22d3ee'); ng.addColorStop(.5, '#3b82f6'); ng.addColorStop(1, '#a855f7');
  ctx.fillStyle = ng;
  roundRect(ctx, midX + 2 * U, ny + 2 * U, (midW - 4 * U) * G.nitro / 100, 10 * U, 5 * U); ctx.fill();
  txt('NITRO', midX + 8 * U, ny + 7 * U, 7.5 * U, 'rgba(255,255,255,.9)', 'left', 800);
  // 漂移得分居中显示在氮气条上方，不占用左右按钮区
  if (G.car.drifting) txt('DRIFT +' + Math.round(G.driftScore), VW / 2, ny - 12 * U, 12 * U, '#ffd166', 'center', 800);
}

/* SECTION: ui-touch
 * 布局原则：以拇指自然落点为圆心做弧形排布，不再排成一长条横排。
 * 右手拇指自然停在右下角，故「油门」放最靠角落且半径最大（常按、要稳）；
 * 刹车在油门正上方（拇指上抬即可），氮气在油门左侧，漂移再往左上，
 * 四个键沿弧线展开，拇指小幅移动就能覆盖，不用横着找键。
 * 全部改为圆形按钮 + 圆形命中判定，矩形包围盒会互相压住导致误触。
 */
function drawTouch(zones) {
  var pad = 14 * U;
  var gR = 50 * U;   // 油门：最大、最靠角落
  var bR = 34 * U;   // 刹车
  var nR = 34 * U;   // 氮气
  var dR = 36 * U;   // 漂移

  // —— 右手组 ——
  var gx = VW - pad - gR, gy = VH - pad - gR;
  touchCircle(zones, 'gas', gx, gy, gR, '油门', IN.isHeld('gas'), '#46a0ff');
  // 刹车：油门正上方
  touchCircle(zones, 'brake', gx, gy - gR - 10 * U - bR, bR, '刹车', IN.isHeld('brake'), '#ff7a5a');
  // 氮气：油门左侧
  var nx = gx - gR - 12 * U - nR, ny = gy + gR * 0.12;
  touchCircle(zones, 'nitro', nx, ny, nR, '氮气', IN.isHeld('nitro'), '#965aff');
  // 漂移：氮气再往左上，形成弧线
  touchCircle(zones, 'drift', nx - 10 * U, ny - nR - 12 * U - dR, dR, '漂移', IN.isHeld('drift'), '#ffaa3c');

  // —— 左手组：转向 ——
  var sR = 46 * U;
  var lx = pad + sR, ly = VH - pad - sR;
  touchCircle(zones, 'left', lx, ly, sR, '◀', IN.isHeld('left'), '#46a0ff');
  touchCircle(zones, 'right', lx + sR * 2 + 14 * U, ly, sR, '▶', IN.isHeld('right'), '#46a0ff');
}
function touchCircle(zones, act, cx, cy, r, label, active, color) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
  ctx.globalAlpha = active ? 0.8 : 1;
  ctx.fillStyle = active ? color : 'rgba(16,24,40,.55)';
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = active ? '#bfe6ff' : 'rgba(150,200,255,.32)';
  ctx.lineWidth = active ? 2.5 : 1.5;
  ctx.stroke();
  txt(label, cx, cy + 1, (r > 42 * U ? 17 : 14) * U, '#dfeaf8', 'center', 800);
  // 命中半径略放大，容忍拇指落点偏差
  zones.push({ cx: cx, cy: cy, r: r + 6 * U, hold: act });
}

/* SECTION: ui-overlays */
function drawCountdown() {
  var shown = Math.ceil(G.cd);
  var label = shown > 0 ? String(Math.min(3, shown)) : 'GO!';
  var t = 1 - (G.cd - Math.floor(G.cd));
  var scale = shown > 0 ? (1.6 - t * 0.6) : 1.2;
  ctx.save();
  ctx.translate(VW / 2, VH * 0.42);
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp(1.3 - t, 0.15, 1);
  txt(label, 0, 0, 72 * U, '#ffffff', 'center', 900);
  ctx.restore();
  // 合规要求：健康游戏忠告需在开始画面显著位置展示，不能只藏在说明页。
  // 开局倒计时属于开始画面，这里完整展示四句。
  drawHealthNotice();
}
function drawHealthNotice() {
  var lines = [
    '健康游戏忠告：抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。',
    '适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。'
  ];
  var y = VH * 0.74;
  for (var i = 0; i < lines.length; i++) {
    txt(lines[i], VW / 2, y + i * 15 * U, 10 * U, 'rgba(220,232,248,.82)', 'center', 600);
  }
}
function drawToasts(dt) {
  var y = VH * 0.2;
  for (var i = G.toasts.length - 1; i >= 0; i--) {
    var t = G.toasts[i];
    t.life -= dt;
    if (t.life <= 0) { G.toasts.splice(i, 1); continue; }
    var a = clamp(t.life / 0.3, 0, 1);
    var color = t.cls === 'good' ? '#7ef0c0' : t.cls === 'bad' ? '#ff9b9b' : t.cls === 'nitro' ? '#9fe8ff' : '#eef3fb';
    ctx.font = '700 ' + Math.round(13 * U) + 'px sans-serif';
    var tw = ctx.measureText(t.text).width + 32 * U;
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(12,18,30,.86)';
    roundRect(ctx, VW / 2 - tw / 2, y - 14 * U, tw, 28 * U, 14 * U); ctx.fill();
    txt(t.text, VW / 2, y, 13 * U, color, 'center', 700);
    ctx.globalAlpha = 1;
    y += 34 * U;
  }
}
function drawPause(zones) {
  ctx.fillStyle = 'rgba(4,7,14,.8)';
  ctx.fillRect(0, 0, VW, VH);
  var w = 340 * U, h = 200 * U, x = VW / 2 - w / 2, y = VH / 2 - h / 2;
  panel(x, y, w, h, 18 * U, 0.95);
  txt('已暂停', VW / 2, y + 34 * U, 22 * U, '#7ee8ff', 'center', 800);
  txt('已完成 ' + G.laps + '/' + G.needLaps + ' 圈 · 剩余 ' + fmtTime(Math.max(0, G.limitMs - G.raceMs)) + '，计时已冻结', VW / 2, y + 64 * U, 11 * U, '#8fa6c6', 'center', 600);
  var bw = w - 60 * U, bh = 38 * U, bx = x + 30 * U;
  button(zones, 'resume', bx, y + 86 * U, bw, bh, '继续比赛', true);
  button(zones, 'restart', bx, y + 86 * U + bh + 8 * U, (bw - 8 * U) / 2, bh, '重新开始', false);
  button(zones, 'quit', bx + (bw + 8 * U) / 2, y + 86 * U + bh + 8 * U, (bw - 8 * U) / 2, bh, '返回主菜单', false);
}
function drawResult(zones) {
  ctx.fillStyle = 'rgba(4,7,14,.85)';
  ctx.fillRect(0, 0, VW, VH);
  var fi = G.finishInfo;
  var map = MAPS[G.mapIdx];
  var allDone = fi.win && G.mapIdx === MAPS.length - 1;
  var w = Math.min(560 * U, VW - 30 * U), h = 280 * U, x = VW / 2 - w / 2, y = VH / 2 - h / 2;
  panel(x, y, w, h, 18 * U, 0.95);
  txt(fi.win ? (allDone ? MAPS.length + ' 境全通关！' : '关卡完成') : '时间耗尽', VW / 2, y + 30 * U, 22 * U, fi.win ? '#7ef0c0' : '#ff9b9b', 'center', 800);
  txt(map.name + ' · ' + CARS[G.carIdx].name + (fi.record ? ' · 新纪录！' : ''), VW / 2, y + 56 * U, 11 * U, fi.record ? '#7ef0c0' : '#8fdcff', 'center', 700);
  txt(fi.win ? stars(fi.stars) : '☆☆☆', VW / 2, y + 86 * U, 26 * U, '#ffd166', 'center', 800);
  var boxes = [
    ['总用时', fmtTime(G.raceMs, true)],
    ['最佳单圈', isFinite(G.bestLap) ? fmtTime(G.bestLap, true) : '--:--'],
    ['剩余时间', fmtTime(fi.left)],
    ['历史最佳', save.best[map.id] ? fmtTime(save.best[map.id], true) : '--:--']
  ];
  var bw2 = (w - 50 * U) / 4;
  for (var i = 0; i < 4; i++) {
    var bx = x + 20 * U + i * (bw2 + 10 * U);
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    roundRect(ctx, bx, y + 110 * U, bw2, 52 * U, 10 * U); ctx.fill();
    txt(boxes[i][0], bx + bw2 / 2, y + 126 * U, 9 * U, '#8fa6c6', 'center', 700);
    txt(boxes[i][1], bx + bw2 / 2, y + 146 * U, 13 * U, '#eef3fb', 'center', 800);
  }
  var tip = fi.win
    ? (allDone ? '你已征服全部 ' + MAPS.length + ' 张地图，可换车型重刷更快圈速。' : (fi.record ? '新纪录！下一张地图已解锁。' : '通关成功，试试更激进的漂移路线刷新纪录。'))
    : '提示：漂移积攒氮气，出弯立刻放氮气；宽路面无障碍，可大胆走内线切弯。';
  txt(tip, VW / 2, y + 184 * U, 10.5 * U, '#8fa6c6', 'center', 600);
  var bh = 40 * U, by2 = y + h - 60 * U;
  var btns = [];
  if (fi.win && G.mapIdx < MAPS.length - 1) btns.push(['next', '下一关', true]);
  btns.push(['replay', '重玩本关', !fi.win]);
  btns.push(['menu', '返回主菜单', false]);
  var totalW = w - 40 * U, each = (totalW - (btns.length - 1) * 10 * U) / btns.length;
  for (i = 0; i < btns.length; i++) {
    button(zones, btns[i][0], x + 20 * U + i * (each + 10 * U), by2, each, bh, btns[i][1], btns[i][2]);
  }
}

/* SECTION: tap-dispatch */
function handleTaps() {
  var taps = IN.consumeTaps();
  for (var i = 0; i < taps.length; i++) {
    var t = taps[i];
    if (G.state === 'menu') {
      if (t === 'start') { startRace(save.map, save.car); return; }
      if (t === 'help') { G.state = 'help'; return; }
      if (t === 'sound') { save.sound = !save.sound; plat.setSoundOn(save.sound); plat.writeSave(save); continue; }
      if (t.indexOf('car:') === 0) { save.car = parseInt(t.slice(4), 10); plat.writeSave(save); continue; }
      if (t.indexOf('map:') === 0) {
        var mi = parseInt(t.slice(4), 10);
        if (mi < save.unlocked) { save.map = mi; plat.writeSave(save); ensureWorld(mi); }
        continue;
      }
    } else if (G.state === 'help') {
      if (t === 'helpBack') { G.state = 'menu'; return; }
    } else if (G.state === 'racing' || G.state === 'countdown') {
      if (t === 'pause') { pauseGame(); return; }
      if (t === 'sound') { save.sound = !save.sound; plat.setSoundOn(save.sound); plat.writeSave(save); continue; }
    } else if (G.state === 'paused') {
      if (t === 'resume') { resumeGame(); return; }
      if (t === 'restart') { startRace(G.mapIdx, G.carIdx); return; }
      if (t === 'quit') { toMenu(); return; }
    } else if (G.state === 'result') {
      if (t === 'next') {
        var ni = Math.min(MAPS.length - 1, G.mapIdx + 1);
        save.map = ni; plat.writeSave(save);
        startRace(ni, G.carIdx); return;
      }
      if (t === 'replay') { startRace(G.mapIdx, G.carIdx); return; }
      if (t === 'menu') { toMenu(); return; }
    }
  }
}

IN.onScroll(function (id, dx) {
  if (G.state !== 'menu') return;
  // 手指右移(dx>0)时列表内容应左移，故减去位移；带一点阻尼避免过冲
  if (id === 'cars') G.carScroll -= dx * 1.15;
  else if (id === 'maps') G.mapScroll -= dx * 1.15;
});

/* SECTION: loop */
var lastT = Date.now();
function frame() {
  requestAnimationFrame(frame);
  var now = Date.now();
  var dt = (now - lastT) / 1000;
  lastT = now;
  if (dt > 0.05) dt = 0.05;
  if (dt <= 0) return;
  G.time += dt;
  var prevSound = save.sound;
  handleTaps();
  if (save.sound !== prevSound) {
    if (save.sound) plat.resumeBGM(); else plat.pauseBGM();
  }

  var zones = [];
  if (G.state === 'countdown') {
    G.cd -= dt;
    var shown = Math.ceil(G.cd);
    if (shown !== G.cdShown) {
      G.cdShown = shown;
      plat.playSound(shown > 0 ? 'beep' : 'go');
    }
    if (G.cd <= -0.55) {
      G.state = 'racing';
      toast('出发！沿箭头方向跑满 ' + G.needLaps + ' 圈', 'good', 1600);
    }
    stepCamera(dt);
    renderWorld();
    drawHUD(zones); drawTouch(zones); drawCountdown(); drawToasts(dt);
  } else if (G.state === 'racing') {
    var steps = Math.max(1, Math.ceil(dt / 0.0167));
    var sub = dt / steps;
    for (var i = 0; i < steps; i++) stepCar(sub);
    G.raceMs += dt * 1000;
    G.lapMs += dt * 1000;
    stepLaps();
    if (G.state === 'racing' && G.raceMs >= G.limitMs) finishRace(false);
    for (i = G.particles.length - 1; i >= 0; i--) {
      var p = G.particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
      if (p.life <= 0) G.particles.splice(i, 1);
    }
    for (i = G.skids.length - 1; i >= 0; i--) {
      G.skids[i].life -= dt;
      if (G.skids[i].life <= 0) G.skids.splice(i, 1);
    }
    stepCamera(dt);
    renderWorld();
    if (G.state === 'racing') { drawHUD(zones); drawTouch(zones); drawToasts(dt); }
    else drawResult(zones);
  } else if (G.state === 'paused') {
    renderWorld();
    drawPause(zones);
  } else if (G.state === 'result') {
    stepCamera(dt);
    renderWorld();
    drawResult(zones);
  } else if (G.state === 'help') {
    renderWorld();
    drawHelp(zones);
  } else {
    // 菜单：背景沿赛道巡游
    ensureWorld(save.map);
    var T = G.track;
    G.menuS += dt * 26;
    var idx = Math.floor(G.menuS % T.n);
    var pp = T.pts[idx];
    G.car.x = pp.x; G.car.y = pp.y; G.car.ang = pp.ang;
    G.cam.x += (pp.x - G.cam.x) * clamp(3 * dt, 0, 1);
    G.cam.y += (pp.y - G.cam.y) * clamp(3 * dt, 0, 1);
    G.cam.ang += angDiff(pp.ang, G.cam.ang) * clamp(2.4 * dt, 0, 1);
    var bz = clamp(Math.min(VW, VH * 1.55) / 900, 0.52, 1.35) * 0.92;
    G.cam.zoom += (bz - G.cam.zoom) * clamp(2 * dt, 0, 1);
    G.phys = G.phys || D.carPhys(CARS[G.carIdx]);
    renderWorld();
    drawMenu(zones);
  }
  IN.setZones(zones);
}

/* SECTION: boot */
IN.bind();
ensureWorld(save.map);
G.phys = D.carPhys(CARS[save.car]);
requestAnimationFrame(frame);
