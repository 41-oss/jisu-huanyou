/* SECTION: platform
 * 微信小游戏平台适配层。
 * 小游戏环境没有 DOM / CSS / localStorage，所有能力在此统一收口，
 * 便于核心玩法代码与平台解耦，也便于在浏览器里做对照调试。
 */
'use strict';

var sysInfo = null;
try {
  sysInfo = wx.getSystemInfoSync();
} catch (e) {
  sysInfo = null;
}

var P = {
  isWX: typeof wx !== 'undefined',
  pixelRatio: 1,
  screenWidth: 812,
  screenHeight: 375,
  safeArea: null,
  platform: 'unknown',
  brand: '',
  benchmarkLevel: -1
};

if (sysInfo) {
  // DPR 锁 2，避免高端机 3x 下填充率过高导致掉帧
  P.pixelRatio = Math.min(sysInfo.pixelRatio || 1, 2);
  P.screenWidth = sysInfo.screenWidth || 812;
  P.screenHeight = sysInfo.screenHeight || 375;
  P.safeArea = sysInfo.safeArea || null;
  P.platform = sysInfo.platform || 'unknown';
  P.brand = sysInfo.brand || '';
  P.benchmarkLevel = typeof sysInfo.benchmarkLevel === 'number' ? sysInfo.benchmarkLevel : -1;
}

// 低端机进一步降采样，保证帧率
if (P.benchmarkLevel >= 0 && P.benchmarkLevel < 10) {
  P.pixelRatio = Math.min(P.pixelRatio, 1.5);
}

/* SECTION: menu-button
 * 微信右上角胶囊按钮（关闭 / 更多）由客户端绘制，游戏画面必须避让，
 * 否则自绘的暂停等按钮会被它压住且点不到。
 * getMenuButtonBoundingClientRect 在部分环境不可用，失败时回落到经验值。
 */
function readCapsule() {
  var r = null;
  try {
    if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
      var b = wx.getMenuButtonBoundingClientRect();
      if (b && b.width && b.height) r = b;
    }
  } catch (e) { r = null; }
  if (!r) {
    // 经验值：横屏下胶囊贴右边缘，距顶约 8px
    var w = 87, h = 32, top = 8, right = P.screenWidth - 7;
    r = { width: w, height: h, top: top, bottom: top + h, left: right - w, right: right };
  }
  P.capsule = r;
  return r;
}
readCapsule();

/* SECTION: canvas */
var mainCanvas = wx.createCanvas();
mainCanvas.width = Math.round(P.screenWidth * P.pixelRatio);
mainCanvas.height = Math.round(P.screenHeight * P.pixelRatio);

