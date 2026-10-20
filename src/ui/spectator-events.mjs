export function bindSpectatorEvents(options) {
  const {
    dom,
    state,
    actions
  } = options;

  const {
    menuToggleBtn,
    qrToggleBtn,
    menuEl,
    qrModalEl,
    qrImageEl,
    qrHintEl,
    copySpectatorLinkBtn,
    closeQrModalBtn
  } = dom;

  const {
    getGames,
    getCurrentGame,
    spectatorMode,
    spectatorGameId,
    spectatorSnapshotGame,
    qrCache,
    channel
  } = state;

  const {
    createLocalQrSource,
    fallbackImage,
    fetchSyncedGame,
    getQrFallbackUrl,
    getSpectatorShareHint,
    getSpectatorUrl,
    getSyncEndpointBase,
    normalizeStoredGame,
    renderSpectator,
    showStatus
  } = actions;

  async function refreshSpectator() {
    const localGame = getGames().find(game => game.id === spectatorGameId) || null;
    let syncedGame = null;
    if (getSyncEndpointBase()) {
      syncedGame = await fetchSyncedGame(spectatorGameId);
    }
    const liveGame = syncedGame || localGame;
    renderSpectator(liveGame ? normalizeStoredGame(liveGame) : spectatorSnapshotGame);
  }

  qrToggleBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game) {
      showStatus('Bitte zuerst ein Spiel öffnen oder anlegen.');
      return;
    }

    const spectatorUrl = getSpectatorUrl(game);
    const qrSource = qrCache.url === spectatorUrl
      ? qrCache.source
      : (createLocalQrSource(spectatorUrl) || getQrFallbackUrl(spectatorUrl));
    qrCache.url = spectatorUrl;
    qrCache.source = qrSource;
    qrImageEl.src = qrSource;
    qrHintEl.textContent = getSpectatorShareHint(game);
    qrModalEl.classList.add('open');
    menuEl.classList.remove('open');
  });

  copySpectatorLinkBtn.addEventListener('click', async () => {
    const game = getCurrentGame();
    if (!game) return;
    const link = getSpectatorUrl(game);
    try {
      await navigator.clipboard.writeText(link);
      showStatus('Zuschauer-Link kopiert.');
    } catch {
      showStatus(link);
    }
  });

  closeQrModalBtn.addEventListener('click', () => {
    qrModalEl.classList.remove('open');
  });

  if (channel) {
    channel.addEventListener('message', event => {
      if (spectatorMode && event.data?.type === 'game-update' && event.data?.game?.id === spectatorGameId) {
        renderSpectator(normalizeStoredGame(event.data.game));
      }
    });
  }

  qrImageEl.onerror = () => {
    qrImageEl.onerror = null;
    const game = getCurrentGame();
    const spectatorUrl = game ? getSpectatorUrl(game) : '';
    qrImageEl.src = spectatorUrl ? getQrFallbackUrl(spectatorUrl) : fallbackImage;
  };

  if (spectatorMode) {
    menuToggleBtn.classList.add('hidden');
    qrToggleBtn.classList.add('hidden');
    void refreshSpectator();
    window.setInterval(() => {
      void refreshSpectator();
    }, 2000);
  }
}
