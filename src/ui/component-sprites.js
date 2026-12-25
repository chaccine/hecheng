// 元件合成 3.0 · 10 级电子元件「微距工业摄影 / 精密硬币徽章」离屏预烘焙精灵引擎
// 零每帧矢量开销、零运行时 shadowBlur：所有材质高光、倒角与阴影均一次性烘焙到离屏 Canvas 缓存。

import { MAX_LEVEL } from '../core/components.js';

const BALL_THEMES = [
  // Lv.1 电阻 · 暖铜琥珀
  {
    bezel: ['#fff0cc', '#e8be76', '#b8833c', '#5e3d16', '#d9a95b'],
    well: ['#42301d', '#24190e', '#120c07'],
    accent: '#f2c779',
    glow: 'rgba(242, 199, 121, 0.24)'
  },
  // Lv.2 电容 · 钴蓝精钢
  {
    bezel: ['#e6f2ff', '#78b2f5', '#3d74bd', '#1a355e', '#6ea4e8'],
    well: ['#1b3459', '#0f1e36', '#08101e'],
    accent: '#7ab8ff',
    glow: 'rgba(110, 178, 255, 0.26)'
  },
  // Lv.3 电感 · 锻铜赤金
  {
    bezel: ['#ffe4cc', '#eb9657', '#b55c24', '#57280d', '#de8647'],
    well: ['#422313', '#24120a', '#120905'],
    accent: '#f59c5b',
    glow: 'rgba(245, 156, 91, 0.26)'
  },
  // Lv.4 二极管 · 绯红铬银
  {
    bezel: ['#ffeaed', '#e87d8a', '#b33b4a', '#521720', '#d96c7a'],
    well: ['#3d1922', '#210d13', '#100609'],
    accent: '#ff7a88',
    glow: 'rgba(255, 118, 134, 0.26)'
  },
  // Lv.5 三极管 · 钛青精钢
  {
    bezel: ['#e3f9fc', '#74cedc', '#3b8d9c', '#18404a', '#68c2d1'],
    well: ['#17363e', '#0d2026', '#071114'],
    accent: '#78dce8',
    glow: 'rgba(120, 220, 232, 0.25)'
  },
  // Lv.6 MOSFET · 拉丝钛银
  {
    bezel: ['#f4f8fc', '#bcc8d6', '#728091', '#313942', '#a8b6c7'],
    well: ['#28313b', '#161b22', '#0a0d11'],
    accent: '#c8d6e8',
    glow: 'rgba(188, 206, 230, 0.26)'
  },
  // Lv.7 运放 · 翡翠沉金
  {
    bezel: ['#e0ffef', '#64d99e', '#2d9462', '#13472d', '#58cc91'],
    well: ['#133b29', '#0b2117', '#05110c'],
    accent: '#6ee8aa',
    glow: 'rgba(110, 232, 170, 0.25)'
  },
  // Lv.8 单片机 · 极光天青
  {
    bezel: ['#e0f6ff', '#5ec9f5', '#2884b5', '#103e59', '#52bce8'],
    well: ['#11334a', '#0a1d2b', '#050e17'],
    accent: '#6ad4ff',
    glow: 'rgba(106, 212, 255, 0.28)'
  },
  // Lv.9 FPGA · 皇家紫晶
  {
    bezel: ['#f6e6ff', '#cf84f5', '#8c42b8', '#421a5c', '#c173eb'],
    well: ['#311747', '#1b0c29', '#0d0614'],
    accent: '#da94ff',
    glow: 'rgba(218, 148, 255, 0.28)'
  },
  // Lv.10 CPU · 帝国沉金
  {
    bezel: ['#fff8db', '#ffd670', '#d99826', '#6e4709', '#ffca59'],
    well: ['#4a310e', '#261806', '#120b03'],
    accent: '#ffe082',
    glow: 'rgba(255, 218, 112, 0.34)'
  }
];

const GOLD_BEZEL = ['#fffbe6', '#ffe07d', '#e5a832', '#7a500c', '#ffd966'];

