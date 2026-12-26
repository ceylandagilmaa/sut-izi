// game.js — Süt İzi çekirdek simülasyon, gizlilik AI, süt dökme/iz takibi ve adil V at arabası

(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const T = window.TILE;

  // ── Web Audio prosedürel ses efektleri (sıfır dış dosya) ────────
  const SFX = (() => {
    let ac = null;
    let muted = false;
    function ctxAudio() {
      if (muted) return null;
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }
    function tone(freq, endFreq, dur, type = 'sine', gainVal = 0.08) {
      const a = ctxAudio();
      if (!a) return;
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, a.currentTime);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), a.currentTime + dur);
      g.gain.setValueAtTime(gainVal, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
      o.connect(g);
      g.connect(a.destination);
      o.start();
      o.stop(a.currentTime + dur);
    }
    return {
      toggleMute() { muted = !muted; return muted; },
      pour() { tone(340, 140, 0.24, 'triangle', 0.1); },
      stoneOpen() { tone(110, 52, 0.55, 'sawtooth', 0.08); },
      key() { tone(523, 784, 0.18, 'triangle', 0.11); setTimeout(() => tone(659, 1046, 0.26, 'triangle', 0.09), 110); },
      alert() { tone(280, 540, 0.22, 'sawtooth', 0.09); },
      cartBell() { tone(660, 660, 0.22, 'sine', 0.09); setTimeout(() => tone(880, 880, 0.3, 'sine', 0.08), 140); },
      win() { tone(440, 880, 0.32, 'triangle', 0.1); setTimeout(() => tone(554, 1108, 0.4, 'triangle', 0.1), 160); },
      lose() { tone(240, 95, 0.55, 'sawtooth', 0.09); }
    };
  })();

  // ── Oyun Durumu ──────────────────────────────────────────────────
  let mode = 'title'; // 'title' | 'chapter' | 'playing' | 'paused' | 'lose' | 'win'
  let time = 0;
  let lastTs = 0;
  let totalPrintsLeft = 0;
  let runElapsed = 0;
  let levelCheckpointTime = window.TOTAL_GAME_TIME;

  const keys = new Set();
  const mouse = { x: 0, y: 0, worldX: 0, worldY: 0 };

  let state = {
    levelIndex: 0,
    level: window.LEVELS[0],
    player: { x: 2, y: 6, angle: 0, milk: 1, wetSteps: 0, distSincePrint: 0, sneaking: false, moving: false },
    milkWalls: [],
    jars: [],
    puddles: [],
    footprints: [],
    guards: [],
    particles: [],
    key: null,
    keyCollected: false,
    keysCollectedTotal: 0,
    exitGate: null,
    vCart: null,
    minaretShadow: null,
    inShadow: false,
    timeLeft: window.TOTAL_GAME_TIME,
    dawnShift: 0,
    shake: 0,
    contextHint: '',
    toastText: '',
    toastTimer: 0,
    camera: { ox: 0, oy: 0, scale: 1 }
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function toast(msg, sec = 2.6) {
    state.toastText = msg;
    state.toastTimer = sec;
  }

  function spawnParticles(x, y, color, count, speed = 70) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random() * 0.65) * speed;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        color,
        size: 2 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9
      });
    }
  }

  function loadLevel(idx, keepTime = true) {
    const lvl = window.LEVELS[idx];
    state.levelIndex = idx;
    state.level = lvl;
    state.player = {
      x: lvl.spawn.x,
      y: lvl.spawn.y,
      angle: 0,
      milk: lvl.startMilk,
      wetSteps: 0,
      distSincePrint: 0,
      sneaking: false,
      moving: false
    };
    state.milkWalls = lvl.milkWalls.map(mw => ({ ...mw, state: 'intact' }));
    state.jars = lvl.milkJars.map(j => ({ ...j, used: false }));
    state.puddles = [];
    state.footprints = [];
    state.particles = [];
    state.key = { ...lvl.key };
    state.keyCollected = false;
    state.keysCollectedTotal = idx; // önceki bölümlerin anahtarları alındı
    state.exitGate = { ...lvl.exitGate, open: false };
    state.guards = lvl.guards.map(g => ({
      ...g,
      x: g.waypoints[0].x,
      y: g.waypoints[0].y,
      wpIndex: 1 % g.waypoints.length,
      angle: 0,
      state: 'patrol',
      target: null,
      searchTimer: 0,
      conePoints: []
    }));
    state.vCart = lvl.vCart ? {
      ...lvl.vCart,
      x: lvl.vCart.startX,
      y: lvl.vCart.startY,
      eta: lvl.vCart.baseEta,
      active: false,
      state: 'waiting', // waiting -> approaching -> arrived
      delaysUsed: 0,
      totalDelayAdded: 0,
      delayedFlash: 0
    } : null;
    state.minaretShadow = null;
    state.inShadow = false;
    state.shake = 0;
    state.dawnShift = 0;
    state.contextHint = '';

    if (!keepTime) {
      state.timeLeft = window.TOTAL_GAME_TIME;
      runElapsed = 0;
      totalPrintsLeft = 0;
    } else if (idx === 2 && state.timeLeft < 75) {
      // Bölüm 3 adalet garantisi: en az 75 sn
      state.timeLeft = 75;
    }
    levelCheckpointTime = state.timeLeft;

    mode = 'chapter';
    window.UI.showChapter(lvl);
  }

  function startNewRun() {
    loadLevel(0, false);
  }

  function restartLevel() {
    state.timeLeft = Math.max(levelCheckpointTime, state.levelIndex === 2 ? 75 : 90);
    loadLevel(state.levelIndex, true);
  }

  function isSolidTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= window.GRID_W || ty >= window.GRID_H) return true;
    // Önce Süt Kalesi duvarlarını kontrol et: açıldıysa map'te '#' olsa bile geçilebilir!
    for (const mw of state.milkWalls) {
      if (mw.x === tx && mw.y === ty) return mw.state !== 'opened';
    }
    // Bölüm 3'te kilitli çıkış kapısından anahtarsız geçilemez
    if (state.level.theme === 'ramparts' && !state.exitGate.open && tx === Math.floor(state.exitGate.x) && ty === Math.floor(state.exitGate.y)) {
      return true;
    }
    return state.level.map[ty][tx] === '#';
  }

  function resolveMove(entity, nx, ny, radius = 0.28) {
    const check = (px, py) => {
      const pts = [
        [px - radius, py - radius], [px + radius, py - radius],
        [px - radius, py + radius], [px + radius, py + radius]
      ];
      return !pts.some(([cx, cy]) => isSolidTile(Math.floor(cx), Math.floor(cy)));
    };
    if (check(nx, entity.y)) entity.x = nx;
    if (check(entity.x, ny)) entity.y = ny;
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(4, Math.ceil(dist * 6));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (isSolidTile(Math.floor(x1 + dx * t), Math.floor(y1 + dy * t))) return false;
    }
    return true;
  }

  function pointInPolygon(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function updateMinaretShadow() {
    const m = state.level.minaret;
    if (!m) {
      state.minaretShadow = null;
      state.inShadow = false;
      return;
    }
    // Ay ışığı gölgesi avluda yumuşakça salınır ama ucu 2. anahtar çevresinde dolaşır
    const sway = Math.sin(time * 0.28) * 1.15;
    const bx = m.baseX * T;
    const by = Math.max(0, m.baseY * T);
    const tx = (m.targetX + sway * 0.45) * T;
    const ty = (m.targetY + Math.cos(time * 0.28) * 0.9) * T;
    const dirAngle = Math.atan2(ty - by, tx - bx);
    const perpX = -Math.sin(dirAngle);
    const perpY = Math.cos(dirAngle);
    const wb = m.widthBase * T * 0.5;
    const wt = m.widthTip * T * 0.5;

    const poly = [
      { x: bx + perpX * wb, y: by + perpY * wb },
      { x: bx - perpX * wb, y: by - perpY * wb },
      { x: tx - perpX * wt, y: ty - perpY * wt },
      { x: tx + perpX * wt, y: ty + perpY * wt }
    ];
    state.minaretShadow = { poly, tip: { x: tx, y: ty } };
    state.inShadow = pointInPolygon(state.player.x * T, state.player.y * T, poly);
  }

  // ── Süt dökme (Süt Kalesi duvarı yumuşatma veya sahte iz) ────────
  function pourMilk() {
    if (mode !== 'playing') return;
    if (state.player.milk <= 0) {
      toast('Sütün bitti! Parlayan süt kabından doldur.');
      return;
    }

    // 1) Yakında açılmamış Süt Kalesi duvarı varsa öncelikle oraya dökülür
    let targetWall = null;
    let bestDist = 2.05;
    for (const mw of state.milkWalls) {
      if (mw.state === 'intact') {
        const d = Math.hypot(state.player.x - (mw.x + 0.5), state.player.y - (mw.y + 0.5));
        if (d < bestDist) {
          bestDist = d;
          targetWall = mw;
        }
      }
    }

    if (targetWall) {
      state.player.milk--;
      targetWall.state = 'softened';
      state.player.wetSteps = 9; // Duvara dökülen süt ayağa sıçrar → iz riski!
      const px = (targetWall.x + 0.5) * T;
      const py = (targetWall.y + 0.5) * T;
      state.puddles.push({
        x: state.player.x * T,
        y: state.player.y * T,
        r: 18,
        angle: Math.random() * Math.PI,
        life: 32,
        isFake: false
      });
      spawnParticles(px, py, '#f4f1e4', 22, 95);
      state.shake = 5;
      SFX.pour();
      toast('Süt harcı yumuşattı! [E] ile taşı it — ayaklarına süt bulaştı.');
      // Küçük gecikmeyle E'ye basmasa bile yumuşama belli olur
      return;
    }

    // 2) Değilse fare yönüne doğru kısa mesafeye SAHTE İZ / yem süt dökülür
    const dx = mouse.worldX - state.player.x;
    const dy = mouse.worldY - state.player.y;
    const dist = Math.hypot(dx, dy);
    const angle = dist > 0.05 ? Math.atan2(dy, dx) : state.player.angle;
    const pourDist = Math.min(2.3, Math.max(0.95, dist));
    let tx = state.player.x + Math.cos(angle) * pourDist;
    let ty = state.player.y + Math.sin(angle) * pourDist;
    if (isSolidTile(Math.floor(tx), Math.floor(ty))) {
      tx = state.player.x + Math.cos(angle) * 0.7;
      ty = state.player.y + Math.sin(angle) * 0.7;
    }

    state.player.milk--;
    state.puddles.push({
      x: tx * T,
      y: ty * T,
      r: 20,
      angle: Math.random() * Math.PI,
      life: 26,
      isFake: true
    });
    // Sahte kısa ayak izi serisi (nöbetçiyi çekmek için)
    for (let i = 1; i <= 3; i++) {
      const fx = tx + Math.cos(angle) * i * 0.35;
      const fy = ty + Math.sin(angle) * i * 0.35;
      if (!isSolidTile(Math.floor(fx), Math.floor(fy))) {
        state.footprints.push({
          x: fx * T,
          y: fy * T,
          angle,
          life: 22
        });
      }
    }
    spawnParticles(tx * T, ty * T, '#f4f1e4', 18, 70);
    SFX.pour();
    toast('Sahte süt izi bırakıldı — nöbetçiler oraya yöneliyor!');
  }

  function interact() {
    if (mode !== 'playing') return;
    const p = state.player;

    // 1) Yumuşamış Süt Kalesi duvarını it
    for (const mw of state.milkWalls) {
      if (mw.state === 'softened') {
        const d = Math.hypot(p.x - (mw.x + 0.5), p.y - (mw.y + 0.5));
        if (d < 2.1) {
          mw.state = 'opened';
          spawnParticles((mw.x + 0.5) * T, (mw.y + 0.5) * T, '#9e9aa8', 24, 110);
          spawnParticles((mw.x + 0.5) * T, (mw.y + 0.5) * T, '#f4f1e4', 14, 90);
          state.shake = 9;
          SFX.stoneOpen();
          toast('Gizli geçit açıldı!');
          return;
        }
      }
    }

    // 2) Süt kabı doldurma
    for (const jar of state.jars) {
      if (!jar.used && Math.hypot(p.x - jar.x, p.y - jar.y) < 1.25) {
        if (p.milk >= 3) {
          toast('Süt kabın zaten dolu (3/3).');
          return;
        }
        p.milk = Math.min(3, p.milk + jar.charges);
        jar.used = true;
        spawnParticles(jar.x * T, jar.y * T, '#f4f1e4', 14, 55);
        SFX.pour();
        toast(`Süt doldu (${p.milk}/3).`);
        return;
      }
    }

    // 3) Anahtar
    if (!state.keyCollected && state.key && Math.hypot(p.x - state.key.x, p.y - state.key.y) < 1.3) {
      collectKey();
      return;
    }

    // 4) V At Arabasına binme (Bölüm 3 kazanma)
    if (state.vCart && state.vCart.state === 'arrived') {
      if (Math.hypot(p.x - state.vCart.x, p.y - state.vCart.y) < 2.1) {
        triggerWin();
      }
    }
  }

  function collectKey() {
    state.keyCollected = true;
    state.keysCollectedTotal = state.levelIndex + 1;
    state.exitGate.open = true;
    spawnParticles(state.key.x * T, state.key.y * T, '#f2a033', 24, 95);
    SFX.key();
    if (state.levelIndex === 2) {
      state.vCart.active = true;
      state.vCart.state = 'approaching';
      SFX.cartBell();
      toast('3. anahtar alındı! Kapı açıldı — at arabalı “V” numara geliyor!');
    } else {
      toast(`${state.key.label} alındı! Çıkış kapısı açıldı.`);
    }
  }

  function triggerLose(reason, sub) {
    if (mode !== 'playing') return;
    mode = 'lose';
    state.shake = 12;
    SFX.lose();
    window.UI.showLose(reason, sub);
  }

  function triggerWin() {
    if (mode !== 'playing') return;
    mode = 'win';
    SFX.win();
    window.UI.showWin(runElapsed, totalPrintsLeft);
  }

  // ── Nöbetçi Yapay Zekâsı (Görüş Konisi + En Yakın Süt İzi) ────────
  function updateGuards(dt) {
    const p = state.player;
    for (const g of state.guards) {
      // Görüş konisi raycast noktaları (duvar arkasını görmez)
      const rays = 16;
      const effRange = state.inShadow ? g.range * 0.48 : g.range;
      const pts = [];
      for (let i = 0; i <= rays; i++) {
        const a = g.angle - g.fov * 0.5 + (g.fov * i) / rays;
        let rx = g.x;
        let ry = g.y;
        const step = 0.16;
        for (let d = step; d <= effRange; d += step) {
          const nx = g.x + Math.cos(a) * d;
          const ny = g.y + Math.sin(a) * d;
          if (isSolidTile(Math.floor(nx), Math.floor(ny))) break;
          rx = nx;
          ry = ny;
        }
        pts.push({ x: rx * T, y: ry * T });
      }
      g.conePoints = pts;

      // Oyuncu görüş kontrolü
      const dxp = p.x - g.x;
      const dyp = p.y - g.y;
      const distP = Math.hypot(dxp, dyp);
      const angToP = Math.atan2(dyp, dxp);
      let angDiff = angToP - g.angle;
      while (angDiff > Math.PI) angDiff -= Math.PI * 2;
      while (angDiff < -Math.PI) angDiff += Math.PI * 2;

      const seesPlayer = distP <= effRange && Math.abs(angDiff) <= g.fov * 0.52 && hasLineOfSight(g.x, g.y, p.x, p.y);
      if (seesPlayer) {
        if (g.state !== 'chase') SFX.alert();
        g.state = 'chase';
        g.target = { x: p.x, y: p.y };
        g.searchTimer = 3.0;
      }

      // En yakın aktif süt izini/birikintisini algıla (sahte veya gerçek aynı!)
      if (g.state !== 'chase') {
        let bestTrail = null;
        let bestTrailDist = 5.4;
        for (const fp of state.footprints) {
          const d = Math.hypot(fp.x / T - g.x, fp.y / T - g.y);
          if (d < bestTrailDist && hasLineOfSight(g.x, g.y, fp.x / T, fp.y / T)) {
            bestTrailDist = d;
            bestTrail = { x: fp.x / T, y: fp.y / T };
          }
        }
        for (const pd of state.puddles) {
          const d = Math.hypot(pd.x / T - g.x, pd.y / T - g.y);
          if (d < bestTrailDist + (pd.isFake ? 1.8 : 0.4) && hasLineOfSight(g.x, g.y, pd.x / T, pd.y / T)) {
            bestTrailDist = d;
            bestTrail = { x: pd.x / T, y: pd.y / T };
          }
        }
        if (bestTrail && (g.state === 'patrol' || g.state === 'search')) {
          g.state = 'investigate';
          g.target = bestTrail;
          g.searchTimer = 2.6;
        }
      }

      // Hareket hedefi
      let dest = g.waypoints[g.wpIndex];
      let spd = g.speed;
      if (g.state === 'chase' && g.target) {
        dest = g.target;
        spd = g.chaseSpeed;
      } else if (g.state === 'investigate' && g.target) {
        dest = g.target;
        spd = g.investigateSpeed;
      } else if (g.state === 'search') {
        g.angle += Math.sin(time * 3.8) * dt * 2.2;
        g.searchTimer -= dt;
        if (g.searchTimer <= 0) g.state = 'patrol';
        continue;
      }

      const ddx = dest.x - g.x;
      const ddy = dest.y - g.y;
      const dd = Math.hypot(ddx, ddy);
      if (dd < 0.25) {
        if (g.state === 'patrol') {
          g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
        } else {
          g.state = 'search';
          g.searchTimer = 2.2;
        }
      } else {
        const vx = (ddx / dd) * spd * dt;
        const vy = (ddy / dd) * spd * dt;
        resolveMove(g, g.x + vx, g.y + vy, 0.26);
        const targetAng = Math.atan2(ddy, ddx);
        let ad = targetAng - g.angle;
        while (ad > Math.PI) ad -= Math.PI * 2;
        while (ad < -Math.PI) ad += Math.PI * 2;
        g.angle += ad * Math.min(1, dt * 8);
      }

      // Yakalama kontrolü
      if (Math.hypot(p.x - g.x, p.y - g.y) < 0.62) {
        triggerLose('YAKALANDIN', `${g.name} süt izini takip edip seni yakaladı.`);
        return;
      }
    }
  }

  // ── Adil Gecikmeli At Arabalı "V" / "5 Numara" Zamanlayıcısı ─────
  function updateVCart(dt) {
    const c = state.vCart;
    if (!c || !c.active || c.state === 'arrived') return;

    c.delayedFlash = Math.max(0, c.delayedFlash - dt);
    c.eta = Math.max(0, c.eta - dt);

    // 1-2 kez kontrollü "gecikiyor..." (yalnızca süre güvenliyse & toplam <= 20 sn)
    if (c.eta <= 2.6 && c.delaysUsed < 2) {
      const extra = c.delaysUsed === 0 ? 4.5 : 3.5;
      const withinCap = (c.totalDelayAdded + extra) <= c.maxTotalDelay;
      const fairTime = state.timeLeft >= (c.eta + extra + c.safetyMargin);
      if (withinCap && fairTime) {
        c.delaysUsed++;
        c.totalDelayAdded += extra;
        c.eta += extra;
        c.delayedFlash = 3.0;
        SFX.cartBell();
        toast('“V” numara gecikiyor… Sahte izle nöbetçileri oyala!', 3.0);
      }
    }

    // Arabayı durak konumuna doğru kaydır
    const progress = 1 - Math.min(1, c.eta / (c.baseEta + c.totalDelayAdded));
    c.y = c.startY + (c.stopY - c.startY) * progress;

    if (c.eta <= 0) {
      c.y = c.stopY;
      c.state = 'arrived';
      SFX.cartBell();
      toast('V numara kapıda! Hemen bin!', 3.5);
    }
  }

  // ── Ana Güncelleme Döngüsü ────────────────────────────────────────
  function update(dt) {
    time += dt;
    if (mode !== 'playing') return;

    runElapsed += dt;
    state.timeLeft -= dt;
    state.dawnShift = 1 - (state.timeLeft / window.TOTAL_GAME_TIME);
    state.shake = Math.max(0, state.shake - dt * 22);
    state.toastTimer = Math.max(0, state.toastTimer - dt);

    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      triggerLose('ŞAFAK SÖKTÜ', 'Gün doğmadan Harput Kalesi’nden çıkamadın.');
      return;
    }

    // Oyuncu hareketi
    let mx = 0, my = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;

    const p = state.player;
    p.sneaking = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const len = Math.hypot(mx, my);
    p.moving = len > 0;

    if (p.moving) {
      mx /= len; my /= len;
      const spd = p.sneaking ? 2.15 : 3.55;
      const oldX = p.x, oldY = p.y;
      resolveMove(p, p.x + mx * spd * dt, p.y + my * spd * dt, 0.27);
      p.angle = Math.atan2(my, mx);

      const moved = Math.hypot(p.x - oldX, p.y - oldY);
      // Süt birikintisine basarsa ayağı ıslanır
      for (const pd of state.puddles) {
        if (Math.hypot(p.x * T - pd.x, p.y * T - pd.y) < pd.r + 8) {
          p.wetSteps = Math.max(p.wetSteps, 7);
        }
      }
      // Islak ayaktan beyaz süt izi bırak
      if (p.wetSteps > 0) {
        p.distSincePrint += moved;
        if (p.distSincePrint >= 0.62) {
          p.distSincePrint = 0;
          p.wetSteps--;
          totalPrintsLeft++;
          state.footprints.push({
            x: p.x * T,
            y: p.y * T,
            angle: p.angle,
            life: p.sneaking ? 14 : 24
          });
        }
      }
    }

    // Otomatik anahtar & süt kabı toplama (temas kolaylığı)
    if (!state.keyCollected && state.key && Math.hypot(p.x - state.key.x, p.y - state.key.y) < 0.8) {
      collectKey();
    }
    for (const jar of state.jars) {
      if (!jar.used && p.milk < 3 && Math.hypot(p.x - jar.x, p.y - jar.y) < 0.85) {
        p.milk = Math.min(3, p.milk + jar.charges);
        jar.used = true;
        spawnParticles(jar.x * T, jar.y * T, '#f4f1e4', 12, 55);
        SFX.pour();
        toast(`Süt doldu (${p.milk}/3).`);
      }
    }

    // Çıkış kapısı geçişi
    if (state.exitGate.open && Math.hypot(p.x - state.exitGate.x, p.y - state.exitGate.y) < 0.9) {
      if (state.levelIndex < 2) {
        loadLevel(state.levelIndex + 1, true);
        return;
      }
    }

    // Bölüm 3'te V arabasına temas = kazanma
    if (state.vCart && state.vCart.state === 'arrived' && Math.hypot(p.x - state.vCart.x, p.y - state.vCart.y) < 1.25) {
      triggerWin();
      return;
    }

    // İz/birikinti ve parçacık ömürleri
    state.footprints = state.footprints.filter(fp => { fp.life -= dt; return fp.life > 0; });
    state.puddles = state.puddles.filter(pd => { pd.life -= dt; return pd.life > 0; });
    state.particles = state.particles.filter(pt => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      return pt.life > 0;
    });

    updateMinaretShadow();
    updateGuards(dt);
    updateVCart(dt);

    // Bağlam ipucu
    let hint = '';
    for (const mw of state.milkWalls) {
      const d = Math.hypot(p.x - (mw.x + 0.5), p.y - (mw.y + 0.5));
      if (d < 2.0 && mw.state === 'intact') hint = `Sol Tık — ${mw.label} üzerine süt dök`;
      else if (d < 2.0 && mw.state === 'softened') hint = 'E — Yumuşayan Süt Kalesi taşını it';
    }
    if (!hint && state.vCart && state.vCart.state === 'arrived' && Math.hypot(p.x - state.vCart.x, p.y - state.vCart.y) < 2.2) {
      hint = 'E — At arabalı “V” numaraya bin ve uyan!';
    } else if (!hint && state.inShadow) {
      hint = 'Eğri Minare gölgesindesin — nöbetçiler seni zor görür.';
    }
    state.contextHint = hint;

    window.UI.updateHUD(state);
  }

  function frame(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (mode === 'title' || mode === 'how' || mode === 'lose' || mode === 'win') {
      window.Art.drawDreamBackdrop(ctx, vw, vh, time, mode);
    } else {
      window.Art.renderWorld(ctx, vw, vh, state, time);
    }
    requestAnimationFrame(frame);
  }

  // ── Girdi Bağlantıları ───────────────────────────────────────────
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);

    if (mode === 'chapter' && (e.code === 'Space' || e.code === 'Enter')) {
      mode = 'playing';
      window.UI.setActiveScreen(null);
      return;
    }
    if (e.code === 'KeyE') interact();
    if (e.code === 'KeyR' && (mode === 'playing' || mode === 'paused' || mode === 'lose')) restartLevel();
    if (e.code === 'KeyP' && (mode === 'playing' || mode === 'paused')) togglePause();
    if (e.code === 'KeyM') {
      const muted = SFX.toggleMute();
      const b = document.getElementById('muteBtn');
      if (b) b.textContent = muted ? 'Ses: Kapalı' : 'Ses: Açık';
    }
  });

  window.addEventListener('keyup', e => keys.delete(e.code));

  canvas.addEventListener('mousemove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    const cam = state.camera;
    mouse.worldX = (mouse.x - cam.ox) / (cam.scale * T);
    mouse.worldY = (mouse.y - cam.oy) / (cam.scale * T);
  });

  canvas.addEventListener('mousedown', e => {
    if (e.button === 0 && mode === 'playing') pourMilk();
  });

  function togglePause() {
    if (mode === 'playing') {
      mode = 'paused';
      window.UI.setActiveScreen('pauseScreen');
    } else if (mode === 'paused') {
      mode = 'playing';
      window.UI.setActiveScreen(null);
    }
  }

  window.UI.bindButtons({
    onStart: startNewRun,
    onAdvanceChapter: () => {
      if (mode === 'chapter') {
        mode = 'playing';
        window.UI.setActiveScreen(null);
      }
    },
    onTogglePause: togglePause,
    onRestartLevel: restartLevel,
    onGoMenu: () => {
      mode = 'title';
      window.UI.setActiveScreen('titleScreen');
    },
    onToggleMute: () => SFX.toggleMute()
  });

  window.UI.setActiveScreen('titleScreen');
  requestAnimationFrame(frame);
})();
