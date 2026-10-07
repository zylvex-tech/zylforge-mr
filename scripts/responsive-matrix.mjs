#!/usr/bin/env node
/**
 * §15 Responsive acceptance matrix — 11 surfaces × 6 mandated resolutions.
 *
 * Drives a real browser against the Vite preview of the PRODUCTION bundle
 * (`apps/desktop/dist`), i.e. the same artefact the desktop app embeds.
 *
 * Every check is measured from the live DOM — geometry, stacking order and
 * hit-testing — never inferred from CSS inspection alone.
 *
 * Why this is a standalone driver and not a Playwright test file:
 *   the repo declares `playwright ^1.62.1` (the automation LIBRARY) but never
 *   declared `@playwright/test` (the runner), so `playwright.config.ts` and
 *   `npx playwright test` cannot resolve a test runner. That is a pre-existing
 *   harness gap; rather than mutate a clean package.json to paper over it, this
 *   driver consumes the dependency that is actually installed.
 *
 * Classification for any failure reported here:
 *   NEW         introduced by this UX pass
 *   PREEXISTING present before this pass (baseline defect)
 *   HARNESS     the measurement itself could not be taken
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
const EVIDENCE = path.join(REPO, 'evidence', 'responsive');
const PORT = Number(process.env.ZYLFORGE_PORT ?? 4173);
const BASE = `http://127.0.0.1:${PORT}`;

/** The 11 surfaces named by §15 (workspace, projects, engineering, ai,
 *  education, institution, collaboration, immersive, integrations, settings)
 *  plus the sketch route exposed during Wave C.
 *  Paths are the ones App.tsx actually declares: Projects is /app/projects
 *  (not /app/workspace/projects) and the Immersive surface is /app/xr. */
const SURFACES = [
  ['workspace', '/app/workspace'],
  ['projects', '/app/projects'],
  ['engineering', '/app/engineering'],
  ['sketch', '/app/engineering/sketch'],
  ['ai', '/app/ai'],
  ['education', '/app/education'],
  ['institution', '/app/institution'],
  ['collaboration', '/app/collaboration'],
  ['immersive', '/app/xr'],
  ['integrations', '/app/integrations'],
  ['settings', '/app/settings'],
];

/**
 * The six resolutions mandated by §15, plus two probes:
 *   1400x900 — the width `tauri.conf.json` actually gives the desktop window
 *              (measured: native content is exactly 1400px wide). Without it
 *              the mandated 1366/1440 pair straddles the 1367-1439px range
 *              that no media query covers, so the shipped default would never
 *              have been measured at all.
 *   1430x900 — locates the upper edge of that untested band.
 *   1536x792 — the maximized-desktop client size actually observed on the
 *              running binary (1920 physical @125% scaling = 1536 logical,
 *              minus the taskbar). Not a synthetic size: it is what the app
 *              occupies when a user maximizes it.
 */
const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1600x900', width: 1600, height: 900 },
  { name: '1536x792', width: 1536, height: 792, probe: true },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1430x900', width: 1430, height: 900, probe: true },
  { name: '1400x900', width: 1400, height: 900, probe: true },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1024x768', width: 1024, height: 768 },
];

const requireFromApp = createRequire(path.join(APP, 'package.json'));

function findChromium() {
  const base = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  const dirs = fs
    .readdirSync(base)
    .filter((d) => /^chromium-\d+$/.test(d))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  for (const d of dirs) {
    for (const rel of [
      'chrome-win64/chrome.exe', // playwright ≥1.5x windows layout
      'chrome-win/chrome.exe', // older windows layout
      'chrome-linux/chrome',
      'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
    ]) {
      const p = path.join(base, d, rel);
      if (fs.existsSync(p)) return p;
    }
  }
  throw new Error(`no chromium executable under ${base}`);
}

function waitForServer(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) return resolve();
        retry();
      });
      req.on('error', retry);
      req.setTimeout(3000, () => {
        req.destroy();
        retry();
      });
    };
    const retry = () => {
      if (Date.now() > deadline) return reject(new Error(`server not ready: ${url}`));
      setTimeout(attempt, 400);
    };
    attempt();
  });
}

/**
 * Runs inside the page. Returns measured problems plus a probe record so the
 * evidence file shows *what was measured*, not just pass/fail.
 */
