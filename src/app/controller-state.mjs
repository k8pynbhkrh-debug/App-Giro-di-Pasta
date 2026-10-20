import {
  APP_ICON_PATH,
  SPECTATOR_ICON_PATH
} from '../data/recipe-content.js';
import {
  canRestartGameFromBeginning,
  normalizeStoredGame,
  resetGameProgressToBeginning
} from '../lib/game-session.mjs';
import { getQrFallbackUrl } from '../lib/spectator.mjs';

export function initControllerState(context) {
  const {
    dom,
    services,
    controllerState,
    methods
  } = context;

  const {
    menuEl,
    restartFromBeginningBtn,
    restartGameBtn,
    statusEl,
    deleteGameModalEl,
    restartFromBeginningModalEl
  } = dom;

  methods.getCurrentGame = function getCurrentGame() {
    return controllerState.games.find(game => game.id === controllerState.currentGameId) || null;
  };

  methods.saveGames = function saveGames() {
    services.saveGames(controllerState.games);
  };

  methods.warmSpectatorQr = function warmSpectatorQr(game) {
    if (!game) return;
    const spectatorUrl = services.getSpectatorUrl(game);
    if (!spectatorUrl || controllerState.qrCache.url === spectatorUrl) return;

    controllerState.qrCache.url = spectatorUrl;
    controllerState.qrCache.source = services.createLocalQrSource(spectatorUrl) || getQrFallbackUrl(spectatorUrl);

    const preload = new Image();
    preload.decoding = 'async';
    preload.src = controllerState.qrCache.source;
  };

  methods.upsertCurrentGame = function upsertCurrentGame(updatedGame) {
    updatedGame = normalizeStoredGame(updatedGame);
    if (!updatedGame) return;
    updatedGame.updatedAt = Date.now();

    const idx = controllerState.games.findIndex(game => game.id === updatedGame.id);
    if (idx === -1) {
      controllerState.games.push(updatedGame);
    } else {
      controllerState.games[idx] = updatedGame;
    }

    methods.saveGames();
    methods.renderGameList();
    methods.renderLandingGameList();
    methods.warmSpectatorQr(updatedGame);
    void services.pushGameSync(updatedGame);
    if (controllerState.channel) {
      controllerState.channel.postMessage({ type: 'game-update', game: updatedGame });
    }
  };

  methods.setCurrentGame = function setCurrentGame(id) {
    controllerState.currentGameId = id;
    methods.renderGameList();
    methods.renderFromCurrentGame();
  };

  methods.showStatus = function showStatus(message, isError = false) {
    statusEl.textContent = message;
    statusEl.classList.remove('hidden');
    statusEl.style.color = isError ? '#8a1f25' : '#2c3e2f';
  };

  methods.openDeleteGameModal = function openDeleteGameModal(gameId) {
    controllerState.pendingDeleteGameId = gameId;
    deleteGameModalEl.classList.add('open');
  };

  methods.closeDeleteGameModal = function closeDeleteGameModal() {
    controllerState.pendingDeleteGameId = null;
    deleteGameModalEl.classList.remove('open');
  };

  methods.confirmDeleteGame = function confirmDeleteGame() {
    if (!controllerState.pendingDeleteGameId) return;

    controllerState.games = controllerState.games
      .filter(game => game.id !== controllerState.pendingDeleteGameId);

    if (controllerState.currentGameId === controllerState.pendingDeleteGameId) {
      controllerState.currentGameId = controllerState.games.length > 0
        ? controllerState.games[controllerState.games.length - 1].id
        : null;
    }

    methods.saveGames();
    methods.renderGameList();
    methods.renderLandingGameList();
    methods.renderFromCurrentGame();
    methods.closeDeleteGameModal();
  };

  methods.updateMenuActionState = function updateMenuActionState() {
    const game = methods.getCurrentGame();
    restartGameBtn.disabled = !game;
    restartFromBeginningBtn.disabled = !canRestartGameFromBeginning(game);
  };

  methods.openRestartFromBeginningModal = function openRestartFromBeginningModal() {
    const game = methods.getCurrentGame();
    if (!canRestartGameFromBeginning(game)) return;
    controllerState.pendingRestartFromBeginningGameId = game.id;
    restartFromBeginningModalEl.classList.add('open');
    menuEl.classList.remove('open');
  };

  methods.closeRestartFromBeginningModal = function closeRestartFromBeginningModal() {
    controllerState.pendingRestartFromBeginningGameId = null;
    restartFromBeginningModalEl.classList.remove('open');
  };

  methods.confirmRestartFromBeginning = function confirmRestartFromBeginning() {
    if (!controllerState.pendingRestartFromBeginningGameId) return;

    const game = controllerState.games.find(
      entry => entry.id === controllerState.pendingRestartFromBeginningGameId
    );
    methods.closeRestartFromBeginningModal();
    if (!canRestartGameFromBeginning(game)) return;

    services.triggerHaptic('confirm');
    resetGameProgressToBeginning(game);
    methods.upsertCurrentGame(game);
    methods.renderFromCurrentGame();
    methods.showStatus('Spiel startet wieder bei Runde 1.');
  };

  methods.applyModeBranding = function applyModeBranding() {
    if (!controllerState.spectatorMode) return;
    document.title = 'Pasta Night - Zuschauermodus';

    const faviconLink = document.querySelector('link[rel="icon"]');
    const appleTouchLink = document.querySelector('link[rel="apple-touch-icon"]');

    if (faviconLink) faviconLink.setAttribute('href', SPECTATOR_ICON_PATH);
    if (appleTouchLink) appleTouchLink.setAttribute('href', APP_ICON_PATH);
  };
}
