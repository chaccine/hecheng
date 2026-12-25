// 元件合成 3.0 · 统一精细线条图标（细描边，currentColor 跟随皮肤，沉金/青蓝点缀）

const svg = (body) =>
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';

export const ICONS = {
  trophy: svg('<path d="M8 4.2h8v5.1a4 4 0 0 1-8 0V4.2Z"/><path d="M8 6.1H5.6A2.4 2.4 0 0 0 8 9.4"/><path d="M16 6.1h2.4A2.4 2.4 0 0 1 16 9.4"/><path d="M12 13.3v2.6"/><path d="M9.2 19.6h5.6"/><path d="M10.1 15.9h3.8v2.1a1 1 0 0 1-1 1h-1.8a1 1 0 0 1-1-1v-2.1Z"/><circle cx="12" cy="7.3" r="1.05" fill="#58c4dc" stroke="none"/>'),
  dex: svg('<path d="M4.6 6.1c2.3-.9 4.8-.7 7.4.8 2.6-1.5 5.1-1.7 7.4-.8v11.6c-2.3-.8-4.8-.6-7.4.9-2.6-1.5-5.1-1.7-7.4-.9V6.1Z"/><path d="M12 6.9v11.4"/><path d="M7 9.4h2.8M7 12.2h2.8"/><circle cx="16.4" cy="10.6" r="1" fill="#e5b878" stroke="none"/><path d="M15.2 13.4h2.6"/>'),
  soundOn: svg('<path d="M4.2 9.3h3L11 5.8v12.4L7.2 14.7H4.2V9.3Z"/><path d="M14.1 9.2a3.5 3.5 0 0 1 0 5.6"/><path d="M16.5 6.9a6.4 6.4 0 0 1 0 10.2"/>'),
  soundOff: svg('<path d="M4.2 9.3h3L11 5.8v12.4L7.2 14.7H4.2V9.3Z"/><path d="m15.2 9.4 4.6 5.2m0-5.2-4.6 5.2"/>'),
  settings: svg('<path d="M4 7.2h16M4 12h16M4 16.8h16"/><circle cx="9" cy="7.2" r="1.85" fill="#14161a"/><circle cx="15.2" cy="12" r="1.85" fill="#14161a"/><circle cx="8.2" cy="16.8" r="1.85" fill="#14161a"/><circle cx="9" cy="7.2" r="0.7" fill="#e5b878" stroke="none"/><circle cx="15.2" cy="12" r="0.7" fill="#58c4dc" stroke="none"/>'),
  restart: svg('<path d="M19.1 12a7.1 7.1 0 1 1-2.2-5.15"/><path d="M19.3 4.7v4.3h-4.3"/><circle cx="12" cy="12" r="1.15" fill="#e5b878" stroke="none"/>'),
  close: svg('<path d="M7.2 7.2 16.8 16.8M16.8 7.2 7.2 16.8"/>'),
  swap: svg('<path d="M4.4 8.2h11.2"/><path d="m12.8 5.4 3.2 2.8-3.2 2.8"/><path d="M19.6 15.8H8.4"/><path d="m11.2 13  -3.2 2.8 3.2 2.8"/><circle cx="4.4" cy="8.2" r="1.15" fill="#e5b878" stroke="none"/><circle cx="19.6" cy="15.8" r="1.15" fill="#58c4dc" stroke="none"/>'),
  desolder: svg('<path d="M9.1 3.8h5.8v3.1H9.1V3.8Z"/><path d="M7.6 6.9h8.8v8.1a2 2 0 0 1-2 2H9.6a2 2 0 0 1-2-2V6.9Z"/><path d="M12 17v3.2"/><path d="M10.4 20.2h3.2"/><path d="M9.6 10.2h4.8"/><circle cx="12" cy="13.2" r="1" fill="#e5b878" stroke="none"/>'),
  degauss: svg('<path d="M7.1 4.6v7.1a4.9 4.9 0 0 0 9.8 0V4.6"/><path d="M7.1 4.6h3.1v4.1H7.1z"/><path d="M13.8 4.6h3.1v4.1h-3.1z"/><path d="M4.4 18.8c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0"/><circle cx="8.65" cy="6.6" r="0.65" fill="#e5b878" stroke="none"/><circle cx="15.35" cy="6.6" r="0.65" fill="#58c4dc" stroke="none"/>'),
  boost: svg('<path d="M13.1 3.6 7.2 12.8h4.2l-.9 7.6 6.4-9.8h-4.3l.5-7Z"/><path d="M4.6 8.2h1.8M4.2 12h1.6M4.6 15.8h1.8" stroke="#58c4dc"/>'),
  energy: svg('<path d="M13.1 3.6 7.2 12.8h4.2l-.9 7.6 6.4-9.8h-4.3l.5-7Z"/>'),
  spark: svg('<path d="M12 4.4 13.35 10.3 19.4 12 13.35 13.7 12 19.6 10.65 13.7 4.6 12 10.65 10.3Z"/><circle cx="12" cy="12" r="1" fill="#e5b878" stroke="none"/>'),
  export: svg('<rect x="5.2" y="4.4" width="13.6" height="15.2" rx="2"/><path d="M8.4 8.2h7.2M8.4 11.2h4.6"/><path d="M12 12.6v4.4"/><path d="m9.9 15.2 2.1 2.1 2.1-2.1"/>'),
  home: svg('<path d="M4.6 11.1 12 4.8l7.4 6.3"/><path d="M6.6 10.2v8.4h10.8v-8.4"/><path d="M10.2 18.6v-4.2h3.6v4.2"/>'),
  lock: svg('<rect x="6.2" y="10.6" width="11.6" height="8.4" rx="1.8"/><path d="M8.6 10.6V8.3a3.4 3.4 0 0 1 6.8 0v2.3"/><circle cx="12" cy="14.6" r="1" fill="#e5b878" stroke="none"/>'),
  solder: svg('<path d="m14.8 4.6 4.6 4.6-2.1 2.1-4.6-4.6 2.1-2.1Z"/><path d="m12.2 7.2-6.4 6.4-1.2 4.2 4.2-1.2 6.4-6.4"/><path d="M5.4 16.8 7.2 18.6"/>'),
  chip: svg('<rect x="7" y="7" width="10" height="10" rx="1.6"/><rect x="9.4" y="9.4" width="5.2" height="5.2" rx="0.8"/><path d="M9.2 7V4.8M12 7V4.8M14.8 7V4.8M9.2 19.2V17M12 19.2V17M14.8 19.2V17M7 9.2H4.8M7 12H4.8M7 14.8H4.8M19.2 9.2H17M19.2 12H17M19.2 14.8H17"/>'),
  gold: svg('<circle cx="12" cy="12" r="6.4"/><circle cx="12" cy="12" r="3.1"/><path d="M12 3.6v1.8M12 18.6v1.8M3.6 12h1.8M18.6 12h1.8"/><circle cx="12" cy="12" r="1" fill="#e5b878" stroke="none"/>'),
  reflow: svg('<path d="M8 15.6c0-2.2 1.5-2.6 1.5-4.6S8 8.2 8 6.2"/><path d="M12 17.2c0-2.4 1.6-2.8 1.6-5s-1.6-2.8-1.6-5"/><path d="M16 15.6c0-2.2 1.5-2.6 1.5-4.6S16 8.2 16 6.2"/><path d="M5.2 19.2h13.6"/>'),
  target: svg('<circle cx="12" cy="12" r="7.2"/><circle cx="12" cy="12" r="3.6"/><circle cx="12" cy="12" r="1" fill="#58c4dc" stroke="none"/><path d="M12 3.4v2.2M12 18.4v2.2M3.4 12h2.2M18.4 12h2.2"/>'),
  calendar: svg('<rect x="4.4" y="5.6" width="15.2" height="14" rx="2"/><path d="M4.4 9.6h15.2"/><path d="M8.2 3.8v3.2M15.8 3.8v3.2"/><circle cx="9" cy="13.2" r="0.85" fill="#e5b878" stroke="none"/><circle cx="12" cy="13.2" r="0.85" fill="currentColor" stroke="none"/><circle cx="15" cy="13.2" r="0.85" fill="#58c4dc" stroke="none"/><path d="M8.4 16.4h7.2"/>'),
  gauge: svg('<path d="M5.2 16.4a7.4 7.4 0 1 1 13.6 0"/><path d="M12 16.2 15.4 10"/><circle cx="12" cy="16.2" r="1.15" fill="#e5b878" stroke="none"/><path d="M6.4 16.4h1.5M16.1 16.4h1.5"/>'),
  tools: svg('<path d="M4.6 9.2h14.8v9.2H4.6V9.2Z"/><path d="M8.2 9.2V7.4A1.8 1.8 0 0 1 10 5.6h4a1.8 1.8 0 0 1 1.8 1.8v1.8"/><path d="M4.6 13.2h14.8"/><path d="M12 12.2v2"/>'),
  classic: svg('<circle cx="12" cy="12" r="7.2"/><path d="M12 8.2v7.6M8.2 12h7.6"/><circle cx="12" cy="12" r="1.1" fill="#e5b878" stroke="none"/>'),
  challenge: svg('<path d="M6.2 4.6h11.6v14.8H6.2V4.6Z"/><path d="M9 8.2h6M9 11.4h6M9 14.6h3.6"/><circle cx="15.4" cy="15.2" r="1" fill="#58c4dc" stroke="none"/>'),
  daily: svg('<rect x="4.4" y="5.6" width="15.2" height="14" rx="2"/><path d="M4.4 9.6h15.2"/><path d="M8.2 3.8v3.2M15.8 3.8v3.2"/><path d="M8.2 13.4h2.4v2.4H8.2z" fill="#e5b878" stroke="none"/>'),
  tilt: svg('<rect x="8" y="3.8" width="8" height="16.4" rx="2"/><path d="M4.6 9.2c-1 1.8-1 3.8 0 5.6M19.4 9.2c1 1.8 1 3.8 0 5.6"/><circle cx="12" cy="16.6" r="0.9" fill="#58c4dc" stroke="none"/>')
};

export const ACHIEVEMENT_ICONS = {
  first_solder: 'solder',
  arc_5: 'boost',
  overclock_first: 'gauge',
  light_cpu: 'chip',
  enig_gold: 'gold',
  cold_reflow: 'reflow',
  desolder_master: 'desolder',
  tool_tactician: 'tools',
  challenge_first: 'target',
  challenge_3star: 'trophy',
  daily_runner: 'calendar',
  dex_half: 'dex'
};

export function iconSvg(name) {
  return ICONS[name] || '';
}

export function mountIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => {
    const name = el.getAttribute('data-icon');
    if (ICONS[name]) el.innerHTML = ICONS[name];
  });
}
