import { bindPlanningConfigEvents } from './planning-config-events.mjs';
import { bindPlanningFlowEvents } from './planning-flow-events.mjs';

export function bindPlanningEvents(options) {
  bindPlanningConfigEvents(options);
  bindPlanningFlowEvents(options);
}
