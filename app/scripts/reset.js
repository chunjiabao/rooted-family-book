// Reset the demo: clears saved call sessions, drafts and call recordings, and re-seeds
// Ah Ma's unfinished 1997 conversation. (Browser-side state is cleared from the app's
// ⚙ menu → "Reset demo", or by opening http://localhost:5173/?reset=1)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../lib/env.js';
import { Store } from '../lib/store.js';
const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv(path.join(here, '..', '.env'));
const s = new Store(path.resolve(here, '..', process.env.DATA_DIR || 'data'));
s.reset();
console.log('Demo data reset. Also open the app with ?reset=1 (or ⚙ → Reset demo) to clear the browser side.');
