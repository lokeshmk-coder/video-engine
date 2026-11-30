/* This release's static server: the shared music-videos/shared/server.mjs, with "/" → this page. */
import { startServer as start } from '../../../shared/server.mjs';
export const startServer = (port = 0) => start(port, '/001-coffee-at-2am/index.html');