function auditInPage() {
  const problems = [];
  const probe = {};
  const de = document.documentElement;
  const vw = de.clientWidth;
  const vh = de.clientHeight;

  const R = (el) => {
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
  };
  const shown = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  };
  const overlap = (a, b) => !(a.right <= b.x + 1 || b.right <= a.x + 1 || a.bottom <= b.y + 1 || b.bottom <= a.y + 1);
  const inside = (r) => r.x >= -1 && r.right <= vw + 1 && r.y >= -1 && r.bottom <= vh + 1;
  const nameOf = (el) => {
    const al = el.getAttribute('aria-label');
    if (al && al.trim()) return al.trim();
    const t = el.getAttribute('title');
    if (t && t.trim()) return t.trim();
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const n = document.getElementById(lb);
      if (n && n.textContent.trim()) return n.textContent.trim();
    }
    return (el.textContent || '').trim();
  };
  const push = (check, detail) => problems.push({ check, detail });

  // ── 1. no horizontal page overflow ────────────────────────────────────────
  probe.scrollWidth = de.scrollWidth;
  probe.clientWidth = vw;
  if (de.scrollWidth > vw + 1) push('HORIZONTAL_PAGE_OVERFLOW', `scrollWidth=${de.scrollWidth} clientWidth=${vw}`);

  // ── 2/3/4. header collisions ──────────────────────────────────────────────
  const topRow = document.querySelector('.shell-row-top');
  const botRow = document.querySelector('.shell-row-bottom');
  const cluster = [];
  const add = (el, sel) => el && cluster.push({ sel, el, r: R(el) });

  if (topRow) {
    topRow.querySelectorAll(':scope > *').forEach((el, i) => add(el, `top[${i}].${String(el.className).split(' ')[0]}`));
    const actions = topRow.querySelector('.shell-actions');
    if (actions) actions.querySelectorAll(':scope > *').forEach((el, i) => add(el, `.shell-actions>[${i}].${String(el.className).split(' ')[0]}`));
  }
  if (botRow) botRow.querySelectorAll(':scope > *').forEach((el, i) => add(el, `bottom[${i}].${String(el.className).split(' ')[0]}`));

  const shownCluster = cluster.filter((c) => shown(c.el));
  probe.headerControls = shownCluster.length;

  for (let i = 0; i < shownCluster.length; i++) {
    for (let j = i + 1; j < shownCluster.length; j++) {
      const a = shownCluster[i];
      const b = shownCluster[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (overlap(a.r, b.r)) push('HEADER_COLLISION', `${a.sel} ∩ ${b.sel}`);
    }
  }
  let inaccessible = 0;
  const inaccessibleSamples = [];
  shownCluster.forEach((c) => {
    if (!inside(c.r)) push('HEADER_CONTROL_OFFSCREEN', `${c.sel} ${JSON.stringify(c.r)}`);
    const interactive = c.el.matches('button,a,[role="button"],[tabindex]') || c.el.querySelector('button,a,[role="button"]');
    if (interactive && !nameOf(c.el)) {
      inaccessible++;
      if (inaccessibleSamples.length < 5) inaccessibleSamples.push(c.sel);
    }
  });
  if (inaccessible) push('INACCESSIBLE_CONTROL', `${inaccessible} unnamed: ${inaccessibleSamples.join(', ')}`);

  // ── 3. experience control (Guided/Professional owner concern) ─────────────
  const exp = document.querySelector('.experience-switcher-btn');
  if (!exp) push('EXPERIENCE_CONTROL_MISSING', 'no .experience-switcher-btn');
  else {
    const er = R(exp);
    probe.experience = er;
    if (!shown(exp)) push('EXPERIENCE_CONTROL_HIDDEN', JSON.stringify(er));
    if (!inside(er)) push('EXPERIENCE_CONTROL_OFFSCREEN', JSON.stringify(er));
    const hit = document.elementFromPoint(er.x + er.w / 2, er.y + er.h / 2);
    if (hit && !exp.contains(hit)) push('EXPERIENCE_CONTROL_OCCLUDED', `${hit.tagName}.${String(hit.className).split(' ')[0]}`);
  }

  // ── 4. account control reachable ──────────────────────────────────────────
  const acct = document.querySelector('.shell-auth-btn');
  if (acct && shown(acct)) {
    const ar = R(acct);
    if (!inside(ar)) push('ACCOUNT_OFFSCREEN', JSON.stringify(ar));
    const hit = document.elementFromPoint(ar.x + ar.w / 2, ar.y + ar.h / 2);
    if (hit && !acct.contains(hit)) push('ACCOUNT_OCCLUDED', `${hit.tagName}.${String(hit.className).split(' ')[0]}`);
  }

  // ── 6. no clipped critical text ───────────────────────────────────────────
  const critical = document.querySelectorAll('h1,h2,h3,h4,.nav-link,.context-chip,label,button,th,.experience-switcher-value,.status-badge');
  let clipped = 0;
  const clippedSamples = [];
  critical.forEach((el) => {
    if (!shown(el)) return;
    // .sr-only text is intentionally clipped to 1x1 for screen readers —
    // flagging it as "clipped critical text" would be a measurement error.
    if (el.classList.contains('sr-only') || el.closest('.sr-only')) return;
    const cs = getComputedStyle(el);
    const horizontal = cs.overflowX !== 'auto' && cs.overflowX !== 'scroll' && el.scrollWidth > el.clientWidth + 1;
    const vertical = cs.overflow === 'hidden' && el.scrollHeight > el.clientHeight + 2;
    if (horizontal || vertical) {
      clipped++;
      if (clippedSamples.length < 4) {
        clippedSamples.push(`${String(el.className || el.tagName).slice(0, 28)}"${(el.textContent || '').trim().slice(0, 30)}" ${horizontal ? 'W' : ''}${vertical ? 'H' : ''} ${el.scrollWidth}/${el.clientWidth},${el.scrollHeight}/${el.clientHeight}`);
      }
    }
  });
  probe.clipped = clipped;
  if (clipped) push('CLIPPED_CRITICAL_TEXT', `${clipped} el → ${clippedSamples.join(' | ')}`);

  // ── 7. Copilot rail geometry ──────────────────────────────────────────────
  const header = document.querySelector('.shell-header');
  const headerBottom = header ? Math.round(header.getBoundingClientRect().bottom) : 0;
  probe.headerBottom = headerBottom;
  const rail = document.querySelector('.ai-context-sidebar');
  if (rail && shown(rail)) {
    const rr = R(rail);
    probe.rail = rr;
    if (rr.y < headerBottom - 1) push('RAIL_OVERLAPS_HEADER', `rail.top=${rr.y} header.bottom=${headerBottom}`);
    if (rr.right > vw + 1) push('RAIL_OFFSCREEN', JSON.stringify(rr));
  }
  const collapsed = document.querySelector('.ai-sidebar-collapsed');
  if (collapsed && shown(collapsed)) {
    const cr = R(collapsed);
    probe.affordance = cr;
    if (cr.y < headerBottom - 1) push('RAIL_AFFORDANCE_OVERLAPS_HEADER', `top=${cr.y} header.bottom=${headerBottom}`);
    if (!inside(cr)) push('RAIL_AFFORDANCE_OFFSCREEN', JSON.stringify(cr));
    const hit = document.elementFromPoint(cr.x + cr.w / 2, cr.y + cr.h / 2);
    if (hit && !collapsed.contains(hit)) push('RAIL_AFFORDANCE_OCCLUDED', `${hit.tagName}.${String(hit.className).split(' ')[0]}`);
  }

  // ── 11. navigation usable; scrolls instead of clipping ────────────────────
  const nav = document.querySelector('.main-navigation');
  if (!nav) push('NAV_MISSING', 'no .main-navigation');
  else {
    const links = [...nav.querySelectorAll('a,button')];
    probe.navLinks = links.length;
    if (!links.some(shown)) push('NAV_UNUSABLE', `${links.length} links, 0 visible`);
    const ncs = getComputedStyle(nav);
    if (nav.scrollWidth > nav.clientWidth + 1 && ncs.overflowX !== 'auto' && ncs.overflowX !== 'scroll') {
      push('NAV_CLIPPED_NOT_SCROLLABLE', `scrollWidth=${nav.scrollWidth} clientWidth=${nav.clientWidth} overflowX=${ncs.overflowX}`);
    }
  }

  // ── 10. tables adapt or scroll intentionally ──────────────────────────────
  document.querySelectorAll('table').forEach((t) => {
    if (!shown(t)) return;
    let p = t.parentElement;
    let scrollable = false;
    while (p && p !== document.body) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === 'auto' || ox === 'scroll') { scrollable = true; break; }
      p = p.parentElement;
    }
    if (t.scrollWidth > t.clientWidth + 1 && !scrollable) push('TABLE_CLIPPED_UNSCROLLABLE', `scrollWidth=${t.scrollWidth} clientWidth=${t.clientWidth}`);
  });

  probe.vw = vw;
  probe.vh = vh;
  return { problems, probe };
}

