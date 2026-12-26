// levels.js — Harput Kalesi'nden Kaçış: "Süt İzi"
// 3 bölüm, 22×13 modüler ızgara (TILE = 48 birim).
// # = Taş duvar, . = Yürünür zemin, P = Sütun / siper

window.TILE = 48;
window.GRID_W = 22;
window.GRID_H = 13;
window.WORLD_W = window.GRID_W * window.TILE;
window.WORLD_H = window.GRID_H * window.TILE;
window.TOTAL_GAME_TIME = 300; // 5:00 — gün doğumuna kalan süre

window.PALETTE = {
  night: '#141B3C',
  nightDeep: '#090D1F',
  stone: '#6B6A75',
  stoneDark: '#26293B',
  stoneMid: '#3C4057',
  milk: '#F4F1E4',
  torch: '#F2A033',
  guard: '#C8402F',
  moon: '#9CB8FF',
  dawnTop: '#241B40',
  dawnHorizon: '#E08234'
};

window.LEVELS = [
  // ──────────────────────────────────────────────────────────────
  // BÖLÜM 1 — ZİNDAN (36 m derinlik, 100 basamak)
  // "Süt duvarı gösterir."
  // ──────────────────────────────────────────────────────────────
  {
    id: 0,
    shortName: '1. Zindan',
    tag: 'RÜYA BAŞLIYOR · 1122',
    title: '1. Zindan',
    quote: '“Süt duvarı gösterir.”',
    lore: 'Durakta 5 numarayı beklerken gözlerin kapandı. Şimdi Harput Kalesi’nin gerçekte 36 metre derinlikte ve 100 basamaklı zindanındasın. Elindeki sütü çatlak Süt Kalesi duvarına dök, gizli geçidi aç ve 1. anahtarı al.',
    theme: 'dungeon',
    dawnProgress: 0.0,
    map: [
      '######################',
      '######..........#....#',
      '######..##..##..#....#',
      '######..........#....#',
      '#....#..........#.##.#',
      '#....#..........#....#',
      '#....#..........#....#',
      '#....#..........######',
      '#....#..##..##.......#',
      '######..........#....#',
      '######..........#....#',
      '######################',
      '######################'
    ],
    spawn: { x: 2.0, y: 6.4 },
    startMilk: 1, // Kız öğrenci elinde sütle uyanır
    stairsLandmark: { x: 1.5, y: 4.5, label: '36 m · 100 basamak' },
    milkWalls: [
      { id: 'zindan_cell', x: 5, y: 6, label: 'Süt Kalesi Hücre Duvarı', hint: 'Sütü bu çatlak harca dökerek hücreden çık' },
      { id: 'zindan_niche', x: 16, y: 5, label: 'Gizli Harç Nişi', hint: '1. anahtar bu gizli nişin ardında' }
    ],
    milkJars: [
      { id: 'j1', x: 3.6, y: 5.5, charges: 2 },
      { id: 'j2', x: 17.6, y: 8.5, charges: 2 }
    ],
    key: { id: 'Key_1', x: 19.2, y: 2.3, label: '1. Anahtar' },
    exitGate: { x: 20.4, y: 10.0, open: false, requiresKey: true, dir: 'east' },
    guards: [
      {
        id: 'Guard_1',
        name: 'Zindan Nöbetçisi',
        speed: 1.62,
        investigateSpeed: 2.05,
        chaseSpeed: 2.65,
        fov: 1.02, // ~58 deg
        range: 4.2,
        waypoints: [
          { x: 7.4, y: 3.4 },
          { x: 14.4, y: 3.4 },
          { x: 14.4, y: 7.0 },
          { x: 7.4, y: 7.0 }
        ]
      }
    ],
    torches: [
      { x: 1.3, y: 5.1 },
      { x: 5.4, y: 4.2 },
      { x: 10.5, y: 1.4 },
      { x: 15.6, y: 6.4 },
      { x: 19.0, y: 1.4 },
      { x: 19.5, y: 9.2 }
    ],
    props: [
      { type: 'barrel', x: 1.4, y: 8.2 },
      { type: 'chain', x: 3.2, y: 4.2 },
      { type: 'crate', x: 14.5, y: 10.2 },
      { type: 'note', x: 18.8, y: 6.1 }
    ],
    foreshadowNote: 'Duvarda silik kazıma: “V numara gün doğmadan gelir...”'
  },

  // ──────────────────────────────────────────────────────────────
  // BÖLÜM 2 — KALE İÇİ (Eğri Minare ay gölgesi & süt izi)
  // "Eğri Minare’nin gölgesi hem saklar hem yolu gösterir."
  // ──────────────────────────────────────────────────────────────
  {
    id: 1,
    shortName: '2. Kale İçi',
    tag: '2. BÖLÜM · AY IŞIĞI',
    title: '2. Kale İçi',
    quote: '“Gölgede saklan, ucuna yürü.”',
    lore: 'Avluda ay ışığı Eğri Minare’nin (1157) uzun gölgesini kaydırır; rüya iki çağı tek gecede buluşturur. Gölgenin içinde nöbetçilerden gizlen, ucunun gösterdiği yerde 2. anahtarı bul. İbadet yeri çevresinde dövüş yoktur.',
    theme: 'courtyard',
    dawnProgress: 0.22,
    map: [
      '######################',
      '#....#...............#',
      '#....#..##.......##..#',
      '#....................#',
      '#..##............#...#',
      '#......##....##..#...#',
      '#................#...#',
      '#..##..##....##..#...#',
      '#................#...#',
      '#..##............#...#',
      '#...........##.......#',
      '######################',
      '######################'
    ],
    spawn: { x: 2.0, y: 2.2 },
    startMilk: 2,
    minaret: {
      baseX: 6.2,
      baseY: -0.6,
      leanRad: 0.14,
      targetX: 19.0,
      targetY: 2.5,
      widthBase: 1.5,
      widthTip: 2.5
    },
    milkWalls: [
      { id: 'kale_oda', x: 17, y: 8, label: 'Nöbetçi Odası Harç Duvarı', hint: 'Süt dökerek 2. anahtar odasını aç' }
    ],
    milkJars: [
      { id: 'j3', x: 2.4, y: 6.5, charges: 2 },
      { id: 'j4', x: 12.2, y: 3.3, charges: 2 }
    ],
    key: { id: 'Key_2', x: 19.2, y: 2.6, label: '2. Anahtar' },
    exitGate: { x: 20.5, y: 10.2, open: false, requiresKey: true, dir: 'east' },
    guards: [
      {
        id: 'Guard_2a',
        name: 'Avlu Nöbetçisi',
        speed: 1.85,
        investigateSpeed: 2.25,
        chaseSpeed: 2.85,
        fov: 1.08,
        range: 4.5,
        waypoints: [
          { x: 6.0, y: 3.5 },
          { x: 15.8, y: 3.5 },
          { x: 15.8, y: 8.6 },
          { x: 6.0, y: 8.6 }
        ]
      },
      {
        id: 'Guard_2b',
        name: 'Oda Bekçisi',
        speed: 1.55,
        investigateSpeed: 2.1,
        chaseSpeed: 2.75,
        fov: 1.05,
        range: 4.0,
        waypoints: [
          { x: 19.2, y: 4.2 },
          { x: 19.2, y: 9.2 },
          { x: 19.2, y: 4.2 }
        ]
      }
    ],
    torches: [
      { x: 1.4, y: 1.3 },
      { x: 5.4, y: 1.4 },
      { x: 10.5, y: 5.5 },
      { x: 16.5, y: 1.4 },
      { x: 19.5, y: 10.2 }
    ],
    props: [
      { type: 'well', x: 10.5, y: 6.5 },
      { type: 'barrel', x: 4.4, y: 10.2 },
      { type: 'crate', x: 15.6, y: 10.2 }
    ]
  },

  // ──────────────────────────────────────────────────────────────
  // BÖLÜM 3 — SURLAR & AT ARABALI "V" NUMARA
  // "Şafak söküyor. Sahte iz bırak ve V numaraya yetiş!"
  // ──────────────────────────────────────────────────────────────
  {
    id: 2,
    shortName: '3. Surlar',
    tag: '3. BÖLÜM · ŞAFAK',
    title: '3. Surlar',
    quote: '“Sahte iz bırak, at arabalı ‘V’ numaraya yetiş.”',
    lore: 'Gökyüzü şafağa dönerken gölgeler kısalıyor. 3. anahtarı sur burcundan al, kalan sütünle nöbetçiyi yanlış yöne çek ve kapının önünde seni bekleyen at arabalı “V” numaraya bin!',
    theme: 'ramparts',
    dawnProgress: 0.72,
    map: [
      '#################.....',
      '#...............#.....',
      '#..##..##..###..#.....',
      '#...............#.....',
      '#..##......#....#.....',
      '#..........#....#.....',
      '#......##..#..........',
      '#..##......#....#.....',
      '#...............#.....',
      '#..##..##..###..#.....',
      '#...............#.....',
      '#################.....',
      '######################'
    ],
    spawn: { x: 1.8, y: 6.2 },
    startMilk: 2,
    milkWalls: [
      { id: 'sur_gizli', x: 11, y: 6, label: 'Burç Gizli Geçidi', hint: 'Süt Kalesi geçidini yumuşatıp 3. anahtara ulaş' }
    ],
    milkJars: [
      { id: 'j5', x: 4.5, y: 1.5, charges: 2 },
      { id: 'j6', x: 7.4, y: 10.2, charges: 2 }
    ],
    key: { id: 'Key_3', x: 14.3, y: 2.2, label: '3. Anahtar' },
    exitGate: { x: 16.5, y: 6.5, open: false, requiresKey: true, dir: 'east' },
    vCart: {
      stopX: 19.3,
      stopY: 6.5,
      startX: 19.3,
      startY: 12.6,
      baseEta: 10,
      maxTotalDelay: 20, // Katı adalet sınırı
      safetyMargin: 12   // Kalan süre bundan azsa gecikme tetiklenmez
    },
    guards: [
      {
        id: 'Guard_3a',
        name: 'Sur Devriyesi',
        speed: 1.9,
        investigateSpeed: 2.35,
        chaseSpeed: 2.95,
        fov: 1.1,
        range: 4.6,
        waypoints: [
          { x: 4.8, y: 3.4 },
          { x: 10.0, y: 3.4 },
          { x: 10.0, y: 8.6 },
          { x: 4.8, y: 8.6 }
        ]
      },
      {
        id: 'Guard_3b',
        name: 'Kapı Nöbetçisi',
        speed: 1.75,
        investigateSpeed: 2.3,
        chaseSpeed: 2.9,
        fov: 1.12,
        range: 4.4,
        waypoints: [
          { x: 14.5, y: 3.6 },
          { x: 14.5, y: 9.2 },
          { x: 14.5, y: 3.6 }
        ]
      }
    ],
    torches: [
      { x: 1.5, y: 1.4 },
      { x: 8.0, y: 1.4 },
      { x: 15.6, y: 1.4 },
      { x: 1.5, y: 10.6 },
      { x: 15.6, y: 10.6 },
      { x: 16.9, y: 5.1 },
      { x: 16.9, y: 7.9 }
    ],
    props: [
      { type: 'merlon', x: 17.0, y: 1.4 },
      { type: 'merlon', x: 17.0, y: 3.2 },
      { type: 'merlon', x: 17.0, y: 9.8 },
      { type: 'stopSign', x: 18.6, y: 4.8 }
    ]
  }
];