function roundRectPath(g, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

function drawBezelAndChamber(g, level, variant) {
  const theme = BALL_THEMES[level - 1] || BALL_THEMES[0];
  const bezelColors = variant === 'gold' ? GOLD_BEZEL : theme.bezel;

  // 外缘极细暗边，防锯齿融背景
  g.beginPath();
  g.arc(0, 0, 96.5, 0, Math.PI * 2);
  g.fillStyle = '#07080a';
  g.fill();

  // 沉金变体预烘焙暖金外环
  if (variant === 'gold') {
    g.beginPath();
    g.arc(0, 0, 98.5, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(255, 218, 118, 0.45)';
    g.lineWidth = 3;
    g.stroke();
  }

  // 3D 精密金属倒角外环
  const bezelGrad = g.createLinearGradient(-72, -72, 72, 72);
  bezelGrad.addColorStop(0, bezelColors[0]);
  bezelGrad.addColorStop(0.26, bezelColors[1]);
  bezelGrad.addColorStop(0.56, bezelColors[2]);
  bezelGrad.addColorStop(0.84, bezelColors[3]);
  bezelGrad.addColorStop(1, bezelColors[4]);
  g.beginPath();
  g.arc(0, 0, 95.5, 0, Math.PI * 2);
  g.fillStyle = bezelGrad;
  g.fill();

  // 金属环内侧细倒角高光
  const rimGrad = g.createLinearGradient(-64, -64, 64, 64);
  rimGrad.addColorStop(0, 'rgba(0,0,0,0.55)');
  rimGrad.addColorStop(0.45, 'rgba(255,255,255,0.12)');
  rimGrad.addColorStop(1, 'rgba(255,255,255,0.48)');
  g.beginPath();
  g.arc(0, 0, 86.2, 0, Math.PI * 2);
  g.strokeStyle = rimGrad;
  g.lineWidth = 2.2;
  g.stroke();

  // 内部深邃玻璃腔底托
  const wellGrad = g.createRadialGradient(-24, -26, 6, 0, 0, 86);
  wellGrad.addColorStop(0, theme.well[0]);
  wellGrad.addColorStop(0.58, theme.well[1]);
  wellGrad.addColorStop(1, theme.well[2]);
  g.beginPath();
  g.arc(0, 0, 85, 0, Math.PI * 2);
  g.fillStyle = wellGrad;
  g.fill();

  // 虚焊变体腔内暖红警示晕
  if (variant === 'cold') {
    const coldGrad = g.createRadialGradient(0, 0, 48, 0, 0, 85);
    coldGrad.addColorStop(0, 'rgba(255, 108, 76, 0)');
    coldGrad.addColorStop(1, 'rgba(255, 108, 76, 0.34)');
    g.beginPath();
    g.arc(0, 0, 85, 0, Math.PI * 2);
    g.fillStyle = coldGrad;
    g.fill();
  }

  // 精致内刻度与四方位焊盘微标
  g.save();
  g.strokeStyle = theme.accent;
  g.globalAlpha = 0.24;
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(0, 0, 79.5, 0, Math.PI * 2);
  g.stroke();

  const tickCount = 24;
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r0 = isMajor ? 74.5 : 77;
    const r1 = 81.2;
    g.beginPath();
    g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    g.globalAlpha = isMajor ? 0.55 : 0.22;
    g.lineWidth = isMajor ? 2 : 1.1;
    g.stroke();
  }
  g.restore();

  // 元件背后柔和棚拍背光
  const backGlow = g.createRadialGradient(0, 0, 4, 0, 0, 64);
  backGlow.addColorStop(0, variant === 'gold' ? 'rgba(255, 224, 130, 0.34)' : theme.glow);
  backGlow.addColorStop(1, 'rgba(0,0,0,0)');
  g.beginPath();
  g.arc(0, 0, 64, 0, Math.PI * 2);
  g.fillStyle = backGlow;
  g.fill();
}

function drawGlassDomeOverlay(g, level) {
  const theme = BALL_THEMES[level - 1] || BALL_THEMES[0];

  g.save();
  g.beginPath();
  g.arc(0, 0, 84.8, 0, Math.PI * 2);
  g.clip();

  // 玻璃球内壁边缘暗角（厚重透镜立体感）
  const vig = g.createRadialGradient(0, 0, 56, 0, 0, 85);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.78, 'rgba(0,0,0,0.06)');
  vig.addColorStop(1, 'rgba(0,0,0,0.48)');
  g.fillStyle = vig;
  g.fillRect(-86, -86, 172, 172);

  // 顶部月牙玻璃高光反射
  g.save();
  g.translate(-12, -38);
  g.rotate(-0.34);
  const spec = g.createLinearGradient(0, -28, 0, 26);
  spec.addColorStop(0, 'rgba(255, 255, 255, 0.44)');
  spec.addColorStop(0.42, 'rgba(255, 255, 255, 0.14)');
  spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
  g.fillStyle = spec;
  g.beginPath();
  g.ellipse(0, 0, 58, 28, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // 棚拍主灯小高光点
  const catchlight = g.createRadialGradient(-44, -48, 0, -44, -48, 16);
  catchlight.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  catchlight.addColorStop(0.45, 'rgba(255, 255, 255, 0.12)');
  catchlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
  g.fillStyle = catchlight;
  g.beginPath();
  g.arc(-44, -48, 16, 0, Math.PI * 2);
  g.fill();

  // 右下角环境反光弧
  g.save();
  g.strokeStyle = theme.accent;
  g.globalAlpha = 0.28;
  g.lineWidth = 4.2;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, 0, 78.5, 0.25, 1.32);
  g.stroke();
  g.restore();

  g.restore();
}

function drawContactShadow(g, rx, ry, ox = 3, oy = 8, rot = 0) {
  g.save();
  g.translate(ox, oy);
  g.rotate(rot);
  const sh = g.createRadialGradient(0, 0, Math.min(rx, ry) * 0.2, 0, 0, Math.max(rx, ry));
  sh.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
  sh.addColorStop(0.7, 'rgba(0, 0, 0, 0.22)');
  sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = sh;
  g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
  g.beginPath();
  g.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function silverLeadGrad(g, x0, y0, x1, y1) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, '#7c8591');
  gr.addColorStop(0.28, '#f5f9ff');
  gr.addColorStop(0.55, '#b8c2cf');
  gr.addColorStop(1, '#4c545e');
  return gr;
}

function goldPinGrad(g, x0, y0, x1, y1) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, '#fff4bf');
  gr.addColorStop(0.4, '#efc15b');
  gr.addColorStop(0.78, '#a6741e');
  gr.addColorStop(1, '#6b470c');
  return gr;
}

