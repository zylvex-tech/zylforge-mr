#!/usr/bin/env node
/**
 * Measures the real computed styles of the top header row so the responsive
 * fix is based on what the browser actually applies, not on reading CSS files
 * (three global stylesheets cascade with industrial.css winning ties).
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, '..');
const APP = path.join(REPO, 'apps', 'desktop');
const PORT = Number(process.env.ZYLFORGE_PORT ?? 4175);
const BASE = `http://127.0.0.1:${PORT}`;

const requireFromApp = createRequire(path.join(APP, 'package.json'));

function findChromium() {
  const base = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  const dirs = fs.readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  for (const d of dirs) {
    for (const rel of ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe']) {
      const p = path.join(base, d, rel);
      if (fs.existsSync(p)) return p;
    }
  }
  throw new Error('no chromium');
}

function waitForServer(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => { res.resume(); if (res.statusCode < 500) return resolve(); retry(); });
      req.on('error', retry);
      req.setTimeout(3000, () => { req.destroy(); retry(); });
    };
    const retry = () => (Date.now() > deadline ? reject(new Error('timeout')) : setTimeout(attempt, 400));
    attempt();
  });
}

const PROBE = () => {
  const row = document.querySelector('.shell-row-top');
  const gcs = (el) => (el ? getComputedStyle(el) : null);
  const r = row.getBoundingClientRect();
  const rowStyle = gcs(row);
  const out = {
    viewport: { w: document.documentElement.clientWidth, h: document.documentElement.clientHeight },
    docScrollWidth: document.documentElement.scrollWidth,
    row: {
      display: rowStyle.display,
      justifyContent: rowStyle.justifyContent,
      alignItems: rowStyle.alignItems,
      gap: rowStyle.gap,
      padding: rowStyle.padding,
      width: Math.round(r.width),
      x: Math.round(r.x),
      scrollWidth: row.scrollWidth,
      clientWidth: row.clientWidth,
      overflowX: rowStyle.overflowX,
      flexWrap: rowStyle.flexWrap,
    },
    children: [...row.children].map((el) => {
      const cs = gcs(el);
      const b = el.getBoundingClientRect();
      return {
        cls: String(el.className).slice(0, 40),
        x: Math.round(b.x),
        w: Math.round(b.width),
        flex: `${cs.flexGrow}/${cs.flexShrink}/${cs.flexBasis}`,
        minWidth: cs.minWidth,
        display: cs.display,
        overflowX: cs.overflowX,
        scrollW: el.scrollWidth,
        clientW: el.clientWidth,
        boxSizing: cs.boxSizing,
      };
    }),
  };
  const nav = document.querySelector('.main-navigation');
  if (nav) {
    const ncs = gcs(nav);
    out.nav = {
      flex: `${ncs.flexGrow}/${ncs.flexShrink}/${ncs.flexBasis}`,
      minWidth: ncs.minWidth,
      width: Math.round(nav.getBoundingClientRect().width),
      overflowX: ncs.overflowX,
      scrollWidth: nav.scrollWidth,
      clientWidth: nav.clientWidth,
      linkCount: nav.querySelectorAll('a,button').length,
      linksWidthSum: Math.round([...nav.querySelectorAll('a,button')].reduce((s, a) => s + a.getBoundingClientRect().width, 0)),
    };
  }
  const act = document.querySelector('.shell-actions');
  if (act) {
    const acs = gcs(act);
    out.actions = { flex: `${acs.flexGrow}/${acs.flexShrink}/${acs.flexBasis}`, w: Math.round(act.getBoundingClientRect().width) };
  }
  return out;
};

async function main() {
  const viteBin = path.join(APP, 'node_modules', 'vite', 'bin', 'vite.js');
  const preview = spawn(process.execPath, [viteBin, 'preview', '--port', String(PORT), '--strictPort'], { cwd: APP, stdio: 'ignore' });
  let browser;
  try {
    await waitForServer(BASE);
    const { chromium } = requireFromApp('playwright');
    browser = await chromium.launch({ headless: true, executablePath: findChromium(), args: ['--use-gl=swiftshader', '--enable-webgl'] });

    for (const [w, h] of [[1920, 1080], [1440, 900], [1366, 768], [1280, 720], [1024, 768]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/#/app/workspace`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.shell-row-top', { state: 'visible', timeout: 15000 });
      await page.waitForTimeout(400);
      const res = await page.evaluate(PROBE);
      console.log(`\n════ ${w}x${h} ════`);
      console.log(`  doc scrollWidth=${res.docScrollWidth} clientWidth=${res.viewport.w} overflow=${res.docScrollWidth - res.viewport.w}`);
      console.log(`  row: display=${res.row.display} justify=${res.row.justifyContent} wrap=${res.row.flexWrap} gap=${res.row.gap} padding=${res.row.padding}`);
      console.log(`      width=${res.row.width} x=${res.row.x} scrollW=${res.row.scrollWidth} clientW=${res.row.clientWidth} overflowX=${res.row.overflowX}`);
      res.children.forEach((c) => console.log(`      • ${c.cls.padEnd(38)} x=${String(c.x).padStart(5)} w=${String(c.w).padStart(4)} flex=${c.flex} minW=${c.minWidth} disp=${c.display}`));
      if (res.nav) console.log(`  nav: flex=${res.nav.flex} minW=${res.nav.minWidth} w=${res.nav.width} overflowX=${res.nav.overflowX} scrollW=${res.nav.scrollWidth} clientW=${res.nav.clientWidth} links=${res.nav.linkCount} linksW=${res.nav.linksWidthSum}`);
      if (res.actions) console.log(`  actions: flex=${res.actions.flex} w=${res.actions.w}`);
      await ctx.close();
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    preview.kill();
  }
}

main().catch((e) => { console.error('PROBE ERROR:', e); process.exitCode = 2; });
