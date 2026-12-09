import { bindGameplayEvents } from './gameplay-events.mjs';
import { bindPlanningEvents } from './planning-events.mjs';
import { bindShellEvents } from './shell-events.mjs';
import { bindRecipeBook } from './recipe-book-ui.mjs';

export function bindAppEvents(options) {
  bindPlanningEvents(options);
  bindGameplayEvents(options);
  bindShellEvents(options);
  bindRecipeBook({ dom: options.dom });
}