// Lv.1 电阻：立体弧面花生陶瓷主体 + 4 道光泽色环 + 镀锡引脚
function drawResistor(g) {
  g.save();
  drawContactShadow(g, 62, 26, 4, 10, -0.46);
  g.rotate(-0.46);

  // 银色镀锡引脚
  g.fillStyle = silverLeadGrad(g, 0, -4.5, 0, 4.5);
  roundRectPath(g, -74, -4.2, 148, 8.4, 4);
  g.fill();

  // 花生状陶瓷电阻体路径
  const defineBody = () => {
    g.beginPath();
    g.moveTo(-46, -15);
    g.bezierCurveTo(-46, -24, -26, -24, -20, -17.5);
    g.lineTo(20, -17.5);
    g.bezierCurveTo(26, -24, 46, -24, 46, -15);
    g.lineTo(46, 15);
    g.bezierCurveTo(46, 24, 26, 24, 20, 17.5);
    g.lineTo(-20, 17.5);
    g.bezierCurveTo(-26, 24, -46, 24, -46, 15);
    g.closePath();
  };

  defineBody();
  const bodyGrad = g.createLinearGradient(0, -23, 0, 23);
  bodyGrad.addColorStop(0, '#fff4db');
  bodyGrad.addColorStop(0.24, '#ebd09d');
  bodyGrad.addColorStop(0.62, '#c79c5e');
  bodyGrad.addColorStop(1, '#6e4c21');
  g.fillStyle = bodyGrad;
  g.fill();

  // 在电阻轮廓内裁剪绘制 4 道弯曲光泽色环（1kΩ ±5%: 棕黑红金）
  g.save();
  defineBody();
  g.clip();
  const bands = [
    { x: -34, w: 8.5, color: '#7a3b18' },
    { x: -16, w: 8.5, color: '#1b1d22' },
    { x: 2, w: 8.5, color: '#d93226' },
    { x: 25, w: 7.5, color: '#f2c652' }
  ];
  for (const b of bands) {
    g.fillStyle = b.color;
    g.fillRect(b.x, -26, b.w, 52);
    // 圆柱明暗叠加
    const cyl = g.createLinearGradient(0, -23, 0, 23);
    cyl.addColorStop(0, 'rgba(255,255,255,0.42)');
    cyl.addColorStop(0.28, 'rgba(255,255,255,0.1)');
    cyl.addColorStop(0.65, 'rgba(0,0,0,0.08)');
    cyl.addColorStop(1, 'rgba(0,0,0,0.48)');
    g.fillStyle = cyl;
    g.fillRect(b.x, -26, b.w, 52);
  }
  // 顶部陶瓷釉面高光条
  g.fillStyle = 'rgba(255, 255, 255, 0.34)';
  roundRectPath(g, -42, -16, 84, 6, 3);
  g.fill();
  g.restore();

  // 轮廓微描边
  defineBody();
  g.strokeStyle = 'rgba(35, 20, 8, 0.55)';
  g.lineWidth = 1.6;
  g.stroke();

  g.restore();
}

// Lv.2 电容：立体钴蓝电解铝壳 + 顶部十字金属防爆刻槽 + 负极白条 + 双引脚
function drawCapacitor(g) {
  g.save();
  drawContactShadow(g, 42, 54, 6, 10, -0.18);
  g.rotate(-0.18);

  // 两根镀锡引脚
  g.fillStyle = silverLeadGrad(g, -18, 0, -10, 0);
  roundRectPath(g, -18, 36, 7.5, 34, 3.5);
  g.fill();
  g.fillStyle = silverLeadGrad(g, 10, 0, 18, 0);
  roundRectPath(g, 10.5, 36, 7.5, 34, 3.5);
  g.fill();

  // 底部黑色橡胶塞微露
  g.fillStyle = '#15181e';
  g.beginPath();
  g.ellipse(0, 41, 31, 8, 0, 0, Math.PI * 2);
  g.fill();

  // 钴蓝圆柱铝壳主体
  const sleeveGrad = g.createLinearGradient(-35, 0, 35, 0);
  sleeveGrad.addColorStop(0, '#132a52');
  sleeveGrad.addColorStop(0.22, '#326bc7');
  sleeveGrad.addColorStop(0.42, '#5a99f8');
  sleeveGrad.addColorStop(0.72, '#1f4991');
  sleeveGrad.addColorStop(1, '#0d1e3b');
  roundRectPath(g, -35, -42, 70, 84, 11);
  g.fillStyle = sleeveGrad;
  g.fill();

  // 裁剪区域内绘制负极银白条与高光
  g.save();
  roundRectPath(g, -35, -42, 70, 84, 11);
  g.clip();

  // 负极银白竖条
  const stripeGrad = g.createLinearGradient(12, 0, 27, 0);
  stripeGrad.addColorStop(0, '#c8d6eb');
  stripeGrad.addColorStop(0.5, '#f2f7ff');
  stripeGrad.addColorStop(1, '#9ab0cf');
  g.fillStyle = stripeGrad;
  g.fillRect(13, -44, 14, 88);

  // 负极减号标记
  g.fillStyle = '#1a3b73';
  for (const my of [-16, 4, 24]) {
    roundRectPath(g, 16.5, my - 2, 7, 3.6, 1.5);
    g.fill();
  }

  // 左侧圆柱反光高光条
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.fillRect(-21, -42, 8, 84);
  g.restore();

  // 顶部金属拉丝铝盖（带透视椭圆与十字防爆刻槽）
  const capGrad = g.createRadialGradient(-8, -45, 3, 0, -41, 36);
  capGrad.addColorStop(0, '#ffffff');
  capGrad.addColorStop(0.45, '#cfd8e3');
  capGrad.addColorStop(0.85, '#8c97a6');
  capGrad.addColorStop(1, '#5d6673');
  g.beginPath();
  g.ellipse(0, -41, 34, 13, 0, 0, Math.PI * 2);
  g.fillStyle = capGrad;
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.65)';
  g.lineWidth = 1.4;
  g.stroke();

  // 十字防爆压痕（暗槽 + 亮边）
  g.save();
  g.strokeStyle = 'rgba(42, 50, 62, 0.72)';
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(-22, -41); g.lineTo(22, -41);
  g.moveTo(0, -49.5); g.lineTo(0, -32.5);
  g.stroke();
  g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(-21, -39.6); g.lineTo(21, -39.6);
  g.moveTo(1.3, -49); g.lineTo(1.3, -32);
  g.stroke();
  g.restore();

  g.restore();
}

