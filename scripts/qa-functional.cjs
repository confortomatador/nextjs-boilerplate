/* eslint-disable @typescript-eslint/no-require-imports -- plain Node QA script */
/**
 * Functional QA against a running production build.
 *   npx next build && npx next start -p 3100
 *   node scripts/qa-functional.cjs <output dir>        (BASE_URL overrides http://localhost:3100)
 * Selectors are the stable data-testids listed in docs/DESIGN.md §4.
 * Prints one PASS/FAIL line per check and exits 1 if anything failed.
 */
const { chromium } = require('playwright');
const SP = process.argv[2] || require('os').tmpdir();
const BASE = process.env.BASE_URL || 'http://localhost:3100';
require('fs').mkdirSync(SP + '/shots', { recursive: true });
const R = [];
const NOTES = [];
const ok = (name, cond, extra = '') => R.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
const t = (id) => `[data-testid="${id}"]`;
/** The only tolerated console error: the honest 503 from /api/contact when no connector is configured. */
/**
 * /api/contact rate-limits per client address (5 requests / 10 min, in memory). Each run identifies itself with its
 * own documentation-range address so that repeated runs against the same server do not trip the limit.
 */
const RUN_IP = `198.51.100.${1 + Math.floor(Math.random() * 250)}`;
const XFF = { 'x-forwarded-for': RUN_IP };
const isExpected503 = (m) => /status of 503/.test(m);

const HANDLES = ['@ofcbarcelona', '@ediqueixinho', '@ftw.com.br', '@michael_calasans', '@gummy', '@pahtty_', '@recordoficial', '@eumariabrasileira', '@adudalacerda', '@suellensouz', '@oticasprevent', '@yuditamashiro', '@bancodf', '@redeglobo', '@lucianohuck', '@geracaodevalor', '@flavioaugustogv', '@larisalvadorofc', '@hugompmendes', '@gelaterialaverde'];
const MISSION = 'Dar voz a criadores autênticos e criar conexões estratégicas entre pessoas e marcas.';
const VISION = 'Ser referência em comunicação humanizada e estratégica para influenciadores e marcas que querem mais que alcance: querem relevância.';
const VALUES = ['Autenticidade', 'Resultado com propósito', 'Respeito à voz de cada criador', 'Representatividade'];
const SECTION_IDS = ['inicio', 'projetos', 'solucoes', 'creator-economy', 'echo-os', 'sports', 'sobre', 'signal-lab', 'contato', 'faq'];

/** Collapses whitespace (incl. nbsp and forced line breaks) so verbatim strings can be compared. */
const flat = (s) => s.replace(/[\s ]+/g, ' ');
const pageText = async (page) => flat(await page.evaluate(() => document.body.textContent || ''));