// 离屏画布：用于缓存静态赛道底图与卡片缩略图
function createOffscreen(w, h) {
  var c = wx.createCanvas();
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/* SECTION: storage */
var SAVE_KEY = 'jisu_huanyou_save_v1';

function loadSave() {
  var def = { unlocked: 1, best: {}, stars: {}, car: 0, map: 0, sound: true, name: '极速环游' };
  try {
    var raw = wx.getStorageSync(SAVE_KEY);
    if (raw && typeof raw === 'object') {
      for (var k in def) {
        if (Object.prototype.hasOwnProperty.call(raw, k) && raw[k] !== undefined && raw[k] !== null) {
          def[k] = raw[k];
        }
      }
    } else if (typeof raw === 'string' && raw) {
      var o = JSON.parse(raw);
      for (var k2 in def) {
        if (Object.prototype.hasOwnProperty.call(o, k2) && o[k2] !== undefined && o[k2] !== null) {
          def[k2] = o[k2];
        }
      }
    }
  } catch (e) { /* 存档损坏时回落到默认值，不阻塞启动 */ }
  if (!def.best || typeof def.best !== 'object') def.best = {};
  if (!def.stars || typeof def.stars !== 'object') def.stars = {};
  return def;
}

function writeSave(obj) {
  try {
    wx.setStorageSync(SAVE_KEY, obj);
  } catch (e) { /* 存储失败不影响本局游戏 */ }
}

/* SECTION: lifecycle */
var hideCallbacks = [];
var showCallbacks = [];
var resizeCallbacks = [];

function onHide(fn) { hideCallbacks.push(fn); }
function onShow(fn) { showCallbacks.push(fn); }
function onResize(fn) { resizeCallbacks.push(fn); }

if (typeof wx.onHide === 'function') {
  wx.onHide(function () {
    for (var i = 0; i < hideCallbacks.length; i++) hideCallbacks[i]();
  });
}
if (typeof wx.onShow === 'function') {
  wx.onShow(function () {
    for (var i = 0; i < showCallbacks.length; i++) showCallbacks[i]();
  });
}
if (typeof wx.onWindowResize === 'function') {
  wx.onWindowResize(function (res) {
    if (res && res.windowWidth && res.windowHeight) {
      P.screenWidth = res.windowWidth;
      P.screenHeight = res.windowHeight;
      mainCanvas.width = Math.round(P.screenWidth * P.pixelRatio);
      mainCanvas.height = Math.round(P.screenHeight * P.pixelRatio);
    }
    readCapsule();
    for (var i = 0; i < resizeCallbacks.length; i++) resizeCallbacks[i]();
  });
}

/* SECTION: audio
 * 用户已确认接受降级：去掉 Web Audio 实时合成引擎音，
 * 改为少量短音效。音频文件缺失时静默跳过，绝不阻塞游戏。
 * 若要启用音效，把 mp3 放进 audio/ 目录并把 AUDIO_ENABLED 置 true。
 */
var AUDIO_ENABLED = false;
var audioPool = {};
var soundOn = true;

function setSoundOn(v) {
  soundOn = !!v;
  if (!soundOn) pauseBGM();
  else resumeBGM();
}

function preloadAudio() {
  if (!AUDIO_ENABLED) return;
  var list = { beep: 'audio/beep.mp3', go: 'audio/go.mp3', lap: 'audio/lap.mp3', win: 'audio/win.mp3', fail: 'audio/fail.mp3' };
  for (var k in list) {
    try {
      var a = wx.createInnerAudioContext();
      a.src = list[k];
      a.autoplay = false;
      audioPool[k] = a;
    } catch (e) { /* 忽略 */ }
  }
}

function playSound(name) {
  if (!AUDIO_ENABLED || !soundOn) return;
  var a = audioPool[name];
  if (!a) return;
  try { a.stop(); a.play(); } catch (e) { /* 忽略 */ }
}

/* SECTION: bgm
 * 背景音乐：主菜单与闯关各一首，循环播放。
 * 音频按 32kHz / 48kbps 压缩，两首合计约 380KB，仍在主包 4MB 限制之内。
 * 任何一步失败都静默跳过，绝不阻塞游戏。
 */
var BGM_LIST = { menu: 'audio/menu.m4a', race: 'audio/race.m4a' };
var BGM_VOLUME = 0.55;
var bgmPool = {};
var bgmCurrent = '';
var bgmWant = '';

function initBGM() {
  for (var k in BGM_LIST) {
    if (!Object.prototype.hasOwnProperty.call(BGM_LIST, k)) continue;
    try {
      var a = wx.createInnerAudioContext();
      a.src = BGM_LIST[k];
      a.loop = true;
      a.volume = BGM_VOLUME;
      a.autoplay = false;
      bgmPool[k] = a;
    } catch (e) { /* 不支持时忽略 */ }
  }
}

function stopBGM() {
  for (var k in bgmPool) {
    try { bgmPool[k].stop(); } catch (e) { /* 忽略 */ }
  }
  bgmCurrent = '';
}

// 切换曲目：同名曲目正在播放时不打断，避免暂停恢复时重头开始
function playBGM(name) {
  bgmWant = name;
  if (!soundOn) { stopBGM(); return; }
  var a = bgmPool[name];
  if (!a) return;
  if (bgmCurrent === name) {
    try { a.play(); } catch (e) { /* 忽略 */ }
    return;
  }
  stopBGM();
  bgmCurrent = name;
  try { a.seek(0); a.play(); } catch (e) { /* 忽略 */ }
}

function pauseBGM() {
  if (!bgmCurrent) return;
  var a = bgmPool[bgmCurrent];
  if (!a) return;
  try { a.pause(); } catch (e) { /* 忽略 */ }
}

function resumeBGM() {
  if (!soundOn || !bgmWant) return;
  var a = bgmPool[bgmWant];
  if (!a) return;
  if (bgmCurrent !== bgmWant) { playBGM(bgmWant); return; }
  try { a.play(); } catch (e) { /* 忽略 */ }
}

// 轻微震动反馈：替代原版撞车震屏之外的触感（本版本无障碍物，仅用于过线与氮气）
function vibrate(short) {
  try {
    if (short) wx.vibrateShort({ type: 'light' });
    else wx.vibrateLong();
  } catch (e) { /* 部分机型不支持，忽略 */ }
}

module.exports = {
  P: P,
  canvas: mainCanvas,
  createOffscreen: createOffscreen,
  loadSave: loadSave,
  writeSave: writeSave,
  onHide: onHide,
  onShow: onShow,
  onResize: onResize,
  readCapsule: readCapsule,
  setSoundOn: setSoundOn,
  initBGM: initBGM,
  playBGM: playBGM,
  pauseBGM: pauseBGM,
  resumeBGM: resumeBGM,
  stopBGM: stopBGM,
  preloadAudio: preloadAudio,
  playSound: playSound,
  vibrate: vibrate
};
