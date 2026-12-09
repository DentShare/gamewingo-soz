import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

/** Launch Vite directly: no npm/cmd process tree or Windows WMI cleanup. */
export function startQaGame(root, slug, port) {
  const gameRoot = join(root, 'games', slug);
  const dev = JSON.parse(readFileSync(join(gameRoot, 'package.json'), 'utf8')).scripts.dev;
  const config = /^vite --config ([\w./-]+)$/.exec(dev)?.[1];
  if (!config) throw new Error(`Unsupported QA dev command for ${slug}: ${dev}`);
  return spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), '--config',
    join(gameRoot, config), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], {
    cwd: gameRoot, env: { ...process.env, PORT: String(port) },
    stdio: 'ignore', windowsHide: true,
  });
}
async function bounded(work) {
  let timer;
  try { await Promise.race([work, new Promise(resolve => { timer = setTimeout(resolve, 3000); })]); }
  finally { clearTimeout(timer); }
}
export async function stopQaGame(server) {
  if (server.exitCode !== null || server.signalCode !== null) return;
  const exited = new Promise(resolve => server.once('exit', resolve));
  server.kill(); await bounded(exited);
  if (server.exitCode === null && server.signalCode === null) server.kill('SIGKILL');
}
export async function launchQaBrowser(executablePath) {
  const server = await chromium.launchServer({ executablePath });
  const browser = await chromium.connect(server.wsEndpoint());
  return { browser, async close() {
    await bounded(browser.close()); await bounded(server.close());
    const process = server.process();
    if (process.exitCode === null && process.signalCode === null) process.kill();
  } };
}

/** Браузер для QA: CHROMIUM_PATH, установленный Chrome/Edge на Windows или Chromium Playwright в Linux. */
export function qaBrowserPath() {
  const pw = '/opt/pw-browsers';
  const bundled = existsSync(pw)
    ? readdirSync(pw).filter((d) => /^chromium-\d+$/.test(d)).map((d) => join(pw, d, 'chrome-linux64', 'chrome'))
    : [];
  const found = [process.env.CHROMIUM_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ...bundled, '/usr/bin/chromium']
    .find((p) => p && existsSync(p));
  if (!found) throw new Error('QA needs Chromium: set CHROMIUM_PATH');
  return found;
}
