// art.js — Süt İzi görsel motoru (2.5D taş derinliği, dinamik ışık/gölge,
// Eğri Minare gölgesi, kız öğrenci, nöbetçiler, at arabalı "V" numara ve durak sahneleri)

window.Art = (() => {
  const T = window.TILE;
  let stoneFloorCanvas = null;
  let rampartFloorCanvas = null;
  let courtyardFloorCanvas = null;
  let roadCanvas = null;
  let lightCanvas = document.createElement('canvas');
  let lightCtx = lightCanvas.getContext('2d');

  // Prosedürel taş doku üreticileri (harici görsel gerektirmez, hızlı)
  function makeTileTexture(base, alt, mortar, speckle) {
    const c = document.createElement('canvas');
    c.width = T;
    c.height = T;
    const g = c.getContext('2d');
    g.fillStyle = mortar;
    g.fillRect(0, 0, T, T);

    const blocks = [
      [1, 1, 22, 22], [25, 1, 22, 22],
      [1, 25, 12, 22], [15, 25, 20, 22], [37, 25, 10, 22]
    ];
    blocks.forEach((b, i) => {
      g.fillStyle = i % 2 === 0 ? base : alt;
      g.fillRect(b[0], b[1], b[2], b[3]);
      // üst hafif kenar ışığı
      g.fillStyle = 'rgba(255,255,255,0.05)';
      g.fillRect(b[0], b[1], b[2], 2);
      // alt gölge
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(b[0], b[1] + b[3] - 2, b[2], 2);
    });

    // ince taş dokusu noktaları
    for (let i = 0; i < speckle; i++) {
      const px = (i * 37) % T;
      const py = (i * 61) % T;
      g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.14)';
      g.fillRect(px, py, 2, 2);
    }
    return c;
  }

  function ensureTextures() {
    if (stoneFloorCanvas) return;
    stoneFloorCanvas = makeTileTexture('#2d3145', '#272b3d', '#181b28', 42);
    courtyardFloorCanvas = makeTileTexture('#33384f', '#2b3044', '#1a1e2e', 38);
    rampartFloorCanvas = makeTileTexture('#3b3c4e', '#313244', '#1d1e2b', 46);
    roadCanvas = makeTileTexture('#443f45', '#3a353b', '#231f24', 52);
  }

  // Arka plan: Gece durağı + tepede Harput Kalesi + Eğri Minare (Başlangıç & Kazanma/Kaybetme)
  function drawDreamBackdrop(ctx, w, h, time, mode) {
    const isWin = mode === 'win';
    const isLose = mode === 'lose';

    // Gökyüzü gradyanı
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (isWin) {
      sky.addColorStop(0, '#18244a');
      sky.addColorStop(0.45, '#59425e');
      sky.addColorStop(0.75, '#d18040');
      sky.addColorStop(1, '#1a1622');
    } else if (isLose) {
      sky.addColorStop(0, '#090b18');
      sky.addColorStop(0.55, '#191426');
      sky.addColorStop(1, '#080912');
    } else {
      sky.addColorStop(0, '#090f24');
      sky.addColorStop(0.45, '#141e42');
      sky.addColorStop(0.78, '#20264a');
      sky.addColorStop(1, '#0d1020');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Yıldızlar
    const starAlpha = isWin ? 0.35 : 0.78;
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 197.3) % w);
      const sy = ((i * 91.7) % (h * 0.56));
      const twinkle = 0.45 + 0.55 * Math.sin(time * (1.2 + (i % 4) * 0.35) + i);
      ctx.fillStyle = `rgba(244, 241, 228, ${starAlpha * twinkle * ((i % 3 === 0) ? 0.9 : 0.48)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 5 === 0) ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ay & Halo
    const moonX = w * 0.76;
    const moonY = h * (isWin ? 0.28 : 0.21);
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 220);
    moonHalo.addColorStop(0, isWin ? 'rgba(242,160,51,0.42)' : 'rgba(182,206,255,0.34)');
    moonHalo.addColorStop(0.45, isWin ? 'rgba(242,160,51,0.12)' : 'rgba(120,152,235,0.1)');
    moonHalo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 220, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isWin ? '#ffdb99' : '#f4f1e4';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
    ctx.fill();
    if (!isWin) {
      ctx.fillStyle = '#121b3b';
      ctx.beginPath();
      ctx.arc(moonX + 12, moonY - 7, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Uzak Harput tepesi & kale silueti + Eğri Minare
    const ridgeY = h * 0.62;
    ctx.fillStyle = isWin ? '#1f1b2e' : '#0b1024';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, ridgeY + 26);
    ctx.quadraticCurveTo(w * 0.24, ridgeY - 34, w * 0.52, ridgeY - 12);
    ctx.quadraticCurveTo(w * 0.72, ridgeY - 92, w * 0.9, ridgeY - 26);
    ctx.lineTo(w, ridgeY + 12);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Kale burçları (sağ tepe)
    const cx = w * 0.67;
    const cy = ridgeY - 76;
    ctx.fillStyle = isWin ? '#181426' : '#080c1c';
    ctx.fillRect(cx - 56, cy + 16, 150, 56);
    // Mazgallar
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(cx - 56 + i * 20, cy + 6, 11, 14);
    }
    // Burç kulesi
    ctx.fillRect(cx + 38, cy - 16, 48, 86);
    ctx.fillRect(cx + 38, cy - 26, 11, 14);
    ctx.fillRect(cx + 56, cy - 26, 11, 14);
    ctx.fillRect(cx + 75, cy - 26, 11, 14);
    // Kale kapı ve meşale ışığı
    const gatePulse = 0.72 + 0.28 * Math.sin(time * 4.5);
    ctx.fillStyle = `rgba(242, 160, 51, ${0.75 * gatePulse})`;
    ctx.beginPath();
    ctx.arc(cx + 12, cy + 56, 8, Math.PI, 0);
    ctx.fillRect(cx + 4, cy + 56, 16, 14);
    ctx.fill();

    // Eğri Minare silueti (kale solunda — belirgin eğik)
    ctx.save();
    ctx.translate(cx - 98, cy + 66);
    ctx.rotate(0.14);
    ctx.fillStyle = isWin ? '#181426' : '#080c1c';
    ctx.fillRect(-10, -108, 20, 108);
    ctx.fillRect(-15, -72, 30, 8); // şerefe
    ctx.beginPath();
    ctx.moveTo(-11, -108);
    ctx.lineTo(0, -138);
    ctx.lineTo(11, -108);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Ön plan asfalt & kaldırım (5 Numara Durağı)
    const groundY = h * 0.77;
    ctx.fillStyle = '#121521';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#1d2236';
    ctx.fillRect(0, groundY - 8, w, 10);

    // Sokak lambası (sol taraf) + sıcak ışık konisi
    const lampX = w * 0.24;
    const lampTopY = groundY - 196;
    const lampCone = ctx.createRadialGradient(lampX, lampTopY + 12, 8, lampX, groundY - 10, 260);
    lampCone.addColorStop(0, 'rgba(242, 198, 120, 0.36)');
    lampCone.addColorStop(0.5, 'rgba(242, 160, 51, 0.10)');
    lampCone.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lampCone;
    ctx.beginPath();
    ctx.moveTo(lampX - 18, lampTopY);
    ctx.lineTo(lampX + 18, lampTopY);
    ctx.lineTo(lampX + 210, groundY + 40);
    ctx.lineTo(lampX - 180, groundY + 40);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#2c334b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(lampX, groundY);
    ctx.lineTo(lampX, lampTopY);
    ctx.lineTo(lampX + 26, lampTopY);
    ctx.stroke();
    ctx.fillStyle = '#ffe5ad';
    ctx.beginPath();
    ctx.arc(lampX + 26, lampTopY + 4, 7, 0, Math.PI * 2);
    ctx.fill();

    // Durak Tabelası: "5 NUMARA"
    const signX = lampX + 94;
    ctx.strokeStyle = '#3c435c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(signX, groundY);
    ctx.lineTo(signX, groundY - 122);
    ctx.stroke();
    ctx.fillStyle = '#18223d';
    ctx.strokeStyle = '#f4f1e4';
    ctx.lineWidth = 2.5;
    ctx.fillRect(signX - 24, groundY - 156, 48, 38);
    ctx.strokeRect(signX - 24, groundY - 156, 48, 38);
    ctx.fillStyle = '#f2a033';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('5', signX, groundY - 137);

    // Bank + uyuyakalan kız öğrenci + yanında süt şişesi
    const bx = lampX - 58;
    const by = groundY - 38;
    ctx.fillStyle = '#3a2c24';
    ctx.fillRect(bx, by, 104, 11);
    ctx.fillRect(bx + 8, by + 11, 8, 27);
    ctx.fillRect(bx + 88, by + 11, 8, 27);

    // Kız öğrenci (oturur, uyuyor)
    const breathe = Math.sin(time * 2.0) * 1.4;
    // Gövde/ceket
    ctx.fillStyle = '#3a558c';
    ctx.beginPath();
    ctx.roundRect(bx + 34, by - 36 + breathe, 30, 38, 10);
    ctx.fill();
    // Fular (sıcak vurgu)
    ctx.fillStyle = '#d45a3b';
    ctx.fillRect(bx + 36, by - 34 + breathe, 26, 8);
    // Bacaklar
    ctx.fillStyle = '#1a2033';
    ctx.fillRect(bx + 42, by + 2, 9, 32);
    ctx.fillRect(bx + 54, by + 2, 9, 32);
    // Baş (hafif yana eğik uyku)
    ctx.save();
    ctx.translate(bx + 49, by - 46 + breathe);
    ctx.rotate(isWin ? -0.05 : 0.24);
    ctx.fillStyle = '#f0ccb0';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    // Saç / at kuyruğu
    ctx.fillStyle = '#1a1518';
    ctx.beginPath();
    ctx.arc(0, -3, 12.5, Math.PI, Math.PI * 2.08);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-12, 4, 5, 11, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Bank yanında parlak süt şişesi
    ctx.fillStyle = '#f4f1e4';
    ctx.shadowColor = 'rgba(244,241,228,0.65)';
    ctx.shadowBlur = 12;
    ctx.fillRect(bx + 76, by - 20, 11, 20);
    ctx.fillRect(bx + 78, by - 25, 7, 6);
    ctx.shadowBlur = 0;

    // Kazanma ekranında gerçek "5 numara" otobüsü yaklaşmış; başlangıçta silik hayal "V" at arabası geçer
    if (isWin) {
      const busX = w * 0.54 + Math.sin(time * 0.9) * 3;
      const busY = groundY - 94;
      // Far ışığı
      const beam = ctx.createLinearGradient(busX, busY + 70, busX - 240, busY + 92);
      beam.addColorStop(0, 'rgba(255, 224, 148, 0.45)');
      beam.addColorStop(1, 'rgba(255, 224, 148, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(busX, busY + 62);
      ctx.lineTo(busX - 240, busY + 28);
      ctx.lineTo(busX - 240, busY + 115);
      ctx.lineTo(busX, busY + 88);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1f2c4e';
      ctx.strokeStyle = 'rgba(244,241,228,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(busX, busY, 270, 96, 12);
      ctx.fill();
      ctx.stroke();
      // Pencereler
      ctx.fillStyle = 'rgba(242, 195, 110, 0.55)';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(busX + 18 + i * 58, busY + 18, 46, 30);
      }
      // LED "5"
      ctx.fillStyle = '#0c1020';
      ctx.fillRect(busX + 6, busY + 8, 28, 18);
      ctx.fillStyle = '#f2a033';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('5', busX + 20, busY + 18);
      // Tekerler
      ctx.fillStyle = '#0a0c14';
      ctx.beginPath();
      ctx.arc(busX + 54, groundY - 2, 18, 0, Math.PI * 2);
      ctx.arc(busX + 210, groundY - 2, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (!isLose) {
      // Rüya önizlemesi: uzaktan kayan hayalî "V" at arabası silueti
      const drift = ((time * 28) % (w + 320)) - 160;
      const vx = w - drift;
      ctx.save();
      ctx.globalAlpha = 0.22;
      drawSideVCartSilhouette(ctx, vx, groundY - 46, time);
      ctx.restore();
    }

    // Yüzen gece tozu / sis
    for (let i = 0; i < 24; i++) {
      const dx = ((i * 89 + time * (10 + (i % 5) * 3)) % w);
      const dy = ((i * 53 + Math.sin(time + i) * 18) % (h * 0.76));
      ctx.fillStyle = 'rgba(244,241,228,0.12)';
      ctx.beginPath();
      ctx.arc(dx, dy, 1.5 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSideVCartSilhouette(ctx, x, y, time) {
    const bob = Math.sin(time * 5) * 1.5;
    ctx.fillStyle = '#f4f1e4';
    // Atlar
    ctx.fillRect(x - 66, y + 6 + bob, 32, 18);
    ctx.fillRect(x - 74, y - 6 + bob, 14, 14);
    ctx.fillRect(x - 62, y + 24, 4, 18);
    ctx.fillRect(x - 42, y + 24, 4, 18);
    // Kasa
    ctx.fillRect(x - 16, y - 14 + bob, 74, 38);
    ctx.beginPath();
    ctx.arc(x + 21, y - 14 + bob, 37, Math.PI, 0);
    ctx.fill();
    // Tekerler
    ctx.strokeStyle = '#f4f1e4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y + 32, 13, 0, Math.PI * 2);
    ctx.arc(x + 44, y + 32, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f2a033';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('V', x + 21, y + 10 + bob);
  }

  // ──────────────────────────────────────────────────────────────
  // Oyun içi 2.5D Sahne Çizimi
  // ──────────────────────────────────────────────────────────────
  function renderWorld(ctx, viewW, viewH, state, time) {
    ensureTextures();
    const level = state.level;

    // Arka plan: Şafak geçişine göre lacivert -> turuncu
    const dawn = Math.min(1, level.dawnProgress + state.dawnShift * 0.25);
    const bgGrad = ctx.createLinearGradient(0, 0, viewW, viewH);
    if (dawn < 0.35) {
      bgGrad.addColorStop(0, '#070b1a');
      bgGrad.addColorStop(1, '#121a3a');
    } else {
      bgGrad.addColorStop(0, '#101630');
      bgGrad.addColorStop(0.6, '#2b2442');
      bgGrad.addColorStop(1, `rgba(218, 128, 52, ${0.4 + dawn * 0.35})`);
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Ekranı dolduran orantılı kamera transformu
    const padX = 28;
    const padY = 66;
    const scale = Math.min((viewW - padX * 2) / window.WORLD_W, (viewH - padY * 2) / window.WORLD_H);
    const ox = (viewW - window.WORLD_W * scale) * 0.5;
    const oy = (viewH - window.WORLD_H * scale) * 0.5 + 12;

    state.camera = { ox, oy, scale };

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Ekran sarsıntısı (duvar açılması / yakalanma)
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    // 1. Zemin dokuları
    const floorTex = level.theme === 'courtyard' ? courtyardFloorCanvas
      : level.theme === 'ramparts' ? rampartFloorCanvas : stoneFloorCanvas;

    for (let y = 0; y < window.GRID_H; y++) {
      for (let x = 0; x < window.GRID_W; x++) {
        const ch = level.map[y][x];
        const px = x * T;
        const py = y * T;
        if (ch === '.' || ch === ' ') {
          const isRoad = level.theme === 'ramparts' && x >= 17;
          ctx.drawImage(isRoad ? roadCanvas : floorTex, px, py);
          // Kuru yol çizgisi
          if (isRoad && x === 19 && y >= 1 && y <= 11) {
            ctx.fillStyle = 'rgba(244,241,228,0.06)';
            ctx.fillRect(px + T * 0.44, py + 8, 5, T - 16);
          }
        }
      }
    }

    // 2. Zindan 36m / 100 basamak merdiven işareti (Bölüm 1)
    if (level.stairsLandmark) {
      drawStairsLandmark(ctx, level.stairsLandmark);
    }

    // 3. Eğri Minare Ay Gölgesi (Bölüm 2) — zemin üstü gizlenme ve anahtar pusulası
    if (state.minaretShadow) {
      drawMinaretShadow(ctx, state.minaretShadow, state.keyCollected, time);
    }

    // 4. Duvar alt gölgeleri (grounded ambient occlusion)
    for (let y = 0; y < window.GRID_H; y++) {
      for (let x = 0; x < window.GRID_W; x++) {
        if (level.map[y][x] === '#' && y + 1 < window.GRID_H && level.map[y + 1][x] === '.') {
          const g = ctx.createLinearGradient(0, (y + 1) * T, 0, (y + 1) * T + 18);
          g.addColorStop(0, 'rgba(0,0,0,0.48)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(x * T, (y + 1) * T, T, 18);
        }
      }
    }

    // 5. Süt Birikintileri ve Beyaz Ayak İzleri
    drawMilkPuddlesAndPrints(ctx, state, time);

    // 6. Dekoratif objeler (fıçı, kuyu, sandık, V durağı tabelası)
    if (level.props) {
      level.props.forEach(p => drawProp(ctx, p, time));
    }

    // 7. Süt kapları (yenileme)
    state.jars.forEach(jar => {
      if (!jar.used) drawMilkJar(ctx, jar.x * T, jar.y * T, time);
    });

    // 8. Anahtar
    if (!state.keyCollected && state.key) {
      drawKey(ctx, state.key.x * T, state.key.y * T, time);
    }

    // 9. Çıkış Kapısı
    drawExitGate(ctx, state.exitGate, time, level.theme);

    // 10. Nöbetçi Görüş Konileri (zemin üstünde, duvarlara göre raycast kesilmiş)
    state.guards.forEach(g => drawGuardCone(ctx, g, state, time));

    // 11. 2.5D Taş Duvarlar & Süt Kalesi Duvarları
    for (let y = 0; y < window.GRID_H; y++) {
      for (let x = 0; x < window.GRID_W; x++) {
        if (level.map[y][x] === '#') {
          drawStoneWall(ctx, x * T, y * T, y + 1 < window.GRID_H && level.map[y + 1][x] !== '#', level.theme);
        }
      }
    }
    state.milkWalls.forEach(mw => drawMilkWall(ctx, mw, time));

    // 12. Eğri Minare silueti (Bölüm 2 üst kenarında, içine girilmez)
    if (level.minaret) {
      drawTopMinaretSilhouette(ctx, level.minaret, time);
    }

    // 13. At Arabalı "V" / "5 numara" (Bölüm 3)
    if (state.vCart) {
      drawTopVCart(ctx, state.vCart, time);
    }

    // 14. Karakter: Kız Öğrenci & Nöbetçiler
    drawGirlHero(ctx, state.player, time, state.inShadow);
    state.guards.forEach(g => drawGuard(ctx, g, time));

    // 15. Duvar meşaleleri (alevler)
    level.torches.forEach((tr, i) => drawTorchFlame(ctx, tr.x * T, tr.y * T, time + i * 1.3));

    // 16. Parçacıklar (süt sıçraması, taş tozu, kıvılcım)
    state.particles.forEach(pt => {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // 17. Dinamik karanlık & ışık haritası (meşale + süt + anahtar + kızın küçük feneri + ay)
    drawLightingOverlay(ctx, state, time, dawn);

    // 18. Işık üstü parlak iz & etkileşim vurguları (her zaman net okunur!)
    drawEmissiveHighlights(ctx, state, time);

    ctx.restore();

    // Sinematik yumuşak vignette (köşeler koyu)
    const vig = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewH * 0.34, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4, 6, 14, 0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function drawStairsLandmark(ctx, s) {
    const px = s.x * T;
    const py = s.y * T;
    ctx.save();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = `rgba(18, 22, 38, ${0.95 - i * 0.1})`;
      ctx.fillRect(px - 18, py - 18 + i * 6, 36, 5);
      ctx.fillStyle = 'rgba(156,184,255,0.18)';
      ctx.fillRect(px - 18, py - 18 + i * 6, 36, 1);
    }
    ctx.fillStyle = 'rgba(156,184,255,0.72)';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.label, px + 26, py - 24);
    ctx.restore();
  }

  function drawMinaretShadow(ctx, sh, keyCollected, time) {
    const poly = sh.poly;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.closePath();

    const grad = ctx.createLinearGradient(poly[0].x, poly[0].y, sh.tip.x, sh.tip.y);
    grad.addColorStop(0, 'rgba(6, 10, 26, 0.72)');
    grad.addColorStop(0.8, 'rgba(10, 18, 44, 0.52)');
    grad.addColorStop(1, 'rgba(10, 18, 44, 0.18)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(156, 184, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Gölgenin ucu 2. anahtarı hafifçe işaret eder
    if (!keyCollected) {
      const p = 0.5 + 0.5 * Math.sin(time * 3.5);
      ctx.strokeStyle = `rgba(242, 160, 51, ${0.28 + p * 0.35})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sh.tip.x, sh.tip.y, 18 + p * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTopMinaretSilhouette(ctx, m, time) {
    const bx = m.baseX * T;
    const by = 8;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(m.leanRad);
    ctx.fillStyle = '#0d1122';
    ctx.strokeStyle = 'rgba(156,184,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-24, -20, 48, 56, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#18213d';
    ctx.beginPath();
    ctx.arc(0, 6, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(242, 160, 51, 0.65)';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Eğri Minare', 0, 44);
    ctx.restore();
  }

  function drawStoneWall(ctx, x, y, showFront, theme) {
    const topColor = theme === 'ramparts' ? '#49495c' : theme === 'courtyard' ? '#3d4158' : '#35384c';
    const frontColor = theme === 'ramparts' ? '#2c2b3a' : '#202232';

    // Üst yüzey
    ctx.fillStyle = topColor;
    ctx.fillRect(x, y, T, showFront ? T - 14 : T);

    // Taş blok çizgileri
    ctx.strokeStyle = 'rgba(12, 14, 24, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 1, y + 1, T - 2, (showFront ? T - 14 : T) - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(x + 2, y + 2, T - 4, 3);

    // Ön güney yüz (2.5D derinlik)
    if (showFront) {
      ctx.fillStyle = frontColor;
      ctx.fillRect(x, y + T - 14, T, 14);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(x, y + T - 4, T, 4);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(x, y + T - 14);
      ctx.lineTo(x + T, y + T - 14);
      ctx.stroke();
    }
  }

  function drawMilkWall(ctx, mw, time) {
    const x = mw.x * T;
    const y = mw.y * T;
    if (mw.state === 'opened') {
      // Açılmış taş kapı eşiği + parlak süt harcı kalıntısı
      ctx.fillStyle = 'rgba(244, 241, 228, 0.28)';
      ctx.fillRect(x + 4, y + 4, T - 8, T - 8);
      ctx.strokeStyle = 'rgba(244,241,228,0.45)';
      ctx.strokeRect(x + 6, y + 6, T - 12, T - 12);
      return;
    }

    const pulse = 0.55 + 0.45 * Math.sin(time * 4.2);
    // Kırık taş gövde
    ctx.fillStyle = mw.state === 'softened' ? '#6d6b66' : '#4a4957';
    ctx.fillRect(x, y, T, T);

    // Parlayan beyaz süt harcı çatlakları
    ctx.save();
    ctx.strokeStyle = `rgba(244, 241, 228, ${mw.state === 'softened' ? 0.98 : 0.65 + pulse * 0.3})`;
    ctx.lineWidth = mw.state === 'softened' ? 4 : 2.6;
    ctx.shadowColor = '#f4f1e4';
    ctx.shadowBlur = mw.state === 'softened' ? 18 : 9;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 4);
    ctx.lineTo(x + 19, y + 18);
    ctx.lineTo(x + 13, y + 32);
    ctx.lineTo(x + 26, y + 44);
    ctx.moveTo(x + 36, y + 6);
    ctx.lineTo(x + 28, y + 22);
    ctx.lineTo(x + 40, y + 36);
    ctx.stroke();
    ctx.restore();
  }

  function drawMilkPuddlesAndPrints(ctx, state, time) {
    // Dökülen süt birikintileri (gerçek ve sahte iz)
    state.puddles.forEach(p => {
      const alpha = Math.min(1, p.life / 8);
      ctx.save();
      ctx.fillStyle = `rgba(244, 241, 228, ${0.72 * alpha})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.78, p.angle, 0, Math.PI * 2);
      ctx.fill();
      if (p.isFake) {
        const ring = (time * 22) % 18;
        ctx.strokeStyle = `rgba(244, 241, 228, ${0.35 * alpha * (1 - ring / 18)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + ring * 0.6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Beyaz ayak izleri
    state.footprints.forEach(fp => {
      const alpha = Math.min(1, fp.life / 6);
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(fp.angle);
      ctx.fillStyle = `rgba(244, 241, 228, ${0.86 * alpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.2, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawProp(ctx, p, time) {
    const x = p.x * T;
    const y = p.y * T;
    if (p.type === 'barrel') {
      ctx.fillStyle = '#4a3224';
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b1d14';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (p.type === 'crate') {
      ctx.fillStyle = '#523b28';
      ctx.fillRect(x - 13, y - 13, 26, 26);
      ctx.strokeStyle = '#2b1d14';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 13, y - 13, 26, 26);
      ctx.beginPath();
      ctx.moveTo(x - 12, y - 12);
      ctx.lineTo(x + 12, y + 12);
      ctx.stroke();
    } else if (p.type === 'well') {
      ctx.fillStyle = '#484c60';
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#121c38';
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'stopSign') {
      ctx.fillStyle = '#1c2440';
      ctx.strokeStyle = '#f2a033';
      ctx.lineWidth = 2;
      ctx.fillRect(x - 14, y - 18, 28, 24);
      ctx.strokeRect(x - 14, y - 18, 28, 24);
      ctx.fillStyle = '#f2a033';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('V', x, y - 6);
    } else if (p.type === 'merlon') {
      ctx.fillStyle = '#4d4c60';
      ctx.fillRect(x - 10, y - 10, 20, 20);
    }
  }

  function drawMilkJar(ctx, x, y, time) {
    const bob = Math.sin(time * 3.2) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = 'rgba(244,241,228,0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d9cbb3';
    ctx.beginPath();
    ctx.ellipse(0, 3, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4f1e4';
    ctx.beginPath();
    ctx.ellipse(0, -3, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawKey(ctx, x, y, time) {
    const bob = Math.sin(time * 4.0) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = 'rgba(242,160,51,0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f2a033';
    ctx.fillStyle = '#ffe29c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-5, 0, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(13, 0);
    ctx.lineTo(13, 5);
    ctx.moveTo(9, 0);
    ctx.lineTo(9, 4);
    ctx.stroke();
    ctx.restore();
  }

  function drawExitGate(ctx, gate, time, theme) {
    const x = gate.x * T;
    const y = gate.y * T;
    ctx.save();
    if (gate.open) {
      const glow = 0.65 + 0.35 * Math.sin(time * 5);
      ctx.fillStyle = `rgba(142, 229, 161, ${0.28 * glow})`;
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9ef0b2';
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 16, y - 22, 32, 44);
    } else {
      ctx.fillStyle = '#2d1c16';
      ctx.fillRect(x - 14, y - 22, 28, 44);
      ctx.strokeStyle = '#8b6944';
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 14, y - 22, 28, 44);
      // Demir çubuklar
      ctx.strokeStyle = '#5c4c40';
      ctx.lineWidth = 2;
      for (let i = -6; i <= 6; i += 6) {
        ctx.beginPath();
        ctx.moveTo(x + i, y - 21);
        ctx.lineTo(x + i, y + 21);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawTopVCart(ctx, cart, time) {
    const x = cart.x * T;
    const y = cart.y * T;
    const moving = cart.state === 'approaching';
    const bob = moving ? Math.sin(time * 9) * 2 : 0;

    ctx.save();
    ctx.translate(x, y + bob);

    // Sıcak fener ışığı alanı
    const fener = ctx.createRadialGradient(0, -34, 6, 0, -20, 88);
    fener.addColorStop(0, 'rgba(242, 185, 92, 0.42)');
    fener.addColorStop(1, 'rgba(242, 160, 51, 0)');
    ctx.fillStyle = fener;
    ctx.beginPath();
    ctx.arc(0, -20, 88, 0, Math.PI * 2);
    ctx.fill();

    // İki at silueti (yukarı/kuzeye bakan)
    ctx.fillStyle = '#4e3c30';
    ctx.strokeStyle = '#1f1610';
    ctx.lineWidth = 1.5;
    [-14, 14].forEach(hx => {
      ctx.beginPath();
      ctx.ellipse(hx, -46, 7.5, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, -60, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Koşumlar
    ctx.strokeStyle = '#9e7c56';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -32);
    ctx.lineTo(-10, -20);
    ctx.moveTo(14, -32);
    ctx.lineTo(10, -20);
    ctx.stroke();

    // Tekerler
    ctx.fillStyle = '#241810';
    ctx.fillRect(-28, -14, 7, 22);
    ctx.fillRect(21, -14, 7, 22);
    ctx.fillRect(-28, 16, 7, 22);
    ctx.fillRect(21, 16, 7, 22);

    // Kasa (kemerli ahşap/bez tavan)
    ctx.fillStyle = '#5c4130';
    ctx.strokeStyle = '#f2a033';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-22, -24, 44, 68, 9);
    ctx.fill();
    ctx.stroke();

    // Üstte parlak "V" / "5" tabelası
    ctx.fillStyle = '#14192b';
    ctx.beginPath();
    ctx.roundRect(-14, -6, 28, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#f2a033';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('V', 0, 9);

    ctx.fillStyle = 'rgba(244,241,228,0.85)';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('5 NUMARA', 0, 56);

    ctx.restore();
  }

  function drawGuardCone(ctx, g, state, time) {
    if (!g.conePoints || g.conePoints.length < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(g.x * T, g.y * T);
    g.conePoints.forEach(pt => ctx.lineTo(pt.x, pt.y));
    ctx.closePath();

    let colorCore = 'rgba(242, 160, 51, 0.24)';
    let stroke = 'rgba(242, 160, 51, 0.32)';
    if (g.state === 'investigate') {
      colorCore = 'rgba(244, 241, 228, 0.26)';
      stroke = 'rgba(244, 241, 228, 0.45)';
    } else if (g.state === 'alert' || g.state === 'chase') {
      const p = 0.25 + 0.14 * Math.sin(time * 12);
      colorCore = `rgba(200, 64, 47, ${p})`;
      stroke = 'rgba(255, 110, 90, 0.65)';
    }
    const grad = ctx.createRadialGradient(g.x * T, g.y * T, 10, g.x * T, g.y * T, g.range * T);
    grad.addColorStop(0, colorCore);
    grad.addColorStop(1, 'rgba(200,64,47,0.02)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawGirlHero(ctx, p, time, inShadow) {
    const x = p.x * T;
    const y = p.y * T;
    const bob = p.moving ? Math.sin(time * (p.sneaking ? 7 : 12)) * 1.8 : 0;

    ctx.save();
    ctx.translate(x, y + bob);
    if (inShadow) ctx.globalAlpha = 0.72;

    // Zemin gölgesi
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(p.angle);

    // Sırt çantası
    ctx.fillStyle = '#2a3759';
    ctx.beginPath();
    ctx.roundRect(-14, -8, 10, 16, 4);
    ctx.fill();

    // Omuz/palto (öğrenci laciverti)
    ctx.fillStyle = '#40609e';
    ctx.strokeStyle = inShadow ? '#9cb8ff' : '#dce6ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fular (kırmızı-turuncu sıcak vurgu — karanlıkta net okunur)
    ctx.fillStyle = '#d45a3b';
    ctx.fillRect(-2, -9, 7, 18);

    // Elinde parlayan süt kabı
    if (p.milk > 0) {
      ctx.fillStyle = '#f4f1e4';
      ctx.shadowColor = '#f4f1e4';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(12, 8, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Baş ve at kuyruğu
    ctx.fillStyle = '#f0ccb0';
    ctx.beginPath();
    ctx.arc(2, 0, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#191418';
    ctx.beginPath();
    ctx.arc(0, 0, 7.6, Math.PI * 0.55, Math.PI * 1.45);
    ctx.fill();
    // Hareketle sallanan at kuyruğu
    ctx.beginPath();
    ctx.ellipse(-9, Math.sin(time * 9) * (p.moving ? 2.5 : 0.4), 5.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawGuard(ctx, g, time) {
    const x = g.x * T;
    const y = g.y * T;
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(g.angle);
    // Koyu kırmızı/zırh pelerin
    ctx.fillStyle = g.state === 'chase' ? '#d94534' : '#963027';
    ctx.strokeStyle = '#e8c4a0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Miğfer
    ctx.fillStyle = '#73798c';
    ctx.beginPath();
    ctx.arc(1, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b4bccf';
    ctx.beginPath();
    ctx.arc(3, -1, 3, 0, Math.PI * 2);
    ctx.fill();

    // Elde fener
    ctx.fillStyle = '#ffd580';
    ctx.shadowColor = '#f2a033';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(12, 7, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // Durum ikonu (?, !)
    if (g.state === 'investigate' || g.state === 'search') {
      ctx.fillStyle = '#f4f1e4';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', 0, -20 + Math.sin(time * 8) * 2);
    } else if (g.state === 'alert' || g.state === 'chase') {
      ctx.fillStyle = '#ff6b57';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -20 + Math.sin(time * 14) * 2);
    }

    ctx.restore();
  }

  function drawTorchFlame(ctx, x, y, t) {
    const f = 1 + Math.sin(t * 9) * 0.16 + Math.cos(t * 14) * 0.1;
    ctx.save();
    ctx.fillStyle = '#3a2a1e';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createRadialGradient(x, y, 1, x, y, 14 * f);
    g.addColorStop(0, '#fff4cf');
    g.addColorStop(0.45, '#f2a033');
    g.addColorStop(1, 'rgba(242,160,51,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 14 * f, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLightingOverlay(ctx, state, time, dawn) {
    if (lightCanvas.width !== window.WORLD_W || lightCanvas.height !== window.WORLD_H) {
      lightCanvas.width = window.WORLD_W;
      lightCanvas.height = window.WORLD_H;
    }
    const lc = lightCtx;
    lc.globalCompositeOperation = 'source-over';
    lc.clearRect(0, 0, window.WORLD_W, window.WORLD_H);

    // Ortam karanlığı (şafak ilerledikçe hafifçe açılır ama koyu/dramatik kalır)
    const darkness = state.level.theme === 'dungeon' ? 0.52
      : state.level.theme === 'courtyard' ? 0.44
      : Math.max(0.24, 0.36 - dawn * 0.12);
    lc.fillStyle = `rgba(8, 12, 28, ${darkness})`;
    lc.fillRect(0, 0, window.WORLD_W, window.WORLD_H);

    lc.globalCompositeOperation = 'destination-out';
    const cutLight = (x, y, r, strength = 1) => {
      const grad = lc.createRadialGradient(x, y, r * 0.12, x, y, r);
      grad.addColorStop(0, `rgba(0,0,0,${strength})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = grad;
      lc.beginPath();
      lc.arc(x, y, r, 0, Math.PI * 2);
      lc.fill();
    };

    // Kız öğrencinin çevresi her zaman net görünür
    cutLight(state.player.x * T, state.player.y * T, 155, 0.96);

    // Meşaleler
    state.level.torches.forEach((tr, i) => {
      const flick = Math.sin(time * 7 + i * 2.1) * 10;
      cutLight(tr.x * T, tr.y * T, 145 + flick, 0.9);
    });

    // Süt duvarları, süt kapları, anahtar, çıkış, V arabası
    state.milkWalls.forEach(mw => cutLight(mw.x * T + T / 2, mw.y * T + T / 2, mw.state === 'softened' ? 130 : 95, 0.8));
    state.jars.forEach(j => { if (!j.used) cutLight(j.x * T, j.y * T, 95, 0.85); });
    if (!state.keyCollected && state.key) cutLight(state.key.x * T, state.key.y * T, 115, 0.92);
    cutLight(state.exitGate.x * T, state.exitGate.y * T, state.exitGate.open ? 140 : 95, 0.85);
    if (state.vCart) cutLight(state.vCart.x * T, state.vCart.y * T, 190, 0.95);
    if (state.level.theme === 'ramparts') cutLight(19.2 * T, 6.5 * T, 220, 0.78);
    state.guards.forEach(g => cutLight(g.x * T, g.y * T, 120, 0.72));

    ctx.drawImage(lightCanvas, 0, 0);
  }

  function drawEmissiveHighlights(ctx, state, time) {
    // Beyaz süt izleri karanlıkta bile hafifçe parlar (yüksek okunabilirlik)
    state.footprints.forEach(fp => {
      const a = Math.min(1, fp.life / 8) * 0.42;
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(fp.angle);
      ctx.fillStyle = `rgba(244, 241, 228, ${a})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Yakındaki etkileşim halkası
    const p = 0.55 + 0.45 * Math.sin(time * 5);
    state.milkWalls.forEach(mw => {
      if (mw.state === 'opened') return;
      const dx = state.player.x - (mw.x + 0.5);
      const dy = state.player.y - (mw.y + 0.5);
      if (Math.hypot(dx, dy) < 2.2) {
        ctx.strokeStyle = `rgba(244, 241, 228, ${0.45 + p * 0.45})`;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(mw.x * T - 2, mw.y * T - 2, T + 4, T + 4);
      }
    });
  }

  return {
    drawDreamBackdrop,
    renderWorld
  };
})();
