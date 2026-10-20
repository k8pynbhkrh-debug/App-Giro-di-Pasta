import { bindAppShellEvents } from './app-shell-events.mjs';
import { bindExportEvents } from './export-events.mjs';
import { bindSpectatorEvents } from './spectator-events.mjs';

export function bindShellEvents(options) {
  bindAppShellEvents(options);
  bindExportEvents(options);
  bindSpectatorEvents(options);
}