function formAuditInPage() {
  const fields = [...document.querySelectorAll('input,select,textarea')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  let blocked = 0;
  const samples = [];
  for (const f of fields.slice(0, 40)) {
    const r = f.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && hit !== f && !f.contains(hit)) {
      blocked++;
      if (samples.length < 3) samples.push(`${f.tagName}.${String(hit.className).split(' ')[0]}`);
    }
  }
  return { total: fields.length, blocked, samples };
}

async function main() {
  fs.mkdirSync(EVIDENCE, { recursive: true });
  fs.rmSync(path.join(EVIDENCE, 'matrix.json'), { force: true });

  const viteBin = path.join(APP, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) throw new Error(`vite not found at ${viteBin}`);

  console.log(`[1/4] starting vite preview of the production bundle on :${PORT}`);
  const preview = spawn(process.execPath, [viteBin, 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: APP,
    stdio: 'ignore',
    detached: false,
  });
  let browser;
  try {
    await waitForServer(BASE);
    console.log('[2/4] preview ready');

    const { chromium } = requireFromApp('playwright');
    const executablePath = findChromium();
    console.log(`[3/4] launching chromium from ${executablePath}`);
    browser = await chromium.launch({
      headless: true,
      executablePath,
      args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-certificate-errors', '--disable-gpu-sandbox'],
    });

    const records = [];
    console.log(`[4/4] running ${VIEWPORTS.length} viewports × ${SURFACES.length} surfaces\n`);

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      const dir = path.join(EVIDENCE, vp.name);
      fs.mkdirSync(dir, { recursive: true });

      for (const [surface, route] of SURFACES) {
        const problems = [];
        let probe = {};
        try {
          await page.goto(`${BASE}/#${route}`, { waitUntil: 'domcontentloaded', timeout: 20_000 });
          // HashRouter: make the route application-side explicit rather than
          // assuming a hash-only navigation re-rendered the shell.
          await page.evaluate((r) => { if (location.hash !== `#${r}`) location.hash = `#${r}`; }, route);
          await page.waitForSelector('.shell-header', { state: 'visible', timeout: 15_000 });
          await page.waitForTimeout(650);

          const res = await page.evaluate(auditInPage);
          problems.push(...res.problems);
          probe = res.probe;

          // ── §15: Copilot rail collapse must work ──────────────────────────
          const toggle = page.locator('.ai-sidebar-collapsed');
          if (await toggle.count()) {
            await toggle.first().click();
            await page.waitForTimeout(450);
            const railCount = await page.locator('.ai-context-sidebar').count();
            const railVisible = railCount ? await page.locator('.ai-context-sidebar').first().isVisible() : false;
            if (!railVisible) {
              problems.push({ check: 'RAIL_DID_NOT_OPEN', detail: 'affordance clicked, rail not visible' });
            } else {
              const margin = await page.evaluate(() => getComputedStyle(document.querySelector('.shell-content')).marginRight);
              if (margin !== '286px') problems.push({ check: 'RAIL_DID_NOT_RECLAIM_WIDTH', detail: `margin-right=${margin} (expected 286px)` });
              const opened = await page.evaluate(auditInPage);
              opened.problems.filter((p) => p.check.startsWith('RAIL')).forEach((p) => problems.push(p));
              const close = page.locator('.ai-sidebar-icon');
              if (await close.count()) {
                await close.first().click();
                await page.waitForTimeout(400);
                const marginAfter = await page.evaluate(() => getComputedStyle(document.querySelector('.shell-content')).marginRight);
                if (marginAfter !== '0px') problems.push({ check: 'RAIL_DID_NOT_COLLAPSE', detail: `margin-right=${marginAfter} (expected 0px)` });
              } else {
                problems.push({ check: 'RAIL_NO_CLOSE_AFFORDANCE', detail: '.ai-sidebar-icon absent' });
              }
            }
          } else {
            problems.push({ check: 'RAIL_NO_AFFORDANCE', detail: '.ai-sidebar-collapsed absent' });
          }

          // ── §15: dialogs stay inside the viewport ─────────────────────────
          const expBtn = page.locator('.experience-switcher-btn');
          if (await expBtn.count()) {
            await expBtn.first().click();
            await page.waitForTimeout(300);
            const menu = page.locator('.experience-menu');
            if (await menu.count()) {
              const inView = await menu.first().evaluate((el) => {
                const r = el.getBoundingClientRect();
                return r.x >= -1 && r.right <= document.documentElement.clientWidth + 1 &&
                       r.y >= -1 && r.bottom <= document.documentElement.clientHeight + 1;
              });
              if (!inView) problems.push({ check: 'DIALOG_OUTSIDE_VIEWPORT', detail: 'experience menu' });
            } else {
              problems.push({ check: 'DIALOG_DID_NOT_OPEN', detail: 'experience menu absent after click' });
            }
            await page.keyboard.press('Escape');
            await page.waitForTimeout(200);
          } else {
            problems.push({ check: 'EXPERIENCE_CONTROL_MISSING_AT_INTERACTION', detail: 'no .experience-switcher-btn to click' });
          }

          // ── §15: forms remain operable ────────────────────────────────────
          if (surface === 'settings' || surface === 'integrations') {
            const form = await page.evaluate(formAuditInPage);
            if (form.total && form.blocked) {
              problems.push({ check: 'FORM_CONTROL_OBSCURED', detail: `${form.blocked}/${form.total} covered (${form.samples.join(', ')})` });
            }
            probe.formFields = form.total;
          }

          probe.pageLabel = await page
            .evaluate(() => (document.querySelector('.shell-content')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 110))
            .catch(() => '');
        } catch (err) {
          // Distinguish "route never rendered a shell" (product) from
          // "we could not measure it" (harness) by recording where we ended up.
          const diag = await page
            .evaluate(() => ({
              hash: location.hash,
              hasShell: !!document.querySelector('.shell-header'),
              hasContent: !!document.querySelector('.shell-content'),
              body: (document.body?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 220),
            }))
            .catch(() => null);
          problems.push({
            check: 'NAV_FAILED_TO_RENDER',
            detail: `${String(err && err.message ? err.message : err).split('\n')[0].slice(0, 90)} | ${JSON.stringify(diag)}`,
          });
        }

        await page.screenshot({ path: path.join(dir, `${surface}.png`), fullPage: false }).catch(() => {});

        const record = { surface, route, viewport: vp.name, probe, problems };
        records.push(record);
        fs.appendFileSync(path.join(EVIDENCE, 'matrix.json'), JSON.stringify(record) + '\n');

        const flag = problems.length ? 'FAIL' : ' ok ';
        console.log(`  [${flag}] ${vp.name.padEnd(10)} ${surface.padEnd(14)} ${problems.length ? '' : `header=${probe.headerBottom ?? '?'}px controls=${probe.headerControls ?? '?'} clipped=${probe.clipped ?? '?'}`}`);
        problems.forEach((p) => console.log(`           ${p.check}: ${p.detail}`));
      }
      await context.close();
    }

    // ── summary ───────────────────────────────────────────────────────────
    const total = records.length;
    const failing = records.filter((r) => r.problems.length);
    const byCheck = {};
    failing.forEach((r) => r.problems.forEach((p) => { byCheck[p.check] = (byCheck[p.check] || 0) + 1; }));

    console.log('\n════════════ RESPONSIVE MATRIX SUMMARY ════════════');
    console.log(`  cases      : ${total} (${VIEWPORTS.length} viewports × ${SURFACES.length} surfaces)`);
    console.log(`  clean      : ${total - failing.length}`);
    console.log(`  with issues: ${failing.length}`);
    console.log('  screenshots: ' + path.relative(REPO, EVIDENCE));
    const checks = Object.entries(byCheck).sort((a, b) => b[1] - a[1]);
    if (checks.length) {
      console.log('  issues by check:');
      checks.forEach(([c, n]) => console.log(`    ${String(n).padStart(3)}  ${c}`));
    } else {
      console.log('  issues by check: none');
    }
    console.log('═══════════════════════════════════════════════════');

    await browser.close();
    browser = null;
    process.exitCode = failing.length ? 1 : 0;
  } finally {
    if (browser) await browser.close().catch(() => {});
    preview.kill();
  }
}

main().catch((err) => {
  console.error('DRIVER ERROR:', err);
  process.exitCode = 2;
});
