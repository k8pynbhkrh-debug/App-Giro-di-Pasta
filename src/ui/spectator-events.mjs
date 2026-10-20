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
    fetchSyncedGame,
    getSpectatorShareHint,
    getSpectatorUrl,
    getSyncEndpointBase,
    normalizeStoredGame,
    renderSpectator,
    showStatus
  } = actions;

  function showQrUnavailable() {
    qrImageEl.removeAttribute('src');
    qrImageEl.classList.add('hidden');
    qrHintEl.textContent = 'QR-Code konnte nicht erzeugt werden – bitte „Link kopieren“ nutzen und den Link verschicken.';
  }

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

    // QR-Code wird nur lokal erzeugt – der Zuschauer-Link verlässt das Gerät nicht.
    const spectatorUrl = getSpectatorUrl(game);
    const qrSource = qrCache.url === spectatorUrl
      ? qrCache.source
      : createLocalQrSource(spectatorUrl);
    qrCache.url = spectatorUrl;
    qrCache.source = qrSource;
    if (qrSource) {
      qrImageEl.src = qrSource;
      qrImageEl.classList.remove('hidden');
      qrHintEl.textContent = getSpectatorShareHint(game);
    } else {
      showQrUnavailable();
    }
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

  qrImageEl.addEventListener('error', () => {
    showQrUnavailable();
  });

  if (spectatorMode) {
    menuToggleBtn.classList.add('hidden');
    qrToggleBtn.classList.add('hidden');
    void refreshSpectator();
    window.setInterval(() => {
      void refreshSpectator();
    }, 2000);
  }
}
