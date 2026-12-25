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
  PCB_SKINS,
  SKIN_IDS,
  getSkin,
  LAB_TOOLS,
  TOOL_ORDER,
  getTool,
  getUtc8DateString,
  hashSeedString,
  createMulberry32,
  createDailyRng,
  rollSpawnVariant,
  canComponentsMerge,
  isWithinReflowRadius,
  ACHIEVEMENTS,
  evaluateAchievements
} from '../src/core/lab.js';

import {
  COMBO_WINDOW_MS,
  OVERCLOCK_DURATION_MS,
  OVERCLOCK_MULTIPLIER,
  GOLD_MULTIPLIER,
  DANGER_LIMIT_MS,
  CLEAR_MERGES_REQUIRED,
  INITIAL_LAB_ENERGY,
  MAX_LAB_ENERGY,
  computeComboMultiplier,
  computeBaseMergePoints,
  computeMergePoints,
  computeLabEnergyGain,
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

test('01. 组件定义完整：10 级演化链从电阻到 CPU 且尺寸严格递增', () => {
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
});

test('02. 组件查询边界与初始掉落池权重', () => {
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

test('03. 挑战模式配置与 1-3 星评价阈值严格递减', () => {
  assert.equal(CHALLENGES.length, 8);
  for (const ch of CHALLENGES) {
    assert.ok(ch.starThresholds.three < ch.starThresholds.two);
    assert.ok(ch.starThresholds.two < ch.starThresholds.one);
    assert.equal(ch.starThresholds.one, ch.maxSteps);
    assert.equal(evaluateChallengeStars(ch, ch.starThresholds.three), 3);
    assert.equal(evaluateChallengeStars(ch, ch.starThresholds.two), 2);
    assert.equal(evaluateChallengeStars(ch, ch.starThresholds.one), 1);
    assert.equal(evaluateChallengeStars(ch, ch.maxSteps + 1), 0);
  }
  assert.equal(getChallengeById('unknown').id, 'ch1');
  assert.equal(getMaxTotalStars(), 24);
  assert.equal(getTotalStars({ ch1: { stars: 3 }, ch2: { stars: 2 } }), 5);
});

test('04. 挑战进度追踪：忽略无关等级并在全部目标达成时判胜', () => {
  const ch2 = getChallengeById('ch2');
  let prog = createChallengeProgress(ch2);
  prog = recordChallengeMerge(ch2, prog, 2);
  assert.equal(isChallengeComplete(ch2, prog), false);
  prog = recordChallengeMerge(ch2, prog, 3);
  prog = recordChallengeMerge(ch2, prog, 3);
  assert.equal(isChallengeComplete(ch2, prog), false);
  prog = recordChallengeMerge(ch2, prog, 4);
  assert.equal(isChallengeComplete(ch2, prog), true);
});

test('05. 每日种子 PRNG（Mulberry32）同日确定性一致且跨日不同', () => {
  const r1 = createDailyRng('2026-12-25');
  const r2 = createDailyRng('2026-12-25');
  const r3 = createDailyRng('2026-12-26');
  assert.equal(r1.seed, r2.seed);
  assert.equal(r1.seedCode, r2.seedCode);
  assert.notEqual(r1.seed, r3.seed);
  const seq1 = Array.from({ length: 12 }, () => pickRandomSpawnLevel(r1.next));
  const seq2 = Array.from({ length: 12 }, () => pickRandomSpawnLevel(r2.next));
  const seq3 = Array.from({ length: 12 }, () => pickRandomSpawnLevel(r3.next));
  assert.deepEqual(seq1, seq2);
  assert.notDeepEqual(seq1, seq3);
});

test('06. UTC+8 日期格式化准确处理跨零点时差', () => {
  // 2026-12-24 18:00:00Z == 2026-12-25 02:00:00 UTC+8
  const d = new Date('2026-12-24T18:00:00.000Z');
  assert.equal(getUtc8DateString(d), '2026-12-25');
  assert.equal(hashSeedString('a') !== hashSeedString('b'), true);
  const gen = createMulberry32(42);
  const v = gen();
  assert.ok(v >= 0 && v < 1);
});

test('07. 3 套 PCB 基板视觉皮肤配置完整且支持兜底回退', () => {
  assert.deepEqual(SKIN_IDS, ['enig', 'green', 'tek']);
  for (const id of SKIN_IDS) {
    const s = PCB_SKINS[id];
    assert.ok(s.name.length > 0);
    assert.ok(s.accent.startsWith('#'));
    assert.equal(s.cardBg.length, 2);
  }
  assert.equal(getSkin('invalid-skin').id, 'enig');
});

test('08. 4 个实验室主动道具配置与目标/即时类型划分正确', () => {
  assert.deepEqual(TOOL_ORDER, ['swap', 'desolder', 'degauss', 'boost']);
  assert.equal(LAB_TOOLS.swap.targeting, false);
  assert.equal(LAB_TOOLS.degauss.targeting, false);
  assert.equal(LAB_TOOLS.desolder.targeting, true);
  assert.equal(LAB_TOOLS.boost.targeting, true);
  assert.equal(LAB_TOOLS.boost.maxTargetLevel, 7);
  assert.equal(getTool('nonexistent'), null);
});

test('09. 主动道具能量系统：初始 60 能量、消耗扣减与不足拦截', () => {
  const s = new GameSession({ mode: 'normal' });
  assert.equal(s.labEnergy, INITIAL_LAB_ENERGY);
  assert.equal(s.canUseTool('swap'), true);
  assert.equal(s.consumeTool('swap'), true); // 60 - 15 = 45
  assert.equal(s.labEnergy, 45);
  assert.equal(s.consumeTool('boost'), true); // 45 - 45 = 0
  assert.equal(s.labEnergy, 0);
  assert.equal(s.canUseTool('swap'), false);
  assert.equal(s.consumeTool('swap'), false);
});

test('10. 合成充能与能量上限钳制（MAX_LAB_ENERGY = 100）', () => {
  assert.equal(computeLabEnergyGain(2, false), 12);
  assert.equal(computeLabEnergyGain(2, true), 32);
  const s = new GameSession({ mode: 'normal' });
  s.recordMerge(5, 1000, { isGold: true });
  s.recordMerge(5, 1200, { isGold: true });
  assert.equal(s.labEnergy, MAX_LAB_ENERGY);
});

test('11. 金色沉金（ENIG Gold）元件合成获得 2x 分数与额外能量', () => {
  const normalPts = computeMergePoints(4, 1, false, false);
  const goldPts = computeMergePoints(4, 1, false, true);
  assert.equal(goldPts, normalPts * GOLD_MULTIPLIER);

  const s = new GameSession({ mode: 'normal' });
  s.labEnergy = 10;
  const res = s.recordMerge(3, 1000, { isGold: true });
  assert.equal(res.isGold, true);
  assert.equal(res.points, 8 * 2);
  assert.equal(s.goldMerges, 1);
  assert.equal(s.labEnergy, 10 + computeLabEnergyGain(4, true));
});

test('12. 特殊变异掉落判定：低分普通关不出虚焊，高阶挑战与高分局触发虚焊', () => {
  assert.equal(rollSpawnVariant({ mode: 'normal', score: 0, rand: () => 0.05 }), 'gold');
  assert.equal(rollSpawnVariant({ mode: 'normal', score: 100, rand: () => 0.18 }), 'normal');
  assert.equal(rollSpawnVariant({ mode: 'normal', score: 300, rand: () => 0.18 }), 'cold');
  assert.equal(rollSpawnVariant({ mode: 'challenge', challengeId: 'ch6', score: 0, rand: () => 0.18 }), 'cold');
  assert.equal(rollSpawnVariant({ mode: 'challenge', challengeId: 'ch1', score: 0, rand: () => 0.18 }), 'normal');
});

test('13. 虚焊故障件禁止直接同类合成，普通与沉金件允许合成', () => {
  assert.equal(canComponentsMerge({ level: 3, variant: 'normal' }, { level: 3, variant: 'normal' }), true);
  assert.equal(canComponentsMerge({ level: 3, variant: 'gold' }, { level: 3, variant: 'normal' }), true);
  assert.equal(canComponentsMerge({ level: 3, variant: 'cold' }, { level: 3, variant: 'normal' }), false);
  assert.equal(canComponentsMerge({ level: 3, variant: 'cold' }, { level: 3, variant: 'cold' }), false);
  assert.equal(canComponentsMerge({ level: 2, variant: 'normal' }, { level: 3, variant: 'normal' }), false);
});

test('14. 虚焊热风返修冲击波半径判定与返修奖励结算', () => {
  assert.equal(isWithinReflowRadius(100, 100, 140, 130, 60), true); // dist = 50 <= 60
  assert.equal(isWithinReflowRadius(100, 100, 200, 100, 60), false); // dist = 100 > 60

  const s = new GameSession({ mode: 'normal' });
  s.labEnergy = 20;
  const rep = s.recordColdSolderRepair();
  assert.equal(rep.bonusPoints, 30);
  assert.equal(rep.bonusEnergy, 10);
  assert.equal(s.coldRepairs, 1);
  assert.equal(s.score, 30);
  assert.equal(s.labEnergy, 30);
});

test('15. 连击倍率、超载狂热触发、延长与到期熄灭', () => {
  assert.equal(computeComboMultiplier(1), 1);
  assert.equal(computeComboMultiplier(2), 1.25);
  assert.equal(computeComboMultiplier(5), 2);
  assert.equal(computeComboMultiplier(20), 3);

  const s = new GameSession({ mode: 'normal' });
  let triggered = false;
  let t = 1000;
  for (let i = 0; i < 6; i++) {
    t += 300;
    const r = s.recordMerge(5, t);
    if (r.overclockTriggered) triggered = true;
  }
  assert.equal(triggered, true);
  assert.equal(s.overclockActive, true);
  assert.equal(computeMergePoints(4, 1, true, false), Math.round(16 * OVERCLOCK_MULTIPLIER));

  const end = s.tick(OVERCLOCK_DURATION_MS + 500, t + COMBO_WINDOW_MS + 500);
  assert.equal(end.overclockEnded, true);
  assert.equal(end.comboEnded, true);
  assert.equal(s.overclockActive, false);
  assert.equal(s.combo, 0);
});

test('16. CPU×2 合成基础分与沉金叠加', () => {
  assert.equal(computeBaseMergePoints(10), 2048);
  const s = new GameSession({ mode: 'normal' });
  const r = s.recordMerge(10, 1000, { isGold: true });
  assert.equal(r.targetLevel, 10);
  assert.equal(r.points, 4096);
});

test('17. 挑战模式通关获 3 星与步数耗尽失败判定', () => {
  const ch1 = getChallengeById('ch1');
  const winS = new GameSession({ mode: 'challenge', challengeId: 'ch1' });
  for (let i = 0; i < 8; i++) assert.equal(winS.recordDrop().allowed, true);
  winS.recordMerge(1, 1000);
  winS.recordMerge(1, 1400);
  const w = winS.recordMerge(3, 1800);
  assert.equal(w.challengeWon, true);
  assert.equal(winS.outcome, 'challenge-win');
  assert.equal(winS.starsEarned, 3);

  const failS = new GameSession({ mode: 'challenge', challengeId: 'ch1' });
  for (let i = 0; i < ch1.maxSteps; i++) assert.equal(failS.recordDrop().allowed, true);
  assert.equal(failS.recordDrop().allowed, false);
  assert.equal(failS.checkChallengeStepsExhausted(), true);
  assert.equal(failS.outcome, 'challenge-out-of-steps');
});

test('18. 每日种子实验赛会话自动绑定当日日期与确定性随机序列', () => {
  const d1 = new GameSession({ mode: 'daily', dailyDate: '2026-12-25' });
  const d2 = new GameSession({ mode: 'daily', dailyDate: '2026-12-25' });
  assert.equal(d1.dailyDate, '2026-12-25');
  assert.equal(d1.dailyRng.seedCode, d2.dailyRng.seedCode);
  assert.equal(d1.nextRand(), d2.nextRand());
  assert.equal(d1.nextRand(), d2.nextRand());
});

test('19. 警戒线倒计时进度与清屏充能边界', () => {
  assert.equal(evaluateDangerProgress(0).active, false);
  const dHalf = evaluateDangerProgress(DANGER_LIMIT_MS / 2);
  assert.equal(dHalf.ratio, 0.5);
  assert.equal(dHalf.remainingMs, DANGER_LIMIT_MS / 2);
  assert.equal(evaluateDangerProgress(DANGER_LIMIT_MS + 10).exceeded, true);

  const s = new GameSession();
  assert.equal(s.consumeClearCharge(), true);
  assert.equal(s.isClearReady(), false);
  for (let i = 0; i < CLEAR_MERGES_REQUIRED; i++) s.recordMerge(1, 1000 + i * 2000);
  assert.equal(s.isClearReady(), true);
});

test('20. 12 枚工程成就徽章完整定义与条件精准解锁', () => {
  assert.equal(ACHIEVEMENTS.length, 12);
  const baseMetrics = {
    totalMerges: 12,
    bestCombo: 5,
    totalOverclocks: 1,
    unlockedLevels: [1, 2, 3, 4, 5, 10],
    cpuCount: 1,
    goldMerges: 1,
    coldRepairs: 1,
    desolderUses: 3,
    swapUses: 1,
    degaussUses: 1,
    boostUses: 1,
    clearedChallenges: 1,
    threeStarChallenges: 1,
    dailyRuns: 1
  };
  const res = evaluateAchievements(baseMetrics, []);
  assert.equal(res.newlyUnlocked.length, 12);
  assert.equal(res.allUnlocked.length, 12);

  // Already unlocked achievements are not re-emitted
  const res2 = evaluateAchievements(baseMetrics, res.allUnlocked);
  assert.equal(res2.newlyUnlocked.length, 0);
});

test('21. 成就增量解锁：仅满足部分条件时不误触其他成就', () => {
  const partial = {
    totalMerges: 3,
    bestCombo: 2,
    totalOverclocks: 0,
    unlockedLevels: [1, 2],
    cpuCount: 0,
    goldMerges: 1,
    coldRepairs: 0,
    desolderUses: 1,
    swapUses: 0,
    degaussUses: 0,
    boostUses: 0,
    clearedChallenges: 0,
    threeStarChallenges: 0,
    dailyRuns: 1
  };
  const res = evaluateAchievements(partial, []);
  const ids = res.newlyUnlocked.map(a => a.id).sort();
  assert.deepEqual(ids, ['daily_runner', 'enig_gold']);
});

test('22. 本地存档编解码：兼容 v1/v2 键名并正确读写 v3 皮肤、成就与每日赛记录', () => {
  const mem = new MemoryStorage({
    'hecheng-best': '2400',
    'hecheng-tilt-best': '880',
    'hecheng-unlocked': '[1, 2, 5, 99]',
    'hecheng-skin': 'green',
    'hecheng-achievements': '["first_solder", "invalid_id", "enig_gold"]',
    'hecheng-daily': '{"2026-12-25":{"bestScore":1350,"highest":7,"runs":2},"bad-key":{"bestScore":999}}',
    'hecheng-stats': '{"desolderUses":4,"goldMerges":2}'
  });
  const codec = new StorageCodec(mem);
  const loaded = codec.loadState();

  assert.equal(loaded.bests.normal, 2400);
  assert.equal(loaded.bests.tilt, 880);
  assert.deepEqual(loaded.unlocked, [1, 2, 5]);
  assert.equal(loaded.skin, 'green');
  assert.deepEqual(loaded.achievements, ['first_solder', 'enig_gold']);
  assert.equal(loaded.daily['2026-12-25'].bestScore, 1350);
  assert.equal(loaded.daily['bad-key'], undefined);
  assert.equal(loaded.stats.desolderUses, 4);
  assert.equal(loaded.stats.goldMerges, 2);

  codec.saveSkin('tek');
  codec.saveAchievements(['first_solder', 'light_cpu']);
  codec.saveDaily({ '2026-12-25': { bestScore: 2000, highest: 8, runs: 3 } });
  assert.equal(mem.getItem('hecheng-skin'), '"tek"');
  assert.equal(mem.getItem('hecheng-achievements'), '["first_solder","light_cpu"]');
});
