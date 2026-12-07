import { FALLBACK_IMAGE } from '../data/recipe-content.js';
import {
  filterRecipes,
  getAllRecipes,
  insertJokers,
  selectDiverseRecipes,
  shuffle
} from '../lib/recipe-engine.mjs';
import {
  STORAGE_KEY,
  canRestartGameFromBeginning,
  clearGeneratedGameState,
  createGame,
  createRunId,
  getDefaultPartyNames,
  getPlayerDefaultNames,
  isGuessingMode,
  isOpenMode,
  normalizeStoredGame,
  recomputeShoppingArtifacts,
  resetGameProgressToBeginning
} from '../lib/game-session.mjs';
import { initControllerFlow } from './controller-flow.mjs';
import { initControllerRendering } from './controller-rendering.mjs';
import { initControllerState } from './controller-state.mjs';

export function createGameController(options) {
  const {
    dom,
    services
  } = options;

  const searchParams = new URLSearchParams(window.location.search);
  const controllerState = {
    games: services.loadGames(),
    currentGameId: null,
    spectatorGameId: searchParams.get('watch'),
    spectatorSnapshotGame: services.decodeSpectatorSnapshot(searchParams.get('snapshot')),
    spectatorMode: false,
    pendingDeleteGameId: null,
    pendingRestartFromBeginningGameId: null,
    qrCache: {
      source: '',
      url: ''
    },
    channel: 'BroadcastChannel' in window ? new BroadcastChannel('giro-pasta-night') : null
  };

  controllerState.currentGameId = controllerState.games.length > 0
    ? controllerState.games[controllerState.games.length - 1].id
    : null;
  controllerState.spectatorMode = !!controllerState.spectatorGameId;

  const context = {
    dom,
    services,
    controllerState,
    methods: {}
  };

  initControllerState(context);
  initControllerRendering(context);
  initControllerFlow(context);

  const { methods } = context;

  return {
    applyModeBranding: methods.applyModeBranding,
    state: {
      getGames() {
        return controllerState.games;
      },
      setGames(nextGames) {
        controllerState.games = nextGames;
      },
      getCurrentGame: methods.getCurrentGame,
      spectatorMode: controllerState.spectatorMode,
      spectatorGameId: controllerState.spectatorGameId,
      spectatorSnapshotGame: controllerState.spectatorSnapshotGame,
      qrCache: controllerState.qrCache,
      channel: controllerState.channel
    },
    actions: {
      addSelectedBonusRounds: methods.addSelectedBonusRounds,
      addSelectedExtraRecipes: methods.addSelectedExtraRecipes,
      canRestartGameFromBeginning,
      clearGeneratedGameState,
      closeBonusRoundModal: methods.closeBonusRoundModal,
      closeDeleteGameModal: methods.closeDeleteGameModal,
      closeExtraRecipeModal: methods.closeExtraRecipeModal,
      closeRestartFromBeginningModal: methods.closeRestartFromBeginningModal,
      confirmDeleteGame: methods.confirmDeleteGame,
      confirmRestartFromBeginning: methods.confirmRestartFromBeginning,
      copyTextToClipboard: services.copyTextToClipboard,
      canShareText: services.canShareText,
      shareText: services.shareText,
      createGame,
      createLocalQrSource: services.createLocalQrSource,
      createRunId,
      fallbackImage: FALLBACK_IMAGE,
      fetchSyncedGame: services.fetchSyncedGame,
      filterRecipes,
      finalizeRoundScore: methods.finalizeRoundScore,
      getAllRecipes,
      getDefaultPartyNames,
      getPlayerDefaultNames,
      getRecipeRecapExportText: methods.getRecipeRecapExportText,
      getSelectedGameModeFromForm: methods.getSelectedGameModeFromForm,
      getShoppingExportText: methods.getShoppingExportText,
      getSpectatorShareHint: services.getSpectatorShareHint,
      getSpectatorUrl: services.getSpectatorUrl,
      getSyncEndpointBase: services.getSyncEndpointBase,
      isGuessingMode,
      isOpenMode,
      isRoundScoringLocked: methods.isRoundScoringLocked,
      insertJokers,
      loadGames: services.loadGames,
      normalizeStoredGame,
      openDeleteGameModal: methods.openDeleteGameModal,
      openBonusRoundModal: methods.openBonusRoundModal,
      openExtraRecipeModal: methods.openExtraRecipeModal,
      openNewGameLanding: methods.openNewGameLanding,
      openRestartFromBeginningModal: methods.openRestartFromBeginningModal,
      recomputeShoppingArtifacts,
      registerServiceWorker: services.registerServiceWorker,
      renderFinal: methods.renderFinal,
      renderFromCurrentGame: methods.renderFromCurrentGame,
      renderGameList: methods.renderGameList,
      renderLandingGameList: methods.renderLandingGameList,
      renderRoundHandover: methods.renderRoundHandover,
      renderScoreboard: methods.renderScoreboard,
      renderSpectator: methods.renderSpectator,
      releaseScreenWakeLock: services.releaseScreenWakeLock,
      requestScreenWakeLock: services.requestScreenWakeLock,
      resetGameProgressToBeginning,
      restoreRemovedRecipeToPool: methods.restoreRemovedRecipeToPool,
      revealCurrentRecipe: methods.revealCurrentRecipe,
      saveGames: methods.saveGames,
      selectDiverseRecipes,
      setCurrentGame: methods.setCurrentGame,
      showStatus: methods.showStatus,
      shuffle,
      skipCurrentRecipe: methods.skipCurrentRecipe,
      storageKey: STORAGE_KEY,
      syncBonusRoundConfirmState: methods.syncBonusRoundConfirmState,
      triggerHaptic: services.triggerHaptic,
      tryLockPortrait: services.tryLockPortrait,
      updateRoundActionButtons: methods.updateRoundActionButtons,
      updateMenuActionState: methods.updateMenuActionState,
      upsertCurrentGame: methods.upsertCurrentGame
    }
  };
}