// Lv.3 电感：铁氧体磁环 + 14 匝逐匝立体光泽漆包铜线绕组 + 双铜线引脚
function drawInductor(g) {
  g.save();
  drawContactShadow(g, 58, 58, 4, 9, 0);

  // 底部两条漆包铜线引脚
  for (const sx of [-18, 18]) {
    g.strokeStyle = '#6b2f0e';
    g.lineWidth = 7.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(sx, 42);
    g.lineTo(sx * 1.12, 68);
    g.stroke();

    g.strokeStyle = '#eb9552';
    g.lineWidth = 4.6;
    g.beginPath();
    g.moveTo(sx, 42);
    g.lineTo(sx * 1.12, 68);
    g.stroke();
  }

  // 铁氧体磁环底体（带明显金属灰磁芯质感）
  const coreGrad = g.createRadialGradient(-16, -18, 12, 0, 0, 58);
  coreGrad.addColorStop(0, '#7c8491');
  coreGrad.addColorStop(0.45, '#464b54');
  coreGrad.addColorStop(0.85, '#25282e');
  coreGrad.addColorStop(1, '#14161a');
  g.beginPath();
  g.arc(0, 0, 55, 0, Math.PI * 2);
  g.fillStyle = coreGrad;
  g.fill();
  g.strokeStyle = 'rgba(210, 220, 235, 0.25)';
  g.lineWidth = 1.6;
  g.stroke();

  // 16 匝饱满斜绕漆包铜线绕组（真实螺旋倾斜角度 + 金属光泽）
  const turns = 16;
  for (let i = 0; i < turns; i++) {
    const a = -Math.PI * 0.86 + (i / (turns - 1)) * Math.PI * 1.72 - Math.PI * 0.5;
    g.save();
    g.rotate(a);
    g.translate(40, 0);
    g.rotate(0.24); // 真实螺旋绕线斜角

    // 铜线暗槽轮廓
    roundRectPath(g, -18.5, -6.8, 37, 13.6, 6.2);
    g.fillStyle = '#361404';
    g.fill();

    // 铜线立体金属渐变
    const wGrad = g.createLinearGradient(0, -6, 0, 6);
    wGrad.addColorStop(0, '#ffe2b8');
    wGrad.addColorStop(0.28, '#f2954b');
    wGrad.addColorStop(0.68, '#ad4d17');
    wGrad.addColorStop(1, '#541f06');
    roundRectPath(g, -17.2, -5.5, 34.4, 11, 5.2);
    g.fillStyle = wGrad;
    g.fill();

    // 每匝亮铜高光条
    g.fillStyle = 'rgba(255, 246, 230, 0.58)';
    roundRectPath(g, -7, -3.8, 14, 2.6, 1.3);
    g.fill();

    g.restore();
  }

  // 中心孔洞（带内圈立体阴影）
  const holeGrad = g.createRadialGradient(4, 4, 4, 0, 0, 26);
  holeGrad.addColorStop(0, '#0d0705');
  holeGrad.addColorStop(0.78, '#1a100a');
  holeGrad.addColorStop(1, '#080403');
  g.beginPath();
  g.arc(0, 0, 24.5, 0, Math.PI * 2);
  g.fillStyle = holeGrad;
  g.fill();
  g.strokeStyle = 'rgba(255, 195, 140, 0.25)';
  g.lineWidth = 1.6;
  g.stroke();

  g.restore();
}

