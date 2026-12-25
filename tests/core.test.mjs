import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MAX_LEVEL,
  COMPONENTS,
  PART_SVGS,
  getComponent,
  getNextLevel,
  isValidLevel,
  getSpawnPool,
  pickRandomSpawnLevel
} from '../src/core/components.js';

import {
  CHALLENGES,
  getChallengeById,
  evaluateChallengeStars,
  createChallengeProgress,
  recordChallengeMerge,
  isChallengeComplete,
  getTotalStars,
  getMaxTotalStars
} from '../src/core/challenges.js';

import {
  COMBO_WINDOW_MS,
  OVERCLOCK_DURATION_MS,
  OVERCLOCK_MULTIPLIER,
  DANGER_LIMIT_MS,
  CLEAR_MERGES_REQUIRED,
  computeComboMultiplier,
  computeBaseMergePoints,
  computeMergePoints,
  evaluateDangerProgress,
  StorageCodec,
  GameSession
} from '../src/core/engine.js';

class MemoryStorage {
  constructor(initial = {}) {
    this.map = new Map(Object.entries(initial));
  }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { this.map.set(k, String(v)); }
}

test('组件定义完整：10 级演化链从电阻到 CPU 且尺寸严格递增', () => {
  assert.equal(COMPONENTS.length, MAX_LEVEL);
  assert.equal(PART_SVGS.length, MAX_LEVEL);
  assert.equal(COMPONENTS[0].name, '电阻');
  assert.equal(COMPONENTS[MAX_LEVEL - 1].name, 'CPU');

  for (let i = 0; i < COMPONENTS.length; i++) {
    const c = COMPONENTS[i];
    assert.equal(c.level, i + 1);
    assert.ok(c.package.length > 0);
    assert.ok(c.typicalParams.length > 0);
    assert.ok(c.formula.length > 0);
    assert.ok(c.schematicSvg.includes('<'));
    if (i > 0) assert.ok(c.diameter > COMPONENTS[i - 1].diameter);
  }
  assert.equal(getComponent(99).level, 10);
  assert.equal(getComponent(-5).level, 1);
  assert.equal(getNextLevel(1), 2);
  assert.equal(getNextLevel(10), 10);
  assert.equal(isValidLevel(5), true);
  assert.equal(isValidLevel(11), false);
  assert.deepEqual(getSpawnPool(), [1, 2, 3]);
  assert.equal(pickRandomSpawnLevel(() => 0.1), 1);
  assert.equal(pickRandomSpawnLevel(() => 0.6), 2);
  assert.equal(pickRandomSpawnLevel(() => 0.9), 3);
});

test('挑战模式配置与星级评价：8 关渐进实验且 1-3 星阈值严格递减', () => {
  assert.equal(CHALLENGES.length, 8);
  for (const ch of CHALLENGES) {
    assert.ok(ch.starThresholds.three < ch.starThresholds.two);
    assert.ok(ch.starThresholds.two < ch.starThresholds.one);
    assert.equal(ch.starThresholds.one, ch.maxSteps);
    assert.ok(ch.targets.length >= 1);
    assert.equal(evaluateChallengeStars(ch, ch.starThresholds.three), 3);
    assert.equal(evaluateChallengeStars(ch, ch.starThresholds.two), 2);
    assert.equal(evaluateChallengeStars(ch, ch.starThresholds.one), 1);
    assert.equal(evaluateChallengeStars(ch, ch.maxSteps + 1), 0);
    assert.equal(evaluateChallengeStars(ch, 0), 0);
  }
  assert.equal(getChallengeById('nonexistent').id, CHALLENGES[0].id);
  assert.equal(getMaxTotalStars(), 24);
  assert.equal(getTotalStars({ ch1: { stars: 3 }, ch2: { stars: 2 }, ch3: { stars: 99 } }), 8);
});

test('挑战进度追踪：精确累加目标元件并在全部达成时判胜', () => {
  const ch2 = getChallengeById('ch2'); // Lv3 x2, Lv4 x1
  let prog = createChallengeProgress(ch2);
  assert.equal(isChallengeComplete(ch2, prog), false);
  prog = recordChallengeMerge(ch2, prog, 2); // unrelated
  assert.equal(isChallengeComplete(ch2, prog), false);
  prog = recordChallengeMerge(ch2, prog, 3);
  prog = recordChallengeMerge(ch2, prog, 3);
  assert.equal(isChallengeComplete(ch2, prog), false);
  prog = recordChallengeMerge(ch2, prog, 4);
  assert.equal(isChallengeComplete(ch2, prog), true);
});

