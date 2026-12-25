// 元件合成 3.0 · 高清实验战绩卡 PNG 离屏导出器

import { getComponent, MAX_LEVEL } from '../core/components.js';
import { getSkin, ACHIEVEMENTS } from '../core/lab.js';

export function generateReportCardDataUrl(data) {
  const w = 800;
  const h = 460;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const skin = getSkin(data.skinId);

  // Background gradient
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, skin.cardBg[0]);
  bg.addColorStop(1, skin.cardBg[1]);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Subtle PCB grid & border
  g.strokeStyle = skin.traceColor;
  g.lineWidth = 1;
  for (let x = 32; x < w; x += 32) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
  }
  for (let y = 32; y < h; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
  }

  g.strokeStyle = skin.accent + '88';
  g.lineWidth = 2;
  g.strokeRect(18, 18, w - 36, h - 36);

  // Header
  g.fillStyle = skin.cyan;
  g.font = '600 14px "Geist Mono", monospace';
  g.fillText('ELECTRONICS WORKBENCH · LAB REPORT v3.0', 44, 58);

  g.fillStyle = '#f8f0e3';
  g.font = '600 34px "PingFang SC", "Microsoft YaHei", sans-serif';
  g.fillText('元件合成 · 终极实验战绩卡', 44, 102);

  // Mode & Daily seed badge
  const modeMap = { normal: '经典无尽', challenge: '电路任务挑战', daily: '每日种子实验赛', tilt: '摇摆体感模式' };
  const modeText = modeMap[data.mode] || '经典无尽';
  const seedText = data.dailyDate ? `  |  DAILY ${data.dailyDate} (${data.seedCode || ''})` : '';
  g.fillStyle = skin.accent;
  g.font = '500 15px "Geist Mono", monospace';
  g.fillText(`MODE: ${modeText}${seedText}  |  PCB: ${skin.name}`, 44, 134);

  // Divider
  g.strokeStyle = 'rgba(255,255,255,0.12)';
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(44, 154); g.lineTo(w - 44, 154); g.stroke();

  // Score Hero
  g.fillStyle = '#9fa5b0';
  g.font = '500 14px "PingFang SC", sans-serif';
  g.fillText('本局 / 最佳实验得分', 44, 190);

  g.fillStyle = '#ffffff';
  g.font = '700 62px "Geist Mono", monospace';
  g.fillText(Number(data.score || 0).toLocaleString('en-US'), 44, 256);

  // Highest Component Box
  const comp = getComponent(data.highest || 1);
  g.fillStyle = 'rgba(255,255,255,0.06)';
  g.fillRect(460, 174, 296, 108);
  g.strokeStyle = skin.accent + '55';
  g.strokeRect(460, 174, 296, 108);

  if (data.highestSprite && data.highestSprite.width) {
    g.drawImage(data.highestSprite, 478, 190, 74, 74);
  }
  g.fillStyle = skin.accent;
  g.font = '600 12px "Geist Mono", monospace';
  g.fillText(`HIGHEST · LV.${String(comp.level).padStart(2, '0')}`, 568, 206);
  g.fillStyle = '#fff5e4';
  g.font = '600 24px "PingFang SC", sans-serif';
  g.fillText(comp.name, 568, 238);
  g.fillStyle = '#b4bcc8';
  g.font = '400 12px "Geist Mono", monospace';
  g.fillText(comp.formula, 568, 264);

  // Stats Row (4 cards)
  const cards = [
    { k: '合成次数 / 连击', v: `${data.merges || 0} 次 · ×${data.maxCombo || 0}` },
    { k: '元件图鉴解锁', v: `${data.unlockedCount || 1} / ${MAX_LEVEL}` },
    { k: '工程成就徽章', v: `${data.achievementCount || 0} / ${ACHIEVEMENTS.length}` },
    { k: '电路挑战星数', v: `★ ${data.totalStars || 0} / 24` }
  ];
  cards.forEach((item, idx) => {
    const cx = 44 + idx * 182;
    const cy = 308;
    g.fillStyle = 'rgba(255,255,255,0.05)';
    g.fillRect(cx, cy, 168, 78);
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.strokeRect(cx, cy, 168, 78);
    g.fillStyle = '#9aa0ac';
    g.font = '500 12px "PingFang SC", sans-serif';
    g.fillText(item.k, cx + 14, cy + 28);
    g.fillStyle = idx === 2 ? skin.cyan : '#f7efe2';
    g.font = '600 19px "Geist Mono", monospace';
    g.fillText(item.v, cx + 14, cy + 60);
  });

  // Footer
  g.fillStyle = '#8b929e';
  g.font = '400 12px "Geist Mono", monospace';
  g.fillText('chaccine.github.io/hecheng  ·  Generated locally via Canvas2D', 44, 422);

  return c.toDataURL('image/png');
}
