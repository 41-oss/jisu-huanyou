/* SECTION: sprites
 * 车辆 / 植被 / 地标 的矢量绘制，自 v1 基线原样移植。
 * 全部为 Canvas 2D 绘制，零图片资源，包体极小。
 */
'use strict';

var D = require('./data.js');
var TAU = D.TAU, roundRect = D.roundRect;

/* SECTION: car-render */
function drawCar(c, car, opt) {
  var L = 46, W = 23;
  var s = opt.scale || 1;
  c.save(); c.scale(s, s);
  if (opt.shadow !== false) {
    c.fillStyle = 'rgba(0,0,0,.3)';
    c.beginPath(); c.ellipse(3, 5, W * .62, L * .56, 0, 0, TAU); c.fill();
  }
  function wheel(x, y, w, h, steer) {
    c.save(); c.translate(x, y); if (steer) c.rotate(steer);
    c.fillStyle = '#15181d'; roundRect(c, -w / 2, -h / 2, w, h, 3); c.fill();
    c.fillStyle = car.rim; roundRect(c, -w / 2 + 1.4, -h / 2 + 2.4, w - 2.8, h - 4.8, 2); c.fill();
    c.restore();
  }
  var st = (opt.steer || 0) * 0.42;
  var sh = car.shape, g, i;

  if (sh === 'open') {
    wheel(-W * .78, -L * .42, 8, 15, st); wheel(W * .78, -L * .42, 8, 15, st);
    wheel(-W * .82, L * .40, 10, 17, 0); wheel(W * .82, L * .40, 10, 17, 0);
    c.fillStyle = car.body2; roundRect(c, -W * .34, -L * .5, W * .68, L, 8); c.fill();
    c.fillStyle = car.body; roundRect(c, -W * .26, -L * .34, W * .52, L * .74, 7); c.fill();
    c.fillStyle = car.accent; roundRect(c, -W * .95, -L * .62, W * 1.9, 7, 3); c.fill();
    roundRect(c, -W * .8, L * .5, W * 1.6, 8, 3); c.fill();
    c.fillStyle = car.glass; c.beginPath(); c.ellipse(0, -L * .04, 6.5, 10, 0, 0, TAU); c.fill();
    c.fillStyle = car.accent; c.fillRect(-2, -L * .5, 4, L * .3);
  } else if (sh === 'buggy') {
    wheel(-W * .72, -L * .38, 11, 18, st); wheel(W * .72, -L * .38, 11, 18, st);
    wheel(-W * .74, L * .38, 12, 19, 0); wheel(W * .74, L * .38, 12, 19, 0);
    c.fillStyle = car.body2; roundRect(c, -W * .56, -L * .46, W * 1.12, L * .94, 7); c.fill();
    c.fillStyle = car.body; roundRect(c, -W * .48, -L * .3, W * .96, L * .56, 6); c.fill();
    c.fillStyle = car.glass; roundRect(c, -W * .38, -L * .22, W * .76, L * .26, 4); c.fill();
    c.strokeStyle = car.accent; c.lineWidth = 2.6;
    c.strokeRect(-W * .44, -L * .26, W * .88, L * .58);
    c.beginPath(); c.moveTo(-W * .44, -L * .26); c.lineTo(W * .44, L * .32); c.stroke();
    c.fillStyle = '#ffe9a8';
    for (i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * 7, -L * .48, 3, 0, TAU); c.fill(); }
  } else if (sh === 'capsule') {
    wheel(-W * .62, -L * .36, 8, 15, st); wheel(W * .62, -L * .36, 8, 15, st);
    wheel(-W * .64, L * .36, 9, 16, 0); wheel(W * .64, L * .36, 9, 16, 0);
    g = c.createLinearGradient(0, -L * .5, 0, L * .5);
    g.addColorStop(0, car.body); g.addColorStop(1, car.body2);
    c.fillStyle = g; roundRect(c, -W * .52, -L * .52, W * 1.04, L * 1.04, 13); c.fill();
    c.fillStyle = car.glass; roundRect(c, -W * .38, -L * .3, W * .76, L * .46, 9); c.fill();
    c.strokeStyle = car.accent; c.lineWidth = 2;
    roundRect(c, -W * .52, -L * .52, W * 1.04, L * 1.04, 13); c.stroke();
    c.beginPath(); c.moveTo(-W * .5, L * .34); c.lineTo(W * .5, L * .34); c.stroke();
  } else if (sh === 'box') {
    wheel(-W * .66, -L * .36, 10, 17, st); wheel(W * .66, -L * .36, 10, 17, st);
    wheel(-W * .68, L * .36, 11, 18, 0); wheel(W * .68, L * .36, 11, 18, 0);
    c.fillStyle = car.body2; roundRect(c, -W * .58, -L * .5, W * 1.16, L, 6); c.fill();
    c.fillStyle = car.body; roundRect(c, -W * .52, -L * .46, W * 1.04, L * .92, 5); c.fill();
    c.fillStyle = car.accent;
    c.fillRect(-7, -L * .48, 4.5, L * .96); c.fillRect(2.5, -L * .48, 4.5, L * .96);
    c.fillStyle = car.glass; roundRect(c, -W * .42, -L * .2, W * .84, L * .3, 4); c.fill();
    roundRect(c, -W * .4, L * .16, W * .8, L * .18, 3); c.fill();
    c.fillStyle = '#2b2f36'; roundRect(c, -8, -L * .44, 16, 10, 3); c.fill();
  } else if (sh === 'hatch') {
    wheel(-W * .64, -L * .34, 9, 16, st); wheel(W * .64, -L * .34, 9, 16, st);
    wheel(-W * .66, L * .34, 10, 17, 0); wheel(W * .66, L * .34, 10, 17, 0);
    c.fillStyle = car.body2; roundRect(c, -W * .56, -L * .46, W * 1.12, L * .94, 8); c.fill();
    c.fillStyle = car.body; roundRect(c, -W * .5, -L * .42, W, L * .86, 7); c.fill();
    c.fillStyle = car.accent; c.fillRect(-W * .5, -L * .06, W, 5);
    c.fillStyle = car.glass; roundRect(c, -W * .4, -L * .24, W * .8, L * .26, 4); c.fill();
    roundRect(c, -W * .38, L * .1, W * .76, L * .2, 4); c.fill();
    if (car.roof) {
      c.fillStyle = '#2b2f36'; roundRect(c, -12, -L * .5, 24, 7, 3); c.fill();
      c.fillStyle = '#ffe9a8';
      for (i = -1.5; i <= 1.5; i++) { c.beginPath(); c.arc(i * 6, -L * .465, 2.4, 0, TAU); c.fill(); }
    }
  } else {
    wheel(-W * .64, -L * .36, 9, 16, st); wheel(W * .64, -L * .36, 9, 16, st);
    wheel(-W * .68, L * .34, 11, 18, 0); wheel(W * .68, L * .34, 11, 18, 0);
    c.fillStyle = car.body2;
    c.beginPath(); c.moveTo(0, -L * .56); c.lineTo(W * .56, -L * .18); c.lineTo(W * .6, L * .42);
    c.lineTo(-W * .6, L * .42); c.lineTo(-W * .56, -L * .18); c.closePath(); c.fill();
    g = c.createLinearGradient(0, -L * .5, 0, L * .45);
    g.addColorStop(0, car.body); g.addColorStop(1, car.body2);
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, -L * .5); c.lineTo(W * .48, -L * .16); c.lineTo(W * .52, L * .36);
    c.lineTo(-W * .52, L * .36); c.lineTo(-W * .48, -L * .16); c.closePath(); c.fill();
    c.fillStyle = car.glass;
    c.beginPath(); c.moveTo(-W * .34, -L * .14); c.lineTo(W * .34, -L * .14); c.lineTo(W * .28, L * .08); c.lineTo(-W * .28, L * .08); c.closePath(); c.fill();
    if (car.stripes === 2) { c.fillStyle = car.accent; c.fillRect(-5, -L * .46, 3.4, L * .8); c.fillRect(1.6, -L * .46, 3.4, L * .8); }
  }

  if (car.spoiler === 2) {
    c.fillStyle = car.body2; roundRect(c, -W * .62, L * .42, W * 1.24, 6, 2); c.fill();
    c.fillStyle = car.accent; c.fillRect(-W * .62, L * .42, W * 1.24, 2);
  } else if (car.spoiler === 1) {
    c.fillStyle = car.body2; roundRect(c, -W * .5, L * .4, W, 4, 2); c.fill();
  }
  if (car.lights > 0) {
    c.fillStyle = '#fff3c4';
    if (sh !== 'buggy') {
      roundRect(c, -W * .44, -L * .5, 8, 4, 2); c.fill();
      roundRect(c, W * .44 - 8, -L * .5, 8, 4, 2); c.fill();
    }
    c.fillStyle = opt.brake ? '#ff4d4d' : '#8c2020';
    roundRect(c, -W * .46, L * .40, 9, 3.6, 2); c.fill();
    roundRect(c, W * .46 - 9, L * .40, 9, 3.6, 2); c.fill();
  }
  if (opt.nitro) {
    var fl = 16 + Math.random() * 16;
    var ng = c.createLinearGradient(0, L * .45, 0, L * .45 + fl);
    ng.addColorStop(0, 'rgba(180,240,255,.95)'); ng.addColorStop(.4, 'rgba(90,170,255,.7)'); ng.addColorStop(1, 'rgba(150,80,255,0)');
    c.fillStyle = ng;
    c.beginPath(); c.moveTo(-7, L * .45); c.lineTo(7, L * .45); c.lineTo(0, L * .45 + fl); c.closePath(); c.fill();
  }
  c.restore();
}