test('连击倍率、超载狂热与 CPU×2 合成计分规则', () => {
  assert.equal(computeComboMultiplier(1), 1);
  assert.equal(computeComboMultiplier(2), 1.25);
  assert.equal(computeComboMultiplier(5), 2);
  assert.equal(computeComboMultiplier(20), 3);
  assert.equal(computeBaseMergePoints(10), 2048);

  const session = new GameSession({ mode: 'normal' });
  const m1 = session.recordMerge(1, 1000);
  assert.equal(m1.targetLevel, 2);
  assert.equal(m1.combo, 1);
  assert.equal(m1.points, 2);

  const m2 = session.recordMerge(2, 1000 + COMBO_WINDOW_MS - 100);
  assert.equal(m2.targetLevel, 3);
  assert.equal(m2.combo, 2);
  assert.equal(m2.points, Math.round(4 * 1.25));
  assert.equal(session.highest, 3);

  let triggered = false;
  let t = 2600;
  for (let i = 0; i < 6; i++) {
    t += 300;
    const res = session.recordMerge(5, t);
    if (res.overclockTriggered) triggered = true;
  }
  assert.equal(triggered, true);
  assert.equal(session.overclockActive, true);
  assert.equal(session.overclockCount, 1);

  const ocPoints = computeMergePoints(4, 1, true);
  assert.equal(ocPoints, Math.round(16 * OVERCLOCK_MULTIPLIER));

  // CPU x2 merge during overclock
  const cpuMerge = session.recordMerge(10, t + 100);
  assert.equal(cpuMerge.targetLevel, 10);
  assert.ok(cpuMerge.points >= 2048);

  const tickRes = session.tick(OVERCLOCK_DURATION_MS + 500, t + OVERCLOCK_DURATION_MS + 600);
  assert.equal(tickRes.overclockEnded, true);
  assert.equal(session.overclockActive, false);
  assert.equal(tickRes.comboEnded, true);
  assert.equal(session.combo, 0);
});

test('挑战模式胜负判定：达成目标获星、超步失败与警戒线溢出', () => {
  const ch1 = getChallengeById('ch1');
  const session = new GameSession({ mode: 'challenge', challengeId: 'ch1' });
  assert.equal(session.hasProgress(), false);

  for (let i = 0; i < 8; i++) {
    assert.equal(session.recordDrop().allowed, true);
  }
  assert.equal(session.hasProgress(), true);
  session.recordMerge(1, 1000);
  session.recordMerge(1, 1400);
  const winRes = session.recordMerge(3, 1800);
  assert.equal(winRes.challengeWon, true);
  assert.equal(session.over, true);
  assert.equal(session.outcome, 'challenge-win');
  assert.equal(session.starsEarned, 3);

  const failSession = new GameSession({ mode: 'challenge', challengeId: 'ch1' });
  for (let i = 0; i < ch1.maxSteps; i++) {
    assert.equal(failSession.recordDrop().allowed, true);
  }
  assert.equal(failSession.recordDrop().allowed, false);
  assert.equal(failSession.checkChallengeStepsExhausted(), true);
  assert.equal(failSession.outcome, 'challenge-out-of-steps');

  const overflowSession = new GameSession({ mode: 'normal' });
  assert.equal(overflowSession.triggerOverflow(), true);
  assert.equal(overflowSession.outcome, 'overflow');
  assert.equal(overflowSession.recordMerge(1, 2000), null);
});

test('警戒线倒计时进度与清屏充能边界', () => {
  assert.equal(evaluateDangerProgress(0).active, false);
  const dHalf = evaluateDangerProgress(DANGER_LIMIT_MS / 2);
  assert.equal(dHalf.active, true);
  assert.equal(dHalf.ratio, 0.5);
  assert.equal(dHalf.remainingMs, DANGER_LIMIT_MS / 2);
  assert.equal(evaluateDangerProgress(DANGER_LIMIT_MS + 50).exceeded, true);

  const s = new GameSession();
  assert.equal(s.isClearReady(), true);
  assert.equal(s.consumeClearCharge(), true);
  assert.equal(s.isClearReady(), false);
  for (let i = 0; i < CLEAR_MERGES_REQUIRED; i++) {
    s.recordMerge(1, 1000 + i * 2000);
  }
  assert.equal(s.isClearReady(), true);
});

test('本地存档编解码：兼容 v1 键名、写入与损坏数据容错', () => {
  const mem = new MemoryStorage({
    'hecheng-best': '1280',
    'hecheng-tilt-best': '640',
    'hecheng-unlocked': '[1, 2, 5, 99, -1]',
    'hecheng-muted': 'true',
    'hecheng-sfxVolume': '150',
    'hecheng-challenges': '{"ch1":{"stars":3,"bestSteps":9,"bestScore":520}}',
    'hecheng-stats': 'not-valid-json'
  });
  const codec = new StorageCodec(mem);
  const loaded = codec.loadState();

  assert.equal(loaded.bests.normal, 1280);
  assert.equal(loaded.bests.tilt, 640);
  assert.deepEqual(loaded.unlocked, [1, 2, 5]);
  assert.equal(loaded.muted, true);
  assert.equal(loaded.sfxVolume, 100);
  assert.equal(loaded.challenges.ch1.stars, 3);
  assert.equal(loaded.challenges.ch1.bestSteps, 9);
  assert.equal(loaded.stats.totalMerges, 0);

  codec.saveBest('normal', 2048);
  codec.saveBest('tilt', 999);
  codec.saveUnlocked(new Set([1, 2, 3, 4]));
  codec.saveChallenges({ ch1: { stars: 3, bestSteps: 8, bestScore: 600, cleared: true } });
  assert.equal(mem.getItem('hecheng-best'), '2048');
  assert.equal(mem.getItem('hecheng-tilt-best'), '999');
  assert.equal(mem.getItem('hecheng-unlocked'), '[1,2,3,4]');
});
