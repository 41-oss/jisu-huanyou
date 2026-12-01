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
// identifier -> {tap, x, y, moved, scrollId, lastX}
var pressTrack = {};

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

// 查找包含该点的滚动容器。
// 卡片的点击区后加入、在命中判定中优先，会把下方的滑动容器完全遮住；
// 因此滑动必须单独查询，不能依赖 zoneAt 的返回值。
function scrollContainerAt(x, y) {
  for (var i = hitZones.length - 1; i >= 0; i--) {
    var z = hitZones[i];
    if (!z.scroll) continue;
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
  }
  return null;
}

function onTouchStart(e) {
  var list = e.changedTouches || [];
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    var x = t.clientX, y = t.clientY;
    var z = zoneAt(x, y);
    // 按住类按钮（驾驶操作）立即生效，优先级最高
    if (z && z.hold) {
      touchOwner[t.identifier] = z.hold;
      recomputeHold();
      continue;
    }
    // 其余情况：先登记，等移动后再决定是「点击」还是「滑动」。
    // 这样按在卡片上既可以点选，也可以拖动列表。
    var sc = z && z.scroll ? z : scrollContainerAt(x, y);
    if ((z && z.tap) || sc) {
      pressTrack[t.identifier] = {
        tap: (z && z.tap) ? z.tap : null,
        x: x, y: y, moved: false,
        scrollId: sc ? sc.scroll : null,
        lastX: x
      };
    }
  }
}

var MOVE_THRESHOLD = 8; // 超过该像素位移即判定为滑动，取消点击

function onTouchMove(e) {
  var list = e.changedTouches || [];
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    var pr = pressTrack[t.identifier];
    if (!pr) continue;
    if (!pr.moved && (Math.abs(t.clientX - pr.x) > MOVE_THRESHOLD || Math.abs(t.clientY - pr.y) > MOVE_THRESHOLD)) {
      pr.moved = true; // 判定为滑动，本次按下不再算点击
    }
    if (pr.moved && pr.scrollId) {
      var dx = t.clientX - pr.lastX;
      pr.lastX = t.clientX;
      if (scrollHandler) scrollHandler(pr.scrollId, dx);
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
    var pr = pressTrack[t.identifier];
    if (pr) {
      // 只有未发生位移才视为点击；拖动过列表就不触发选车选图
      if (!pr.moved && pr.tap) taps.push(pr.tap);
      delete pressTrack[t.identifier];
    }
  }
}

function onTouchCancel(e) {
  var list = e.changedTouches || [];
  for (var i = 0; i < list.length; i++) {
    var id = list[i].identifier;
    if (Object.prototype.hasOwnProperty.call(touchOwner, id)) delete touchOwner[id];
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
