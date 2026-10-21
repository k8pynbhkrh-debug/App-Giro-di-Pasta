const DEFAULT_HAPTIC_PATTERNS = Object.freeze({
  tap: 40,
  newGame: 45,
  reveal: 40,
  skip: 35,
  confirm: 40,
  score: 30
});

export function triggerHaptic(type = 'tap', options = {}) {
  const {
    reportError,
    patterns = DEFAULT_HAPTIC_PATTERNS,
    vibrator = typeof navigator !== 'undefined' ? navigator.vibrate?.bind(navigator) : null
  } = options;

  const duration = typeof type === 'number'
    ? type
    : (patterns[type] ?? patterns.tap);

  if (typeof vibrator !== 'function') return;

  try {
    vibrator(duration);
  } catch (error) {
    reportError?.('trigger-haptic', error, {
      level: 'warn',
      onceKey: 'trigger-haptic'
    });
  }
}

export function createWakeLockController(options = {}) {
  const { reportError } = options;
  let screenWakeLock = null;

  return {
    async request() {
      if (!('wakeLock' in navigator)) return;
      if (screenWakeLock) return;

      try {
        screenWakeLock = await navigator.wakeLock.request('screen');
        screenWakeLock.addEventListener('release', () => {
          screenWakeLock = null;
        });
      } catch (error) {
        reportError?.('request-screen-wake-lock', error, {
          level: 'warn',
          onceKey: 'request-screen-wake-lock'
        });
      }
    },

    async release() {
      if (!screenWakeLock) return;
      try {
        await screenWakeLock.release();
      } catch (error) {
        reportError?.('release-screen-wake-lock', error, {
          level: 'warn',
          onceKey: 'release-screen-wake-lock'
        });
      } finally {
        screenWakeLock = null;
      }
    }
  };
}

export async function tryLockPortrait(options = {}) {
  const { reportError } = options;

  if (!('orientation' in screen) || typeof screen.orientation?.lock !== 'function') return false;

  try {
    await screen.orientation.lock('portrait');
    return true;
  } catch (error) {
    reportError?.('try-lock-portrait', error, {
      level: 'warn',
      onceKey: 'try-lock-portrait'
    });
    return false;
  }
}

export async function copyTextToClipboard(text, options = {}) {
  const {
    reportError,
    clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : null,
    doc = typeof document !== 'undefined' ? document : null
  } = options;
  const exportText = String(text || '').trim();
  if (!exportText) return false;

  try {
    await clipboard?.writeText(exportText);
    return true;
  } catch (error) {
    try {
      if (!doc?.body) throw error;
      const temp = doc.createElement('textarea');
      temp.value = exportText;
      temp.setAttribute('readonly', '');
      temp.style.position = 'absolute';
      temp.style.left = '-9999px';
      doc.body.appendChild(temp);
      temp.select();
      const copied = doc.execCommand('copy');
      doc.body.removeChild(temp);
      if (!copied) {
        reportError?.('copy-to-clipboard-fallback', new Error('execCommand copy failed'), {
          level: 'warn',
          onceKey: 'copy-to-clipboard-fallback'
        });
      }
      return copied;
    } catch (fallbackError) {
      reportError?.('copy-to-clipboard', fallbackError, {
        level: 'warn',
        onceKey: 'copy-to-clipboard',
        userMessage: 'Kopieren in die Zwischenablage ist auf diesem Gerät nicht verfügbar.'
      });
      return false;
    }
  }
}

export function canShareText(nav = typeof navigator !== 'undefined' ? navigator : null) {
  return typeof nav?.share === 'function';
}

/**
 * Öffnet das Teilen-Menü des Geräts (Web Share API) mit einem Text.
 * Vorbedingung: Aufruf direkt aus einem Klick (Browser verlangen eine Nutzeraktion).
 * Ergebnis: 'shared' | 'cancelled' (Nutzer hat abgebrochen) | 'unsupported' | 'empty' | 'failed'.
 * Wirft nie; bei 'unsupported'/'failed' entscheidet der Aufrufer über einen Ersatzweg.
 */
export async function shareText(text, options = {}) {
  const {
    reportError,
    title = '',
    nav = typeof navigator !== 'undefined' ? navigator : null
  } = options;
  const shareTextValue = String(text || '').trim();
  if (!shareTextValue) return 'empty';
  if (!canShareText(nav)) return 'unsupported';

  try {
    await nav.share(title ? { title, text: shareTextValue } : { text: shareTextValue });
    return 'shared';
  } catch (error) {
    if (error?.name === 'AbortError') return 'cancelled';
    reportError?.('share-text', error, {
      level: 'warn',
      onceKey: 'share-text'
    });
    return 'failed';
  }
}

export function registerServiceWorker(options = {}) {
  const { reportError } = options;
  if (!('serviceWorker' in navigator)) return;

  let swRefreshing = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (swRefreshing) return;
    swRefreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('service-worker.js');
      registration.update();

      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }

      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (!newWorker) return;

        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            newWorker.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });
    } catch (error) {
      reportError?.('service-worker-registration', error, {
        level: 'warn',
        onceKey: 'service-worker-registration'
      });
    }
  });
}
