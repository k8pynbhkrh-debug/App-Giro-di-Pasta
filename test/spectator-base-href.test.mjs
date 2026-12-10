import test from 'node:test';
import assert from 'node:assert/strict';
import { PUBLIC_APP_URL, getSpectatorUrl, resolveSpectatorBaseHref } from '../src/lib/spectator.mjs';

test('http(s)-Seite bleibt Basis für Zuschauer-Links', () => {
  assert.equal(resolveSpectatorBaseHref('https://example.org/spiel?x=1'), 'https://example.org/spiel?x=1');
  assert.equal(resolveSpectatorBaseHref('http://localhost:5173/'), 'http://localhost:5173/');
});

test('iOS-App (giro://) und file:// nutzen die öffentliche Adresse', () => {
  assert.equal(resolveSpectatorBaseHref('giro://app/index.html'), PUBLIC_APP_URL);
  assert.equal(resolveSpectatorBaseHref('file:///x/index.html'), PUBLIC_APP_URL);
});

test('ungültige oder leere Adresse → öffentliche Adresse', () => {
  assert.equal(resolveSpectatorBaseHref(''), PUBLIC_APP_URL);
  assert.equal(resolveSpectatorBaseHref(undefined), PUBLIC_APP_URL);
});

test('Zuschauer-Link aus der App zeigt auf die öffentliche Adresse', () => {
  const url = new URL(getSpectatorUrl('abc', { currentHref: resolveSpectatorBaseHref('giro://app/index.html') }));
  assert.equal(url.origin, new URL(PUBLIC_APP_URL).origin);
  assert.equal(url.searchParams.get('watch'), 'abc');
});
