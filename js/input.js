/* SECTION: input
 * 触摸输入统一分发。
 * 关键设计：按 touch.identifier 绑定按钮，手指滑出按钮区域仍保持按下，
 * 避免漂移/氮气长按时因手指微移而断掉（DOM 版 pointerleave 的老问题）。
 */
'use strict';

var P = require('./platform.js').P;

var state = { left: false, right: false, gas: false, brake: false, drift: false, nitro: false };
// identifier -> 按钮 act
var touchOwner = {};
// 当前屏幕上的可点击区域（由 ui 每帧刷新）
var hitZones = [];
// 本帧产生的点击事件（一次性消费）
var taps = [];
// identifier -> {zoneId, startX, startY, moved}
var pressTrack = {};
var scrollTrack = {};

function resetState() {
  state.left = state.right = state.gas = state.brake = state.drift = state.nitro = false;
  touchOwner = {};
  pressTrack = {};
}

function setZones(zones) { hitZones = zones || []; }

function zoneAt(x, y) {
  // 后加入的优先（上层覆盖下层）
  for (var i = hitZones.length - 1; i >= 0; i--) {
    var z = hitZones[i];
    if (z.r !== undefined) {
      // 圆形热区：弧形排布时矩形包围盒会互相压住，必须按圆判定
      var dx = x - z.cx, dy = y - z.cy;
      if (dx * dx + dy * dy <= z.r * z.r) return z;
    } else if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
      return z;
    }
  }
  return null;
}

function recomputeHold() {
  state.left = state.right = state.gas = state.brake = state.drift = state.nitro = false;
  for (var id in touchOwner) {
    var act = touchOwner[id];
    if (Object.prototype.hasOwnProperty.call(state, act)) state[act] = true;
  }
}

function onTouchStart(e) {
  var list = e.changedTouches || [];
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    var x = t.clientX, y = t.clientY;
    var z = zoneAt(x, y);
    if (!z) continue;
    if (z.hold) {
      touchOwner[t.identifier] = z.hold;
      recomputeHold();
    } else if (z.scroll) {
      scrollTrack[t.identifier] = { id: z.scroll, lastX: x, lastY: y };
    } else if (z.tap) {
      pressTrack[t.identifier] = { tap: z.tap, x: x, y: y, moved: false };
    }
  }
}

function onTouchMove(e) {
  var list = e.changedTouches || [];
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    var sc = scrollTrack[t.identifier];
    if (sc) {
      var dx = t.clientX - sc.lastX, dy = t.clientY - sc.lastY;
      sc.lastX = t.clientX; sc.lastY = t.clientY;
      if (scrollHandler) scrollHandler(sc.id, dx, dy);
      continue;
    }
    var pr = pressTrack[t.identifier];
    if (pr) {
      if (Math.abs(t.clientX - pr.x) > 14 || Math.abs(t.clientY - pr.y) > 14) pr.moved = true;
    }
    // hold 类按钮不做区域校验：滑出仍保持按下，这是刻意的操控设计
  }
}

function onTouchEnd(e) {
  var list = e.changedTouches || [];
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    if (Object.prototype.hasOwnProperty.call(touchOwner, t.identifier)) {
      delete touchOwner[t.identifier];
      recomputeHold();
    }
    if (scrollTrack[t.identifier]) delete scrollTrack[t.identifier];
    var pr = pressTrack[t.identifier];
    if (pr) {
      if (!pr.moved) taps.push(pr.tap);
      delete pressTrack[t.identifier];
    }
  }
}

function onTouchCancel(e) {
  var list = e.changedTouches || [];
  for (var i = 0; i < list.length; i++) {
    var id = list[i].identifier;
    if (Object.prototype.hasOwnProperty.call(touchOwner, id)) delete touchOwner[id];
    if (scrollTrack[id]) delete scrollTrack[id];
    if (pressTrack[id]) delete pressTrack[id];
  }
  recomputeHold();
}

var scrollHandler = null;
function onScroll(fn) { scrollHandler = fn; }

function consumeTaps() {
  var out = taps;
  taps = [];
  return out;
}

function isHeld(act) { return !!state[act]; }

function bind() {
  wx.onTouchStart(onTouchStart);
  wx.onTouchMove(onTouchMove);
  wx.onTouchEnd(onTouchEnd);
  wx.onTouchCancel(onTouchCancel);
}

module.exports = {
  bind: bind, setZones: setZones, consumeTaps: consumeTaps,
  isHeld: isHeld, onScroll: onScroll, resetState: resetState, state: state
};
