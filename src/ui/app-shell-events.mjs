export function bindAppShellEvents(options) {
  const {
    dom,
    state,
    actions
  } = options;

  const {
    menuToggleBtn,
    menuEl,
    qrModalEl,
    exportModalEl,
    extraRecipeModalEl,
    bonusRoundModalEl,
    deleteGameModalEl,
    restartFromBeginningModalEl
  } = dom;

  const {
    setGames,
    spectatorMode
  } = state;

  const {
    closeDeleteGameModal,
    closeExtraRecipeModal,
    closeBonusRoundModal,
    closeRestartFromBeginningModal,
    loadGames,
    registerServiceWorker,
    releaseScreenWakeLock,
    renderFromCurrentGame,
    renderGameList,
    renderLandingGameList,
    requestScreenWakeLock,
    storageKey,
    updateMenuActionState
  } = actions;

  menuToggleBtn.addEventListener('click', () => {
    updateMenuActionState();
    menuEl.classList.toggle('open');
  });

  document.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (menuEl.classList.contains('open') && !menuEl.contains(target) && target !== menuToggleBtn) {
      menuEl.classList.remove('open');
    }
    if (qrModalEl.classList.contains('open') && target === qrModalEl) {
      qrModalEl.classList.remove('open');
    }
    if (extraRecipeModalEl.classList.contains('open') && target === extraRecipeModalEl) {
      closeExtraRecipeModal();
    }
    if (bonusRoundModalEl.classList.contains('open') && target === bonusRoundModalEl) {
      closeBonusRoundModal();
    }
    if (deleteGameModalEl.classList.contains('open') && target === deleteGameModalEl) {
      closeDeleteGameModal();
    }
    if (restartFromBeginningModalEl.classList.contains('open') && target === restartFromBeginningModalEl) {
      closeRestartFromBeginningModal();
    }
    if (exportModalEl.classList.contains('open') && target === exportModalEl) {
      exportModalEl.classList.remove('open');
    }
  });

  // Esc schließt das oberste offene Fenster bzw. das Menü (Tastatur am Tablet/Mac).
  const modalClosers = [
    [restartFromBeginningModalEl, closeRestartFromBeginningModal],
    [deleteGameModalEl, closeDeleteGameModal],
    [bonusRoundModalEl, closeBonusRoundModal],
    [extraRecipeModalEl, closeExtraRecipeModal],
    [exportModalEl, () => exportModalEl.classList.remove('open')],
    [qrModalEl, () => qrModalEl.classList.remove('open')]
  ];

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const openModal = modalClosers.find(([modalEl]) => modalEl.classList.contains('open'));
    if (openModal) {
      openModal[1]();
      return;
    }
    if (menuEl.classList.contains('open')) {
      menuEl.classList.remove('open');
      menuToggleBtn.focus();
    }
  });

  window.addEventListener('storage', event => {
    if (event.key !== storageKey) return;
    setGames(loadGames());
    if (!spectatorMode) {
      renderFromCurrentGame();
    }
  });

  registerServiceWorker();

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void requestScreenWakeLock();
    } else {
      void releaseScreenWakeLock();
    }
  });

  window.addEventListener('beforeunload', () => {
    void releaseScreenWakeLock();
  });

  document.addEventListener('pointerdown', () => {
    void requestScreenWakeLock();
  }, { passive: true });

  renderGameList();
  renderLandingGameList();

  if (!spectatorMode) {
    renderFromCurrentGame();
  }
}