/* SECTION: trees */
function drawTree(c, kind, sc, v, theme) {
  c.save(); c.scale(sc, sc);
  var i, a;
  function shadow() { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(6, 8, 22, 14, 0, 0, TAU); c.fill(); }

  if (kind === 'round' || kind === 'pine' || kind === 'jungle' || kind === 'bush' || kind === 'fern') {
    shadow();
    c.fillStyle = '#6b4a2a'; c.fillRect(-3, -2, 6, 12);
    if (kind === 'pine') {
      for (i = 0; i < 3; i++) {
        c.fillStyle = i === 0 ? '#2f6b3c' : i === 1 ? '#387a45' : '#43904f';
        c.beginPath(); c.moveTo(0, -30 + i * 9); c.lineTo(17 - i * 3, -6 + i * 9); c.lineTo(-17 + i * 3, -6 + i * 9); c.closePath(); c.fill();
      }
    } else if (kind === 'jungle') {
      var g = ['#1f6b40', '#2b8a51', '#37a35f'];
      for (i = 0; i < 5; i++) {
        a = i / 5 * TAU + v;
        c.fillStyle = g[i % 3];
        c.beginPath(); c.ellipse(Math.cos(a) * 13, Math.sin(a) * 11 - 8, 16, 12, a, 0, TAU); c.fill();
      }
      c.fillStyle = '#48b56e'; c.beginPath(); c.arc(0, -10, 12, 0, TAU); c.fill();
    } else if (kind === 'fern') {
      c.strokeStyle = '#3f9c5c'; c.lineWidth = 3;
      for (i = 0; i < 6; i++) {
        a = i / 6 * TAU + v;
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a) * 22, Math.sin(a) * 22); c.stroke();
      }
    } else if (kind === 'bush') {
      c.fillStyle = '#4f9e5e'; c.beginPath(); c.arc(-7, -4, 11, 0, TAU); c.arc(7, -3, 10, 0, TAU); c.arc(0, -11, 11, 0, TAU); c.fill();
    } else {
      c.fillStyle = v > .5 ? '#3f8b45' : '#4f9c50';
      c.beginPath(); c.arc(-9, -6, 14, 0, TAU); c.arc(9, -4, 13, 0, TAU); c.arc(0, -16, 15, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.arc(-4, -18, 7, 0, TAU); c.fill();
    }
  } else if (kind === 'cactus') {
    shadow();
    c.fillStyle = '#3d7a4a'; roundRect(c, -7, -34, 14, 44, 7); c.fill();
    roundRect(c, -22, -22, 11, 22, 5); c.fill(); roundRect(c, 11, -28, 11, 24, 5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.16)'; roundRect(c, -4, -30, 4, 34, 2); c.fill();
  } else if (kind === 'palm' || kind === 'palmDry') {
    shadow();
    c.strokeStyle = kind === 'palm' ? '#8a6a3c' : '#9c7b46'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(6, -14, 2, -32); c.stroke();
    var col = kind === 'palm' ? ['#2f9e5f', '#37b06b'] : ['#8fa24a', '#a3b45c'];
    for (i = 0; i < 7; i++) {
      a = i / 7 * TAU + v;
      c.fillStyle = col[i % 2];
      c.beginPath(); c.moveTo(2, -32);
      c.quadraticCurveTo(2 + Math.cos(a) * 20, -32 + Math.sin(a) * 16, 2 + Math.cos(a) * 34, -30 + Math.sin(a) * 26);
      c.quadraticCurveTo(2 + Math.cos(a) * 18, -30 + Math.sin(a) * 12, 2, -32); c.fill();
    }
    c.fillStyle = '#c98b3a'; c.beginPath(); c.arc(2, -30, 4, 0, TAU); c.fill();
  } else if (kind === 'rock' || kind === 'rocksmall') {
    var rs = kind === 'rock' ? 1 : 0.42;
    c.scale(rs, rs);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(5, 10, 24, 13, 0, 0, TAU); c.fill();
    // 是否雪地岩石由配置标记决定，不再靠主题背景色反推（避免改色号后效果静默丢失）
    var snowRock = !!(theme && theme.ice);
    c.fillStyle = theme.bg === '#d9a441' ? '#b08a52' : snowRock ? '#8fa0b5' : '#7c8794';
    c.beginPath(); c.moveTo(-22, 10); c.lineTo(-14, -14); c.lineTo(4, -20); c.lineTo(20, -6); c.lineTo(16, 12); c.closePath(); c.fill();
    c.fillStyle = snowRock ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.18)';
    c.beginPath(); c.moveTo(-14, -14); c.lineTo(4, -20); c.lineTo(0, -4); c.closePath(); c.fill();
    if (snowRock) { c.fillStyle = '#f6fbff'; c.beginPath(); c.moveTo(-14, -14); c.lineTo(4, -20); c.lineTo(10, -13); c.lineTo(-6, -8); c.closePath(); c.fill(); }
  } else if (kind === 'post') {
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-3, 2, 10, 5);
    c.fillStyle = '#e8eef6'; c.fillRect(-3, -14, 6, 18);
    c.fillStyle = '#e04b4b'; c.fillRect(-3, -14, 6, 6);
  } else if (kind === 'buoy') {
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(3, 5, 10, 6, 0, 0, TAU); c.fill();
    c.fillStyle = '#ff6b6b'; c.beginPath(); c.arc(0, -3, 8, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-8, -5, 16, 4);
  } else if (kind === 'snowpine') {
    // 雪松：三层塔形 + 每层积雪檐口 + 高光与雪点，比绿松更精致
    c.fillStyle = 'rgba(90,120,160,.28)'; c.beginPath(); c.ellipse(6, 8, 22, 14, 0, 0, TAU); c.fill();
    c.fillStyle = '#5d4630'; c.fillRect(-3, -2, 6, 12);
    var tiers = [[34, -8, '#28505f'], [28, 2, '#2f6172'], [21, 12, '#3a7486']];
    for (i = 0; i < 3; i++) {
      var tw = tiers[i][0], ty = tiers[i][1];
      c.fillStyle = tiers[i][2];
      c.beginPath(); c.moveTo(0, ty - 26); c.lineTo(tw, ty); c.lineTo(-tw, ty); c.closePath(); c.fill();
      c.fillStyle = '#f6fbff';
      c.beginPath(); c.moveTo(0, ty - 26); c.lineTo(tw * .82, ty - 5);
      c.quadraticCurveTo(tw * .4, ty - 10, 0, ty - 6);
      c.quadraticCurveTo(-tw * .4, ty - 10, -tw * .82, ty - 5); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)';
      c.beginPath(); c.moveTo(0, ty - 26); c.lineTo(-tw * .5, ty - 9); c.lineTo(0, ty - 12); c.closePath(); c.fill();
    }
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -60, 3.4, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (i = 0; i < 4; i++) { a = v * TAU + i * 1.7; c.beginPath(); c.arc(Math.cos(a) * (8 + i * 4), -4 - i * 12, 1.6, 0, TAU); c.fill(); }
  } else if (kind === 'snowround') {
    // 雪覆圆树：白冠 + 底部冷影 + 顶部高光
    c.fillStyle = 'rgba(90,120,160,.28)'; c.beginPath(); c.ellipse(6, 8, 22, 14, 0, 0, TAU); c.fill();
    c.fillStyle = '#5d4630'; c.fillRect(-3, -2, 6, 12);
    c.fillStyle = '#e8f1fa';
    c.beginPath(); c.arc(-9, -6, 14, 0, TAU); c.arc(9, -4, 13, 0, TAU); c.arc(0, -16, 15, 0, TAU); c.fill();
    c.fillStyle = 'rgba(150,180,215,.35)';
    c.beginPath(); c.arc(-9, -1, 10, 0, Math.PI); c.arc(9, 1, 9, 0, Math.PI); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-3, -19, 8, 0, TAU); c.fill();
  } else if (kind === 'crystal') {
    // 冰晶簇：三根半透明冰棱 + 白色棱线 + 地面光晕
    c.fillStyle = 'rgba(120,200,255,.16)'; c.beginPath(); c.ellipse(0, 8, 20, 10, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(90,120,160,.25)'; c.beginPath(); c.ellipse(4, 8, 16, 8, 0, 0, TAU); c.fill();
    var shards = [[-9, 26, 7], [2, 38, 9], [11, 22, 6]];
    for (i = 0; i < 3; i++) {
      var sx = shards[i][0], shh = shards[i][1], sw = shards[i][2];
      c.fillStyle = i === 1 ? 'rgba(150,220,255,.9)' : 'rgba(120,195,245,.8)';
      c.beginPath(); c.moveTo(sx - sw, 8); c.lineTo(sx, 8 - shh); c.lineTo(sx + sw, 8); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)';
      c.beginPath(); c.moveTo(sx - sw * .4, 8); c.lineTo(sx, 8 - shh); c.lineTo(sx, 8); c.closePath(); c.fill();
    }
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(2, -30, 1.8, 0, TAU); c.fill();
  } else if (kind === 'snowpost') {
    // 雪堆路标：圆头雪桩 + 红带 + 顶雪
    c.fillStyle = 'rgba(90,120,160,.25)'; c.beginPath(); c.ellipse(2, 5, 9, 5, 0, 0, TAU); c.fill();
    c.fillStyle = '#f4f8fc'; roundRect(c, -4, -14, 8, 19, 4); c.fill();
    c.fillStyle = '#e04b4b'; c.fillRect(-4, -8, 8, 5);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -14, 4.4, 0, TAU); c.fill();
  } else {
    // 兜底：未登记的景物类型画成灰色占位块并告警，
    // 这样拼错名称时能立刻看见，而不是静默什么都不画。
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('[sprites] 未登记的植被类型: ' + kind);
    }
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(4, 6, 14, 8, 0, 0, TAU); c.fill();
    c.fillStyle = '#8d94a0'; roundRect(c, -10, -22, 20, 28, 5); c.fill();
    c.fillStyle = '#ffd166';
    c.beginPath(); c.moveTo(0, -18); c.lineTo(4, -10); c.lineTo(-4, -10); c.closePath(); c.fill();
  }
  c.restore();
}

