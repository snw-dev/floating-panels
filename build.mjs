// Builds floating-panels.global.js (plain <script>, works from file://) from floating-panels.js.
// Usage: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('./floating-panels.js', import.meta.url), 'utf8');
const [banner, ...rest] = src.split('*/');
const body = rest
  .join('*/')
  .replace(/^export default \w+;\s*$/m, '')
  .replace(/^export function /gm, 'function ');
const out = `${banner}*/
// Generated from floating-panels.js by build.mjs. Do not edit. Exposes window.FloatingPanels.
(function () {${body.replace(/\n(?=.)/g, '\n  ')}
  window.FloatingPanels = { floatingPanels };
})();
`;
writeFileSync(new URL('./floating-panels.global.js', import.meta.url), out);
console.log('Wrote floating-panels.global.js');
