// 元件合成 3.0 · 每日种子、主动道具、特殊变异元件、PCB 皮肤与 12 枚工程成就（零 DOM 依赖）

export const PCB_SKINS = {
  enig: {
    id: 'enig',
    name: '沉金黑',
    enName: 'Obsidian ENIG',
    traceColor: 'rgba(229, 184, 120, 0.09)',
    overclockTraceColor: 'rgba(88, 196, 220, 0.18)',
    pulseColor: '#e5b878',
    cardBg: ['#1e1b18', '#111317'],
    accent: '#e5b878',
    cyan: '#58c4dc'
  },
  green: {
    id: 'green',
    name: '阻焊绿',
    enName: 'Solder Mask Green',
    traceColor: 'rgba(110, 231, 165, 0.12)',
    overclockTraceColor: 'rgba(245, 208, 108, 0.22)',
    pulseColor: '#6ee7a5',
    cardBg: ['#112b1d', '#091810'],
    accent: '#f0c869',
    cyan: '#6ee7a5'
  },
  tek: {
    id: 'tek',
    name: '荧光蓝',
    enName: 'Tektronix Cyan',
    traceColor: 'rgba(75, 228, 255, 0.13)',
    overclockTraceColor: 'rgba(255, 184, 77, 0.22)',
    pulseColor: '#4be4ff',
    cardBg: ['#0d2036', '#07111e'],
    accent: '#4be4ff',
    cyan: '#ffb84d'
  }
};

export const SKIN_IDS = Object.keys(PCB_SKINS);

export function getSkin(skinId) {
  return PCB_SKINS[skinId] || PCB_SKINS.enig;
}

export const LAB_TOOLS = {
  swap: {
    id: 'swap',
    name: '探针换序',
    shortName: '换序',
    cost: 15,
    targeting: false,
    desc: '立即互换当前待落元件与「下一个」元件'
  },
  desolder: {
    id: 'desolder',
    name: '吸锡枪',
    shortName: '吸锡',
    cost: 30,
    targeting: true,
    desc: '点击棋盘任意元件，精准吸走拆除'
  },
  degauss: {
    id: 'degauss',
    name: '消磁震盘',
    shortName: '震盘',
    cost: 35,
    targeting: false,
    desc: '释放可控电磁脉冲微震，摇松卡死元件堆触发连锁'
  },
  boost: {
    id: 'boost',
    name: '超频脉冲',
    shortName: '超频',
    cost: 45,
    targeting: true,
    maxTargetLevel: 7,
    desc: '点击 Lv.1–Lv.7 元件，强行电弧升级 +1 级并修复虚焊'
  }
};

export const TOOL_ORDER = ['swap', 'desolder', 'degauss', 'boost'];

export function getTool(toolId) {
  return LAB_TOOLS[toolId] || null;
}

/**
 * 获取 UTC+8（北京时间）日期字符串 YYYY-MM-DD
 */