/** Waits until the scroll position has been still for ~300ms (Lenis or native). */
async function settle(page, max = 5000) {
  await page.evaluate(
    (maxMs) =>
      new Promise((res) => {
        let last = window.scrollY;
        let still = 0;
        const t0 = performance.now();
        const tick = () => {
          if (Math.abs(window.scrollY - last) < 1) still += 1;
          else still = 0;
          last = window.scrollY;
          if (still > 18 || performance.now() - t0 > maxMs) res();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    max,
  );
}

(async () => {
  const b = await chromium.launch();

  // ---------------------------------------------------------------- Desktop
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, extraHTTPHeaders: XFF });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push('PAGEERROR ' + String(e)));
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);

  // Content
  const text = await pageText(p);
  ok('Missão verbatim', text.includes(MISSION));
  ok('Visão verbatim', text.includes(VISION));
  for (const v of VALUES) ok(`Valor: ${v}`, text.includes(v));
  ok('All 20 handles present', HANDLES.every((h) => text.includes(h)), HANDLES.filter((h) => !text.includes(h)).join(','));
  ok('10 cases rendered', (await p.locator(t('work-row')).count()) === 10);
  ok('7 verticals in constellation', (await p.locator(t('vertical-trigger')).count()) === 7);
  ok('Single h1', (await p.locator('h1').count()) === 1);
  ok('h1 is inside the hero', (await p.locator(`${t('hero')} h1`).count()) === 1);
  const missingIds = await p.evaluate((ids) => ids.filter((id) => !document.getElementById(id)), SECTION_IDS);
  ok('All section ids present', missingIds.length === 0, missingIds.join(','));
  ok('main#conteudo landmark', (await p.locator('main#conteudo').count()) === 1);
  ok('Primary CTA label is "Começar um projeto"', (await p.locator('a[href="#contato"]', { hasText: 'Começar um projeto' }).count()) >= 3);

  // Lenis on a fine pointer, auto mode
  ok('Lenis active in auto mode (desktop)', await p.evaluate(() => document.documentElement.classList.contains('lenis')));

  // Header nav anchors
  const navLinks = p.locator('header nav[aria-label="Principal"] a');
  const navCount = await navLinks.count();
  ok('Header nav has links', navCount >= 4, `count=${navCount}`);
  for (let i = 0; i < navCount; i++) {
    const href = await navLinks.nth(i).getAttribute('href');
    await navLinks.nth(i).click();
    await settle(p);
    const top = await p.evaluate((h) => document.querySelector(h)?.getBoundingClientRect().top ?? 9999, href);
    ok(`Header nav ${href} scrolls to its section`, top > -40 && top < 320, `top=${Math.round(top)}`);
  }
  await p.locator('header a[data-track-cta="header"]').click();
  await settle(p);
  const ctaTop = await p.evaluate(() => document.querySelector('#contato').getBoundingClientRect().top);
  ok('Header CTA scrolls to #contato', ctaTop > -40 && ctaTop < 320, `top=${Math.round(ctaTop)}`);

  // Footer / in-page links are not dead
  const dead = await p.evaluate(() =>
    [...document.querySelectorAll('a[href^="#"]')]
      .map((a) => a.getAttribute('href'))
      .filter((h) => h.length > 1 && !document.getElementById(decodeURIComponent(h.slice(1)))),
  );
  ok('Every in-page href has a matching id', dead.length === 0, [...new Set(dead)].join(','));
  const footerHrefs = await p.locator('footer a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  ok('Footer has links', footerHrefs.length >= 8 && footerHrefs.every((h) => h && h !== '#'), `count=${footerHrefs.length}`);
  const priv = await ctx.request.get(BASE + '/privacidade');
  ok('Footer /privacidade resolves', footerHrefs.includes('/privacidade') && priv.status() === 200, `status=${priv.status()}`);
  const footLab = p.locator('footer a[href="#signal-lab"]');
  await footLab.scrollIntoViewIfNeeded();
  await footLab.click();
  await settle(p);
  const labTop = await p.evaluate(() => document.querySelector('#signal-lab').getBoundingClientRect().top);
  ok('Footer link #signal-lab scrolls to the lab', labTop > -40 && labTop < 320, `top=${Math.round(labTop)}`);

  // Verticals: keyboard + CTA
  const trig = p.locator(t('vertical-trigger'));
  const openName = async () => flat(await p.locator(`${t('vertical-trigger')}[aria-expanded="true"]`).first().innerText());
  await trig.first().scrollIntoViewIfNeeded();
  await trig.first().focus();
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(350);
  ok('Verticals ArrowRight selects 02', (await openName()).includes('Afiliados e TikTok Shop'), await openName());
  await p.keyboard.press('End');
  await p.waitForTimeout(350);
  ok('Verticals End selects 07', (await openName()).includes('Mídia e canais'), await openName());
  ok('Exactly one vertical panel visible', (await p.locator(`${t('vertical-panel')}:visible`).count()) === 1);
  await p.locator(`${t('vertical-cta')}:visible`).click();
  await settle(p);

  // Work graph
  await p.locator(t('work-mode-graph')).scrollIntoViewIfNeeded();
  await p.locator(t('work-mode-graph')).click();
  ok('Graph mode pressed', (await p.locator(t('work-mode-graph')).getAttribute('aria-pressed')) === 'true');
  ok('20 graph participants', (await p.locator(t('graph-participant')).count()) === 20);
  await p.locator(t('graph-participant'), { hasText: '@michael_calasans' }).click();
  const out = flat(await p.locator(t('graph-output')).innerText());
  ok('Graph: shared node @michael_calasans → Case 02 + Case 04', out.includes('Case 02') && out.includes('Case 04'), out.slice(0, 80));
  await p.locator(`${t('graph-output')} a`, { hasText: 'Case 04' }).click();
  await p.waitForTimeout(900);
  ok('Graph link returns to editorial', (await p.locator(`${t('work-row')}:visible`).count()) === 10);
  ok('Graph link focuses Case 04', await p.evaluate(() => !!document.activeElement?.closest('#case-04')));

  // Echo OS tabs
  const tab = p.locator(t('os-tab')).first();
  await tab.scrollIntoViewIfNeeded();
  await tab.focus();
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(200);
  ok('Echo OS arrow moves to Radar', flat(await p.locator(`${t('os-tab')}[aria-selected="true"]`).innerText()).includes('Radar'));
  ok('Echo OS: one panel visible', (await p.locator(`${t('os-panel')}:visible`).count()) === 1);
  ok('Echo OS demo label present', (await pageText(p)).toLowerCase().includes('dados de exemplo'));

  // Signal Lab
  await p.locator(t('lab-input')).scrollIntoViewIfNeeded();
  await p.locator(t('lab-submit')).click();
  ok('Signal Lab empty validation', await p.locator(t('lab-error')).isVisible());
  await p.fill(t('lab-input'), 'Echo Digital');
  await p.locator(t('lab-submit')).click();
  await p.waitForTimeout(900);
  const params1 = flat(await p.locator(t('lab-params')).innerText());
  const png1 = await p.locator(t('lab-canvas')).evaluate((c) => c.toDataURL().length);
  await p.locator(t('lab-submit')).click();
  await p.waitForTimeout(900);
  const params2 = flat(await p.locator(t('lab-params')).innerText());
  ok('Signal Lab generates params', /\d/.test(params1), params1);
  ok('Signal Lab deterministic', params1 === params2 && png1 > 1000, params1);
  await p.locator(t('lab-canvas')).screenshot({ path: `${SP}/shots/lab.png` });

  // Contact flow
  const form = p.locator(t('contact-form'));
  await form.scrollIntoViewIfNeeded();
  const presetAudience = await p.locator('input[name=audience]:checked').count();
  await p.locator(t('contact-next')).click();
  await p.waitForTimeout(150);
  if (!presetAudience) {
    ok('Step 1 validation blocks', await p.locator('#err-audience').isVisible());
    ok('Step 1 focus on first invalid field', await p.evaluate(() => document.activeElement?.getAttribute('data-field') === 'audience'));
    await form.locator('label', { hasText: 'Sou marca' }).click();
    await p.locator(t('contact-next')).click();
    await p.waitForTimeout(150);
  } else {
    ok('Step 1 validation blocks', false, 'audience was unexpectedly preset');
  }
  ok('Step 2 reached', (await form.locator('[aria-current="step"]').innerText()).includes('Objetivo'));
  ok('Vertical preset from constellation CTA (Mídia e canais)', await p.locator('input[name=verticals][value=midia]').isChecked());
  await p.locator(t('contact-next')).click();
  await p.waitForTimeout(150);
  ok('Step 2 validation (goal)', await p.locator('#err-goal').isVisible());
  ok('Step 2 focus on #f-goal', await p.evaluate(() => document.activeElement?.id === 'f-goal'));
  await p.selectOption('#f-goal', { index: 2 });
  await p.locator(t('contact-next')).click();
  await p.waitForTimeout(150);
  ok('Step 3 reached', (await form.locator('[aria-current="step"]').innerText()).includes('Contato'));
  ok('Step 3 opens clean (no errors, nothing invalid, focus on the step heading)', await p.evaluate(() => {
    const f = document.querySelector('[data-testid="contact-form"]');
    const visibleErr = [...f.querySelectorAll('[id^="err-"]')].filter((e) => e.textContent.trim() && e.getClientRects().length).length;
    return visibleErr === 0 && f.querySelectorAll('[aria-invalid="true"]').length === 0 && /^H[1-6]$/.test(document.activeElement?.tagName || '');
  }));
  await p.locator(t('contact-submit')).click();
  await p.waitForTimeout(250);
  const errCount = await form.locator('[id^="err-"]:visible').count();
  ok('Step 3 validation shows errors', errCount >= 4, `errors=${errCount}`);
  ok('Focus moved to first invalid field', await p.evaluate(() => document.activeElement?.id === 'f-name'));
  await p.fill('#f-name', 'Teste QA');
  await p.fill('#f-company', 'Empresa QA');
  await p.fill('#f-email', 'qa@example.com');
  await p.fill('#f-msg', 'Mensagem de teste do QA automatizado.');
  // The native checkbox is visually hidden behind its styled label: operate it from the keyboard.
  await p.focus('input[data-field=consent]');
  await p.keyboard.press('Space');
  ok('Consent checkbox toggles from the keyboard', await p.isChecked('input[data-field=consent]'));
  const [resp] = await Promise.all([p.waitForResponse((r) => r.url().includes('/api/contact')), p.locator(t('contact-submit')).click()]);
  const status = resp.status();
  if (status === 503) {
    await p.waitForSelector(t('contact-fallback'), { timeout: 8000 });
    const done = flat(await p.locator(t('contact-fallback')).innerText());
    ok('No connector → honest fallback (not "sent")', done.includes('ainda não foi enviada') && !done.includes('Sinal recebido'));
    const briefing = await p.inputValue(t('briefing-output'));
    ok('Briefing contains data', briefing.includes('Empresa QA') && briefing.includes('Teste QA') && briefing.includes('qa@example.com'));
    await p.locator(t('contact-fallback')).screenshot({ path: `${SP}/shots/fallback.png` });
  } else {
    ok('No connector → honest fallback (not "sent")', false, `expected 503 from /api/contact with no connector configured, got ${status}`);
  }

  const expected = errs.filter(isExpected503);
  const real = errs.filter((e) => !isExpected503(e));
  if (expected.length) NOTES.push(`NOTE  console shows the expected 503 from /api/contact (no connector configured) ×${expected.length} — not counted as a failure`);
  ok('No console errors (desktop)', real.length === 0, real.join(' | ').slice(0, 600));
  await ctx.close();

  // ---------------------------------------------------------------- FAQ (fresh page, keyboard)
  const fctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const fp = await fctx.newPage();
  await fp.goto(BASE + '/', { waitUntil: 'networkidle' });
  const faqItems = fp.locator(t('faq-item'));
  ok('9 FAQ items', (await faqItems.count()) === 9, `count=${await faqItems.count()}`);
  const faqBtn = faqItems.first().locator('button').first();
  await faqBtn.scrollIntoViewIfNeeded();
  await faqBtn.focus();
  ok('FAQ closed by default', (await faqBtn.getAttribute('aria-expanded')) === 'false');
  await fp.keyboard.press('Enter');
  await fp.waitForTimeout(700);
  const faqPanel = faqItems.first().locator('[role=region]');
  ok('FAQ opens with keyboard (Enter)', (await faqBtn.getAttribute('aria-expanded')) === 'true' && (await faqPanel.isVisible()) && (await faqPanel.innerText()).trim().length > 20);
  await fp.keyboard.press('Space');
  await fp.waitForTimeout(700);
  ok('FAQ closes with keyboard (Space)', (await faqBtn.getAttribute('aria-expanded')) === 'false');
  ok('FAQ JSON-LD present', (await fp.locator('script[type="application/ld+json"]').evaluateAll((s) => s.filter((x) => x.textContent.includes('FAQPage')).length)) === 1);
  await fctx.close();

  // ---------------------------------------------------------------- API
  const api = await b.newContext({ extraHTTPHeaders: XFF });
  const r1 = await api.request.post(BASE + '/api/contact', { data: { name: 'x' } });
  ok('API invalid → 422', r1.status() === 422, `status=${r1.status()}`);
  const r2 = await api.request.post(BASE + '/api/contact', { data: { website: 'bot' } });
  ok('API honeypot → silent 200', r2.status() === 200, `status=${r2.status()}`);
  // Rate limit: the 6th+ request in the window from one address is refused.
  const rl = await b.newContext({ extraHTTPHeaders: { 'x-forwarded-for': `203.0.113.${1 + Math.floor(Math.random() * 250)}` } });
  let last = 0;
  for (let i = 0; i < 7; i++) last = (await rl.request.post(BASE + '/api/contact', { data: { website: 'bot' } })).status();
  ok('API rate limit → 429', last === 429, `status=${last}`);
  await rl.close();
  const r3 = await api.request.get(BASE + '/api/contact/health');
  ok('API health without token → 404', r3.status() === 404, `status=${r3.status()}`);
  await api.close();

  // ---------------------------------------------------------------- Mobile
  const m = await b.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const mp = await m.newPage();
  const merr = [];
  mp.on('pageerror', (e) => merr.push(String(e)));
  await mp.goto(BASE + '/', { waitUntil: 'networkidle' });
  await mp.waitForTimeout(500);
  ok('Lenis not active on touch', await mp.evaluate(() => !document.documentElement.classList.contains('lenis')));
  const toggle = mp.locator(t('site-menu-toggle'));
  await toggle.tap();
  await mp.waitForTimeout(500);
  ok('Mobile menu opens', await mp.locator(t('site-menu')).isVisible());
  ok('Focus moved into menu', await mp.evaluate(() => !!document.activeElement?.closest('[data-testid="site-menu"]')));
  await mp.screenshot({ path: `${SP}/shots/menu.png` });
  await mp.keyboard.press('Escape');
  await mp.waitForTimeout(500);
  ok('Escape closes menu + restores focus', !(await mp.locator(t('site-menu')).isVisible()) && (await mp.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'site-menu-toggle')));
  await toggle.tap();
  await mp.waitForTimeout(400);
  await mp.locator(`${t('site-menu')} a[href="#sobre"]`).tap();
  await mp.waitForTimeout(400);
  await settle(mp);
  const sobreTop = await mp.evaluate(() => document.querySelector('#sobre').getBoundingClientRect().top);
  ok('Menu link closes the menu and scrolls to #sobre', !(await mp.locator(t('site-menu')).isVisible()) && sobreTop > -40 && sobreTop < 320, `top=${Math.round(sobreTop)}`);

  const mtrig = mp.locator(t('vertical-trigger'));
  ok('Mobile verticals closed by default', (await mp.locator(`${t('vertical-trigger')}[aria-expanded="true"]`).count()) === 0);
  await mtrig.nth(4).scrollIntoViewIfNeeded();
  await mtrig.nth(4).tap();
  await mp.waitForTimeout(500);
  ok('Mobile verticals accordion expands', (await mtrig.nth(4).getAttribute('aria-expanded')) === 'true' && (await mp.locator(`${t('vertical-panel')}:visible`).count()) === 1);
  await m.close();

  // Real mobile emulation per width (fresh context each, so media queries and isMobile are honest).
  for (const w of [320, 360, 375, 390, 430, 768, 1024, 1280, 1920, 2560]) {
    const mobile = w < 1024;
    const c = await b.newContext({ viewport: { width: w, height: mobile ? 800 : 900 }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: mobile ? 2 : 1 });
    const pg = await c.newPage();
    pg.on('pageerror', (e) => merr.push(`@${w} ${String(e)}`));
    await pg.goto(BASE + '/', { waitUntil: 'networkidle' });
    await pg.waitForTimeout(400);
    const total = await pg.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 2400) {
      await pg.evaluate((yy) => window.scrollTo(0, yy), y);
      await pg.waitForTimeout(60);
    }
    await pg.waitForTimeout(300);
    const ov = await pg.evaluate((ww) => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth, innerWidth) - ww, w);
    ok(`No horizontal overflow @${w}`, ov <= 0, `overflow=${ov}`);
    await c.close();
  }
  ok('No page errors (mobile + widths)', merr.length === 0, merr.join(' | ').slice(0, 600));

  // ---------------------------------------------------------------- Reduced motion / static
  const rm = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const rp = await rm.newPage();
  const rerr = [];
  rp.on('pageerror', (e) => rerr.push(String(e)));
  rp.on('console', (msg) => msg.type() === 'error' && rerr.push(msg.text()));
  await rp.goto(BASE + '/', { waitUntil: 'networkidle' });
  ok('Reduced motion → data-fx=static', (await rp.evaluate(() => document.documentElement.dataset.fx)) === 'static');
  await rp.waitForTimeout(600);
  ok('Lenis NOT active in static mode', await rp.evaluate(() => !document.documentElement.classList.contains('lenis') && !document.querySelector('.lenis')));
  // Without scrolling at all, nothing may be waiting for an animation: every text element is visible.
  const hidden = await rp.evaluate(() => {
    const bad = [];
    const sections = document.querySelectorAll('main section[id], footer');
    for (const s of sections) {
      const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement;
        if (!el || el.closest('[hidden],.sr-only,script,style,noscript,[aria-hidden="true"],[data-state="closed"],[data-state="inactive"],select')) continue;
        // display:none is layout (closed panels, responsive or state duplicates of the same text), never an
        // animation start state; what an animation that did not run leaves behind is opacity/visibility/transform.
        if (!el.checkVisibility()) continue;
        if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
          bad.push(`${s.id || 'footer'}: ${n.textContent.trim().slice(0, 40)}`);
          continue;
        }
        // an ancestor moved out of its mask or faded by an inline (JS-set) style
        for (let a = el; a && a !== s; a = a.parentElement) {
          const st = a.style;
          const cs = getComputedStyle(a);
          if (cs.opacity === '0' || st.opacity === '0' || st.visibility === 'hidden' || /translate\(.*(100|110)%/.test(st.transform || '') || (st.clipPath && st.clipPath !== 'none')) {
            bad.push(`${s.id || 'footer'}: ${n.textContent.trim().slice(0, 40)} (hidden by style)`);
            break;
          }
        }
      }
    }
    return bad;
  });
  ok('Static: all section text visible without any animation', hidden.length === 0, hidden.slice(0, 6).join(' | '));
  const stText = await pageText(rp);
  ok('Static: key copy present', [MISSION, VISION, 'O mundo ecoa.', 'Perguntas frequentes', ...VALUES].every((s) => stText.includes(s)));
  // The control shows the visitor's PREFERENCE: nothing was chosen, so "Automático" is checked while
  // the resolved mode (html[data-fx]) is static. Choosing "Automático" explicitly must not enable motion.
  ok('Static: effects control shows Automático (preference) while data-fx is static', await rp.locator('footer input[type=radio][value=auto]').isChecked());
  await rp.locator('footer input[type=radio][value=lite]').check({ force: true });
  await rp.locator('footer input[type=radio][value=auto]').check({ force: true });
  await rp.waitForTimeout(300);
  ok('Reduced motion: choosing Automático stays static (no Lenis)', await rp.evaluate(() => document.documentElement.dataset.fx === 'static' && document.documentElement.dataset.fxPref === 'auto' && !document.documentElement.classList.contains('lenis')));
  await rp.screenshot({ path: `${SP}/shots/static.png` });
  ok('No page/console errors (static)', rerr.length === 0, rerr.join(' | ').slice(0, 600));
  await rm.close();

  // ---------------------------------------------------------------- No JS
  const nj = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  const np = await nj.newPage();
  await np.goto(BASE + '/');
  const njText = flat(await np.locator('body').innerText());
  ok('No-JS: hero + verticals + FAQ readable', njText.includes('O mundo ecoa.') && njText.includes('Marca própria') && njText.includes('Perguntas frequentes'));
  ok('No-JS: mission + all handles readable', njText.includes(MISSION) && HANDLES.every((h) => njText.includes(h)));
  const njFaq = await np.locator(`${t('faq-item')} [role=region]`).evaluateAll((els) => els.filter((e) => e.checkVisibility() && e.textContent.trim().length > 20).length);
  ok('No-JS: FAQ answers visible', njFaq === 9, `visible=${njFaq}`);
  const njPanels = await np.locator(t('vertical-panel')).evaluateAll((els) => els.filter((e) => e.checkVisibility()).length);
  ok('No-JS: all 7 vertical panels readable', njPanels === 7, `visible=${njPanels}`);
  await nj.close();

  const fails = R.filter((r) => r.startsWith('FAIL'));
  console.log(R.join('\n'));
  if (NOTES.length) console.log(NOTES.join('\n'));
  console.log(`\nSUMMARY  ${R.length - fails.length} passed, ${fails.length} failed, ${R.length} checks`);
  await b.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => {
  console.error('QA script crashed:', e);
  process.exit(2);
});