// Lv.4 二极管：DO-35 透明红宝石玻璃封装 + 内部发光芯片结 + 银黑阴极环
function drawDiode(g) {
  g.save();
  drawContactShadow(g, 64, 24, 4, 10, -0.5);
  g.rotate(-0.5);

  // 银色镀锡轴向引脚
  g.fillStyle = silverLeadGrad(g, 0, -4.5, 0, 4.5);
  roundRectPath(g, -75, -4.2, 150, 8.4, 4);
  g.fill();

  // 透明红宝石玻璃管主体
  const glassGrad = g.createLinearGradient(0, -18, 0, 18);
  glassGrad.addColorStop(0, '#ff9c8a');
  glassGrad.addColorStop(0.22, '#e0423f');
  glassGrad.addColorStop(0.62, '#991822');
  glassGrad.addColorStop(1, '#470910');
  roundRectPath(g, -46, -18, 92, 36, 13);
  g.fillStyle = glassGrad;
  g.fill();

  // 玻璃管内部芯片与金属电极柱
  g.save();
  roundRectPath(g, -46, -18, 92, 36, 13);
  g.clip();

  // 两侧内部铜金色电极柱
  const slugGrad = g.createLinearGradient(0, -11, 0, 11);
  slugGrad.addColorStop(0, '#ffd49e');
  slugGrad.addColorStop(0.5, '#c96f36');
  slugGrad.addColorStop(1, '#5e270c');
  g.fillStyle = slugGrad;
  roundRectPath(g, -40, -10, 26, 20, 4);
  g.fill();
  roundRectPath(g, 8, -10, 20, 20, 4);
  g.fill();

  // 中央 PN 结微光芯片
  const juncGlow = g.createRadialGradient(-3, 0, 1, -3, 0, 18);
  juncGlow.addColorStop(0, '#fff7d6');
  juncGlow.addColorStop(0.45, '#ff8e53');
  juncGlow.addColorStop(1, 'rgba(255, 80, 60, 0)');
  g.fillStyle = juncGlow;
  g.beginPath();
  g.arc(-3, 0, 18, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = '#ffe9b8';
  g.fillRect(-10, -7, 14, 14);

  // 醒目黑银阴极环（右端）
  g.fillStyle = '#181a20';
  g.fillRect(21, -20, 13, 40);
  g.fillStyle = '#e4ebf5';
  g.fillRect(24, -20, 5.5, 40);

  // 玻璃管顶部镜面反光带
  g.fillStyle = 'rgba(255, 255, 255, 0.48)';
  roundRectPath(g, -41, -14.5, 82, 5.8, 3);
  g.fill();
  // 底部暖红折射反光
  g.fillStyle = 'rgba(255, 165, 140, 0.3)';
  roundRectPath(g, -36, 10.5, 72, 3.6, 2);
  g.fill();
  g.restore();

  // 玻璃外缘微亮描边
  roundRectPath(g, -46, -18, 92, 36, 13);
  g.strokeStyle = 'rgba(255, 210, 215, 0.42)';
  g.lineWidth = 1.6;
  g.stroke();

  g.restore();
}

// Lv.5 三极管 (BJT)：立体 TO-92 磨砂黑环氧封装 + 3 根立体引脚 + 激光丝印
function drawBjt(g) {
  g.save();
  drawContactShadow(g, 46, 54, 5, 10, 0);

  // 3 根立体镀锡引脚（外侧两根带经典外展弯折）
  const drawLeg = (xTop, xBot) => {
    g.strokeStyle = '#3a424c';
    g.lineWidth = 8.4;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(xTop, 16);
    g.lineTo(xTop, 32);
    g.lineTo(xBot, 44);
    g.lineTo(xBot, 69);
    g.stroke();

    g.strokeStyle = '#dde6f2';
    g.lineWidth = 4.8;
    g.beginPath();
    g.moveTo(xTop, 16);
    g.lineTo(xTop, 32);
    g.lineTo(xBot, 44);
    g.lineTo(xBot, 69);
    g.stroke();

    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(xTop - 1.2, 16);
    g.lineTo(xTop - 1.2, 32);
    g.lineTo(xBot - 1.2, 44);
    g.lineTo(xBot - 1.2, 68);
    g.stroke();
  };
  drawLeg(-21, -29);
  drawLeg(0, 0);
  drawLeg(21, 29);

  // TO-92 顶部拱形斜面（3/4 微距透视）
  const topGrad = g.createLinearGradient(-36, -54, 36, -26);
  topGrad.addColorStop(0, '#5a6370');
  topGrad.addColorStop(0.5, '#333942');
  topGrad.addColorStop(1, '#1d2126');
  g.beginPath();
  g.ellipse(0, -34, 36, 18, 0, Math.PI, Math.PI * 2);
  g.closePath();
  g.fillStyle = topGrad;
  g.fill();

  // TO-92 主体磨砂黑环氧前面板
  const faceGrad = g.createLinearGradient(-36, -34, 36, 22);
  faceGrad.addColorStop(0, '#363c45');
  faceGrad.addColorStop(0.45, '#20242a');
  faceGrad.addColorStop(1, '#111418');
  roundRectPath(g, -36, -36, 72, 58, 7);
  g.fillStyle = faceGrad;
  g.fill();

  // 顶部棱线高光
  g.strokeStyle = 'rgba(195, 225, 240, 0.42)';
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(-34, -35);
  g.lineTo(34, -35);
  g.stroke();

  // 外轮廓微边
  roundRectPath(g, -36, -36, 72, 58, 7);
  g.strokeStyle = 'rgba(120, 210, 228, 0.25)';
  g.lineWidth = 1.4;
  g.stroke();

  // 激光微雕丝印
  g.fillStyle = '#a8d8e6';
  g.font = '700 13px "Geist Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('2N2222', 0, -14);

  g.fillStyle = 'rgba(168, 216, 230, 0.72)';
  g.font = '600 10px "Geist Mono", monospace';
  g.fillText('E    B    C', 0, 8);

  g.restore();
}

// Lv.6 MOSFET：经典 TO-220 金属拉丝散热背板（带圆孔倒角）+ 立体黑塑封装 + 3 根宽引脚
function drawMosfet(g) {
  g.save();
  drawContactShadow(g, 48, 62, 5, 10, 0);

  // 3 根带台阶的功率宽引脚
  for (const lx of [-24, 0, 24]) {
    g.fillStyle = silverLeadGrad(g, lx - 6, 0, lx + 6, 0);
    // 上宽肩
    roundRectPath(g, lx - 6.5, 28, 13, 15, 2);
    g.fill();
    // 下细脚
    roundRectPath(g, lx - 4, 41, 8, 29, 3);
    g.fill();
  }

  // TO-220 顶部拉丝金属散热片
  const tabGrad = g.createLinearGradient(-42, -62, 42, -16);
  tabGrad.addColorStop(0, '#c2ccd9');
  tabGrad.addColorStop(0.28, '#f5f9ff');
  tabGrad.addColorStop(0.55, '#9ea9b8');
  tabGrad.addColorStop(0.85, '#cfd8e3');
  tabGrad.addColorStop(1, '#757f8c');
  roundRectPath(g, -41, -63, 82, 47, 5);
  g.fillStyle = tabGrad;
  g.fill();

  // 金属拉丝细纹理
  g.save();
  roundRectPath(g, -41, -63, 82, 47, 5);
  g.clip();
  g.strokeStyle = 'rgba(255,255,255,0.28)';
  g.lineWidth = 1;
  for (let y = -58; y < -20; y += 4.5) {
    g.beginPath(); g.moveTo(-42, y); g.lineTo(42, y); g.stroke();
  }
  g.restore();

  // 散热片顶部明亮倒角边
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-38, -62); g.lineTo(38, -62);
  g.stroke();

  // 散热片中心沉头螺丝孔（暗孔 + 亮金属倒角环）
  g.beginPath();
  g.arc(0, -42, 13.5, 0, Math.PI * 2);
  g.fillStyle = '#4c5460';
  g.fill();
  g.beginPath();
  g.arc(0, -42, 10.5, 0, Math.PI * 2);
  g.fillStyle = '#14110c';
  g.fill();
  g.beginPath();
  g.arc(0, -42, 12.2, 0.3, Math.PI * 1.15);
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = 1.8;
  g.stroke();

  // 黑塑功率主体
  const bodyGrad = g.createLinearGradient(-43, -18, 43, 30);
  bodyGrad.addColorStop(0, '#3a3c42');
  bodyGrad.addColorStop(0.42, '#222429');
  bodyGrad.addColorStop(1, '#121317');
  roundRectPath(g, -43, -18, 86, 49, 5);
  g.fillStyle = bodyGrad;
  g.fill();

  // 顶部与左侧高光倒角
  g.strokeStyle = 'rgba(245, 202, 115, 0.38)';
  g.lineWidth = 1.5;
  roundRectPath(g, -43, -18, 86, 49, 5);
  g.stroke();

  // 丝印
  g.fillStyle = '#f2d391';
  g.font = '700 13px "Geist Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('IRF540', 0, 2);
  g.fillStyle = 'rgba(242, 211, 145, 0.72)';
  g.font = '600 9.5px "Geist Mono", monospace';
  g.fillText('G     D     S', 0, 19);

  g.restore();
}

