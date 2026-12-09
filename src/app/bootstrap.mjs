import * as dom from '../dom/elements.js';
import {
  canShareText,
  copyTextToClipboard as copyTextToClipboardInBrowser,
  createWakeLockController,
  registerServiceWorker as registerBrowserServiceWorker,
  shareText as shareTextInBrowser,
  triggerHaptic as triggerDeviceHaptic,
  tryLockPortrait as tryLockPortraitOnDevice
} from '../lib/browser-ui.mjs';
import {
  getDeviceStorage,
  getSyncEndpointBase as getSyncEndpointBaseFromStorage,
  loadGames as loadGamesFromStorage,
  saveGames as saveGamesToStorage
} from '../lib/game-session.mjs';
import {
  createLocalQrSource as createLocalQrSourceFromLib,
  decodeSpectatorSnapshot as decodeSpectatorSnapshotFromLib,
  fetchSyncedGame as fetchSyncedGameFromSync,
  getSpectatorShareHint as getSpectatorShareHintFromLib,
  getSpectatorUrl as getSpectatorUrlFromLib,
  pushGameSync as pushGameSyncToSync
} from '../lib/spectator.mjs';
import { bindAppEvents } from '../ui/app-events.mjs';
import { setCustomRecipes } from '../lib/recipe-engine.mjs';
import { loadCustomRecipes } from '../lib/recipe-book.mjs';
import { createGameController } from './game-controller.mjs';
import '../lib/local-qr.js';

export function bootstrapApp() {
  const { statusEl } = dom;

  function showBootstrapStatus(message, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.classList.remove('hidden');
    statusEl.style.color = isError ? 'var(--danger)' : 'var(--success)';
  }

  function reportError(context, error, options = {}) {
    const {
      level = 'error',
      userMessage = '',
      onceKey = ''
    } = options;

    if (onceKey) {
      reportError.onceKeys ??= new Set();
      if (reportError.onceKeys.has(onceKey)) return;
      reportError.onceKeys.add(onceKey);
    }

    const logger = level === 'warn' ? console.warn : console.error;
    logger(`[${context}]`, error);

    if (userMessage) {
      showBootstrapStatus(userMessage, true);
    }
  }

  function clearReportedError(onceKey) {
    reportError.onceKeys?.delete(onceKey);
  }

  // Eigene Rezepte zuerst anmelden – gespeicherte Spiele werden beim Laden gegen den Katalog geprüft.
  try {
    setCustomRecipes(loadCustomRecipes(getDeviceStorage()));
  } catch (error) {
    reportError('custom-recipes', error, { level: 'warn' });
  }

  const wakeLockController = createWakeLockController({ reportError });

  function loadGames() {
    return loadGamesFromStorage({ reportError });
  }

  function saveGames(games) {
    saveGamesToStorage(games, { reportError, clearReportedError });
  }

  function getSyncEndpointBase() {
    return getSyncEndpointBaseFromStorage({ reportError });
  }

  function decodeSpectatorSnapshot(value) {
    return decodeSpectatorSnapshotFromLib(value, { reportError });
  }

  function createLocalQrSource(spectatorUrl) {
    return createLocalQrSourceFromLib(spectatorUrl, { reportError });
  }

  function getSpectatorUrl(gameOrId) {
    return getSpectatorUrlFromLib(gameOrId, { reportError });
  }

  function getSpectatorShareHint(game) {
    return getSpectatorShareHintFromLib(game, getSyncEndpointBase());
  }

  async function pushGameSync(game) {
    await pushGameSyncToSync(game, { reportError, clearReportedError });
  }

  async function fetchSyncedGame(gameId) {
    return fetchSyncedGameFromSync(gameId, { reportError, clearReportedError });
  }

  function triggerHaptic(type = 'tap') {
    triggerDeviceHaptic(type, { reportError });
  }

  async function requestScreenWakeLock() {
    await wakeLockController.request();
  }

  async function releaseScreenWakeLock() {
    await wakeLockController.release();
  }

  async function tryLockPortrait() {
    return tryLockPortraitOnDevice({ reportError });
  }

  async function copyTextToClipboard(text) {
    return copyTextToClipboardInBrowser(text, { reportError });
  }

  async function shareText(text, title) {
    return shareTextInBrowser(text, { reportError, title });
  }

  function registerServiceWorker() {
    registerBrowserServiceWorker({ reportError });
  }

  const controller = createGameController({
    dom,
    services: {
      loadGames,
      saveGames,
      getSyncEndpointBase,
      decodeSpectatorSnapshot,
      createLocalQrSource,
      getSpectatorUrl,
      getSpectatorShareHint,
      pushGameSync,
      fetchSyncedGame,
      triggerHaptic,
      requestScreenWakeLock,
      releaseScreenWakeLock,
      tryLockPortrait,
      copyTextToClipboard,
      canShareText,
      shareText,
      registerServiceWorker
    }
  });

  controller.applyModeBranding();

  bindAppEvents({
    dom,
    state: controller.state,
    actions: controller.actions
  });
}
