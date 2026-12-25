// 元件合成 2.0 · 电子元件定义、电路符号与工程参数百科（纯数据与查询模块）

export const MAX_LEVEL = 10;

export const PART_SVGS = [
  "<path d=\"M6 50h22M72 50h22\" stroke=\"#b9bec4\" stroke-width=\"3\" stroke-linecap=\"round\"/><rect x=\"26\" y=\"40\" width=\"48\" height=\"20\" rx=\"9\" fill=\"#d9c49a\"/><rect x=\"26\" y=\"40\" width=\"48\" height=\"7\" rx=\"4\" fill=\"#e8d8b4\" opacity=\".7\"/><rect x=\"34\" y=\"40\" width=\"5\" height=\"20\" fill=\"#8a5a2b\"/><rect x=\"43\" y=\"40\" width=\"5\" height=\"20\" fill=\"#222\"/><rect x=\"52\" y=\"40\" width=\"5\" height=\"20\" fill=\"#c0392b\"/><rect x=\"63\" y=\"40\" width=\"4\" height=\"20\" fill=\"#c9a227\"/>",
  "<path d=\"M42 70v24M58 70v24\" stroke=\"#b9bec4\" stroke-width=\"3\" stroke-linecap=\"round\"/><rect x=\"28\" y=\"14\" width=\"44\" height=\"58\" rx=\"6\" fill=\"#2f4a7a\"/><rect x=\"28\" y=\"14\" width=\"44\" height=\"8\" rx=\"4\" fill=\"#9aa3ad\"/><rect x=\"60\" y=\"22\" width=\"9\" height=\"48\" fill=\"#cfd6df\" opacity=\".85\"/><text x=\"64.5\" y=\"50\" font-size=\"9\" fill=\"#2f4a7a\" text-anchor=\"middle\" font-weight=\"700\">−</text><rect x=\"32\" y=\"24\" width=\"5\" height=\"44\" fill=\"#fff\" opacity=\".12\"/>",
  "<circle cx=\"50\" cy=\"50\" r=\"34\" fill=\"#3a3d42\"/><circle cx=\"50\" cy=\"50\" r=\"13\" fill=\"#1b1d20\"/><line x1=\"50\" y1=\"50\" x2=\"85.0\" y2=\"50.0\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"82.37181709500595\" y2=\"63.30659452931065\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"74.8819738304297\" y2=\"74.61477967201435\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"63.65530895078806\" y2=\"82.22627092076475\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"50.37786409703936\" y2=\"84.99796020804882\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"37.04367090270495\" y2=\"82.51359002513541\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"25.655283573798428\" y2=\"75.14626775741942\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"17.923031532793075\" y2=\"64.00243171573469\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"15.008158930047507\" y2=\"50.75568415041336\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"17.34842681383438\" y2=\"37.3954465184811\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"24.592369352995103\" y2=\"25.928184428560908\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"35.652077636319305\" y2=\"18.07607286304219\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"48.866583878409635\" y2=\"15.018356701045057\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"62.25130868478619\" y2=\"17.21424950515724\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"73.796108916925\" y2=\"24.333967965152024\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><line x1=\"50\" y1=\"50\" x2=\"81.76716476844447\" y2=\"35.30825937560494\" stroke=\"#b8733e\" stroke-width=\"3.2\"/><circle cx=\"50\" cy=\"50\" r=\"14\" fill=\"#1b1d20\"/>",
  "<path d=\"M6 50h22M72 50h22\" stroke=\"#b9bec4\" stroke-width=\"3\" stroke-linecap=\"round\"/><rect x=\"26\" y=\"40\" width=\"48\" height=\"20\" rx=\"5\" fill=\"#1f2124\"/><rect x=\"60\" y=\"40\" width=\"6\" height=\"20\" fill=\"#c9ced3\"/><rect x=\"28\" y=\"42\" width=\"44\" height=\"4\" rx=\"2\" fill=\"#fff\" opacity=\".1\"/>",
  "<path d=\"M36 66v28M50 66v28M64 66v28\" stroke=\"#b9bec4\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M28 66V40a22 22 0 0 1 44 0v26z\" fill=\"#222427\"/><rect x=\"28\" y=\"60\" width=\"44\" height=\"6\" fill=\"#2b2e32\"/><text x=\"50\" y=\"50\" font-size=\"8\" fill=\"#8a8f95\" text-anchor=\"middle\">BJT</text>",
  "<rect x=\"24\" y=\"6\" width=\"52\" height=\"30\" rx=\"2\" fill=\"#aab1b8\"/><circle cx=\"50\" cy=\"19\" r=\"7\" fill=\"#22252a\"/><rect x=\"24\" y=\"34\" width=\"52\" height=\"38\" rx=\"2\" fill=\"#1f2124\"/><text x=\"50\" y=\"56\" font-size=\"7.5\" fill=\"#8a8f95\" text-anchor=\"middle\">MOS</text><rect x=\"34\" y=\"72\" width=\"5\" height=\"22\" fill=\"#c7ccd1\"/><rect x=\"48\" y=\"72\" width=\"5\" height=\"22\" fill=\"#c7ccd1\"/><rect x=\"62\" y=\"72\" width=\"5\" height=\"22\" fill=\"#c7ccd1\"/>",
  "<rect x=\"20\" y=\"28\" width=\"60\" height=\"44\" rx=\"3\" fill=\"#1f2124\"/><rect x=\"26\" y=\"18\" width=\"4\" height=\"10\" fill=\"#c7ccd1\"/><rect x=\"41\" y=\"18\" width=\"4\" height=\"10\" fill=\"#c7ccd1\"/><rect x=\"56\" y=\"18\" width=\"4\" height=\"10\" fill=\"#c7ccd1\"/><rect x=\"71\" y=\"18\" width=\"4\" height=\"10\" fill=\"#c7ccd1\"/><rect x=\"26\" y=\"72\" width=\"4\" height=\"10\" fill=\"#c7ccd1\"/><rect x=\"41\" y=\"72\" width=\"4\" height=\"10\" fill=\"#c7ccd1\"/><rect x=\"56\" y=\"72\" width=\"4\" height=\"10\" fill=\"#c7ccd1\"/><rect x=\"71\" y=\"72\" width=\"4\" height=\"10\" fill=\"#c7ccd1\"/><circle cx=\"28\" cy=\"36\" r=\"2.5\" fill=\"#33363a\"/><path d=\"M20 46a4 4 0 0 1 0 8\" fill=\"#33363a\"/><text x=\"52\" y=\"54\" font-size=\"9\" fill=\"#8a8f95\" text-anchor=\"middle\">OP AMP</text>",
  "<rect x=\"24\" y=\"24\" width=\"52\" height=\"52\" rx=\"2\" fill=\"#26292d\"/><rect x=\"29\" y=\"17\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"36\" y=\"17\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"43\" y=\"17\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"50\" y=\"17\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"57\" y=\"17\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"64\" y=\"17\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"71\" y=\"17\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"29\" y=\"77\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"36\" y=\"77\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"43\" y=\"77\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"50\" y=\"77\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"57\" y=\"77\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"64\" y=\"77\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"71\" y=\"77\" width=\"3\" height=\"6\" fill=\"#c7ccd1\"/><rect x=\"17\" y=\"29\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"77\" y=\"29\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"17\" y=\"36\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"77\" y=\"36\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"17\" y=\"43\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"77\" y=\"43\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"17\" y=\"50\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"77\" y=\"50\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"17\" y=\"57\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"77\" y=\"57\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"17\" y=\"64\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"77\" y=\"64\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"17\" y=\"71\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><rect x=\"77\" y=\"71\" width=\"6\" height=\"3\" fill=\"#c7ccd1\"/><circle cx=\"31\" cy=\"31\" r=\"2\" fill=\"#3a3e43\"/><text x=\"50\" y=\"49\" font-size=\"7\" fill=\"#9aa0a6\" text-anchor=\"middle\">MCU</text><text x=\"50\" y=\"59\" font-size=\"5.5\" fill=\"#6b7076\" text-anchor=\"middle\"></text>",
  "<rect x=\"12\" y=\"12\" width=\"76\" height=\"76\" rx=\"3\" fill=\"#2f5a3c\"/><rect x=\"24\" y=\"24\" width=\"52\" height=\"52\" rx=\"2\" fill=\"#2a2c30\"/><text x=\"50\" y=\"49\" font-size=\"8\" fill=\"#9aa0a6\" text-anchor=\"middle\">FPGA</text><text x=\"50\" y=\"59\" font-size=\"6\" fill=\"#6b7076\" text-anchor=\"middle\"></text><circle cx=\"17.0\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"17.0\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"23.6\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"23.6\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"30.2\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"30.2\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"36.8\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"36.8\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"43.4\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"43.4\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"50.0\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"50.0\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"56.599999999999994\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"56.599999999999994\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"63.199999999999996\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"63.199999999999996\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"69.8\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"69.8\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"76.4\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"76.4\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"83.0\" cy=\"17\" r=\"1.4\" fill=\"#c9a24a\"/><circle cx=\"83.0\" cy=\"83\" r=\"1.4\" fill=\"#c9a24a\"/>",
  "<rect x=\"8\" y=\"8\" width=\"84\" height=\"84\" rx=\"3\" fill=\"#2f5a3c\"/><rect x=\"13\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"13\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"20\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"20\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"27\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"27\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"34\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"34\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"41\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"41\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"48\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"48\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"55\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"55\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"62\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"62\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"69\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"69\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"76\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"76\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"83\" y=\"11\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"83\" y=\"86\" width=\"3\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"18\" y=\"18\" width=\"64\" height=\"64\" rx=\"5\" fill=\"#b9bfc5\"/><rect x=\"18\" y=\"18\" width=\"64\" height=\"22\" rx=\"5\" fill=\"#d2d7dc\" opacity=\".6\"/><text x=\"50\" y=\"50\" font-size=\"8\" fill=\"#5c6268\" text-anchor=\"middle\" font-weight=\"700\">CPU</text><text x=\"50\" y=\"60\" font-size=\"5.5\" fill=\"#7a8086\" text-anchor=\"middle\"></text>"
];