// Lv.7 运放：立体 DIP-8 封装 + 1 号脚凹槽缺口 + 两侧闪亮镀金引脚 + 激光三角丝印
function drawOpAmp(g) {
  g.save();
  drawContactShadow(g, 56, 58, 5, 10, 0);

  // 两侧共 8 根镀金引脚
  const ys = [-35, -12, 12, 35];
  for (const py of ys) {
    // 左脚
    g.fillStyle = goldPinGrad(g, 0, py - 5, 0, py + 5);
    roundRectPath(g, -62, py - 4.8, 25, 9.6, 2.5);
    g.fill();
    // 右脚
    roundRectPath(g, 37, py - 4.8, 25, 9.6, 2.5);
    g.fill();
  }

  // DIP-8 立体黑塑主体
  const icGrad = g.createLinearGradient(-40, -54, 40, 54);
  icGrad.addColorStop(0, '#363f3d');
  icGrad.addColorStop(0.45, '#1d2422');
  icGrad.addColorStop(1, '#0e1211');
  roundRectPath(g, -40, -54, 80, 108, 7);
  g.fillStyle = icGrad;
  g.fill();

  // 内倒角框
  roundRectPath(g, -35, -49, 70, 98, 4.5);
  g.strokeStyle = 'rgba(110, 232, 170, 0.25)';
  g.lineWidth = 1.4;
  g.stroke();

  // 1 号脚顶部半圆定位缺口
  g.beginPath();
  g.arc(0, -54, 11, 0, Math.PI);
  g.fillStyle = '#091510';
  g.fill();
  g.strokeStyle = 'rgba(110, 232, 170, 0.45)';
  g.lineWidth = 1.4;
  g.stroke();

  // 1 号脚金色凹点
  g.beginPath();
  g.arc(-24, -37, 4, 0, Math.PI * 2);
  g.fillStyle = '#f2c96b';
  g.fill();

  // 运放激光微雕三角符号
  g.save();
  g.strokeStyle = '#7bf0b5';
  g.lineWidth = 2.2;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-16, -20);
  g.lineTo(-16, 16);
  g.lineTo(19, -2);
  g.closePath();
  g.stroke();

  // + / - 输入号
  g.fillStyle = '#7bf0b5';
  g.font = '700 12px "Geist Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('+', -9, -9);
  g.fillText('−', -9, 6);

  // 型号丝印
  g.fillStyle = 'rgba(166, 240, 204, 0.85)';
  g.font = '700 11px "Geist Mono", monospace';
  g.fillText('NE5532', 0, 34);
  g.restore();

  g.restore();
}

// Lv.8 单片机 (MCU)：方形 LQFP-48 封装 + 四周密集镀金细引脚 + 斜光倒角与微雕标志
function drawMcu(g) {
  g.save();
  drawContactShadow(g, 60, 60, 5, 10, 0);

  // 四周共 48 根密集镀金细引脚（每边 12 根）
  const count = 12;
  const span = 74;
  for (let i = 0; i < count; i++) {
    const pos = -span / 2 + (i / (count - 1)) * span;
    // 上下
    g.fillStyle = goldPinGrad(g, pos - 2, 0, pos + 2, 0);
    roundRectPath(g, pos - 1.9, -64, 3.8, 19, 1.2);
    g.fill();
    roundRectPath(g, pos - 1.9, 45, 3.8, 19, 1.2);
    g.fill();
    // 左右
    g.fillStyle = goldPinGrad(g, 0, pos - 2, 0, pos + 2);
    roundRectPath(g, -64, pos - 1.9, 19, 3.8, 1.2);
    g.fill();
    roundRectPath(g, 45, pos - 1.9, 19, 3.8, 1.2);
    g.fill();
  }

  // 方形 LQFP 外层斜切封装
  const outerGrad = g.createLinearGradient(-48, -48, 48, 48);
  outerGrad.addColorStop(0, '#445463');
  outerGrad.addColorStop(0.5, '#202a34');
  outerGrad.addColorStop(1, '#0e141a');
  roundRectPath(g, -47, -47, 94, 94, 7);
  g.fillStyle = outerGrad;
  g.fill();

  // 内层深邃芯片顶面
  const innerGrad = g.createLinearGradient(-39, -39, 39, 39);
  innerGrad.addColorStop(0, '#273542');
  innerGrad.addColorStop(0.55, '#151e26');
  innerGrad.addColorStop(1, '#0b1016');
  roundRectPath(g, -39, -39, 78, 78, 4.5);
  g.fillStyle = innerGrad;
  g.fill();
  g.strokeStyle = 'rgba(106, 212, 255, 0.36)';
  g.lineWidth = 1.4;
  g.stroke();

  // 1 号脚左上金色凹点
  g.beginPath();
  g.arc(-28, -28, 4.2, 0, Math.PI * 2);
  g.fillStyle = '#ffd670';
  g.fill();

  // 中心微雕晶圆徽标 + STM32 字样
  g.strokeStyle = 'rgba(106, 212, 255, 0.55)';
  g.lineWidth = 1.5;
  roundRectPath(g, -22, -18, 44, 24, 3.5);
  g.stroke();

  g.fillStyle = '#8ee2ff';
  g.font = '700 13px "Geist Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('STM32', 0, -5.5);

  g.fillStyle = 'rgba(142, 226, 255, 0.68)';
  g.font = '600 9.5px "Geist Mono", monospace';
  g.fillText('ARM · MCU', 0, 21);

  g.restore();
}