export function getUtc8DateString(date = new Date()) {
  const utc8Ms = date.getTime() + 8 * 3600 * 1000;
  const d = new Date(utc8Ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * FNV-1a 32-bit 字符串哈希，用于把每日日期转为确定性种子
 */
export function hashSeedString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Mulberry32 确定性伪随机数生成器
 */
export function createMulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDailyRng(dateStr = getUtc8DateString()) {
  const seed = hashSeedString('hecheng-daily-' + dateStr);
  const next = createMulberry32(seed);
  return {
    dateStr,
    seed,
    seedCode: 'SEED-' + seed.toString(16).toUpperCase().padStart(8, '0').slice(0, 6),
    next
  };
}

/**
 * 特殊变异判定：ENIG 金色沉金 / 虚焊故障件
 */
export function rollSpawnVariant({ mode, challengeId, score, rand = Math.random }) {
  const r = rand();
  // 金色沉金：约 12% 概率
  if (r < 0.12) return 'gold';

  // 虚焊故障件：在高阶挑战关（LAB-05~LAB-08）或无尽/每日高分（>= 260）阶段出现
  const highChallenge = mode === 'challenge' && ['ch5', 'ch6', 'ch7', 'ch8'].includes(challengeId);
  const highScoreMode = (mode === 'normal' || mode === 'daily' || mode === 'tilt') && score >= 260;
  if ((highChallenge || highScoreMode) && r >= 0.12 && r < 0.25) {
    return 'cold';
  }
  return 'normal';
}

/**
 * 判定两颗元件是否允许发生同类合成（虚焊故障件不能直接合成）
 */
export function canComponentsMerge(a, b) {
  if (!a || !b) return false;
  if (!Number.isInteger(a.level) || a.level !== b.level) return false;
  if (a.variant === 'cold' || b.variant === 'cold') return false;
  return true;
}

/**
 * 判定某颗虚焊故障件是否落在邻近合成的「热风焊锡冲击波」修复半径内
 */
export function isWithinReflowRadius(mergeX, mergeY, targetX, targetY, blastRadius) {
  const dist = Math.hypot(targetX - mergeX, targetY - mergeY);
  return dist <= blastRadius;
}

/**
 * 12 枚电子工程成就徽章定义
 */
export const ACHIEVEMENTS = [
  {
    id: 'first_solder',
    icon: '🔧',
    title: '初焊达人',
    desc: '累计完成 10 次电子元件合成',
    check: m => m.totalMerges >= 10
  },
  {
    id: 'arc_5',
    icon: '⚡',
    title: '5 连电弧',
    desc: '单局达成 5 连击（Combo ×5）',
    check: m => m.bestCombo >= 5
  },
  {
    id: 'overclock_first',
    icon: '🔥',
    title: '超频启动',
    desc: '首次触发超载狂热（Overclock 1.5×）',
    check: m => m.totalOverclocks >= 1
  },
  {
    id: 'light_cpu',
    icon: '🧠',
    title: '点亮 CPU',
    desc: '成功合成 10 级终极元件 CPU',
    check: m => m.unlockedLevels.includes(10) || m.cpuCount >= 1
  },
  {
    id: 'enig_gold',
    icon: '✨',
    title: '黄金沉金',
    desc: '合成一次金色沉金（ENIG）元件获得双倍加成',
    check: m => m.goldMerges >= 1
  },
  {
    id: 'cold_reflow',
    icon: '💨',
    title: '热风返修',
    desc: '利用邻近合成冲击波成功修复虚焊故障件',
    check: m => m.coldRepairs >= 1
  },
  {
    id: 'desolder_master',
    icon: '🔫',
    title: '吸锡大师',
    desc: '使用「吸锡枪」精准拆除至少 3 颗元件',
    check: m => m.desolderUses >= 3
  },
  {
    id: 'tool_tactician',
    icon: '🧰',
    title: '实验老手',
    desc: '4 种实验室主动道具全部使用过至少 1 次',
    check: m => m.swapUses >= 1 && m.desolderUses >= 1 && m.degaussUses >= 1 && m.boostUses >= 1
  },
  {
    id: 'challenge_first',
    icon: '🎯',
    title: '首战告捷',
    desc: '通关任意电路任务挑战关卡',
    check: m => m.clearedChallenges >= 1
  },
  {
    id: 'challenge_3star',
    icon: '🏆',
    title: '零废件通关',
    desc: '以 3 星评价完美通关任意电路任务挑战',
    check: m => m.threeStarChallenges >= 1
  },
  {
    id: 'daily_runner',
    icon: '📅',
    title: '每日值班员',
    desc: '参与一次「每日种子实验赛」',
    check: m => m.dailyRuns >= 1
  },
  {
    id: 'dex_half',
    icon: '📘',
    title: '半壁图鉴',
    desc: '解锁至少 5 种电子元件图鉴',
    check: m => m.unlockedLevels.length >= 5
  }
];

export function evaluateAchievements(metrics, alreadyUnlocked = []) {
  const unlockedSet = new Set(alreadyUnlocked);
  const newlyUnlocked = [];
  for (const ach of ACHIEVEMENTS) {
    if (!unlockedSet.has(ach.id) && ach.check(metrics)) {
      unlockedSet.add(ach.id);
      newlyUnlocked.push(ach);
    }
  }
  return {
    newlyUnlocked,
    allUnlocked: Array.from(unlockedSet)
  };
}
