import assert from 'node:assert/strict';
import test from 'node:test';

import { canShareText, shareText } from '../src/lib/browser-ui.mjs';

function createNav(shareImpl) {
  const calls = [];
  return {
    calls,
    share: async payload => {
      calls.push(payload);
      return shareImpl?.(payload);
    }
  };
}

test('canShareText erkennt, ob das Gerät ein Teilen-Menü hat', () => {
  assert.equal(canShareText(createNav()), true);
  assert.equal(canShareText({}), false);
  assert.equal(canShareText(null), false);
});

test('shareText übergibt Titel und Text und meldet shared', async () => {
  const nav = createNav();
  const result = await shareText('  Nudeln 500 g  ', { nav, title: 'Pasta Night Einkaufsliste' });
  assert.equal(result, 'shared');
  assert.deepEqual(nav.calls, [{ title: 'Pasta Night Einkaufsliste', text: 'Nudeln 500 g' }]);
});

test('shareText ohne Titel schickt nur den Text', async () => {
  const nav = createNav();
  await shareText('Nudeln', { nav });
  assert.deepEqual(nav.calls, [{ text: 'Nudeln' }]);
});

test('shareText öffnet bei leerem Text kein Menü', async () => {
  const nav = createNav();
  assert.equal(await shareText('   ', { nav }), 'empty');
  assert.equal(await shareText(null, { nav }), 'empty');
  assert.equal(nav.calls.length, 0);
});

test('shareText meldet unsupported ohne Web Share API', async () => {
  assert.equal(await shareText('Nudeln', { nav: {} }), 'unsupported');
});

test('shareText wertet Abbruch durch den Nutzer nicht als Fehler', async () => {
  const errors = [];
  const nav = createNav(() => {
    throw Object.assign(new Error('abgebrochen'), { name: 'AbortError' });
  });
  const result = await shareText('Nudeln', { nav, reportError: (...args) => errors.push(args) });
  assert.equal(result, 'cancelled');
  assert.equal(errors.length, 0);
});

test('shareText meldet andere Fehler als failed und protokolliert sie', async () => {
  const errors = [];
  const nav = createNav(() => {
    throw Object.assign(new Error('nicht erlaubt'), { name: 'NotAllowedError' });
  });
  const result = await shareText('Nudeln', { nav, reportError: (...args) => errors.push(args) });
  assert.equal(result, 'failed');
  assert.equal(errors.length, 1);
  assert.equal(errors[0][0], 'share-text');
});
