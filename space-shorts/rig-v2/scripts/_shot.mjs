import { chromium } from 'playwright';
import { startServer } from '../../scripts/lib/server.mjs';
const [url, out, w, h] = process.argv.slice(2);
const srv = await startServer();
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(srv.url + '/' + url); await p.waitForFunction(() => window.done, null, { timeout: 120000 });
await p.screenshot({ path: out, fullPage: true }); await b.close(); await srv.close();
