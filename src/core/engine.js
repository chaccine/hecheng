// 元件合成 3.0 · 纯逻辑状态机、计分、连击、超载、主动道具能量、沉金/虚焊、每日赛与存档编解码（零 DOM 依赖）

import { MAX_LEVEL, isValidLevel } from './components.js';
import {
  CHALLENGES,
  getChallengeById,
  createChallengeProgress,
  recordChallengeMerge,
  isChallengeComplete,
  evaluateChallengeStars
} from './challenges.js';
import {
  SKIN_IDS,
  getTool,
  getUtc8DateString,
  createDailyRng,
  ACHIEVEMENTS
} from './lab.js';

export const COMBO_WINDOW_MS = 1600;
export const OVERCLOCK_DURATION_MS = 8000;
export const OVERCLOCK_MULTIPLIER = 1.5;
export const GOLD_MULTIPLIER = 2;
export const DANGER_LIMIT_MS = 2000;
export const CLEAR_MERGES_REQUIRED = 15;
export const MAX_LAB_ENERGY = 100;
export const INITIAL_LAB_ENERGY = 60;

export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function computeComboMultiplier(combo) {
  if (combo <= 1) return 1;
  return Math.min(3, 1 + 0.25 * (combo - 1));
}

export function computeBaseMergePoints(sourceLevel) {
  if (sourceLevel >= MAX_LEVEL) return 2048;
  return 2 ** Math.max(1, Math.floor(sourceLevel));
}

export function computeMergePoints(sourceLevel, combo, overclockActive, isGold = false) {
  const base = computeBaseMergePoints(sourceLevel);
  const comboMult = computeComboMultiplier(combo);
  const ocMult = overclockActive ? OVERCLOCK_MULTIPLIER : 1;
  const goldMult = isGold ? GOLD_MULTIPLIER : 1;
  return Math.round(base * comboMult * ocMult * goldMult);
}

export function computeOverclockGain(targetLevel, combo) {
  return 10 + targetLevel * 3 + Math.min(combo, 6) * 4;
}

export function computeLabEnergyGain(targetLevel, isGold = false) {
  return 8 + targetLevel * 2 + (isGold ? 20 : 0);
}

export function evaluateDangerProgress(maxElapsedMs, limitMs = DANGER_LIMIT_MS) {
  if (!Number.isFinite(maxElapsedMs) || maxElapsedMs <= 0) {
    return { active: false, ratio: 0, remainingMs: limitMs, exceeded: false };
  }
  const ratio = clamp(maxElapsedMs / limitMs, 0, 1);
  return {
    active: true,
    ratio,
    remainingMs: Math.max(0, limitMs - maxElapsedMs),
    exceeded: maxElapsedMs >= limitMs
  };
}

/**
 * 本地存档序列化与校验（100% 兼容 v1/v2 键名 + v3 皮肤/成就/每日赛）
 */
export class StorageCodec {
  constructor(backingStore = null) {
    this.store = backingStore;
  }