// Lv.9 FPGA：大型 BGA 沉金紫晶基板 + 周边贴片电容阵列 + 中央镜面彩虹裸晶圆 Die
function drawFpga(g) {
  g.save();
  drawContactShadow(g, 62, 62, 5, 10, 0);

  // BGA 多层有机基板
  const subGrad = g.createLinearGradient(-58, -58, 58, 58);
  subGrad.addColorStop(0, '#412161');
  subGrad.addColorStop(0.5, '#251238');
  subGrad.addColorStop(1, '#12081c');
  roundRectPath(g, -57, -57, 114, 114, 9);
  g.fillStyle = subGrad;
  g.fill();

  // 基板沉金边框线
  roundRectPath(g, -53.5, -53.5, 107, 107, 6.5);
  g.strokeStyle = 'rgba(245, 206, 112, 0.55)';
  g.lineWidth = 1.5;
  g.stroke();

  // 左上角沉金定位三角
  g.fillStyle = '#f5ce70';
  g.beginPath();
  g.moveTo(-51, -51);
  g.lineTo(-39, -51);
  g.lineTo(-51, -39);
  g.closePath();
  g.fill();

  // 周边 16 颗贴片去耦电容阵列 (0402 SMD MLCC)
  const drawSmdCap = (cx, cy, vertical) => {
    g.save();
    g.translate(cx, cy);
    if (vertical) g.rotate(Math.PI / 2);
    // 银色端帽
    g.fillStyle = '#dce4f0';
    roundRectPath(g, -5.5, -2.8, 11, 5.6, 1.2);
    g.fill();
    // 暖棕陶瓷体
    g.fillStyle = '#b8834b';
    g.fillRect(-2.8, -2.8, 5.6, 5.6);
    g.restore();
  };
  const capOffsets = [-27, -9, 9, 27];
  for (const off of capOffsets) {
    drawSmdCap(off, -44, false);
    drawSmdCap(off, 44, false);
    drawSmdCap(-44, off, true);
    drawSmdCap(44, off, true);
  }

  // 中央裸晶圆 Die 金属底座边框
  roundRectPath(g, -33, -33, 66, 66, 5);
  g.fillStyle = '#0e0717';
  g.fill();
  g.strokeStyle = 'rgba(245, 206, 112, 0.72)';
  g.lineWidth = 1.8;
  g.stroke();

  // 镜面抛光裸晶圆 Die（彩虹衍射微光）
  const dieGrad = g.createLinearGradient(-30, -30, 30, 30);
  dieGrad.addColorStop(0, '#72f0ff');
  dieGrad.addColorStop(0.28, '#c580ff');
  dieGrad.addColorStop(0.55, '#5446b8');
  dieGrad.addColorStop(0.8, '#f078d4');
  dieGrad.addColorStop(1, '#ffe08c');
  roundRectPath(g, -29.5, -29.5, 59, 59, 3.5);
  g.fillStyle = dieGrad;
  g.fill();

  // 晶圆内部逻辑块微网格纹理
  g.save();
  roundRectPath(g, -29.5, -29.5, 59, 59, 3.5);
  g.clip();
  g.strokeStyle = 'rgba(15, 8, 28, 0.42)';
  g.lineWidth = 1.1;
  for (let k = -20; k <= 20; k += 10) {
    g.beginPath(); g.moveTo(k, -30); g.lineTo(k, 30); g.stroke();
    g.beginPath(); g.moveTo(-30, k); g.lineTo(30, k); g.stroke();
  }
  // 晶圆斜向镜面反光带
  g.fillStyle = 'rgba(255, 255, 255, 0.34)';
  g.beginPath();
  g.moveTo(-32, -10);
  g.lineTo(-10, -32);
  g.lineTo(12, -32);
  g.lineTo(-32, 12);
  g.closePath();
  g.fill();
  g.restore();

  // 中央激光 FPGA 铭牌
  roundRectPath(g, -21, -8.5, 42, 17, 3);
  g.fillStyle = 'rgba(16, 8, 28, 0.78)';
  g.fill();
  g.fillStyle = '#f5d8ff';
  g.font = '700 11px "Geist Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('FPGA', 0, 0.5);

  g.restore();
}