/* SECTION: landmarks */
function drawLandmark(c, L) {
  c.save(); c.translate(L.x, L.y); c.rotate(L.rot); c.scale(L.sc, L.sc);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(8, 14, 70, 40, 0, 0, TAU); c.fill();
  var k = L.kind, i, t;
  if (k === 'windmill') {
    c.fillStyle = '#e6dcc3'; c.beginPath(); c.moveTo(-22, 30); c.lineTo(-13, -34); c.lineTo(13, -34); c.lineTo(22, 30); c.closePath(); c.fill();
    c.fillStyle = '#a8452f'; c.beginPath(); c.moveTo(-16, -34); c.lineTo(0, -52); c.lineTo(16, -34); c.closePath(); c.fill();
    c.save(); c.translate(0, -36); c.rotate(L.v * TAU);
    c.fillStyle = '#f6f1e2';
    for (i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(-4, -6, 8, -46); }
    c.restore();
    c.fillStyle = '#6b4a2a'; c.beginPath(); c.arc(0, -36, 5, 0, TAU); c.fill();
  } else if (k === 'barn') {
    c.fillStyle = '#b23a2f'; roundRect(c, -52, -26, 104, 60, 6); c.fill();
    c.fillStyle = '#8c2a22'; c.beginPath(); c.moveTo(-58, -26); c.lineTo(0, -56); c.lineTo(58, -26); c.closePath(); c.fill();
    c.fillStyle = '#f2e6cf'; c.fillRect(-16, -4, 32, 38);
    c.strokeStyle = '#b23a2f'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-16, -4); c.lineTo(16, 34); c.moveTo(16, -4); c.lineTo(-16, 34); c.stroke();
  } else if (k === 'silo') {
    c.fillStyle = '#cfd6dd'; roundRect(c, -22, -46, 44, 82, 10); c.fill();
    c.fillStyle = '#9aa5b1'; c.beginPath(); c.ellipse(0, -46, 22, 12, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 2;
    for (i = -30; i < 34; i += 12) { c.beginPath(); c.moveTo(-22, i); c.lineTo(22, i); c.stroke(); }
  } else if (k === 'pyramid') {
    c.fillStyle = '#c99a4a'; c.beginPath(); c.moveTo(-72, 40); c.lineTo(0, -66); c.lineTo(72, 40); c.closePath(); c.fill();
    c.fillStyle = '#e0b968'; c.beginPath(); c.moveTo(-72, 40); c.lineTo(0, -66); c.lineTo(0, 40); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(90,60,20,.35)'; c.lineWidth = 2;
    for (i = 1; i < 5; i++) { t = i / 5; c.beginPath(); c.moveTo(-72 * (1 - t), 40 - 106 * t); c.lineTo(72 * (1 - t), 40 - 106 * t); c.stroke(); }
  } else if (k === 'tent') {
    c.fillStyle = '#8c5a3c'; c.beginPath(); c.moveTo(-48, 30); c.lineTo(0, -40); c.lineTo(48, 30); c.closePath(); c.fill();
    c.fillStyle = '#c98b5a'; c.beginPath(); c.moveTo(-48, 30); c.lineTo(0, -40); c.lineTo(0, 30); c.closePath(); c.fill();
    c.fillStyle = '#3a2418'; c.beginPath(); c.moveTo(-12, 30); c.lineTo(0, -4); c.lineTo(12, 30); c.closePath(); c.fill();
  } else if (k === 'arch') {
    c.fillStyle = '#b8874a'; roundRect(c, -62, -30, 30, 74, 12); c.fill(); roundRect(c, 32, -40, 32, 84, 12); c.fill();
    c.fillStyle = '#c99a5c'; roundRect(c, -60, -52, 124, 28, 14); c.fill();
  } else if (k === 'temple') {
    c.fillStyle = '#6f7a6a'; roundRect(c, -60, -10, 120, 50, 6); c.fill();
    c.fillStyle = '#87917f'; roundRect(c, -44, -40, 88, 34, 5); c.fill();
    c.fillStyle = '#9aa58c'; c.beginPath(); c.moveTo(-52, -40); c.lineTo(0, -74); c.lineTo(52, -40); c.closePath(); c.fill();
    c.fillStyle = '#2c3a2c'; roundRect(c, -12, 6, 24, 34, 4); c.fill();
    c.fillStyle = 'rgba(90,200,140,.35)'; c.fillRect(-60, 30, 120, 10);
  } else if (k === 'hut') {
    c.fillStyle = '#8a6a44'; roundRect(c, -34, -6, 68, 42, 5); c.fill();
    c.fillStyle = '#4f7a3a'; c.beginPath(); c.moveTo(-46, -6); c.lineTo(0, -46); c.lineTo(46, -6); c.closePath(); c.fill();
    c.fillStyle = '#3c2a1a'; c.fillRect(-9, 10, 18, 26);
  } else if (k === 'bridge') {
    c.fillStyle = '#7a5a38'; roundRect(c, -76, -14, 152, 30, 6); c.fill();
    c.strokeStyle = '#5d4227'; c.lineWidth = 4;
    for (i = -70; i <= 70; i += 14) { c.beginPath(); c.moveTo(i, -14); c.lineTo(i, 16); c.stroke(); }
    c.fillStyle = '#9a7448'; c.fillRect(-80, -22, 8, 46); c.fillRect(72, -22, 8, 46);
  } else if (k === 'lighthouse') {
    c.fillStyle = '#f4f6fa'; c.beginPath(); c.moveTo(-24, 44); c.lineTo(-14, -52); c.lineTo(14, -52); c.lineTo(24, 44); c.closePath(); c.fill();
    c.fillStyle = '#e04b4b';
    for (i = 0; i < 3; i++) { c.fillRect(-22 + i * 1.5, -34 + i * 30, 44 - i * 3, 14); }
    c.fillStyle = '#2b3444'; roundRect(c, -16, -70, 32, 20, 5); c.fill();
    c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(0, -60, 8, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,224,138,.22)'; c.beginPath(); c.moveTo(0, -60); c.lineTo(96, -96); c.lineTo(96, -24); c.closePath(); c.fill();
  } else if (k === 'pier') {
    c.fillStyle = '#a8825a'; roundRect(c, -90, -16, 180, 34, 5); c.fill();
    c.strokeStyle = '#7d5f3c'; c.lineWidth = 3;
    for (i = -84; i <= 84; i += 12) { c.beginPath(); c.moveTo(i, -16); c.lineTo(i, 18); c.stroke(); }
    c.fillStyle = '#6b4f30';
    for (i = -78; i <= 78; i += 39) { c.fillRect(i, 14, 8, 22); }
    c.fillStyle = '#f2f4f8'; c.beginPath(); c.moveTo(60, -18); c.lineTo(86, -40); c.lineTo(86, -18); c.closePath(); c.fill();
  } else if (k === 'umbrella') {
    c.fillStyle = '#c9b48a'; c.fillRect(-3, -6, 6, 40);
    var cols = ['#ff6b6b', '#ffd166', '#4fd1ff', '#f7f7f7'];
    for (i = 0; i < 8; i++) {
      c.fillStyle = cols[i % 4];
      c.beginPath(); c.moveTo(0, -8); c.arc(0, -8, 40, i / 8 * TAU, (i + 1) / 8 * TAU); c.closePath(); c.fill();
    }
    c.fillStyle = '#e8d5a3'; c.beginPath(); c.ellipse(-40, 30, 26, 12, .3, 0, TAU); c.fill();
  } else if (k === 'chalet') {
    // 高山木屋：原木墙 + 厚雪屋顶 + 暖窗 + 炊烟
    c.fillStyle = '#7a5230'; roundRect(c, -46, -8, 92, 46, 5); c.fill();
    c.strokeStyle = 'rgba(60,38,20,.5)'; c.lineWidth = 2;
    for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-46, 2 + i * 10); c.lineTo(46, 2 + i * 10); c.stroke(); }
    c.fillStyle = '#5d3d22'; c.beginPath(); c.moveTo(-54, -8); c.lineTo(0, -46); c.lineTo(54, -8); c.closePath(); c.fill();
    c.fillStyle = '#f6fbff'; c.beginPath(); c.moveTo(-54, -8); c.lineTo(0, -46); c.lineTo(54, -8);
    c.lineTo(46, -8); c.lineTo(0, -38); c.lineTo(-46, -8); c.closePath(); c.fill();
    c.fillStyle = '#f6fbff'; roundRect(c, -56, -12, 112, 8, 4); c.fill();
    c.fillStyle = '#ffd98a'; roundRect(c, -30, 4, 20, 18, 3); c.fill(); roundRect(c, 10, 4, 20, 18, 3); c.fill();
    c.strokeStyle = '#5d3d22'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-20, 4); c.lineTo(-20, 22); c.moveTo(-30, 13); c.lineTo(-10, 13);
    c.moveTo(20, 4); c.lineTo(20, 22); c.moveTo(10, 13); c.lineTo(30, 13); c.stroke();
    c.fillStyle = '#4a3018'; roundRect(c, -8, 12, 16, 26, 3); c.fill();
    c.fillStyle = '#8c6a4a'; c.fillRect(26, -40, 10, 16);
    c.fillStyle = '#f6fbff'; c.fillRect(24, -44, 14, 5);
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.beginPath(); c.arc(31, -52, 4, 0, TAU); c.arc(35, -60, 5, 0, TAU); c.arc(30, -68, 6, 0, TAU); c.fill();
  } else if (k === 'snowlodge') {
    // 雪顶旅馆：双层主楼 + 连续雪檐 + 一排暖窗 + 门口红灯
    c.fillStyle = '#9aa7b8'; roundRect(c, -60, -18, 120, 56, 6); c.fill();
    c.fillStyle = '#b8c4d4'; roundRect(c, -44, -44, 88, 30, 5); c.fill();
    c.fillStyle = '#f6fbff';
    c.beginPath(); c.moveTo(-52, -44); c.lineTo(0, -72); c.lineTo(52, -44); c.closePath(); c.fill();
    roundRect(c, -64, -22, 128, 8, 4); c.fill();
    c.fillStyle = '#ffd98a';
    for (i = -2; i <= 2; i++) { roundRect(c, i * 22 - 7, -6, 14, 16, 3); c.fill(); }
    roundRect(c, -30, -38, 14, 12, 3); c.fill(); roundRect(c, -7, -38, 14, 12, 3); c.fill(); roundRect(c, 16, -38, 14, 12, 3); c.fill();
    c.fillStyle = '#3c4656'; roundRect(c, -10, 16, 20, 22, 3); c.fill();
    c.fillStyle = '#e04b4b'; c.beginPath(); c.arc(-16, 12, 3, 0, TAU); c.arc(16, 12, 3, 0, TAU); c.fill();
  } else if (k === 'cablecar') {
    // 缆车站：支架 + 斜缆绳 + 两节吊厢
    c.fillStyle = '#6b7686'; c.fillRect(-64, -60, 8, 96); c.fillRect(56, -60, 8, 96);
    c.fillStyle = '#f6fbff'; c.fillRect(-66, -64, 12, 6); c.fillRect(54, -64, 12, 6);
    c.strokeStyle = '#39424e'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-60, -56); c.quadraticCurveTo(0, -40, 60, -56); c.stroke();
    var cabins = [[-24, -49, '#e04b4b'], [22, -49, '#46a0ff']];
    for (i = 0; i < 2; i++) {
      var cbx = cabins[i][0], cby = cabins[i][1];
      c.strokeStyle = '#39424e'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(cbx, cby); c.lineTo(cbx, cby + 10); c.stroke();
      c.fillStyle = cabins[i][2]; roundRect(c, cbx - 12, cby + 10, 24, 22, 5); c.fill();
      c.fillStyle = '#dff2ff'; roundRect(c, cbx - 8, cby + 14, 16, 9, 3); c.fill();
      c.fillStyle = '#f6fbff'; roundRect(c, cbx - 12, cby + 8, 24, 5, 2); c.fill();
    }
    c.fillStyle = '#8c97a8'; roundRect(c, -20, 24, 40, 14, 4); c.fill();
  } else if (k === 'snowman') {
    // 大雪人：三球身 + 围巾礼帽 + 胡萝卜鼻 + 树枝手
    c.fillStyle = 'rgba(90,120,160,.3)'; c.beginPath(); c.ellipse(6, 34, 34, 12, 0, 0, TAU); c.fill();
    c.fillStyle = '#eef5fc'; c.beginPath(); c.arc(0, 16, 26, 0, TAU); c.fill();
    c.fillStyle = '#f6fbff'; c.beginPath(); c.arc(0, -14, 19, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -40, 13, 0, TAU); c.fill();
    c.fillStyle = 'rgba(150,180,215,.3)'; c.beginPath(); c.arc(6, 20, 18, -.4, 1.6); c.arc(5, -12, 13, -.4, 1.6); c.fill();
    c.strokeStyle = '#5d4630'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-18, -16); c.lineTo(-36, -28); c.moveTo(-30, -24); c.lineTo(-34, -34);
    c.moveTo(18, -16); c.lineTo(36, -28); c.moveTo(30, -24); c.lineTo(34, -34); c.stroke();
    c.fillStyle = '#e04b4b'; roundRect(c, -12, -28, 24, 7, 3); c.fill(); c.fillRect(4, -24, 7, 16);
    c.fillStyle = '#2b3444'; roundRect(c, -10, -58, 20, 10, 2); c.fill(); c.fillRect(-14, -50, 28, 4);
    c.fillStyle = '#20262e'; c.beginPath(); c.arc(-4, -42, 1.8, 0, TAU); c.arc(4, -42, 1.8, 0, TAU); c.fill();
    c.fillStyle = '#f4a261'; c.beginPath(); c.moveTo(0, -40); c.lineTo(12, -37); c.lineTo(0, -36); c.closePath(); c.fill();
    c.fillStyle = '#20262e';
    for (i = 0; i < 3; i++) { c.beginPath(); c.arc(0, -10 + i * 10, 1.8, 0, TAU); c.fill(); }
  } else if (k === 'icearch') {
    // 冰拱门：半透明冰柱 + 拱梁 + 垂挂冰锥 + 棱面高光
    c.fillStyle = 'rgba(140,205,250,.85)';
    roundRect(c, -58, -26, 22, 66, 8); c.fill(); roundRect(c, 36, -26, 22, 66, 8); c.fill();
    c.fillStyle = 'rgba(170,225,255,.9)'; roundRect(c, -62, -44, 124, 22, 10); c.fill();
    c.fillStyle = 'rgba(255,255,255,.65)';
    c.fillRect(-54, -22, 5, 56); c.fillRect(40, -22, 5, 56); c.fillRect(-58, -40, 116, 5);
    c.fillStyle = 'rgba(190,235,255,.9)';
    for (i = -2; i <= 2; i++) {
      c.beginPath(); c.moveTo(i * 24 - 5, -22); c.lineTo(i * 24, -8 + (i % 2 ? 4 : 0)); c.lineTo(i * 24 + 5, -22); c.closePath(); c.fill();
    }
    c.fillStyle = '#f6fbff'; roundRect(c, -64, -48, 128, 7, 3); c.fill();
  } else {
    // 兜底：未登记的地标画成带感叹号的灰色占位建筑并告警
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('[sprites] 未登记的地标类型: ' + k);
    }
    c.fillStyle = '#8d94a0'; roundRect(c, -46, -46, 92, 82, 8); c.fill();
    c.fillStyle = '#5f6673'; roundRect(c, -46, -46, 92, 14, 8); c.fill();
    c.fillStyle = '#ffd166';
    c.beginPath(); c.moveTo(0, -22); c.lineTo(8, -2); c.lineTo(-8, -2); c.closePath(); c.fill();
  }
  c.restore();
}

module.exports = { drawCar: drawCar, drawTree: drawTree, drawLandmark: drawLandmark };