export const COMPONENTS = [
  {
    level: 1,
    id: 'resistor',
    name: '电阻',
    enName: 'Resistor',
    diameter: 44,
    accentColor: '#d9b57c',
    glowColor: '#f5cfa0',
    package: '0603 SMD / 轴向碳膜色环',
    typicalParams: '10 kΩ ±1% · 0.25 W · TCR 100 ppm',
    formula: 'U = I · R',
    role: '限流分压',
    fact: '阻碍电流，单位欧姆 Ω',
    detail: '最基础的被动元件，通过精确阻值实现分压、偏置与限流保护。四环/五环色码或贴片丝印标示阻值与误差。',
    schematicSvg: '<path d="M4 20h10l3-7 5 14 5-14 5 14 5-14 3 7h10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
  },
  {
    level: 2,
    id: 'capacitor',
    name: '电容',
    enName: 'Capacitor',
    diameter: 54,
    accentColor: '#6b9bd2',
    glowColor: '#98c4f5',
    package: '直插电解 / 0805 MLCC',
    typicalParams: '100 μF · 25 V · ESR < 150 mΩ',
    formula: 'i = C · (du / dt)',
    role: '滤波储能',
    fact: '通交流、隔直流',
    detail: '以电场形式储存电荷，广泛用于电源退耦、RC 滤波与信号耦合。电解电容需严格区分正负极性。',
    schematicSvg: '<path d="M4 20h18M34 20h18M22 8v24M34 8v24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'
  },
  {
    level: 3,
    id: 'inductor',
    name: '电感',
    enName: 'Inductor',
    diameter: 64,
    accentColor: '#d98c54',
    glowColor: '#f7b279',
    package: '铁氧体磁环 / 屏蔽功率电感',
    typicalParams: '100 μH · Isat 2.5 A · DCR 80 mΩ',
    formula: 'u = L · (di / dt)',
    role: '扼流谐振',
    fact: '通直流、阻交流',
    detail: '以磁场储存能量并抑制电流突变，是开关电源 Buck/Boost 拓扑、LC 谐振与 EMI 共模滤波的核心器件。',
    schematicSvg: '<path d="M4 24h8a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0h10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
  },
  {
    level: 4,
    id: 'diode',
    name: '二极管',
    enName: 'Diode',
    diameter: 74,
    accentColor: '#c9ccd1',
    glowColor: '#e8edf5',
    package: 'DO-41 / SOD-123 / SMA',
    typicalParams: 'Vf ≈ 0.7 V · Vrrm 100 V · 1N4148',
    formula: 'I = Is · (e^(V/nVt) − 1)',
    role: '整流检波',
    fact: '单向导电，正向导通',
    detail: '利用 PN 结单向导电特性实现整流、续流、反接保护与电平钳位。银色色环端为阴极（K）。',
    schematicSvg: '<path d="M4 20h15M37 20h15M19 10v20l18-10-18-10ZM37 10v20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
  },
  {
    level: 5,
    id: 'bjt',
    name: '三极管',
    enName: 'BJT Transistor',
    diameter: 86,
    accentColor: '#9eb4c4',
    glowColor: '#cde2f2',
    package: 'TO-92 / SOT-23',
    typicalParams: 'β ≈ 100–300 · Vceo 45 V · NPN',
    formula: 'Ic = β · Ib',
    role: '电流放大',
    fact: '小电流控制大电流',
    detail: '双极结型晶体管（BJT）是电流控制器件，基极微小电流即可线性放大集电极电流，也可工作在饱和/截止开关态。',
    schematicSvg: '<path d="M6 20h16M22 9v22M22 15l15-9M22 25l15 9M31 32l6 2-2-6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
  },
  {
    level: 6,
    id: 'mosfet',
    name: 'MOSFET',
    enName: 'Power MOSFET',
    diameter: 98,
    accentColor: '#d4a359',
    glowColor: '#f6cb85',
    package: 'TO-220 / DPAK / DFN5×6',
    typicalParams: 'Rds(on) 8 mΩ · Vgs(th) 2 V · 60 V',
    formula: 'Id = k · (Vgs − Vth)²',
    role: '功率开关',
    fact: '电压控制的开关',
    detail: '场效应管输入阻抗极高、开关损耗低，凭借毫欧级导通内阻成为高频 DC-DC 与电机驱动的绝对主力。',
    schematicSvg: '<path d="M6 26h12V12M23 10v6M23 18v5M23 25v6M23 13h15V6M23 28h15v6M23 20h15v8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
  },
  {
    level: 7,
    id: 'opamp',
    name: '运放',
    enName: 'Op-Amp IC',
    diameter: 112,
    accentColor: '#78b896',
    glowColor: '#a6e6c3',
    package: 'DIP-8 / SOIC-8 / SOT-23-5',
    typicalParams: 'GBW 10 MHz · Vos < 1 mV · 轨到轨',
    formula: 'Vout = (1 + Rf / R1) · Vin',
    role: '信号调理',
    fact: '虚短虚断，放大信号',
    detail: '深度负反馈下遵循“虚短、虚断”黄金法则，可精密构建同相/反相放大、差分减法、积分与有源滤波电路。',
    schematicSvg: '<path d="M6 14h10M6 26h10M16 7v26l24-13-24-13ZM40 20h12M19 14h5M21.5 11.5v5M19 26h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
  },
  {
    level: 8,
    id: 'mcu',
    name: '单片机',
    enName: 'Microcontroller (MCU)',
    diameter: 126,
    accentColor: '#5fa8c9',
    glowColor: '#8cd4f5',
    package: 'LQFP-48 / QFN-32',
    typicalParams: 'ARM Cortex-M4 · 168 MHz · 512 KB Flash',
    formula: 'Fetch → Decode → Execute',
    role: '嵌入式控制',
    fact: '一颗芯片就是小电脑',
    detail: '将 CPU 核心、Flash、SRAM 与 ADC/PWM/UART/SPI 外设集成于单芯片，是智能硬件与工业控制的实时大脑。',
    schematicSvg: '<rect x="15" y="9" width="26" height="22" rx="3" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M8 14h7M8 20h7M8 26h7M41 14h7M41 20h7M41 26h7M23 20h10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
  },
  {
    level: 9,
    id: 'fpga',
    name: 'FPGA',
    enName: 'Field-Programmable Gate Array',
    diameter: 142,
    accentColor: '#c483d4',
    glowColor: '#e4aef2',
    package: 'BGA-256 / TQFP-144',
    typicalParams: '50K LUT · DSP Slice · 硬件并行',
    formula: 'LUT + FF + 可编程布线矩阵',
    role: '硬件加速',
    fact: '可编程的硬件电路',
    detail: '使用 Verilog/VHDL 直接配置片上逻辑门与互连矩阵，实现纳秒级确定性延迟与海量并行数据流水线。',
    schematicSvg: '<rect x="13" y="7" width="30" height="26" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M23 7v26M33 7v26M13 16h30M13 24h30" fill="none" stroke="currentColor" stroke-width="1.8"/>'
  },
  {
    level: 10,
    id: 'cpu',
    name: 'CPU',
    enName: 'Central Processing Unit',
    diameter: 160,
    accentColor: '#f0b86e',
    glowColor: '#ffe0a8',
    package: 'LGA-1700 / BGA 先进制程封装',
    typicalParams: '多核超标量 · > 5 GHz · 数十亿晶体管',
    formula: 'Performance ∝ IPC × Clock × Cores',
    role: '核心算力',
    fact: '计算机的大脑',
    detail: '现代电子工程的巅峰结晶：集乱序执行、多级缓存、分支预测与 SIMD 向量单元于方寸硅片之上。',
    schematicSvg: '<rect x="14" y="8" width="28" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="21" y="14" width="14" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 3v5M28 3v5M36 3v5M20 32v5M28 32v5M36 32v5M8 14h6M8 20h6M8 26h6M42 14h6M42 20h6M42 26h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
  }
];

export function getComponent(level) {
  const idx = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(level) || 1))) - 1;
  return COMPONENTS[idx];
}

export function getNextLevel(level) {
  const lv = Math.floor(Number(level) || 1);
  if (lv < 1 || lv >= MAX_LEVEL) return MAX_LEVEL;
  return lv + 1;
}

export function isValidLevel(level) {
  return Number.isInteger(level) && level >= 1 && level <= MAX_LEVEL;
}

export function getSpawnPool() {
  return [1, 2, 3];
}

export function pickRandomSpawnLevel(rand = Math.random) {
  const r = rand();
  return r < 0.5 ? 1 : r < 0.82 ? 2 : 3;
}
