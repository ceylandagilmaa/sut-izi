// ui.js — Ekran akışı, başlangıç rüya sahnesi, HUD, V numara uyarısı, kazanma/kaybetme ekranları

window.UI = (() => {
  const $ = id => document.getElementById(id);

  function setActiveScreen(name) {
    ['titleScreen', 'chapterScreen', 'howScreen', 'pauseScreen', 'loseScreen', 'winScreen'].forEach(id => {
      const el = $(id);
      if (el) el.classList.toggle('hidden', id !== name);
    });
    const hud = $('hud');
    if (hud) hud.classList.toggle('hidden', name !== null);
  }

  function showChapter(level) {
    $('chapTag').textContent = level.tag;
    $('chapTitle').textContent = level.title;
    $('chapQuote').textContent = level.quote;
    $('chapLore').textContent = level.lore;
    setActiveScreen('chapterScreen');
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function updateHUD(state) {
    $('hudLevel').textContent = state.level.shortName;

    // Anahtar göstergesi
    const keysEl = $('hudKeys');
    const gotCount = state.keysCollectedTotal;
    keysEl.innerHTML = [0, 1, 2].map(i => `<span class="keyPip ${i < gotCount ? 'got' : ''}"></span>`).join('');

    // Süt hakkı (en fazla 3)
    const milkEl = $('hudMilk');
    milkEl.innerHTML = [0, 1, 2].map(i => `<span class="milkPip ${i < state.player.milk ? 'full' : ''}"></span>`).join('');

    // Zamanlayıcı
    const tEl = $('hudTimer');
    tEl.textContent = formatTime(state.timeLeft);
    tEl.classList.toggle('warn', state.timeLeft <= 90 && state.timeLeft > 40);
    tEl.classList.toggle('crit', state.timeLeft <= 40);

    // Ayaklarda süt izi & gölge gizlenme rozetleri
    $('wetBadge').classList.toggle('hidden', state.player.wetSteps <= 0);
    $('shadowBadge').classList.toggle('hidden', !state.inShadow);

    // V At Arabası durumu (Bölüm 3)
    const vEl = $('vCartBanner');
    if (state.vCart && state.vCart.active) {
      vEl.classList.remove('hidden');
      if (state.vCart.state === 'arrived') {
        vEl.classList.add('arrived');
        vEl.textContent = 'V NUMARA GELDİ — AT ARABASINA BİN (E)';
      } else if (state.vCart.delayedFlash > 0) {
        vEl.classList.remove('arrived');
        vEl.textContent = `V numara: Gecikiyor… (${Math.ceil(state.vCart.eta)} sn)`;
      } else {
        vEl.classList.remove('arrived');
        vEl.textContent = `V numara yaklaşıyor: ${Math.ceil(state.vCart.eta)} sn`;
      }
    } else {
      vEl.classList.add('hidden');
    }

    // Bağlam ipucu
    const promptEl = $('contextPrompt');
    if (state.contextHint) {
      promptEl.textContent = state.contextHint;
      promptEl.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
    }

    // Kısa mesaj (toast)
    const toastEl = $('toastMsg');
    if (state.toastTimer > 0 && state.toastText) {
      toastEl.textContent = state.toastText;
      toastEl.classList.remove('hidden');
    } else {
      toastEl.classList.add('hidden');
    }
  }

  function showLose(reasonText, subText) {
    $('loseReason').textContent = reasonText;
    $('loseSub').textContent = subText;
    setActiveScreen('loseScreen');
  }

  function showWin(elapsedSec, footprintsCount) {
    $('statTime').textContent = formatTime(elapsedSec);
    $('statKeys').textContent = '3/3';
    $('statPrints').textContent = String(footprintsCount);
    setActiveScreen('winScreen');
  }

  function bindButtons(handlers) {
    $('playBtn').addEventListener('click', handlers.onStart);
    $('howBtn').addEventListener('click', () => setActiveScreen('howScreen'));
    $('closeHowBtn').addEventListener('click', () => setActiveScreen('titleScreen'));
    $('chapterScreen').addEventListener('click', handlers.onAdvanceChapter);
    $('pauseBtn').addEventListener('click', handlers.onTogglePause);
    $('resumeBtn').addEventListener('click', handlers.onTogglePause);
    $('restartBtn').addEventListener('click', handlers.onRestartLevel);
    $('pauseRestartBtn').addEventListener('click', handlers.onRestartLevel);
    $('pauseMenuBtn').addEventListener('click', handlers.onGoMenu);
    $('retryBtn').addEventListener('click', handlers.onRestartLevel);
    $('loseMenuBtn').addEventListener('click', handlers.onGoMenu);
    $('playAgainBtn').addEventListener('click', handlers.onStart);
    $('winMenuBtn').addEventListener('click', handlers.onGoMenu);
    $('muteBtn').addEventListener('click', () => {
      const muted = handlers.onToggleMute();
      $('muteBtn').textContent = muted ? 'Ses: Kapalı' : 'Ses: Açık';
    });
  }

  return {
    setActiveScreen,
    showChapter,
    updateHUD,
    showLose,
    showWin,
    bindButtons
  };
})();
