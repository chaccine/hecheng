// 元件合成 3.0 · 终极实验室版主入口（物理引擎 + 4 大主动道具 + 沉金/虚焊变异 + 每日种子 + 12 成就 + 3 套 PCB 皮肤 + PNG 战绩导出）

import {
  MAX_LEVEL,
  COMPONENTS,
  PART_SVGS,
  getComponent,
  pickRandomSpawnLevel
} from './core/components.js';

import {
  CHALLENGES,
  getTotalStars,
  getMaxTotalStars
} from './core/challenges.js';

import {
  getSkin,
  LAB_TOOLS,
  TOOL_ORDER,
  getUtc8DateString,
  rollSpawnVariant,
  canComponentsMerge,
  isWithinReflowRadius,
  ACHIEVEMENTS,
  evaluateAchievements
} from './core/lab.js';

import {
  DANGER_LIMIT_MS,
  CLEAR_MERGES_REQUIRED,
  clamp,
  evaluateDangerProgress,
  StorageCodec,
  GameSession
} from './core/engine.js';

import { SynthAudioEngine } from './core/audio.js';
import { generateReportCardDataUrl } from './ui/report-card.js';
import { iconSvg, mountIcons, ACHIEVEMENT_ICONS } from './ui/icons.js';

(() => {
  'use strict';

  const { Engine, World, Bodies, Body, Events, Composite, Sleeping } = window.Matter;
  const $ = id => document.getElementById(id);

  const app = $('app');
  const board = $('board');
  const canvas = $('canvas');
  const effectsCanvas = $('effects');
  const bgCanvas = $('background-parts');
  const dustCanvas = $('dust');
  const pcbCanvas = $('pcb-bg');
  const cpuFlashEl = $('cpu-flash');

  const ctx = canvas.getContext('2d');
  const fxCtx = effectsCanvas.getContext('2d');
  const bgCtx = bgCanvas.getContext('2d');
  const dustCtx = dustCanvas.getContext('2d');
  const pcbCtx = pcbCanvas.getContext('2d');

  const format = n => Math.floor(n).toLocaleString('en-US');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionPreference.matches;

  // Persistent storage
  const storage = new StorageCodec(typeof localStorage !== 'undefined' ? localStorage : null);
  const persisted = storage.loadState();

  const bests = { ...persisted.bests };
  const unlocked = new Set(persisted.unlocked);
  const challengeRecords = { ...persisted.challenges };
  const lifetimeStats = { ...persisted.stats };
  const dailyRecords = { ...persisted.daily };
  let unlockedAchievements = [...persisted.achievements];
  let currentSkinId = persisted.skin || 'enig';

  const audio = new SynthAudioEngine({
    muted: persisted.muted,
    musicOn: persisted.musicOn,
    sfxVolume: persisted.sfxVolume,
    musicVolume: persisted.musicVolume
  });

  function haptic(pattern) {
    try {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      if (typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
    } catch { /* optional */ }
  }

  const unlockAudioGesture = () => audio.unlock();
  for (const type of ['pointerdown', 'keydown', 'click']) {
    document.addEventListener(type, unlockAudioGesture, { capture: true, passive: true });
  }

  // ====== SVG Component Sprites ======
  const DEFS = `<defs>
    <radialGradient id="g-body" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#48433f"/>
      <stop offset="56%" stop-color="#2c2a2c"/>
      <stop offset="100%" stop-color="#1b1c20"/>
    </radialGradient>
    <linearGradient id="g-rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff4de" stop-opacity=".35"/>
      <stop offset="55%" stop-color="#e5b878" stop-opacity=".12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity=".45"/>
    </linearGradient>
  </defs>`;

  function buildSvgDataUrl(partSvg, level) {
    const comp = getComponent(level);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${DEFS}
      <circle cx="50" cy="50" r="47" fill="url(#g-body)" stroke="url(#g-rim)" stroke-width="2"/>
      <circle cx="50" cy="50" r="43.5" fill="none" stroke="${comp.accentColor}" stroke-opacity=".22" stroke-width="1"/>
      <g transform="translate(8 8) scale(0.84)">${partSvg}</g>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  const spriteUrls = PART_SVGS.map((svg, i) => buildSvgDataUrl(svg, i + 1));
  const images = spriteUrls.map(url => {
    const img = new Image();
    img.src = url;
    return img;
  });
  const spriteCanvases = [];

  function prepareSprites() {
    for (let i = 0; i < MAX_LEVEL; i++) {
      const size = Math.max(64, Math.round(COMPONENTS[i].diameter * 2.2));
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      if (images[i].complete && images[i].naturalWidth) {
        g.drawImage(images[i], 0, 0, size, size);
      }
      spriteCanvases[i] = c;
    }
  }

  function makeComponentEl(level, variant = 'normal') {
    const comp = getComponent(level);
    const wrap = document.createElement('div');
    wrap.className = 'component';
    if (variant === 'gold') wrap.style.boxShadow = '0 0 12px #f5cd8caa, inset 0 0 0 2px #f5cd8c';
    else if (variant === 'cold') wrap.style.boxShadow = '0 0 10px #ff7b54aa, inset 0 0 0 2px #ff7b54';
    const img = document.createElement('img');
    img.src = spriteUrls[comp.level - 1];
    img.alt = comp.name;
    wrap.append(img);
    return wrap;
  }

  function drawDisc(c, level, x, y, diameter, angle = 0, alpha = 1, stretch = 0, stretchAngle = 0, variant = 'normal') {
    const sprite = spriteCanvases[level - 1];
    const r = diameter / 2;
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);

    if (variant === 'gold') {
      c.save();
      // 预绘光晕替代 shadowBlur：外圈宽而淡 + 中圈 + 清晰描边
      c.beginPath();
      c.arc(0, 0, r + 2.5, 0, Math.PI * 2);
      c.strokeStyle = '#f5cd8c';
      c.globalAlpha = alpha * 0.16;
      c.lineWidth = 7.5;
      c.stroke();
      c.globalAlpha = alpha * 0.32;
      c.lineWidth = 4.6;
      c.stroke();
      c.globalAlpha = alpha;
      c.strokeStyle = '#ffd97d';
      c.lineWidth = 2.4;
      c.stroke();
      c.restore();
    } else if (variant === 'cold') {
      const pulse = 0.55 + 0.45 * Math.sin(feedbackTime * 0.009);
      c.save();
      c.strokeStyle = `rgba(255, 118, 84, ${pulse.toFixed(2)})`;
      c.setLineDash([4, 3]);
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(0, 0, r + 2.5, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    if (stretch) {
      c.rotate(stretchAngle);
      c.scale(1 + stretch, 1 - stretch * 0.85);
      c.rotate(-stretchAngle);
    }
    c.rotate(angle);
    if (sprite && sprite.width) {
      c.drawImage(sprite, -r, -r, diameter, diameter);
    } else if (images[level - 1].complete) {
      c.drawImage(images[level - 1], -r, -r, diameter, diameter);
    }
    c.restore();

    // Variant crisp badge (unrotated)
    if (variant === 'gold' || variant === 'cold') {
      c.save();
      c.font = `700 ${Math.max(8, Math.round(9 * scale))}px "Geist Mono", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const bx = x + r * 0.58;
      const by = y - r * 0.58;
      c.fillStyle = variant === 'gold' ? '#f5cd8c' : '#ff6b54';
      c.beginPath();
      c.arc(bx, by, Math.max(8, 9 * scale), 0, Math.PI * 2);
      c.fill();
      c.fillStyle = variant === 'gold' ? '#1c150c' : '#fff';
      c.fillText(variant === 'gold' ? 'Au' : '虚', bx, by + 0.5);
      c.restore();
    }
  }

  // ====== Physics & Session State ======
  const engine = Engine.create({ enableSleeping: true, positionIterations: 8, velocityIterations: 6 });
  engine.gravity.y = 1.28;

  let width = 360, height = 520, scale = 1, dpr = 1, dangerY = 72;
  let walls = [];
  let screen = 'title'; // 'title' | 'game' | 'dex' | 'challenges' | 'achievements' | 'over'
  let subReturn = 'title';
  let subReturnFocus = null;
  let settingsOpen = false;
  let confirmRestartOpen = false;
  let selectedChallengeId = CHALLENGES[0].id;
  let selectedInspectorLevel = 1;

  let session = new GameSession({ mode: 'normal' });
  let roundBest = bests.normal;

  let held = 1, heldVariant = 'normal';
  let next = 1, nextVariant = 'normal';
  let aim = 180, heldX = 180, readyAt = 0, pointer = null;

  let mergePairs = [];
  let effects = [];
  let sparks = [];
  let arcs = [];
  let pcbPulses = [];
  let toastQueue = [], toastShowing = false, toastElapsed = 0;

  let feedbackTime = 0, hitStopUntil = 0;
  let shakeUntil = 0, shakePower = 0, shakeX = 0, shakeY = 0, heldSway = 0;
  let cpuFlashAt = -Infinity, lastImpactSound = -Infinity;
  let clearing = false, clearQueue = [], clearElapsed = 0, clearIndex = 0;
  let comboLabel = null;
  let challengeStepCheckAt = null;
  let needsRender = true;
  let lastFrame = 0, accumulator = 0, lastDust = 0, currentFps = 60, fpsFrames = 0, fpsSince = 0;

  const pieces = () => Composite.allBodies(engine.world).filter(b => b.plugin && b.plugin.level);
  const now = () => engine.timing.timestamp;
  const radiusOf = level => getComponent(level).diameter * scale / 2;
  const aimY = () => Math.max(radiusOf(held) + 6 * scale, dangerY - radiusOf(held) - 6 * scale);
  const roundActive = () => screen === 'game' && !session.over && !settingsOpen && !confirmRestartOpen && !document.hidden;
  const playing = () => roundActive() && !clearing;

  const tilt = typeof window.createTiltController === 'function'
    ? window.createTiltController({
        gravity: engine.gravity,
        canPlay: playing,
        wake: () => pieces().forEach(b => { if (b.isSleeping) Sleeping.set(b, false); })
      })
    : { reset() {}, update() {}, suspend() {}, state() { return { enabled: false, angle: 0 }; } };

  motionPreference.addEventListener?.('change', e => {
    reducedMotion = e.matches;
    shakeX = shakeY = heldSway = 0;
    shakeUntil = 0;
    needsRender = true;
  });

  function clampAim() {
    const r = radiusOf(held);
    aim = clamp(aim, r + 2, Math.max(r + 2, width - r - 2));
    heldX = clamp(heldX, r + 2, Math.max(r + 2, width - r - 2));
  }

  // ====== PCB Skin System ======
  function applySkin(skinId) {
    const skin = getSkin(skinId);
    currentSkinId = skin.id;
    document.body.dataset.skin = skin.id;
    storage.saveSkin(skin.id);
    document.querySelectorAll('[data-skin-pick]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.skinPick === skin.id);
    });
    needsRender = true;
  }

  document.querySelectorAll('[data-skin-pick]').forEach(btn => {
    btn.addEventListener('click', () => applySkin(btn.dataset.skinPick));
  });

  // ====== Achievements System ======
  function buildAchievementMetrics() {
    const clearedChallenges = Object.values(challengeRecords).filter(r => r && r.cleared).length;
    const threeStarChallenges = Object.values(challengeRecords).filter(r => r && r.stars >= 3).length;
    return {
      totalMerges: lifetimeStats.totalMerges,
      bestCombo: lifetimeStats.bestCombo,
      totalOverclocks: lifetimeStats.totalOverclocks,
      unlockedLevels: Array.from(unlocked),
      cpuCount: lifetimeStats.cpuCount,
      goldMerges: lifetimeStats.goldMerges,
      coldRepairs: lifetimeStats.coldRepairs,
      desolderUses: lifetimeStats.desolderUses,
      swapUses: lifetimeStats.swapUses,
      degaussUses: lifetimeStats.degaussUses,
      boostUses: lifetimeStats.boostUses,
      clearedChallenges,
      threeStarChallenges,
      dailyRuns: lifetimeStats.dailyRuns
    };
  }

  function checkAchievements() {
    const res = evaluateAchievements(buildAchievementMetrics(), unlockedAchievements);
    if (res.newlyUnlocked.length) {
      unlockedAchievements = res.allUnlocked;
      storage.saveAchievements(unlockedAchievements);
      for (const ach of res.newlyUnlocked) {
        toastQueue.push({ type: 'achievement', ach });
      }
      showNextToast();
      audio.play('achievement', 8);
      syncTitleStats();
    }
  }

  // ====== PCB Background Trace Network ======
  let pcbTraces = [];
  function buildPcbTraces(w, h) {
    pcbTraces = [];
    const count = w >= 980 ? 22 : 10;
    for (let i = 0; i < count; i++) {
      const horiz = i % 2 === 0;
      const sx = ((i * 197 + 43) % Math.max(100, Math.floor(w)));
      const sy = ((i * 149 + 67) % Math.max(100, Math.floor(h)));
      const seg1 = 60 + (i * 37) % 130;
      const seg2 = 40 + (i * 29) % 90;
      const dir = i % 4 < 2 ? 1 : -1;
      const pts = horiz
        ? [[sx, sy], [sx + seg1 * dir, sy], [sx + (seg1 + seg2 * 0.7) * dir, sy + seg2 * 0.7 * dir], [sx + (seg1 + seg2 * 1.4) * dir, sy + seg2 * 0.7 * dir]]
        : [[sx, sy], [sx, sy + seg1 * dir], [sx + seg2 * 0.7 * dir, sy + (seg1 + seg2 * 0.7) * dir], [sx + seg2 * 0.7 * dir, sy + (seg1 + seg2 * 1.4) * dir]];
      pcbTraces.push({ pts });
    }
  }

  function emitPcbPulse(color) {
    if (reducedMotion || !pcbTraces.length) return;
    const skin = getSkin(currentSkinId);
    const idx = Math.floor(Math.random() * pcbTraces.length);
    pcbPulses.push({ trace: pcbTraces[idx], t: 0, speed: 0.9 + Math.random() * 0.7, color: color || skin.pulseColor });
    if (pcbPulses.length > 18) pcbPulses.shift();
  }

  // 背景装饰层固定 1x 像素密度：纯装饰无需 2x 高分屏重绘
  const BG_DPR = 1;
  const pcbStaticCanvas = document.createElement('canvas');
  const pcbStaticCtx = pcbStaticCanvas.getContext('2d');
  let pcbStaticKey = '';
  const pulseGlowSprites = new Map();

  function pulseGlowSprite(color) {
    let sprite = pulseGlowSprites.get(color);
    if (sprite) return sprite;
    const size = 32;
    sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const g = sprite.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(0.2, color + 'b0');
    grad.addColorStop(0.5, color + '40');
    grad.addColorStop(1, color + '00');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    pulseGlowSprites.set(color, sprite);
    return sprite;
  }

  // 静态 PCB 走线与过孔焊盘只在尺寸 / 皮肤 / 超频状态变化时烘焙一次
  function bakePcbStatic(w, h) {
    const skin = getSkin(currentSkinId);
    pcbStaticCanvas.width = Math.max(1, Math.round(w * BG_DPR));
    pcbStaticCanvas.height = Math.max(1, Math.round(h * BG_DPR));
    const c = pcbStaticCtx;
    c.setTransform(BG_DPR, 0, 0, BG_DPR, 0, 0);
    c.clearRect(0, 0, w, h);
    c.lineWidth = 1.1;
    c.strokeStyle = session.overclockActive ? skin.overclockTraceColor : skin.traceColor;
    for (const tr of pcbTraces) {
      c.beginPath();
      tr.pts.forEach(([x, y], idx) => idx === 0 ? c.moveTo(x, y) : c.lineTo(x, y));
      c.stroke();
      const [ex, ey] = tr.pts[tr.pts.length - 1];
      c.beginPath();
      c.arc(ex, ey, 2.5, 0, Math.PI * 2);
      c.stroke();
    }
    pcbStaticKey = pcbStaticCanvas.width + 'x' + pcbStaticCanvas.height + '|' + w + 'x' + h + '|' + skin.id + '|' + (session.overclockActive ? 1 : 0);
  }

  function renderPcbBg(dt) {
    const w = pcbCanvas.width / BG_DPR;
    const h = pcbCanvas.height / BG_DPR;
    const key = pcbCanvas.width + 'x' + pcbCanvas.height + '|' + w + 'x' + h + '|' + getSkin(currentSkinId).id + '|' + (session.overclockActive ? 1 : 0);
    if (key !== pcbStaticKey) bakePcbStatic(w, h);

    pcbCtx.setTransform(1, 0, 0, 1, 0, 0);
    pcbCtx.clearRect(0, 0, pcbCanvas.width, pcbCanvas.height);
    pcbCtx.drawImage(pcbStaticCanvas, 0, 0);

    if (!pcbPulses.length) return;
    pcbCtx.save();
    pcbCtx.scale(BG_DPR, BG_DPR);
    for (let i = pcbPulses.length - 1; i >= 0; i--) {
      const p = pcbPulses[i];
      p.t += dt * p.speed;
      if (p.t >= 1) { pcbPulses.splice(i, 1); continue; }
      const pts = p.trace.pts;
      const segF = p.t * (pts.length - 1);
      const si = Math.min(pts.length - 2, Math.floor(segF));
      const f = segF - si;
      const x = pts[si][0] + (pts[si + 1][0] - pts[si][0]) * f;
      const y = pts[si][1] + (pts[si + 1][1] - pts[si][1]) * f;
      // 预绘径向光晕精灵替代每帧 shadowBlur = 10
      pcbCtx.globalAlpha = 0.85;
      pcbCtx.drawImage(pulseGlowSprite(p.color), x - 8, y - 8, 16, 16);
      pcbCtx.globalAlpha = 1;
      pcbCtx.beginPath();
      pcbCtx.fillStyle = p.color;
      pcbCtx.arc(x, y, 2.6, 0, Math.PI * 2);
      pcbCtx.fill();
    }
    pcbCtx.restore();
  }

  const dustMotes = Array.from({ length: 10 }, (_, i) => ({
    x: ((i * 137 + 55) % 389) / 390,
    y: ((i * 223 + 57) % 841) / 844,
    r: 0.7 + (i % 3) * 0.45,
    s: 0.22 + (i % 4) * 0.1
  }));

  function renderDust(time) {
    const w = dustCanvas.width / BG_DPR;
    const h = dustCanvas.height / BG_DPR;
    dustCtx.save();
    dustCtx.scale(BG_DPR, BG_DPR);
    dustCtx.clearRect(0, 0, w, h);
    const skin = getSkin(currentSkinId);
    dustCtx.fillStyle = session.overclockActive ? skin.cyan + '38' : skin.accent + '2e';
    for (const m of dustMotes) {
      const x = ((m.x * w + Math.sin(time * 0.0004 * m.s + m.y * 9) * 14) + w) % w;
      const y = ((m.y * h - (time * 0.007 * m.s) % h) + h) % h;
      dustCtx.beginPath();
      dustCtx.arc(x, y, m.r, 0, Math.PI * 2);
      dustCtx.fill();
    }
    dustCtx.restore();
  }

  function paintBackgroundParts() {
    const w = bgCanvas.width / dpr;
    const h = bgCanvas.height / dpr;
    bgCtx.save();
    bgCtx.scale(dpr, dpr);
    bgCtx.clearRect(0, 0, w, h);
    const spots = [[10, w * 0.86, h * 0.12, 130], [8, w * 0.14, h * 0.84, 110], [3, w * 0.84, h * 0.76, 86]];
    for (const [lv, x, y, d] of spots) drawDisc(bgCtx, lv, x, y, d * scale, lv * 0.4, 0.08);
    bgCtx.restore();
  }

  function sizeCanvas(el, w, h, ratio = dpr) {
    el.width = Math.max(1, Math.round(w * ratio));
    el.height = Math.max(1, Math.round(h * ratio));
  }

  function rebuildWalls() {
    for (const w of walls) Composite.remove(engine.world, w);
    const t = 80;
    const wallOpts = { isStatic: true, friction: 0.45, restitution: 0.14, render: { visible: false } };
    walls = [
      Bodies.rectangle(width / 2, height + t / 2, width + t * 2, t, wallOpts),
      Bodies.rectangle(-t / 2, height / 2, t, height * 2, wallOpts),
      Bodies.rectangle(width + t / 2, height / 2, t, height * 2, wallOpts)
    ];
    World.add(engine.world, walls);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const appRect = app.getBoundingClientRect();
    const u = clamp(appRect.width / 390, 0.85, 1.18);
    document.documentElement.style.setProperty('--u', u + 'px');

    sizeCanvas(bgCanvas, appRect.width, appRect.height);
    sizeCanvas(dustCanvas, appRect.width, appRect.height, BG_DPR);
    sizeCanvas(effectsCanvas, appRect.width, appRect.height);
    sizeCanvas(pcbCanvas, window.innerWidth, window.innerHeight, BG_DPR);
    buildPcbTraces(window.innerWidth, window.innerHeight);

    const rect = board.getBoundingClientRect();
    if (rect.width > 40 && rect.height > 80) {
      const prevW = width, prevH = height;
      width = rect.width;
      height = rect.height;
      scale = clamp(width / 366, 0.78, 1.16);
      dangerY = clamp(Math.round(height * 0.135), 58, 86);
      document.documentElement.style.setProperty('--danger-y', dangerY + 'px');
      sizeCanvas(canvas, width, height);
      rebuildWalls();

      if (prevW > 0 && prevH > 0 && (Math.abs(prevW - width) > 1 || Math.abs(prevH - height) > 1)) {
        const rx = width / prevW;
        const ry = height / prevH;
        for (const body of pieces()) {
          const r = radiusOf(body.plugin.level);
          Body.setPosition(body, {
            x: clamp(body.position.x * rx, r + 2, width - r - 2),
            y: clamp(body.position.y * ry, r + 2, height - r - 2)
          });
        }
        aim *= rx;
        heldX *= rx;
      }
      clampAim();
    }
    paintBackgroundParts();
    cacheBoardOffset();
    needsRender = true;
  }

  // 棋盘相对 #app 的偏移只在布局变化时读取，避免特效层每帧 getBoundingClientRect 强制重排
  let boardOffsetX = 0, boardOffsetY = 0;
  function cacheBoardOffset() {
    const bRect = board.getBoundingClientRect();
    const aRect = app.getBoundingClientRect();
    boardOffsetX = bRect.left - aRect.left + board.clientLeft;
    boardOffsetY = bRect.top - aRect.top + board.clientTop;
  }

  // ====== UI Synchronization ======
  function renderStarString(stars) {
    return [1, 2, 3].map(i => `<span class="${i <= stars ? 'lit' : ''}">★</span>`).join('');
  }

  function syncAudioUI() {
    const muteBtn = $('mute');
    muteBtn.classList.toggle('muted', audio.muted);
    muteBtn.setAttribute('aria-pressed', String(audio.muted));
    muteBtn.setAttribute('aria-label', audio.muted ? '开启音效' : '关闭音效');

    const wbMute = $('wb-mute');
    if (wbMute) {
      wbMute.innerHTML = '<span class="btn-ico">' + iconSvg(audio.muted ? 'soundOff' : 'soundOn') + '</span>' + (audio.muted ? '音效：关' : '音效：开');
      wbMute.setAttribute('aria-pressed', String(audio.muted));
    }

    const sMute = $('settings-mute');
    sMute.setAttribute('aria-pressed', String(!audio.muted));
    sMute.querySelector('.toggle-label').textContent = audio.muted ? '已关闭' : '已开启';
    $('sfx-volume').value = String(audio.sfxVolume);
    $('sfx-percent').textContent = audio.sfxVolume + '%';

    const musicBtn = $('music');
    musicBtn.setAttribute('aria-pressed', String(audio.musicOn));
    musicBtn.querySelector('.toggle-label').textContent = audio.musicOn ? '已开启' : '已关闭';
    $('music-volume').value = String(audio.musicVolume);
    $('music-percent').textContent = audio.musicVolume + '%';
  }

  function syncTitleStats() {
    const totalStars = getTotalStars(challengeRecords);
    const maxStars = getMaxTotalStars();
    const today = getUtc8DateString();
    const todayRec = dailyRecords[today] || { bestScore: 0, highest: 1, runs: 0 };

    $('title-count').textContent = `${unlocked.size}/${MAX_LEVEL}`;
    $('title-ach-count').textContent = `${unlockedAchievements.length}/${ACHIEVEMENTS.length}`;
    $('wb-ach-count').textContent = `${unlockedAchievements.length}/${ACHIEVEMENTS.length}`;
    $('title-best').textContent = format(bests.normal);
    $('title-tilt-best').textContent = format(bests.tilt);
    $('title-daily-best').textContent = format(todayRec.bestScore);
    $('title-stars').textContent = `★ ${totalStars}/${maxStars}`;
    $('title-daily-date').textContent = today.slice(5);
  }

  function syncToolDockUI() {
    $('lab-energy').textContent = String(Math.floor(session.labEnergy));
    const hasBodies = pieces().length > 0;
    for (const id of TOOL_ORDER) {
      const btn = $('tool-' + id);
      if (!btn) continue;
      const tool = LAB_TOOLS[id];
      const armed = session.activeTool === id;
      const needsBody = id === 'desolder' || id === 'degauss' || id === 'boost';
      btn.disabled = session.over || clearing || (!armed && (!session.canUseTool(id) || (needsBody && !hasBodies)));
      btn.classList.toggle('armed', armed);
    }

    const banner = $('tool-banner');
    if (session.activeTool) {
      const tool = LAB_TOOLS[session.activeTool];
      $('tool-banner-text').textContent = session.activeTool === 'desolder'
        ? '吸锡枪就绪：点击棋盘元件将其拆除'
        : '超频脉冲就绪：点击 Lv.1–7 元件强行 +1 级';
      banner.hidden = false;
      board.classList.add('targeting');
    } else {
      banner.hidden = true;
      board.classList.remove('targeting');
    }
  }

  function renderDesktopInspector(level) {
    selectedInspectorLevel = level;
    const comp = getComponent(level);
    const known = unlocked.has(comp.level);
    const body = $('wb-inspector-body');
    if (!body) return;
    if (!known) {
      body.innerHTML = `<p class="wb-insp-note">该元件（Lv.${comp.level}）尚未解锁，在棋盘中合成后即可查看完整参数与电路符号。</p>`;
      return;
    }
    body.innerHTML = `
      <div class="wb-insp-top">
        <div>
          <div class="wb-insp-name">${comp.name} <span class="dex-role-tag">${comp.role}</span></div>
          <div class="dex-en">${comp.enName}</div>
        </div>
        <div class="schematic-box" aria-label="电路符号">
          <svg viewBox="0 0 56 40">${comp.schematicSvg}</svg>
        </div>
      </div>
      <div class="wb-insp-row"><span>典型封装</span><strong>${comp.package}</strong></div>
      <div class="wb-insp-row"><span>关键参数</span><strong class="number">${comp.typicalParams}</strong></div>
      <div class="wb-insp-row"><span>核心公式</span><strong class="number cyan">${comp.formula}</strong></div>
      <p class="wb-insp-note">${comp.detail}</p>
    `;
  }

  function renderDesktopChain() {
    const list = $('wb-chain-list');
    if (!list) return;
    $('wb-dex-ratio').textContent = `${unlocked.size}/${MAX_LEVEL}`;
    list.replaceChildren(...COMPONENTS.map(comp => {
      const known = unlocked.has(comp.level);
      const btn = document.createElement('button');
      btn.className = 'wb-chain-item'
        + (known ? '' : ' locked')
        + (comp.level === selectedInspectorLevel ? ' selected' : '')
        + (comp.level === session.highest && screen === 'game' ? ' current' : '');
      const disc = makeComponentEl(comp.level);
      disc.classList.add('wb-chain-disc');
      const meta = document.createElement('div');
      meta.className = 'wb-chain-meta';
      meta.innerHTML = `
        <div class="wb-chain-name"><span class="number accent">${String(comp.level).padStart(2, '0')}</span>${known ? comp.name : '???'}</div>
        <div class="wb-chain-role">${known ? comp.role + ' · ' + comp.package.split('/')[0].trim() : '尚未解锁'}</div>
      `;
      btn.append(disc, meta);
      if (known) {
        btn.addEventListener('click', () => {
          renderDesktopInspector(comp.level);
          renderDesktopChain();
        });
      }
      return btn;
    }));
  }

  function syncWorkbenchLeft() {
    for (const m of ['normal', 'challenge', 'daily', 'tilt']) {
      const tab = $('wb-mode-' + m);
      if (tab) {
        const active = session.mode === m;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
      }
    }

    const isCh = session.mode === 'challenge' && session.challenge;
    const isDaily = session.mode === 'daily' && session.dailyRng;
    $('wb-telemetry-card').hidden = Boolean(isCh);
    $('wb-challenge-card').hidden = !isCh;
    $('challenge-strip').hidden = !isCh;
    $('daily-strip').hidden = !isDaily;

    if (isCh) {
      const ch = session.challenge;
      const stepsLeft = Math.max(0, ch.maxSteps - session.stepsUsed);
      $('wb-ch-code').textContent = ch.code;
      $('wb-ch-title').textContent = ch.title;
      $('wb-ch-sub').textContent = ch.subtitle;
      $('wb-ch-steps').textContent = String(stepsLeft);
      $('wb-ch-stars-hint').textContent = `★★★ ≤${ch.starThresholds.three}步 · ★★ ≤${ch.starThresholds.two}步 · ★ ≤${ch.maxSteps}步`;

      $('ch-strip-code').textContent = ch.code;
      $('ch-strip-steps').textContent = String(stepsLeft);
      $('ch-strip-steps').parentElement.classList.toggle('low', stepsLeft <= 4);

      const pillsHtml = ch.targets.map(t => {
        const comp = getComponent(t.level);
        const cur = Math.min(t.count, session.challengeProgress[t.level] || 0);
        const done = cur >= t.count;
        return `<span class="target-pill ${done ? 'done' : ''}">${comp.name} <strong class="number">${cur}/${t.count}</strong></span>`;
      }).join('');
      $('wb-ch-targets').innerHTML = pillsHtml;
      $('ch-strip-targets').innerHTML = pillsHtml;
    } else {
      $('wb-highest').textContent = getComponent(session.highest).name;
      $('wb-merges').textContent = format(session.merges);
      $('wb-combo').textContent = `×${session.maxCombo}`;
      $('wb-specials').textContent = `${session.goldMerges} / ${session.coldRepairs}`;

      if (isDaily) {
        const todayRec = dailyRecords[session.dailyDate] || { bestScore: 0 };
        $('wb-tele-title').textContent = '每日实验赛';
        $('wb-daily-chip').hidden = false;
        $('wb-daily-chip').textContent = session.dailyRng.seedCode;
        $('wb-best-label').textContent = `${session.dailyDate} 最佳`;
        $('wb-best-display').textContent = format(Math.max(todayRec.bestScore, session.score));

        $('daily-strip-date').textContent = session.dailyDate;
        $('daily-strip-seed').textContent = session.dailyRng.seedCode;
        $('daily-strip-best').textContent = format(Math.max(todayRec.bestScore, session.score));
      } else {
        $('wb-tele-title').textContent = '本局遥测';
        $('wb-daily-chip').hidden = true;
        $('wb-best-label').textContent = session.mode === 'tilt' ? '摇摆最高' : '历史最高';
        $('wb-best-display').textContent = format(session.mode === 'tilt' ? bests.tilt : bests.normal);
      }
    }
  }

  function updateScoreUI() {
    $('score').textContent = format(session.score);
    if (session.mode === 'challenge' && session.challenge) {
      $('score-caption').textContent = '实验得分';
      $('best-caption').textContent = '目标步数';
      $('best').textContent = `${session.stepsUsed}/${session.challenge.maxSteps}`;
    } else if (session.mode === 'daily') {
      const todayRec = dailyRecords[session.dailyDate] || { bestScore: 0 };
      $('score-caption').textContent = '每日得分';
      $('best-caption').textContent = '今日最佳';
      $('best').textContent = format(Math.max(todayRec.bestScore, session.score));
    } else {
      const modeBest = session.mode === 'tilt' ? bests.tilt : bests.normal;
      $('score-caption').textContent = session.mode === 'tilt' ? '摇摆分数' : '分数';
      $('best-caption').textContent = session.mode === 'tilt' ? '摇摆最高' : '最高';
      $('best').textContent = format(modeBest);
    }
    syncWorkbenchLeft();
    syncToolDockUI();
  }

  let lastOcPct = -1, lastOcLabel = '', lastOcActive = null;
  const ocFillEl = $('oc-fill');
  const ocLabelEl = $('oc-label');
  function updateOverclockUI() {
    const pct = Math.round(session.overclockCharge);
    // 超频期间每帧调用：值没变就不写 DOM，避免无谓的样式失效与重排
    if (pct !== lastOcPct) {
      ocFillEl.style.width = pct + '%';
      lastOcPct = pct;
    }
    if (session.overclockActive !== lastOcActive) {
      document.body.classList.toggle('overclock-active', session.overclockActive);
      lastOcActive = session.overclockActive;
    }
    const label = session.overclockActive
      ? `OVERCLOCK 1.5× · ${(session.overclockRemainingMs / 1000).toFixed(1)}s`
      : `OVERCLOCK ${pct}%`;
    if (label !== lastOcLabel) {
      ocLabelEl.textContent = label;
      lastOcLabel = label;
    }
  }

  function updateProgressUI() {
    const dots = [];
    for (let lv = 1; lv <= MAX_LEVEL; lv++) {
      const d = document.createElement('span');
      d.className = 'progress-dot' + (unlocked.has(lv) ? ' unlocked' : '') + (lv === session.highest ? ' current' : '');
      dots.push(d);
    }
    $('progress').replaceChildren(...dots);
    const highestComp = getComponent(session.highest);
    $('hint').textContent = session.mode === 'challenge' && session.challenge
      ? `${session.challenge.code} · ${session.challenge.title}`
      : session.mode === 'daily'
        ? `每日种子 ${session.dailyDate} · 最高 ${highestComp.name}`
        : `当前最高：${highestComp.name}（Lv.${session.highest}）· 图鉴 ${unlocked.size}/${MAX_LEVEL}`;
    renderDesktopChain();
  }

  function updateClearUI() {
    const btn = $('clear-screen');
    const ratio = session.getClearRatio();
    $('clear-ring').style.strokeDashoffset = String(1 - ratio);
    const ready = session.isClearReady();
    const hasPieces = pieces().length > 0;
    btn.disabled = !ready || !hasPieces || clearing || session.over;
    $('clear-status').textContent = clearing ? '清屏中' : ready ? (hasPieces ? '点击清屏' : '已充能') : `${session.clearProgress}/${CLEAR_MERGES_REQUIRED}`;
  }

  function updateNextPreview() {
    $('next-piece').replaceChildren(makeComponentEl(next, nextVariant));
  }

  function syncScreens() {
    $('title-screen').hidden = screen !== 'title';
    $('game-screen').hidden = !(screen === 'game' || screen === 'over');
    $('dex-screen').hidden = screen !== 'dex';
    $('challenge-screen').hidden = screen !== 'challenges';
    $('achievements-screen').hidden = screen !== 'achievements';
    $('over-screen').hidden = screen !== 'over';
    $('settings-screen').hidden = !settingsOpen;
    $('confirm-restart-screen').hidden = !confirmRestartOpen;
    $('tilt-controls').hidden = session.mode !== 'tilt';
    syncTitleStats();
    syncWorkbenchLeft();
    syncToolDockUI();
    renderDesktopChain();
    if (screen === 'game') requestAnimationFrame(() => resize());
    needsRender = true;
  }

  // ====== Toasts (Unlock & Achievement) ======
  function showNextToast() {
    if (toastShowing || !toastQueue.length) return;
    const item = toastQueue.shift();
    toastShowing = true;
    toastElapsed = 0;
    const toast = $('unlock-toast');

    if (item.type === 'achievement') {
      const iconWrap = document.createElement('div');
      iconWrap.className = 'toast-disc component';
      iconWrap.style.fontSize = '22px';
      iconWrap.innerHTML = iconSvg(ACHIEVEMENT_ICONS[item.ach.id] || 'trophy');
      const body = document.createElement('div');
      body.className = 'toast-body';
      body.innerHTML = `
        <div class="toast-kicker cyan">解锁工程成就徽章</div>
        <div class="toast-title">${item.ach.title}</div>
        <div class="toast-meta">${item.ach.desc}</div>
      `;
      toast.replaceChildren(iconWrap, body);
    } else {
      const comp = getComponent(item.level);
      const disc = makeComponentEl(item.level);
      disc.classList.add('toast-disc');
      const body = document.createElement('div');
      body.className = 'toast-body';
      body.innerHTML = `
        <div class="toast-kicker">解锁新元件 · LV.${String(item.level).padStart(2, '0')}</div>
        <div class="toast-title">${comp.name} <span class="dex-role-tag">${comp.role}</span></div>
        <div class="toast-meta">${comp.package} · ${comp.formula}</div>
      `;
      toast.replaceChildren(disc, body);
    }
    toast.hidden = false;
  }

  function clearToasts() {
    toastQueue = [];
    toastShowing = false;
    toastElapsed = 0;
    $('unlock-toast').hidden = true;
  }

  function dismissUnlock() {
    toastShowing = false;
    $('unlock-toast').hidden = true;
    showNextToast();
  }
  $('unlock-toast').addEventListener('click', dismissUnlock);

  function unlockLevel(level) {
    if (unlocked.has(level)) return;
    unlocked.add(level);
    storage.saveUnlocked(unlocked);
    toastQueue.push({ type: 'component', level });
    showNextToast();
    audio.play('unlock', level);
    renderDesktopInspector(level);
    updateProgressUI();
    checkAchievements();
  }

  // ====== Drawers: Dex, Challenges, Achievements ======
  let dexSelectedLevel = 1;

  function renderDexDetail(level) {
    dexSelectedLevel = level;
    const comp = getComponent(level);
    const known = unlocked.has(level);
    const detail = $('dex-detail');
    if (!known) {
      detail.innerHTML = `<p class="dex-detail-desc">Lv.${String(level).padStart(2, '0')} 尚未解锁，在棋盘中不断合成更高级电子元件即可收录其电路符号与工程参数。</p>`;
      return;
    }
    detail.innerHTML = `
      <div class="dex-detail-top">
        <div class="component dex-detail-disc"><img src="${spriteUrls[level - 1]}" alt="${comp.name}"></div>
        <div class="dex-detail-head">
          <h2>${comp.name} <span class="dex-role-tag">${comp.role}</span></h2>
          <div class="dex-en">${comp.enName}</div>
        </div>
        <div class="schematic-box" aria-label="电路符号">
          <svg viewBox="0 0 56 40">${comp.schematicSvg}</svg>
        </div>
      </div>
      <div class="dex-specs">
        <div class="dex-spec-item"><span>常见封装</span><strong>${comp.package}</strong></div>
        <div class="dex-spec-item"><span>典型参数</span><strong class="number">${comp.typicalParams}</strong></div>
        <div class="dex-spec-item"><span>核心公式</span><strong class="number cyan">${comp.formula}</strong></div>
        <div class="dex-spec-item"><span>核心特性</span><strong>${comp.fact}</strong></div>
      </div>
      <p class="dex-detail-desc">${comp.detail}</p>
    `;
  }

  function openDex() {
    if (screen !== 'dex') { subReturn = screen; subReturnFocus = document.activeElement; }
    screen = 'dex';
    $('dex-count').textContent = `${unlocked.size}/${MAX_LEVEL}`;
    $('dex-progress-fill').style.width = `${(unlocked.size / MAX_LEVEL) * 100}%`;
    if (!unlocked.has(dexSelectedLevel)) dexSelectedLevel = Math.max(...unlocked);
    renderDexDetail(dexSelectedLevel);
    const grid = $('dex-grid');
    grid.replaceChildren(...COMPONENTS.map(comp => {
      const known = unlocked.has(comp.level);
      const cell = document.createElement('article');
      cell.className = 'dex-cell' + (known ? '' : ' locked') + (comp.level === dexSelectedLevel ? ' selected' : '');
      const disc = makeComponentEl(comp.level);
      if (!known) { disc.setAttribute('aria-hidden', 'true'); disc.querySelector('img').alt = ''; }
      const title = document.createElement('h2');
      title.innerHTML = `<span class="number">${String(comp.level).padStart(2, '0')}</span>${known ? comp.name : '???'}`;
      const desc = document.createElement('p');
      desc.textContent = known ? comp.role + ' · ' + comp.fact : '尚未解锁';
      cell.append(disc, title, desc);
      if (known) {
        cell.addEventListener('click', () => {
          renderDexDetail(comp.level);
          grid.querySelectorAll('.dex-cell').forEach((el, idx) => el.classList.toggle('selected', idx + 1 === comp.level));
        });
      }
      return cell;
    }));
    syncScreens();
    $('back').focus({ preventScroll: true });
  }

  function openChallenges() {
    if (screen !== 'challenges') { subReturn = screen; subReturnFocus = document.activeElement; }
    screen = 'challenges';
    $('challenge-total-stars').textContent = `★ ${getTotalStars(challengeRecords)}/${getMaxTotalStars()}`;
    const list = $('challenge-list');
    list.replaceChildren(...CHALLENGES.map(ch => {
      const rec = challengeRecords[ch.id] || { stars: 0, bestSteps: null, cleared: false };
      const card = document.createElement('article');
      card.className = 'ch-card' + (rec.cleared ? ' cleared' : '');
      const targetsHtml = ch.targets.map(t => `<span class="target-pill">${getComponent(t.level).name} ×${t.count}</span>`).join('');
      const bestText = rec.bestSteps ? `最佳 ${rec.bestSteps} 步` : `限 ${ch.maxSteps} 步`;
      card.innerHTML = `
        <div class="ch-card-top">
          <span class="wb-chip">${ch.code}</span>
          <div class="ch-stars" aria-label="已获 ${rec.stars} 星">${renderStarString(rec.stars)}</div>
        </div>
        <h2>${ch.title}</h2>
        <p class="ch-card-sub">${ch.subtitle}</p>
        <div class="ch-card-foot">
          <div class="ch-strip-targets">${targetsHtml}</div>
          <button class="button challenge-cta ch-play-btn" data-ch="${ch.id}">${rec.cleared ? '再次挑战' : '开始实验'} · ${bestText}</button>
        </div>
      `;
      card.querySelector('.ch-play-btn').addEventListener('click', () => startChallenge(ch.id));
      return card;
    }));
    syncScreens();
    $('challenge-back').focus({ preventScroll: true });
  }

  function openAchievements() {
    if (screen !== 'achievements') { subReturn = screen; subReturnFocus = document.activeElement; }
    screen = 'achievements';
    const set = new Set(unlockedAchievements);
    $('ach-count').textContent = `${set.size}/${ACHIEVEMENTS.length}`;
    $('ach-grid').replaceChildren(...ACHIEVEMENTS.map(ach => {
      const done = set.has(ach.id);
      const card = document.createElement('article');
      card.className = 'ach-card' + (done ? ' unlocked' : '');
      card.innerHTML = `
        <div class="ach-head">
          <span class="ach-icon">${done ? iconSvg(ACHIEVEMENT_ICONS[ach.id] || 'trophy') : iconSvg('lock')}</span>
          <h2>${ach.title}</h2>
        </div>
        <p>${ach.desc}</p>
      `;
      return card;
    }));
    syncScreens();
    $('ach-back').focus({ preventScroll: true });
  }

  function closeSubScreen() {
    if (screen !== 'dex' && screen !== 'challenges' && screen !== 'achievements') return;
    screen = subReturn;
    syncScreens();
    (subReturnFocus?.isConnected ? subReturnFocus : $('start')).focus({ preventScroll: true });
  }

  // ====== PNG Report Card Export ======
  function buildReportCardDataUrl() {
    const highLevel = Math.max(session.highest, ...unlocked);
    return generateReportCardDataUrl({
      skinId: currentSkinId,
      mode: session.mode,
      dailyDate: session.dailyDate,
      seedCode: session.dailyRng ? session.dailyRng.seedCode : null,
      score: Math.max(session.score, session.mode === 'normal' ? bests.normal : 0),
      highest: session.score > 0 ? session.highest : highLevel,
      highestSprite: spriteCanvases[(session.score > 0 ? session.highest : highLevel) - 1],
      merges: session.merges || lifetimeStats.totalMerges,
      maxCombo: session.maxCombo || lifetimeStats.bestCombo,
      unlockedCount: unlocked.size,
      achievementCount: unlockedAchievements.length,
      totalStars: getTotalStars(challengeRecords)
    });
  }

  function exportReportCardPng() {
    const dataUrl = buildReportCardDataUrl();
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `hecheng-lab-report-${getUtc8DateString()}.png`;
    document.body.append(a);
    a.click();
    a.remove();
    return dataUrl;
  }

  // ====== Active Lab Tools Execution ======
  function addSmokeFX(x, y, color = '#cfd8e3') {
    if (reducedMotion) return;
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.8 + Math.random() * 2.6) * scale;
      sparks.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.4 * scale,
        life: 1, decay: 0.02 + Math.random() * 0.015, size: (3 + Math.random() * 3.5) * scale, color
      });
    }
  }

  function activateTool(toolId) {
    if (!playing()) return false;
    if (session.activeTool === toolId) {
      session.activeTool = null;
      syncToolDockUI();
      return true;
    }
    if (!session.canUseTool(toolId)) return false;

    if (toolId === 'swap') {
      if (!session.consumeTool('swap')) return false;
      const tmpL = held, tmpV = heldVariant;
      held = next; heldVariant = nextVariant;
      next = tmpL; nextVariant = tmpV;
      lifetimeStats.swapUses += 1;
      storage.saveStats(lifetimeStats);
      clampAim();
      updateNextPreview();
      audio.play('swap', held);
      syncToolDockUI();
      checkAchievements();
      needsRender = true;
      return true;
    }

    if (toolId === 'degauss') {
      const bodies = pieces();
      if (!bodies.length || !session.consumeTool('degauss')) return false;
      for (const b of bodies) {
        if (b.isSleeping) Sleeping.set(b, false);
        const dir = b.position.x < width / 2 ? 1 : -1;
        Body.setVelocity(b, {
          x: clamp(b.velocity.x + dir * (2.2 + Math.random() * 2.2), -7, 7),
          y: clamp(b.velocity.y - (3.5 + Math.random() * 2.5), -8, 4)
        });
      }
      if (!reducedMotion) {
        shakePower = 3.6 * scale;
        shakeUntil = feedbackTime + 260;
      }
      lifetimeStats.degaussUses += 1;
      storage.saveStats(lifetimeStats);
      audio.play('degauss', 5);
      emitPcbPulse('#58c4dc');
      syncToolDockUI();
      checkAchievements();
      return true;
    }

    // Targeting tools: desolder / boost
    session.activeTool = toolId;
    syncToolDockUI();
    return true;
  }

  function applyTargetedToolAt(x, y) {
    const toolId = session.activeTool;
    if (!toolId) return false;
    const bodies = pieces();
    let target = null;
    let bestDist = Infinity;
    for (const b of bodies) {
      const r = radiusOf(b.plugin.level);
      const d = Math.hypot(b.position.x - x, b.position.y - y);
      if (d <= r + 10 * scale && d < bestDist) {
        bestDist = d;
        target = b;
      }
    }

    if (!target) {
      session.activeTool = null;
      syncToolDockUI();
      return false;
    }

    if (toolId === 'desolder') {
      if (!session.consumeTool('desolder')) return false;
      const bx = target.position.x, by = target.position.y, lv = target.plugin.level;
      Composite.remove(engine.world, target);
      addSmokeFX(bx, by, '#cfd8e3');
      effects.push({ x: bx, y: by, level: lv, points: 0, label: '已吸锡', color: '#cfd8e3', born: feedbackTime, radius: radiusOf(lv) });
      lifetimeStats.desolderUses += 1;
      storage.saveStats(lifetimeStats);
      audio.play('desolder', lv);
      syncToolDockUI();
      updateClearUI();
      checkAchievements();
      return true;
    }

    if (toolId === 'boost') {
      const lv = target.plugin.level;
      if (lv > LAB_TOOLS.boost.maxTargetLevel) {
        // Cannot boost Lv.8+
        effects.push({ x: target.position.x, y: target.position.y, level: lv, points: 0, label: '最高升至 Lv.8', color: '#ff9c94', born: feedbackTime, radius: radiusOf(lv) });
        session.activeTool = null;
        syncToolDockUI();
        return false;
      }
      if (!session.consumeTool('boost')) return false;
      const bx = target.position.x, by = target.position.y;
      const nextLv = lv + 1;
      const wasCold = target.plugin.variant === 'cold';
      Composite.remove(engine.world, target);
      const upgraded = spawn(nextLv, bx, by, true, wasCold ? 'gold' : target.plugin.variant);
      Body.setVelocity(upgraded, { x: 0, y: -1.4 });
      if (nextLv > session.highest) session.highest = nextLv;
      unlockLevel(nextLv);
      addMergeFX(bx, by, nextLv, 0, '超频 +1', true);
      lifetimeStats.boostUses += 1;
      storage.saveStats(lifetimeStats);
      audio.play('boost', nextLv);
      updateProgressUI();
      syncToolDockUI();
      checkAchievements();
      return true;
    }

    return false;
  }

  // ====== Physics Spawning, Dropping & Merging ======
  function rollNextPiece() {
    const lv = pickRandomSpawnLevel(() => session.nextRand());
    const variant = rollSpawnVariant({
      mode: session.mode,
      challengeId: session.challenge ? session.challenge.id : null,
      score: session.score,
      rand: () => session.nextRand()
    });
    return { level: lv, variant };
  }

  function spawn(level, x = width / 2, y = height / 3, merged = false, variant = 'normal') {
    const r = radiusOf(level);
    const body = Bodies.circle(
      clamp(x, r + 2, Math.max(r + 2, width - r - 2)),
      clamp(y, r + 2, Math.max(r + 2, height - r - 2)),
      r,
      {
        restitution: 0.16,
        friction: 0.34,
        frictionAir: 0.012,
        density: 0.0018 + level * 0.00012,
        slop: 0.02
      }
    );
    body.plugin = {
      level,
      variant,
      born: now(),
      settled: merged,
      dangerSince: null,
      popAt: merged ? feedbackTime : null,
      squash: merged ? 0.18 : 0,
      squashAngle: 0
    };
    World.add(engine.world, body);
    return body;
  }

  function drop() {
    if (!playing() || now() < readyAt || session.activeTool) return false;
    const dropRes = session.recordDrop();
    if (!dropRes.allowed) return false;

    const body = spawn(held, aim, aimY(), false, heldVariant);
    Body.setVelocity(body, { x: clamp(heldSway * 0.15, -1.2, 1.2), y: 1.6 });
    audio.play('drop', held);
    haptic(6);

    held = next;
    heldVariant = nextVariant;
    const nxt = rollNextPiece();
    next = nxt.level;
    nextVariant = nxt.variant;

    readyAt = now() + 360;
    clampAim();
    updateNextPreview();
    updateScoreUI();
    updateClearUI();

    if (session.mode === 'challenge' && session.challenge && session.stepsUsed >= session.challenge.maxSteps) {
      challengeStepCheckAt = now() + 1800;
    }
    needsRender = true;
    return true;
  }

  function addMergeFX(x, y, level, points, label, forceCyan = false) {
    const comp = getComponent(level);
    const color = forceCyan || session.overclockActive ? '#58c4dc' : comp.glowColor;
    effects.push({ x, y, level, points, label, color, born: feedbackTime, radius: radiusOf(level) });
    if (effects.length > 12) effects.shift();

    if (!reducedMotion) {
      const sparkCount = Math.min(22, 8 + level);
      for (let i = 0; i < sparkCount; i++) {
        const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.4;
        const spd = (1.6 + Math.random() * 3.6) * scale;
        sparks.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.9 * scale,
          life: 1,
          decay: 0.02 + Math.random() * 0.018,
          size: (1.8 + Math.random() * 2.4) * scale,
          color
        });
      }
      if (sparks.length > 110) sparks.splice(0, sparks.length - 110);

      const arcCount = level >= 5 || forceCyan ? 4 : 2;
      for (let a = 0; a < arcCount; a++) {
        const ang = Math.random() * Math.PI * 2;
        const len = radiusOf(level) * (1.2 + Math.random() * 0.75);
        const pts = [[x, y]];
        for (let s = 1; s <= 4; s++) {
          const frac = s / 4;
          const jitter = s === 4 ? 0 : (Math.random() - 0.5) * 16 * scale;
          pts.push([
            x + Math.cos(ang) * len * frac - Math.sin(ang) * jitter,
            y + Math.sin(ang) * len * frac + Math.cos(ang) * jitter
          ]);
        }
        arcs.push({ pts, born: feedbackTime, duration: 220, color });
      }
      if (arcs.length > 18) arcs.splice(0, arcs.length - 18);

      emitPcbPulse(color);
    }
  }

  function celebrateCPU() {
    cpuFlashAt = feedbackTime;
    $('cpu-flash').hidden = false;
    lifetimeStats.cpuCount += 1;
    storage.saveStats(lifetimeStats);
    audio.play('cpu', 10);
    haptic([24, 30, 36]);
    for (let i = 0; i < 4; i++) emitPcbPulse('#ffe0a8');
  }

  function triggerReflowShockwave(mx, my, sourceRadius) {
    const blastRadius = sourceRadius * 2.2 + 56 * scale;
    for (const body of pieces()) {
      if (body.plugin.variant === 'cold' && isWithinReflowRadius(mx, my, body.position.x, body.position.y, blastRadius)) {
        body.plugin.variant = 'gold';
        body.plugin.popAt = feedbackTime;
        const rep = session.recordColdSolderRepair();
        if (rep) {
          lifetimeStats.coldRepairs += 1;
          storage.saveStats(lifetimeStats);
          addMergeFX(body.position.x, body.position.y, body.plugin.level, rep.bonusPoints, '热风返修→沉金', true);
          audio.play('reflow', body.plugin.level);
        }
      }
    }
  }

  function persistRunningRecords() {
    if (session.mode === 'normal' && session.score > bests.normal) {
      bests.normal = session.score;
      storage.saveBest('normal', bests.normal);
    } else if (session.mode === 'tilt' && session.score > bests.tilt) {
      bests.tilt = session.score;
      storage.saveBest('tilt', bests.tilt);
    } else if (session.mode === 'daily' && session.dailyDate) {
      const prev = dailyRecords[session.dailyDate] || { bestScore: 0, highest: 1, runs: 1 };
      if (session.score > prev.bestScore || session.highest > prev.highest) {
        dailyRecords[session.dailyDate] = {
          bestScore: Math.max(prev.bestScore, session.score),
          highest: Math.max(prev.highest, session.highest),
          runs: Math.max(1, prev.runs)
        };
        storage.saveDaily(dailyRecords);
      }
    }
  }

  function processMerges() {
    if (!mergePairs.length) return;
    const used = new Set();
    for (const [a, b] of mergePairs) {
      if (used.has(a.id) || used.has(b.id)) continue;
      if (!Composite.get(engine.world, a.id, 'body') || !Composite.get(engine.world, b.id, 'body')) continue;
      if (!canComponentsMerge(a.plugin, b.plugin)) continue;
      used.add(a.id);
      used.add(b.id);

      const level = a.plugin.level;
      const isGold = a.plugin.variant === 'gold' || b.plugin.variant === 'gold';
      const x = (a.position.x + b.position.x) / 2;
      const y = (a.position.y + b.position.y) / 2;
      Composite.remove(engine.world, a);
      Composite.remove(engine.world, b);

      const res = session.recordMerge(level, feedbackTime, { isGold });
      if (!res) continue;

      lifetimeStats.totalMerges += 1;
      if (isGold) lifetimeStats.goldMerges += 1;
      if (res.combo > lifetimeStats.bestCombo) lifetimeStats.bestCombo = res.combo;
      if (res.overclockTriggered) {
        lifetimeStats.totalOverclocks += 1;
        audio.play('overclock', res.targetLevel);
      }
      storage.saveStats(lifetimeStats);

      unlockLevel(res.targetLevel);
      audio.intensifyMusic(Math.min(1, (res.combo - 1) / 5));

      hitStopUntil = Math.max(hitStopUntil, feedbackTime + 35 + res.targetLevel * 4);
      if (!reducedMotion) {
        shakePower = Math.min(3.2 * scale, (0.5 + res.targetLevel * 0.2) * scale);
        shakeUntil = feedbackTime + 170;
      }

      if (level < MAX_LEVEL) {
        const body = spawn(res.targetLevel, x, y, true, 'normal');
        Body.setVelocity(body, {
          x: clamp((a.velocity.x + b.velocity.x) * 0.22, -1.8, 1.8),
          y: clamp((a.velocity.y + b.velocity.y) * 0.2 - 0.35, -1.2, 0.8)
        });
        Body.setAngularVelocity(body, clamp((a.angularVelocity + b.angularVelocity) * 0.2, -0.06, 0.06));
      }

      // Repair nearby cold-soldered pieces via hot-air reflow shockwave!
      triggerReflowShockwave(x, y, radiusOf(res.targetLevel));

      persistRunningRecords();
      haptic(res.targetLevel < 5 ? 8 + res.targetLevel * 2 : [12, 22, 10]);

      const compName = level === MAX_LEVEL ? 'CPU ×2' : getComponent(res.targetLevel).name;
      const fxLabel = isGold ? `沉金 2× ${compName}` : compName;
      addMergeFX(x, y, res.targetLevel, res.points, fxLabel, isGold);

      if (res.combo >= 2 || res.overclockTriggered || isGold) {
        comboLabel = {
          x,
          y: Math.max(30 * scale, y - radiusOf(res.targetLevel) - 42 * scale),
          born: feedbackTime,
          text: res.overclockTriggered ? 'OVERCLOCK 1.5×' : isGold ? 'ENIG GOLD 2×' : `COMBO ×${res.combo}`,
          cyan: res.overclockTriggered || session.overclockActive
        };
      }

      if (res.targetLevel === MAX_LEVEL && level < MAX_LEVEL) celebrateCPU();
      else audio.play(isGold ? 'goldMerge' : 'merge', res.targetLevel, res.combo);

      checkAchievements();

      if (res.challengeWon) {
        finishRound();
        break;
      }
    }
    mergePairs = [];
    updateScoreUI();
    updateOverclockUI();
    updateProgressUI();
    updateClearUI();
  }

  Events.on(engine, 'collisionStart', event => {
    for (const pair of event.pairs) {
      const { bodyA, bodyB } = pair;
      if (bodyA.plugin?.level && bodyB.plugin?.level && canComponentsMerge(bodyA.plugin, bodyB.plugin)) {
        mergePairs.push([bodyA, bodyB]);
        continue;
      }
      const relSpeed = Math.hypot(bodyA.velocity.x - bodyB.velocity.x, bodyA.velocity.y - bodyB.velocity.y);
      if (relSpeed > 1.8) {
        if (bodyA.plugin?.level) {
          bodyA.plugin.squash = Math.min(0.14, relSpeed * 0.014);
          bodyA.plugin.squashAngle = Math.atan2(bodyB.position.y - bodyA.position.y, bodyB.position.x - bodyA.position.x);
        }
        if (bodyB.plugin?.level) {
          bodyB.plugin.squash = Math.min(0.14, relSpeed * 0.014);
          bodyB.plugin.squashAngle = Math.atan2(bodyA.position.y - bodyB.position.y, bodyA.position.x - bodyB.position.x);
        }
        if (feedbackTime - lastImpactSound > 70) {
          lastImpactSound = feedbackTime;
          const lv = bodyA.plugin?.level || bodyB.plugin?.level || 1;
          audio.play('impact', lv, relSpeed);
        }
      }
    }
  });

  // ====== Clear Screen Ability ======
  function clearScreen() {
    if (!playing() || !session.isClearReady()) return false;
    const bodies = pieces();
    if (!bodies.length || !session.consumeClearCharge()) return false;

    const ordered = bodies
      .map(body => ({ body, distance: Math.hypot(body.position.x - width / 2, height - body.position.y) }))
      .sort((a, b) => a.distance - b.distance || a.body.id - b.body.id);
    const first = ordered[0].distance;
    const span = Math.max(1, ordered[ordered.length - 1].distance - first);
    const spacing = Math.min(60, 1000 / Math.max(1, ordered.length - 1));
    clearQueue = ordered.map((entry, i) => ({
      body: entry.body,
      at: i * spacing + ((entry.distance - first) / span) * 260
    }));

    clearing = true;
    clearElapsed = 0;
    clearIndex = 0;
    session.activeTool = null;
    if (pointer !== null && board.hasPointerCapture(pointer)) board.releasePointerCapture(pointer);
    pointer = null;
    heldSway = 0;
    mergePairs = [];
    accumulator = 0;
    hitStopUntil = 0;
    board.classList.remove('danger');
    updateClearUI();
    syncToolDockUI();
    needsRender = true;
    return true;
  }

  function tickClear(delta) {
    clearElapsed += delta;
    while (clearQueue.length && clearQueue[0].at <= clearElapsed) {
      const { body } = clearQueue.shift();
      const lv = body.plugin.level;
      const pts = 2 ** (lv - 1);
      Composite.remove(engine.world, body);
      session.score += pts;
      addMergeFX(body.position.x, body.position.y, lv, pts, '');
      audio.play('clear', lv, clearIndex++);
      haptic(6);
    }
    updateScoreUI();
    if (!clearQueue.length && clearElapsed >= 240) {
      clearing = false;
      Engine.clear(engine);
      mergePairs = [];
      readyAt = now() + 160;
      updateClearUI();
      syncToolDockUI();
    }
    needsRender = true;
  }

  // ====== Danger & Round End ======
  function checkDanger() {
    let maxElapsed = 0;
    for (const body of pieces()) {
      const meta = body.plugin;
      if (now() - meta.born < 1100) continue;
      if (body.speed < 0.9 || body.isSleeping) meta.settled = true;
      if (meta.settled && body.position.y - radiusOf(meta.level) < dangerY) {
        meta.dangerSince ??= now();
        const elapsed = now() - meta.dangerSince;
        if (elapsed > maxElapsed) maxElapsed = elapsed;
      } else {
        meta.dangerSince = null;
      }
    }

    const d = evaluateDangerProgress(maxElapsed, DANGER_LIMIT_MS);
    board.classList.toggle('danger', d.active && !session.over);
    $('danger-timer').hidden = !d.active || session.over;
    $('danger-bar-wrap').hidden = !d.active || session.over;
    if (d.active && !session.over) {
      $('danger-timer').textContent = (d.remainingMs / 1000).toFixed(1) + 's';
      $('danger-bar-fill').style.width = Math.round(d.ratio * 100) + '%';
    }
    if (d.exceeded) {
      session.triggerOverflow();
      finishRound();
    }
  }

  function finishRound() {
    screen = 'over';
    clearToasts();
    clearing = false;
    clearQueue = [];
    hitStopUntil = 0;
    challengeStepCheckAt = null;
    session.activeTool = null;
    board.classList.remove('danger', 'targeting');
    $('danger-timer').hidden = true;
    $('danger-bar-wrap').hidden = true;

    lifetimeStats.totalGames += 1;
    storage.saveStats(lifetimeStats);
    persistRunningRecords();

    const overTitle = $('over-title');
    const overSub = $('over-subtitle');
    const starsEl = $('over-stars');
    const knowledgeEl = $('over-knowledge');
    const nextChBtn = $('next-challenge');

    if (session.mode === 'challenge' && session.challenge) {
      const ch = session.challenge;
      if (session.outcome === 'challenge-win') {
        overTitle.textContent = '实验通关';
        overSub.textContent = `${ch.code} ${ch.title} · 用时 ${session.stepsUsed} 步`;
        starsEl.hidden = false;
        starsEl.innerHTML = renderStarString(session.starsEarned);
        knowledgeEl.hidden = false;
        knowledgeEl.textContent = `工程原理：${ch.knowledge}`;

        const prev = challengeRecords[ch.id] || { stars: 0, bestSteps: null, bestScore: 0, cleared: false };
        challengeRecords[ch.id] = {
          stars: Math.max(prev.stars, session.starsEarned),
          bestSteps: prev.bestSteps === null ? session.stepsUsed : Math.min(prev.bestSteps, session.stepsUsed),
          bestScore: Math.max(prev.bestScore, session.score),
          cleared: true
        };
        storage.saveChallenges(challengeRecords);
        checkAchievements();

        const idx = CHALLENGES.findIndex(c => c.id === ch.id);
        nextChBtn.hidden = idx < 0 || idx >= CHALLENGES.length - 1;
        audio.play('challengeWin', session.highest);
      } else {
        overTitle.textContent = session.outcome === 'challenge-out-of-steps' ? '步数耗尽' : '棋盘溢出';
        overSub.textContent = `${ch.code} ${ch.title} · 未能在 ${ch.maxSteps} 步内完成目标`;
        starsEl.hidden = true;
        knowledgeEl.hidden = false;
        knowledgeEl.textContent = `通关提示：${ch.tip}`;
        nextChBtn.hidden = true;
        audio.play('over');
      }
      $('round-best-label').textContent = '步数限制';
      $('round-best').textContent = `${session.stepsUsed}/${ch.maxSteps}`;
      $('new-record').style.visibility = 'hidden';
    } else if (session.mode === 'daily') {
      const rec = dailyRecords[session.dailyDate] || { bestScore: session.score };
      overTitle.textContent = '每日实验结算';
      overSub.textContent = `${session.dailyDate} · ${session.dailyRng.seedCode}`;
      starsEl.hidden = true;
      knowledgeEl.hidden = true;
      nextChBtn.hidden = true;
      $('round-best-label').textContent = '今日最佳';
      $('round-best').textContent = format(rec.bestScore);
      $('new-record').style.visibility = session.score > roundBest ? 'visible' : 'hidden';
      audio.play('over');
    } else {
      overTitle.textContent = '本局结束';
      overSub.textContent = `${session.mode === 'tilt' ? '摇摆体感模式 · ' : ''}元件堆过了警戒线`;
      starsEl.hidden = true;
      knowledgeEl.hidden = true;
      nextChBtn.hidden = true;
      const currentBest = session.mode === 'tilt' ? bests.tilt : bests.normal;
      $('round-best-label').textContent = session.mode === 'tilt' ? '摇摆最高' : '最高';
      $('round-best').textContent = format(currentBest);
      $('new-record').style.visibility = session.score > roundBest ? 'visible' : 'hidden';
      audio.play('over');
    }

    $('round-score').textContent = format(session.score);
    $('round-merges').textContent = format(session.merges);
    $('round-combo').textContent = `×${session.maxCombo}`;
    $('round-steps').textContent = format(session.stepsUsed);

    const topComp = getComponent(session.highest);
    $('round-piece').replaceChildren(makeComponentEl(topComp.level));
    $('round-part-name').textContent = topComp.name;
    $('round-part-fact').textContent = `${topComp.package} · ${topComp.fact}`;

    syncScreens();
    $('restart').focus({ preventScroll: true });
  }

  function resetRound(newMode = session.mode, challengeId = selectedChallengeId) {
    selectedChallengeId = challengeId;
    const today = getUtc8DateString();
    session = new GameSession({ mode: newMode, challengeId, dailyDate: today });
    roundBest = newMode === 'tilt'
      ? bests.tilt
      : newMode === 'daily'
        ? (dailyRecords[today]?.bestScore || 0)
        : bests.normal;

    if (newMode === 'daily') {
      lifetimeStats.dailyRuns += 1;
      storage.saveStats(lifetimeStats);
      const prev = dailyRecords[today] || { bestScore: 0, highest: 1, runs: 0 };
      dailyRecords[today] = { ...prev, runs: prev.runs + 1 };
      storage.saveDaily(dailyRecords);
      checkAchievements();
    }

    tilt.reset(newMode === 'tilt');
    for (const body of pieces()) Composite.remove(engine.world, body);
    Engine.clear(engine);

    mergePairs = [];
    effects = [];
    sparks = [];
    arcs = [];
    comboLabel = null;
    clearing = false;
    clearQueue = [];
    clearElapsed = clearIndex = 0;
    hitStopUntil = shakeUntil = shakePower = shakeX = shakeY = heldSway = 0;
    cpuFlashAt = lastImpactSound = -Infinity;
    challengeStepCheckAt = null;
    $('cpu-flash').hidden = true;
    board.classList.remove('danger', 'targeting');
    $('danger-timer').hidden = true;
    $('danger-bar-wrap').hidden = true;

    settingsOpen = false;
    confirmRestartOpen = false;
    clearToasts();
    audio.intensifyMusic(0);

    const p1 = rollNextPiece();
    const p2 = rollNextPiece();
    held = p1.level; heldVariant = p1.variant;
    next = p2.level; nextVariant = p2.variant;
    aim = heldX = width / 2;
    readyAt = 0;
    screen = 'game';

    updateScoreUI();
    updateOverclockUI();
    updateProgressUI();
    updateClearUI();
    updateNextPreview();
    clampAim();
    syncScreens();
  }

  function start(selectedMode = 'normal') {
    const valid = ['normal', 'challenge', 'daily', 'tilt'].includes(selectedMode) ? selectedMode : 'normal';
    resetRound(valid, selectedChallengeId);
  }

  function startChallenge(challengeId = selectedChallengeId) {
    selectedChallengeId = challengeId;
    resetRound('challenge', challengeId);
  }

  function requestRestart() {
    if (screen === 'game' && !session.over && session.hasProgress()) {
      confirmRestartOpen = true;
      syncScreens();
      $('cancel-restart').focus({ preventScroll: true });
    } else {
      resetRound(session.mode, selectedChallengeId);
    }
  }

  // ====== Rendering ======
  function renderBoard() {
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);
    if (shakeX || shakeY) ctx.translate(shakeX, shakeY);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let y = 40; y < height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y); ctx.lineTo(6, y);
      ctx.moveTo(width - 6, y); ctx.lineTo(width, y);
      ctx.stroke();
    }

    if (playing() && now() >= readyAt && !session.activeTool) {
      const y = aimY();
      const r = radiusOf(held);
      const skin = getSkin(currentSkinId);
      const grad = ctx.createLinearGradient(heldX, y + r, heldX, height);
      grad.addColorStop(0, (session.overclockActive ? skin.cyan : skin.accent) + '66');
      grad.addColorStop(1, skin.accent + '05');
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(heldX, y + r);
      ctx.lineTo(heldX, height);
      ctx.stroke();
      ctx.restore();

      drawDisc(ctx, held, heldX, y, r * 2, clamp(heldSway * 0.02, -0.22, 0.22), 0.96, 0, 0, heldVariant);
    }

    for (const body of pieces()) {
      const meta = body.plugin;
      let pop = 1;
      if (!reducedMotion && meta.popAt !== null) {
        const elapsed = feedbackTime - meta.popAt;
        if (elapsed < 280) pop += 0.11 * Math.sin((Math.PI * elapsed) / 280) * (1 - elapsed / 340);
      }
      const d = radiusOf(meta.level) * 2 * pop;
      drawDisc(ctx, meta.level, body.position.x, body.position.y, d, body.angle, 1, meta.squash || 0, meta.squashAngle || 0, meta.variant || 'normal');
    }
    ctx.restore();
  }

  function renderEffects() {
    const appW = effectsCanvas.width / dpr;
    const appH = effectsCanvas.height / dpr;
    fxCtx.save();
    fxCtx.scale(dpr, dpr);
    fxCtx.clearRect(0, 0, appW, appH);

    fxCtx.translate(boardOffsetX, boardOffsetY);

    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i];
      const t = (feedbackTime - e.born) / 580;
      if (t >= 1) { effects.splice(i, 1); continue; }
      const ease = 1 - (1 - t) ** 3;
      const rad = e.radius * (0.7 + ease * 1.5);
      fxCtx.save();
      fxCtx.globalAlpha = (1 - t) * 0.72;
      fxCtx.strokeStyle = e.color;
      fxCtx.lineWidth = Math.max(1, 3.2 * (1 - t));
      fxCtx.beginPath();
      fxCtx.arc(e.x, e.y, rad, 0, Math.PI * 2);
      fxCtx.stroke();

      fxCtx.globalAlpha = 1 - t ** 2;
      fxCtx.font = `600 ${Math.round(13 * scale)}px "Geist Mono", sans-serif`;
      fxCtx.textAlign = 'center';
      fxCtx.fillStyle = '#fff5e4';
      const txt = e.points > 0 ? `+${e.points}${e.label ? ' ' + e.label : ''}` : e.label;
      fxCtx.fillText(txt, e.x, e.y - e.radius * 0.5 - ease * 32 * scale);
      fxCtx.restore();
    }

    for (let i = arcs.length - 1; i >= 0; i--) {
      const a = arcs[i];
      const t = (feedbackTime - a.born) / a.duration;
      if (t >= 1) { arcs.splice(i, 1); continue; }
      fxCtx.save();
      fxCtx.globalAlpha = 1 - t;
      fxCtx.strokeStyle = a.color;
      fxCtx.beginPath();
      a.pts.forEach(([px, py], idx) => idx === 0 ? fxCtx.moveTo(px, py) : fxCtx.lineTo(px, py));
      // 双层半透明宽描边替代 shadowBlur = 8 的电弧辉光
      const arcAlpha = fxCtx.globalAlpha;
      fxCtx.globalAlpha = arcAlpha * 0.18;
      fxCtx.lineWidth = 6.5 * (1 - t * 0.5);
      fxCtx.stroke();
      fxCtx.globalAlpha = arcAlpha * 0.34;
      fxCtx.lineWidth = 3.6 * (1 - t * 0.5);
      fxCtx.stroke();
      fxCtx.globalAlpha = arcAlpha;
      fxCtx.lineWidth = 1.8 * (1 - t * 0.5);
      fxCtx.stroke();
      fxCtx.restore();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.12 * scale; sp.life -= sp.decay;
      if (sp.life <= 0) { sparks.splice(i, 1); continue; }
      fxCtx.save();
      fxCtx.globalAlpha = sp.life;
      fxCtx.fillStyle = sp.color;
      fxCtx.beginPath();
      fxCtx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    if (comboLabel) {
      const t = (feedbackTime - comboLabel.born) / 920;
      if (t >= 1) comboLabel = null;
      else {
        fxCtx.save();
        fxCtx.globalAlpha = 1 - t ** 2;
        fxCtx.font = `700 ${Math.round(15 * scale)}px "Geist Mono", sans-serif`;
        fxCtx.textAlign = 'center';
        const comboX = clamp(comboLabel.x, 76, width - 76);
        const comboY = comboLabel.y - t * 24 * scale;
        // 柔和描边光晕替代 shadowBlur = 10
        const comboAlpha = fxCtx.globalAlpha;
        fxCtx.lineJoin = 'round';
        fxCtx.strokeStyle = comboLabel.cyan ? '#58c4dc' : '#e5b878';
        fxCtx.globalAlpha = comboAlpha * 0.16;
        fxCtx.lineWidth = 7;
        fxCtx.strokeText(comboLabel.text, comboX, comboY);
        fxCtx.globalAlpha = comboAlpha * 0.3;
        fxCtx.lineWidth = 3.5;
        fxCtx.strokeText(comboLabel.text, comboX, comboY);
        fxCtx.globalAlpha = comboAlpha;
        fxCtx.fillStyle = comboLabel.cyan ? '#7de8ff' : '#f5cd8c';
        fxCtx.fillText(comboLabel.text, comboX, comboY);
        fxCtx.restore();
      }
    }
    fxCtx.restore();
  }

  // ====== Input Handling ======
  function boardCoords(event) {
    const rect = board.getBoundingClientRect();
    return {
      x: event.clientX - rect.left - board.clientLeft,
      y: event.clientY - rect.top - board.clientTop
    };
  }

  board.addEventListener('pointerdown', event => {
    if (!playing() || (event.pointerType === 'mouse' && event.button !== 0)) return;
    if (event.target.closest('#tool-banner')) return;
    event.preventDefault();
    const pos = boardCoords(event);

    if (session.activeTool) {
      applyTargetedToolAt(pos.x, pos.y);
      return;
    }

    if (pointer !== null) return;
    pointer = event.pointerId;
    board.setPointerCapture(pointer);
    aim = heldX = pos.x;
    clampAim();
    needsRender = true;
  });

  board.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId) return;
    event.preventDefault();
    aim = boardCoords(event).x;
    clampAim();
    needsRender = true;
  });

  function finishPointer(event, shouldDrop) {
    if (pointer !== event.pointerId) return;
    if (board.hasPointerCapture(pointer)) board.releasePointerCapture(pointer);
    pointer = null;
    if (shouldDrop) {
      aim = boardCoords(event).x;
      clampAim();
      drop();
    }
  }

  board.addEventListener('pointerup', e => finishPointer(e, true));
  board.addEventListener('pointercancel', e => finishPointer(e, false));

  window.addEventListener('keydown', event => {
    if (event.key === 'Tab' || event.key === 'Enter' || event.key === ' ' || event.key.startsWith('Arrow')) {
      document.body.classList.add('kbd');
    }
    if (event.key === 'Escape') {
      if (session.activeTool) { session.activeTool = null; syncToolDockUI(); return; }
      if (settingsOpen) { settingsOpen = false; syncScreens(); return; }
      if (confirmRestartOpen) { confirmRestartOpen = false; syncScreens(); return; }
      if (screen === 'dex' || screen === 'challenges' || screen === 'achievements') { closeSubScreen(); return; }
    }
    if (!playing()) return;
    if (session.mode !== 'tilt') {
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') { aim -= 18 * scale; clampAim(); }
      else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') { aim += 18 * scale; clampAim(); }
    }
    if ((event.key === ' ' || event.key === 'Enter') && (document.activeElement === board || document.activeElement === document.body)) {
      event.preventDefault();
      drop();
    }
  }, true);

  window.addEventListener('pointerdown', () => document.body.classList.remove('kbd'), true);

  // ====== Button Wiring ======
  $('start').addEventListener('click', () => start('normal'));
  $('start-tilt').addEventListener('click', () => start('tilt'));
  $('start-daily').addEventListener('click', () => start('daily'));
  $('start-challenge').addEventListener('click', openChallenges);
  $('title-dex').addEventListener('click', openDex);
  $('title-ach').addEventListener('click', openAchievements);

  $('open-dex').addEventListener('click', openDex);
  $('over-dex').addEventListener('click', openDex);
  $('wb-open-dex').addEventListener('click', openDex);
  $('back').addEventListener('click', closeSubScreen);

  $('open-ach').addEventListener('click', openAchievements);
  $('wb-open-ach').addEventListener('click', openAchievements);
  $('ach-back').addEventListener('click', closeSubScreen);

  $('wb-ch-switch').addEventListener('click', openChallenges);
  $('ch-strip-code').addEventListener('click', openChallenges);
  $('challenge-back').addEventListener('click', closeSubScreen);

  $('wb-mode-normal').addEventListener('click', () => start('normal'));
  $('wb-mode-challenge').addEventListener('click', () => startChallenge(selectedChallengeId));
  $('wb-mode-daily').addEventListener('click', () => start('daily'));
  $('wb-mode-tilt').addEventListener('click', () => start('tilt'));

  for (const id of TOOL_ORDER) {
    $('tool-' + id).addEventListener('click', () => activateTool(id));
  }
  $('tool-banner-cancel').addEventListener('click', () => { session.activeTool = null; syncToolDockUI(); });

  $('wb-export-png').addEventListener('click', exportReportCardPng);
  $('ach-export-png').addEventListener('click', exportReportCardPng);
  $('over-export-png').addEventListener('click', exportReportCardPng);

  $('restart').addEventListener('click', () => resetRound(session.mode, selectedChallengeId));
  $('next-challenge').addEventListener('click', () => {
    const idx = CHALLENGES.findIndex(c => c.id === selectedChallengeId);
    if (idx >= 0 && idx + 1 < CHALLENGES.length) startChallenge(CHALLENGES[idx + 1].id);
  });

  $('btn-restart-hud').addEventListener('click', requestRestart);
  $('wb-restart').addEventListener('click', requestRestart);
  $('cancel-restart').addEventListener('click', () => { confirmRestartOpen = false; syncScreens(); });
  $('confirm-restart').addEventListener('click', () => resetRound(session.mode, selectedChallengeId));

  $('wb-home').addEventListener('click', () => { screen = 'title'; syncScreens(); });
  $('clear-screen').addEventListener('click', clearScreen);

  function toggleMute() {
    audio.setMuted(!audio.muted);
    storage.writeRaw('muted', audio.muted);
    syncAudioUI();
  }
  $('mute').addEventListener('click', toggleMute);
  $('wb-mute').addEventListener('click', toggleMute);
  $('settings-mute').addEventListener('click', toggleMute);

  function openSettings() { settingsOpen = true; syncScreens(); $('close-settings').focus({ preventScroll: true }); }
  function closeSettings() { settingsOpen = false; syncScreens(); }
  $('open-settings').addEventListener('click', openSettings);
  $('close-settings').addEventListener('click', closeSettings);
  $('settings-screen').addEventListener('click', e => { if (e.target === $('settings-screen')) closeSettings(); });
  $('confirm-restart-screen').addEventListener('click', e => { if (e.target === $('confirm-restart-screen')) { confirmRestartOpen = false; syncScreens(); } });

  $('sfx-volume').addEventListener('input', e => { audio.setSfxVolume(e.target.value); storage.writeRaw('sfxVolume', audio.sfxVolume); syncAudioUI(); });
  $('music-volume').addEventListener('input', e => { audio.setMusicVolume(e.target.value); storage.writeRaw('musicVolume', audio.musicVolume); syncAudioUI(); });
  $('music').addEventListener('click', () => { audio.setMusic(!audio.musicOn); storage.writeRaw('music', audio.musicOn); syncAudioUI(); });

  // ====== Main Loop ======
  function frame(time) {
    if (!lastFrame) lastFrame = time;
    const rawDelta = Math.min(48, Math.max(0, time - lastFrame));
    lastFrame = time;

    fpsFrames += 1;
    if (!fpsSince) fpsSince = time;
    if (time - fpsSince >= 500) {
      currentFps = Math.round((fpsFrames * 1000) / (time - fpsSince));
      fpsFrames = 0; fpsSince = time;
    }

    if (screen === 'game' && !settingsOpen && !confirmRestartOpen && !document.hidden) {
      feedbackTime += rawDelta;

      for (const b of pieces()) {
        if (b.plugin.squash > 0.002) b.plugin.squash *= 0.84;
        else b.plugin.squash = 0;
        const maxSpd = session.mode === 'tilt' ? 16 : 22;
        if (b.speed > maxSpd) {
          const factor = maxSpd / b.speed;
          Body.setVelocity(b, { x: b.velocity.x * factor, y: b.velocity.y * factor });
        }
      }

      const prevHeldX = heldX;
      heldX += (aim - heldX) * Math.min(1, rawDelta * 0.025);
      heldSway = (heldX - prevHeldX) * 0.8;

      if (feedbackTime < shakeUntil && !reducedMotion) {
        const mag = shakePower * ((shakeUntil - feedbackTime) / 260);
        shakeX = (Math.random() - 0.5) * 2 * mag;
        shakeY = (Math.random() - 0.5) * 2 * mag;
      } else {
        shakeX = shakeY = 0;
      }

      if (feedbackTime - cpuFlashAt > 750 && !cpuFlashEl.hidden) cpuFlashEl.hidden = true;
      if (toastShowing) {
        toastElapsed += rawDelta;
        if (toastElapsed > 3600) dismissUnlock();
      }

      const tickRes = session.tick(rawDelta, feedbackTime);
      if (tickRes.overclockEnded || session.overclockActive) updateOverclockUI();
      if (tickRes.comboEnded) audio.intensifyMusic(0);

      if (clearing) {
        tickClear(rawDelta);
      } else if (!session.over && feedbackTime >= hitStopUntil) {
        tilt.update(rawDelta);
        const stepMs = session.mode === 'tilt' ? 1000 / 120 : 1000 / 60;
        accumulator = Math.min(accumulator + rawDelta, 64);
        while (accumulator >= stepMs) {
          Engine.update(engine, stepMs);
          accumulator -= stepMs;
          processMerges();
          if (session.over) break;
        }
        if (!session.over) {
          checkDanger();
          if (challengeStepCheckAt !== null && now() >= challengeStepCheckAt) {
            challengeStepCheckAt = null;
            if (session.checkChallengeStepsExhausted()) finishRound();
          }
        }
      }

      renderBoard();
      renderEffects();
    }

    if (!document.hidden && (!reducedMotion || lastDust === 0)) {
      if (time - lastDust >= 32) {
        renderDust(time);
        renderPcbBg(0.032);
        lastDust = time;
      }
    }

    requestAnimationFrame(frame);
  }

  // ====== Boot ======
  $('title-cpu').replaceChildren(makeComponentEl(10));
  $('title-mcu').replaceChildren(makeComponentEl(8));
  $('title-bjt').replaceChildren(makeComponentEl(5));
  $('title-cap').replaceChildren(makeComponentEl(2));

  mountIcons();
  applySkin(currentSkinId);
  syncAudioUI();
  renderDesktopInspector(Math.max(...unlocked));
  resize();
  syncScreens();

  new ResizeObserver(resize).observe(app);
  window.addEventListener('resize', resize);

  Promise.all(images.map(img => img.complete && img.naturalWidth ? Promise.resolve() : new Promise(res => {
    img.addEventListener('load', res, { once: true });
    img.addEventListener('error', res, { once: true });
  }))).then(() => {
    prepareSprites();
    paintBackgroundParts();
    needsRender = true;
  });

  window.__game = {
    spawn(level, x, y, variant = 'normal') {
      const b = spawn(level, x, y, false, variant);
      return { level: b.plugin.level, variant: b.plugin.variant, x: b.position.x, y: b.position.y };
    },
    drop,
    start,
    startChallenge,
    activateTool,
    applySkin,
    openDex,
    openChallenges,
    openAchievements,
    closeSubScreen,
    clearScreen,
    toggleMute,
    exportReportCard: buildReportCardDataUrl,
    forceGameOver() { session.triggerOverflow(); finishRound(); },
    reset() { resetRound(session.mode, selectedChallengeId); },
    fps() { return currentFps; },
    state() {
      return {
        score: session.score,
        best: session.mode === 'tilt' ? bests.tilt : bests.normal,
        mode: session.mode,
        skin: currentSkinId,
        dailyDate: session.dailyDate,
        dailySeed: session.dailyRng ? session.dailyRng.seedCode : null,
        labEnergy: session.labEnergy,
        activeTool: session.activeTool,
        goldMerges: session.goldMerges,
        coldRepairs: session.coldRepairs,
        achievements: [...unlockedAchievements],
        challengeId: session.challenge ? session.challenge.id : null,
        stepsUsed: session.stepsUsed,
        overclockCharge: session.overclockCharge,
        overclockActive: session.overclockActive,
        width,
        height,
        bodies: pieces().map(b => ({ level: b.plugin.level, variant: b.plugin.variant, x: b.position.x, y: b.position.y })),
        over: session.over,
        outcome: session.outcome,
        screen,
        unlockedCount: unlocked.size,
        muted: audio.muted,
        combo: session.combo,
        maxCombo: session.maxCombo,
        merges: session.merges,
        topLevel: session.highest
      };
    }
  };

  requestAnimationFrame(frame);
})();
