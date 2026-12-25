// 元件合成 2.0 · 电路任务挑战模式（8 个渐进电子工程关卡 + 1-3 星评价）

export const CHALLENGES = [
  {
    id: 'ch1',
    code: 'LAB-01',
    title: '限流保护回路',
    subtitle: '基础入门 · 认识二极管与滤波电容',
    maxSteps: 16,
    starThresholds: { three: 10, two: 13, one: 16 },
    targets: [
      { level: 4, count: 1 },
      { level: 2, count: 2 }
    ],
    tip: '连续合成同级电阻与电容可快速叠出二极管，注意保持低级元件靠边整齐排列。',
    knowledge: '在电源入口串联限流电阻并配合二极管钳位与电容退耦，能有效防止反接与浪涌损坏后级芯片。'
  },
  {
    id: 'ch2',
    code: 'LAB-02',
    title: 'LC 低通滤波网络',
    subtitle: '电源净化 · 合成双电感与整流管',
    maxSteps: 20,
    starThresholds: { three: 13, two: 16, one: 20 },
    targets: [
      { level: 3, count: 2 },
      { level: 4, count: 1 }
    ],
    tip: '优先把两颗电容对齐落下合成电感，再借链式反应一次冲出二极管。',
    knowledge: 'π 型或 LC 低通滤波器利用电感阻高频、电容旁路高频的特性，大幅衰减开关电源输出纹波。'
  },
  {
    id: 'ch3',
    code: 'LAB-03',
    title: '共射极信号放大',
    subtitle: '模拟进阶 · 搭建三极管放大级',
    maxSteps: 22,
    starThresholds: { three: 14, two: 18, one: 22 },
    targets: [
      { level: 5, count: 1 }
    ],
    tip: '把大元件集中在底部一侧形成阶梯：电感 → 二极管 → 三极管一气呵成。',
    knowledge: '共射放大电路依靠三极管基极小电流控制集电极大电流，提供高电压增益与电流增益。'
  },
  {
    id: 'ch4',
    code: 'LAB-04',
    title: 'Buck 开关稳压电源',
    subtitle: '功率电子 · MOSFET + 储能电感',
    maxSteps: 30,
    starThresholds: { three: 20, two: 25, one: 30 },
    targets: [
      { level: 6, count: 1 },
      { level: 3, count: 1 }
    ],
    tip: '先合成一颗 MOSFET 作为核心，再用剩余步数补足储能电感。',
    knowledge: '降压 Buck 变换器通过高频 PWM 驱动 MOSFET 斩波，并经电感续流与电容平滑实现高效稳压。'
  },
  {
    id: 'ch5',
    code: 'LAB-05',
    title: '精密运放调理前端',
    subtitle: '模拟精密 · 挑战 7 级运算放大器',
    maxSteps: 38,
    starThresholds: { three: 26, two: 32, one: 38 },
    targets: [
      { level: 7, count: 1 }
    ],
    tip: '避免把低级电阻埋在大元件底下，善用连续合成触发超载倍率。',
    knowledge: '传感器微弱信号经低噪声运放差分放大与有源滤波后，才能送入 ADC 获得高信噪比采样。'
  },
  {
    id: 'ch6',
    code: 'LAB-06',
    title: 'MCU 最小核心板',
    subtitle: '嵌入式核心 · 冲刺 8 级单片机',
    maxSteps: 48,
    starThresholds: { three: 34, two: 41, one: 48 },
    targets: [
      { level: 8, count: 1 }
    ],
    tip: '保持单调递减的摆放顺序（左大右小），能把 8 级单片机的步数压到 34 步以内。',
    knowledge: 'MCU 最小系统由主控芯片、3.3V LDO 供电、晶振时钟、复位电路与 SWD 调试接口组成。'
  },
  {
    id: 'ch7',
    code: 'LAB-07',
    title: '混合信号主控系统',
    subtitle: '双核协同 · 运放前端 + 单片机主控',
    maxSteps: 56,
    starThresholds: { three: 40, two: 48, one: 56 },
    targets: [
      { level: 8, count: 1 },
      { level: 7, count: 1 }
    ],
    tip: '合成出单片机后，棋盘底部仍有充足空间迅速叠出第二颗运放。',
    knowledge: '真实工程板卡通常把模拟前端（运放）与数字核心（MCU）分区布局并单点接地，防止数字噪声串扰。'
  },
  {
    id: 'ch8',
    code: 'LAB-08',
    title: 'FPGA 硬件加速卡',
    subtitle: '终极实验 · 限步合成 9 级 FPGA',
    maxSteps: 64,
    starThresholds: { three: 48, two: 56, one: 64 },
    targets: [
      { level: 9, count: 1 }
    ],
    tip: '步数紧迫时优先合成连锁反应，利用「清屏」或精准落点释放被卡住的中间级元件。',
    knowledge: 'FPGA 通过可编程查找表与高速收发器实现全硬件并行流水线，在信号处理与视觉加速中大放异彩。'
  }
];

export function getChallengeById(id) {
  return CHALLENGES.find(c => c.id === id) || CHALLENGES[0];
}

export function evaluateChallengeStars(challenge, stepsUsed) {
  if (!challenge || !Number.isFinite(stepsUsed) || stepsUsed <= 0) return 0;
  if (stepsUsed > challenge.maxSteps) return 0;
  if (stepsUsed <= challenge.starThresholds.three) return 3;
  if (stepsUsed <= challenge.starThresholds.two) return 2;
  return 1;
}

export function createChallengeProgress(challenge) {
  const counts = {};
  for (const t of challenge.targets) {
    counts[t.level] = 0;
  }
  return counts;
}

export function recordChallengeMerge(challenge, progress, targetLevel) {
  const next = { ...progress };
  if (Object.prototype.hasOwnProperty.call(next, targetLevel)) {
    next[targetLevel] = (next[targetLevel] || 0) + 1;
  }
  return next;
}

export function isChallengeComplete(challenge, progress) {
  return challenge.targets.every(t => (progress[t.level] || 0) >= t.count);
}

export function getTotalStars(challengeRecords) {
  if (!challengeRecords || typeof challengeRecords !== 'object') return 0;
  let total = 0;
  for (const c of CHALLENGES) {
    const rec = challengeRecords[c.id];
    if (rec && Number.isInteger(rec.stars)) {
      total += Math.max(0, Math.min(3, rec.stars));
    }
  }
  return total;
}

export function getMaxTotalStars() {
  return CHALLENGES.length * 3;
}