// Lv.10 CPU：极致沉金多核旗舰封装 + 发光能量线路 + 雕花散热顶盖 + 4x4 量子多核矩阵
function drawCpu(g) {
  g.save();
  drawContactShadow(g, 66, 66, 5, 11, 0);

  // 外层沉金黑曜石 LGA 基板
  const subGrad = g.createLinearGradient(-62, -62, 62, 62);
  subGrad.addColorStop(0, '#36260f');
  subGrad.addColorStop(0.5, '#1d1408');
  subGrad.addColorStop(1, '#0f0a03');
  roundRectPath(g, -60, -60, 120, 120, 10);
  g.fillStyle = subGrad;
  g.fill();
  g.strokeStyle = '#f5c767';
  g.lineWidth = 2;
  g.stroke();

  // 四周密集沉金 LGA 触点阵列
  g.fillStyle = '#ffd675';
  for (let i = -42; i <= 42; i += 8.4) {
    g.fillRect(i - 2, -56, 4, 5.5);
    g.fillRect(i - 2, 50.5, 4, 5.5);
    g.fillRect(-56, i - 2, 5.5, 4);
    g.fillRect(50.5, i - 2, 5.5, 4);
  }

  // 基板能量放射金线
  g.strokeStyle = 'rgba(255, 214, 112, 0.45)';
  g.lineWidth = 1.4;
  for (const ang of [0, 0.785, 1.57, 2.356, 3.141, 3.927, 4.712, 5.497]) {
    g.beginPath();
    g.moveTo(Math.cos(ang) * 32, Math.sin(ang) * 32);
    g.lineTo(Math.cos(ang) * 51, Math.sin(ang) * 51);
    g.stroke();
  }

  // 雕塑感八角沉金散热顶盖 (IHS)
  const ihsPath = () => {
    const s = 44, c = 11;
    g.beginPath();
    g.moveTo(-s + c, -s); g.lineTo(s - c, -s);
    g.lineTo(s, -s + c); g.lineTo(s, s - c);
    g.lineTo(s - c, s); g.lineTo(-s + c, s);
    g.lineTo(-s, s - c); g.lineTo(-s, -s + c);
    g.closePath();
  };
  ihsPath();
  const ihsGrad = g.createLinearGradient(-44, -44, 44, 44);
  ihsGrad.addColorStop(0, '#fff4cf');
  ihsGrad.addColorStop(0.26, '#f0c265');
  ihsGrad.addColorStop(0.58, '#b57e22');
  ihsGrad.addColorStop(0.85, '#6b450b');
  ihsGrad.addColorStop(1, '#e8b654');
  g.fillStyle = ihsGrad;
  g.fill();
  g.strokeStyle = 'rgba(255, 248, 220, 0.7)';
  g.lineWidth = 1.5;
  g.stroke();

  // 中央嵌入式多核裸晶圆视窗
  roundRectPath(g, -29, -29, 58, 58, 6);
  g.fillStyle = '#120d06';
  g.fill();
  g.strokeStyle = '#ffe294';
  g.lineWidth = 1.6;
  g.stroke();

  // 视窗内 4×4 发光多核超标量矩阵
  const cell = 11;
  const gap = 2.6;
  const start = -((cell * 4 + gap * 3) / 2);
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const cx = start + col * (cell + gap);
      const cy = start + r * (cell + gap);
      const isCenter = (r === 1 || r === 2) && (col === 1 || col === 2);
      const cg = g.createLinearGradient(cx, cy, cx + cell, cy + cell);
      if (isCenter) {
        cg.addColorStop(0, '#fff6cc');
        cg.addColorStop(0.5, '#ffbe47');
        cg.addColorStop(1, '#d97218');
      } else {
        cg.addColorStop(0, '#85f2ff');
        cg.addColorStop(0.55, '#2b8fb8');
        cg.addColorStop(1, '#123d57');
      }
      roundRectPath(g, cx, cy, cell, cell, 2);
      g.fillStyle = cg;
      g.fill();
    }
  }

  // 视窗玻璃斜向高光
  g.save();
  roundRectPath(g, -28, -28, 56, 56, 5);
  g.clip();
  g.fillStyle = 'rgba(255, 255, 255, 0.28)';
  g.beginPath();
  g.moveTo(-30, -8); g.lineTo(-8, -30);
  g.lineTo(14, -30); g.lineTo(-30, 14);
  g.closePath();
  g.fill();
  g.restore();

  // 底部尊贵 CPU 铭文
  g.fillStyle = '#241705';
  g.font = '800 10.5px "Geist Mono", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('CPU', 0, 36.5);

  g.restore();
}

const PART_DRAWERS = [
  drawResistor,
  drawCapacitor,
  drawInductor,
  drawDiode,
  drawBjt,
  drawMosfet,
  drawOpAmp,
  drawMcu,
  drawFpga,
  drawCpu
];

// ====== 离屏精灵缓存（按 等级 × 尺寸档位 × 变体 预烘焙） ======
const SIZE_TIERS = [96, 160, 256, 360];
const spriteCache = new Map();
const dataUrlCache = new Map();

function pickSizeTier(targetPx) {
  const px = Math.max(64, Number(targetPx) || 128);
  for (const tier of SIZE_TIERS) {
    if (px <= tier) return tier;
  }
  return SIZE_TIERS[SIZE_TIERS.length - 1];
}

function renderBallCanvas(level, size, variant = 'normal') {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(level) || 1)));
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  g.save();
  g.translate(size / 2, size / 2);
  g.scale(size / 200, size / 200);

  drawBezelAndChamber(g, lv, variant);
  PART_DRAWERS[lv - 1](g);
  drawGlassDomeOverlay(g, lv);

  g.restore();
  return c;
}

export function getBallSprite(level, targetPx = 160, variant = 'normal') {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(level) || 1)));
  const tier = pickSizeTier(targetPx);
  const v = variant === 'gold' || variant === 'cold' ? variant : 'normal';
  const key = `${lv}:${tier}:${v}`;
  let cached = spriteCache.get(key);
  if (!cached) {
    cached = renderBallCanvas(lv, tier, v);
    spriteCache.set(key, cached);
  }
  return cached;
}

export function getBallDataUrl(level, variant = 'normal') {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(level) || 1)));
  const v = variant === 'gold' || variant === 'cold' ? variant : 'normal';
  const key = `${lv}:${v}`;
  let url = dataUrlCache.get(key);
  if (!url) {
    url = getBallSprite(lv, 256, v).toDataURL('image/png');
    dataUrlCache.set(key, url);
  }
  return url;
}

export function prewarmBallSprites() {
  for (let lv = 1; lv <= MAX_LEVEL; lv++) {
    getBallSprite(lv, 160, 'normal');
    getBallSprite(lv, 256, 'normal');
  }
}
