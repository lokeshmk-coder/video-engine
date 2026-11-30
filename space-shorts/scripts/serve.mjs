/* Preview server: `npm run preview`, then open the printed URL.
 * Loops the short in real time. Add ?mode=render to see exactly what the
 * capture will grab (static first frame until you call SR_renderFrame). */
import { startServer } from './lib/server.mjs';

const port = parseInt(process.env.PORT || '5178', 10);
const srv = await startServer(port);
console.log(`\n  space-shorts preview:`);
console.log(`    ${srv.url}/index.html                                  (why-space-is-silent)`);
console.log(`    ${srv.url}/index.html?video=what-if-sun-disappeared    (another config)`);
console.log(`\n  add ?mode=render to see exactly what capture grabs. Ctrl+C to stop.\n`);