  readRaw(key, fallback) {
    if (!this.store) return fallback;
    try {
      const value = this.store.getItem('hecheng-' + key);
      return value === null || value === undefined ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  }

  writeRaw(key, value) {
    if (!this.store) return false;
    try {
      this.store.setItem('hecheng-' + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  loadState() {
    const safeScore = (k) => {
      const v = this.readRaw(k, 0);
      return Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
    };
    const safeInt = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
    const safeVol = (k) => {
      const v = this.readRaw(k, 80);
      return Number.isFinite(v) ? clamp(Math.round(v), 0, 100) : 80;
    };

    const rawUnlocks = this.readRaw('unlocked', [1]);
    const unlocked = [1];
    if (Array.isArray(rawUnlocks)) {
      for (const n of rawUnlocks) {
        if (isValidLevel(n) && !unlocked.includes(n)) unlocked.push(n);
      }
    }
    unlocked.sort((a, b) => a - b);

    const rawChallenges = this.readRaw('challenges', {});
    const challenges = {};
    if (rawChallenges && typeof rawChallenges === 'object') {
      for (const ch of CHALLENGES) {
        const rec = rawChallenges[ch.id];
        if (rec && typeof rec === 'object') {
          const stars = Number.isInteger(rec.stars) ? clamp(rec.stars, 0, 3) : 0;
          const bestSteps = Number.isFinite(rec.bestSteps) && rec.bestSteps > 0 ? Math.floor(rec.bestSteps) : null;
          const bestScore = safeInt(rec.bestScore);
          challenges[ch.id] = { stars, bestSteps, bestScore, cleared: stars > 0 };
        }
      }
    }

    const rawStats = this.readRaw('stats', {});
    const stats = {
      totalMerges: safeInt(rawStats?.totalMerges),
      totalGames: safeInt(rawStats?.totalGames),
      bestCombo: safeInt(rawStats?.bestCombo),
      totalOverclocks: safeInt(rawStats?.totalOverclocks),
      swapUses: safeInt(rawStats?.swapUses),
      desolderUses: safeInt(rawStats?.desolderUses),
      degaussUses: safeInt(rawStats?.degaussUses),
      boostUses: safeInt(rawStats?.boostUses),
      goldMerges: safeInt(rawStats?.goldMerges),
      coldRepairs: safeInt(rawStats?.coldRepairs),
      dailyRuns: safeInt(rawStats?.dailyRuns),
      cpuCount: safeInt(rawStats?.cpuCount)
    };

    const rawSkin = this.readRaw('skin', this.store ? this.store.getItem('hecheng-skin') : 'enig');
    const skin = SKIN_IDS.includes(rawSkin) ? rawSkin : 'enig';

    const validAchIds = new Set(ACHIEVEMENTS.map(a => a.id));
    const rawAch = this.readRaw('achievements', []);
    const achievements = Array.isArray(rawAch)
      ? Array.from(new Set(rawAch.filter(id => typeof id === 'string' && validAchIds.has(id))))
      : [];

    const rawDaily = this.readRaw('daily', {});
    const daily = {};
    if (rawDaily && typeof rawDaily === 'object') {
      for (const [dateKey, rec] of Object.entries(rawDaily)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey) && rec && typeof rec === 'object') {
          daily[dateKey] = {
            bestScore: safeInt(rec.bestScore),
            highest: isValidLevel(rec.highest) ? rec.highest : 1,
            runs: safeInt(rec.runs)
          };
        }
      }
    }

    return {
      bests: {
        normal: safeScore('best'),
        tilt: safeScore('tilt-best')
      },
      unlocked,
      muted: this.readRaw('muted', false) === true,
      musicOn: this.readRaw('music', false) === true,
      sfxVolume: safeVol('sfxVolume'),
      musicVolume: safeVol('musicVolume'),
      challenges,
      stats,
      skin,
      achievements,
      daily
    };
  }

  saveBest(mode, score) {
    if (mode !== 'normal' && mode !== 'tilt') return false;
    const key = mode === 'tilt' ? 'tilt-best' : 'best';
    return this.writeRaw(key, Math.max(0, Math.floor(score)));
  }

  saveUnlocked(unlockedSetOrArray) {
    const arr = Array.from(unlockedSetOrArray).filter(isValidLevel).sort((a, b) => a - b);
    if (!arr.includes(1)) arr.unshift(1);
    return this.writeRaw('unlocked', arr);
  }

  saveChallenges(challenges) {
    return this.writeRaw('challenges', challenges);
  }

  saveStats(stats) {
    return this.writeRaw('stats', stats);
  }

  saveSkin(skinId) {
    return this.writeRaw('skin', SKIN_IDS.includes(skinId) ? skinId : 'enig');
  }

  saveAchievements(ids) {
    return this.writeRaw('achievements', Array.from(new Set(ids)));
  }

  saveDaily(dailyRecords) {
    return this.writeRaw('daily', dailyRecords);
  }
}

/**
 * 单局核心游戏规则状态机（经典无尽 / 电路挑战 / 每日种子实验赛 / 摇摆体感）
 */
export class GameSession {
  constructor(options = {}) {
    this.mode = options.mode || 'normal'; // 'normal' | 'tilt' | 'challenge' | 'daily'
    this.challenge = this.mode === 'challenge' ? getChallengeById(options.challengeId) : null;
    this.dailyDate = this.mode === 'daily' ? (options.dailyDate || getUtc8DateString()) : null;
    this.dailyRng = this.mode === 'daily' ? createDailyRng(this.dailyDate) : null;
    this.rng = this.dailyRng ? this.dailyRng.next : (options.rng || Math.random);

    this.score = 0;
    this.highest = 1;
    this.merges = 0;
    this.stepsUsed = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboUntil = 0;
    this.overclockCharge = 0;
    this.overclockActive = false;
    this.overclockRemainingMs = 0;
    this.overclockCount = 0;
    this.labEnergy = INITIAL_LAB_ENERGY;
    this.activeTool = null; // null | 'desolder' | 'boost'
    this.goldMerges = 0;
    this.coldRepairs = 0;
    this.clearProgress = CLEAR_MERGES_REQUIRED;
    this.over = false;
    this.outcome = null; // null | 'overflow' | 'challenge-win' | 'challenge-out-of-steps'
    this.starsEarned = 0;
    this.challengeProgress = this.challenge ? createChallengeProgress(this.challenge) : {};
  }

  nextRand() {
    return this.rng();
  }

  canUseTool(toolId) {
    if (this.over) return false;
    const tool = getTool(toolId);
    if (!tool) return false;
    return this.labEnergy >= tool.cost;
  }

  consumeTool(toolId) {
    if (!this.canUseTool(toolId)) return false;
    const tool = getTool(toolId);
    this.labEnergy = clamp(this.labEnergy - tool.cost, 0, MAX_LAB_ENERGY);
    if (this.activeTool === toolId) this.activeTool = null;
    return true;
  }

  recordDrop() {
    if (this.over) return { allowed: false, stepsUsed: this.stepsUsed };
    if (this.mode === 'challenge' && this.challenge && this.stepsUsed >= this.challenge.maxSteps) {
      return { allowed: false, stepsUsed: this.stepsUsed };
    }
    this.stepsUsed += 1;
    return {
      allowed: true,
      stepsUsed: this.stepsUsed,
      stepsLeft: this.challenge ? Math.max(0, this.challenge.maxSteps - this.stepsUsed) : null
    };
  }

  tick(deltaMs, nowMs) {
    if (this.over) return { overclockEnded: false, comboEnded: false };
    let comboEnded = false;
    let overclockEnded = false;

    if (this.combo > 0 && nowMs >= this.comboUntil) {
      this.combo = 0;
      comboEnded = true;
    }

    if (this.overclockActive) {
      this.overclockRemainingMs = Math.max(0, this.overclockRemainingMs - deltaMs);
      this.overclockCharge = (this.overclockRemainingMs / OVERCLOCK_DURATION_MS) * 100;
      if (this.overclockRemainingMs <= 0) {
        this.overclockActive = false;
        this.overclockCharge = 0;
        overclockEnded = true;
      }
    }

    return { overclockEnded, comboEnded };
  }

  recordMerge(sourceLevel, nowMs, options = {}) {
    if (this.over || !isValidLevel(sourceLevel)) {
      return null;
    }
    const isGold = Boolean(options.isGold);
    const targetLevel = sourceLevel < MAX_LEVEL ? sourceLevel + 1 : MAX_LEVEL;
    this.merges += 1;
    if (isGold) this.goldMerges += 1;
    this.clearProgress = Math.min(CLEAR_MERGES_REQUIRED, this.clearProgress + 1);

    const energyGain = computeLabEnergyGain(targetLevel, isGold);
    this.labEnergy = clamp(this.labEnergy + energyGain, 0, MAX_LAB_ENERGY);

    if (nowMs <= this.comboUntil && this.combo > 0) {
      this.combo += 1;
    } else {
      this.combo = 1;
    }
    this.comboUntil = nowMs + COMBO_WINDOW_MS;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    let overclockTriggered = false;
    if (!this.overclockActive) {
      this.overclockCharge = Math.min(100, this.overclockCharge + computeOverclockGain(targetLevel, this.combo));
      if (this.overclockCharge >= 100) {
        this.overclockActive = true;
        this.overclockRemainingMs = OVERCLOCK_DURATION_MS;
        this.overclockCount += 1;
        overclockTriggered = true;
      }
    } else {
      this.overclockRemainingMs = Math.min(OVERCLOCK_DURATION_MS, this.overclockRemainingMs + 450);
      this.overclockCharge = (this.overclockRemainingMs / OVERCLOCK_DURATION_MS) * 100;
    }

    const points = computeMergePoints(sourceLevel, this.combo, this.overclockActive, isGold);
    this.score += points;
    if (targetLevel > this.highest) this.highest = targetLevel;

    let challengeWon = false;
    if (this.mode === 'challenge' && this.challenge) {
      this.challengeProgress = recordChallengeMerge(this.challenge, this.challengeProgress, targetLevel);
      if (isChallengeComplete(this.challenge, this.challengeProgress)) {
        this.over = true;
        this.outcome = 'challenge-win';
        this.starsEarned = evaluateChallengeStars(this.challenge, this.stepsUsed || 1);
        challengeWon = true;
      }
    }

    return {
      sourceLevel,
      targetLevel,
      points,
      isGold,
      energyGain,
      combo: this.combo,
      multiplier: computeComboMultiplier(this.combo),
      overclockActive: this.overclockActive,
      overclockTriggered,
      challengeWon,
      starsEarned: this.starsEarned
    };
  }

  recordColdSolderRepair() {
    if (this.over) return null;
    this.coldRepairs += 1;
    const bonusPoints = 30;
    const bonusEnergy = 10;
    this.score += bonusPoints;
    this.labEnergy = clamp(this.labEnergy + bonusEnergy, 0, MAX_LAB_ENERGY);
    return { bonusPoints, bonusEnergy };
  }

  checkChallengeStepsExhausted() {
    if (this.over || this.mode !== 'challenge' || !this.challenge) return false;
    if (this.stepsUsed >= this.challenge.maxSteps && !isChallengeComplete(this.challenge, this.challengeProgress)) {
      this.over = true;
      this.outcome = 'challenge-out-of-steps';
      this.starsEarned = 0;
      return true;
    }
    return false;
  }

  triggerOverflow() {
    if (this.over) return false;
    this.over = true;
    this.outcome = 'overflow';
    this.starsEarned = 0;
    this.activeTool = null;
    return true;
  }

  consumeClearCharge() {
    if (this.clearProgress < CLEAR_MERGES_REQUIRED) return false;
    this.clearProgress = 0;
    this.combo = 0;
    return true;
  }

  getClearRatio() {
    return clamp(this.clearProgress / CLEAR_MERGES_REQUIRED, 0, 1);
  }

  isClearReady() {
    return this.clearProgress >= CLEAR_MERGES_REQUIRED;
  }

  hasProgress() {
    return this.score > 0 || this.stepsUsed > 0 || this.merges > 0;
  }
}
