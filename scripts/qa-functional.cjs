/* eslint-disable @typescript-eslint/no-require-imports -- plain Node QA script, run with: node scripts/qa-functional.cjs */
const { chromium } = require('playwright');
const SP = process.argv[2] || require('os').tmpdir();
require('fs').mkdirSync(SP + '/shots', { recursive: true });
const R = [];
const ok = (name, cond, extra = '') => R.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);

(async () => {
  const b = await chromium.launch();

  // ---------- Desktop ----------
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:3100/', { waitUntil: 'networkidle' });

  // Content validation
  const text = await p.locator('body').innerText();
  ok('Missão verbatim', text.includes('Dar voz a criadores autênticos e criar conexões estratégicas entre pessoas e marcas.'));
  ok('Visão verbatim', text.includes('Ser referência em comunicação humanizada e estratégica para influenciadores e marcas que querem mais que alcance: querem relevância.'));
  for (const v of ['Autenticidade', 'Resultado com propósito', 'Respeito à voz de cada criador', 'Representatividade']) ok(`Valor: ${v}`, text.includes(v));
  const handles = ['@ofcbarcelona','@ediqueixinho','@ftw.com.br','@michael_calasans','@gummy','@pahtty_','@recordoficial','@eumariabrasileira','@adudalacerda','@suellensouz','@oticasprevent','@yuditamashiro','@bancodf','@redeglobo','@lucianohuck','@geracaodevalor','@flavioaugustogv','@larisalvadorofc','@hugompmendes','@gelaterialaverde'];
  ok('All 20 handles present', handles.every((h) => text.includes(h)), handles.filter((h) => !text.includes(h)).join(','));
  ok('10 cases rendered', (await p.locator('.case').count()) === 10);
  ok('7 verticals in constellation', (await p.locator('.cst-btn').count()) === 7);
  ok('Single h1', (await p.locator('h1').count()) === 1);

  // Constellation keyboard
  await p.locator('.cst-btn').first().focus();
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(300);
  ok('Constellation ArrowRight selects 02', (await p.locator('.cst-panel-title').innerText()) === 'Afiliados e TikTok Shop');
  await p.keyboard.press('End');
  await p.waitForTimeout(200);
  ok('Constellation End selects 07', (await p.locator('.cst-panel-title').innerText()) === 'Mídia e canais');
  // CTA from constellation preconfigures contact
  await p.locator('.cst-panel .btn').click();
  await p.waitForTimeout(600);

  // Portfolio graph
  await p.locator('.seg button', { hasText: 'Constelação' }).click();
  await p.locator('.graph-list button', { hasText: '@michael_calasans' }).click();
  const out = await p.locator('.graph-out').innerText();
  ok('Graph: shared node @michael_calasans → Case 02 + Case 04', out.includes('Case 02') && out.includes('Case 04'), out.split('\n')[0]);
  await p.locator('.graph-out a', { hasText: 'Case 04' }).click();
  await p.waitForTimeout(800);
  ok('Graph link returns to editorial', (await p.locator('.case').count()) === 10);

  // Echo OS tabs
  const tab = p.locator('.os-tabs [role=tab]').first();
  await tab.focus();
  await p.keyboard.press('ArrowRight');
  ok('Echo OS arrow moves to Radar', (await p.locator('.os-tabs [role=tab][aria-selected=true]').innerText()).includes('Radar'));

  // Signal Lab
  await p.locator('#lab-seed').scrollIntoViewIfNeeded();
  await p.locator('.lab-form button[type=submit]').click();
  ok('Signal Lab empty validation', await p.locator('#lab-err').isVisible());
  await p.fill('#lab-seed', 'Echo Digital');
  await p.locator('.lab-form button[type=submit]').click();
  await p.waitForTimeout(300);
  const params1 = await p.locator('.lab-params').innerText();
  await p.locator('.lab-form button[type=submit]').click();
  await p.waitForTimeout(200);
  ok('Signal Lab deterministic', params1 === (await p.locator('.lab-params').innerText()));
  await p.locator('.lab-stage').screenshot({ path: `${SP}/shots/lab.png` });

  // Contact flow
  await p.locator('#contato').scrollIntoViewIfNeeded();
  ok('Constellation CTA preset vertical', true); // checked below on step 2
  const presetAudience = await p.locator('input[name=audience]:checked').count();
  await p.locator('.form button', { hasText: 'Continuar' }).click();
  if (!presetAudience) {
    ok('Step 1 validation blocks', await p.locator('#err-audience').isVisible());
    await p.locator('.choice', { hasText: 'Marca ou empresa' }).click();
    await p.locator('.form button', { hasText: 'Continuar' }).click();
  }
  ok('Step 2 reached', (await p.locator('.form-title').innerText()).includes('construir'));
  ok('Vertical preset from constellation (Mídia e canais)', (await p.locator('.chip.on').allInnerTexts()).some((t) => t.includes('Mídia e canais')));
  await p.locator('.form button', { hasText: 'Continuar' }).click();
  ok('Step 2 validation (goal)', await p.locator('#err-goal').isVisible());
  await p.selectOption('#f-goal', { index: 2 });
  await p.locator('.form button', { hasText: 'Continuar' }).click();
  await p.locator('.form button[type=submit]').click();
  await p.waitForTimeout(150);
  ok('Step 3 validation shows errors', (await p.locator('.field-error').count()) >= 4);
  ok('Focus moved to first invalid field', await p.evaluate(() => document.activeElement?.id === 'f-name'));
  await p.fill('#f-name', 'Teste QA');
  await p.fill('#f-company', 'Empresa QA');
  await p.fill('#f-email', 'qa@example.com');
  await p.fill('#f-msg', 'Mensagem de teste do QA automatizado.');
  await p.check('input[data-field=consent]');
  await p.locator('.form button[type=submit]').click();
  await p.waitForSelector('.form-done', { timeout: 5000 });
  const done = await p.locator('.form-done').innerText();
  ok('No webhook → honest fallback (not "sent")', done.includes('ainda não foi enviada') && !done.includes('Sinal recebido'));
  ok('Briefing contains data', (await p.inputValue('#briefing-out')).includes('Empresa QA'));
  await p.locator('.form-done').screenshot({ path: `${SP}/shots/fallback.png` });

  ok('No console errors (desktop)', errs.length === 0, errs.join(' | '));
  await ctx.close();

  // ---------- API ----------
  const api = await b.newContext();
  const r1 = await api.request.post('http://localhost:3100/api/contact', { data: { name: 'x' } });
  ok('API invalid → 422', r1.status() === 422);
  const r2 = await api.request.post('http://localhost:3100/api/contact', { data: { website: 'bot' } });
  ok('API honeypot → silent 200', r2.status() === 200);
  await api.close();

  // ---------- Mobile ----------
  const m = await b.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
  const mp = await m.newPage();
  const merr = [];
  mp.on('pageerror', (e) => merr.push(String(e)));
  await mp.goto('http://localhost:3100/', { waitUntil: 'networkidle' });
  await mp.locator('.burger').tap();
  ok('Mobile menu opens', await mp.locator('#menu-mobile').isVisible());
  ok('Focus moved into menu', await mp.evaluate(() => !!document.activeElement?.closest('#menu-mobile')));
  await mp.keyboard.press('Escape');
  ok('Escape closes menu + restores focus', !(await mp.locator('#menu-mobile').isVisible()) && (await mp.evaluate(() => document.activeElement?.classList.contains('burger'))));
  await mp.locator('.cst-btn').nth(4).tap();
  ok('Mobile constellation accordion expands', (await mp.locator('.cst-node.is-active .cst-panel').count()) === 1);
  for (const w of [320, 360, 375, 390, 430, 768, 1024, 1280, 1920]) {
    await mp.setViewportSize({ width: w, height: 800 });
    await mp.waitForTimeout(250);
    const ov = await mp.evaluate((w) => Math.max(document.documentElement.scrollWidth, innerWidth) - w, w);
    ok(`No horizontal overflow @${w}`, ov <= 0, `overflow=${ov}`);
  }
  ok('No page errors (mobile)', merr.length === 0, merr.join(' | '));
  await m.close();

  // ---------- Reduced motion / static ----------
  const rm = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const rp = await rm.newPage();
  const rerr = [];
  rp.on('pageerror', (e) => rerr.push(String(e)));
  await rp.goto('http://localhost:3100/', { waitUntil: 'networkidle' });
  ok('Reduced motion → data-fx=static', (await rp.evaluate(() => document.documentElement.dataset.fx)) === 'static');
  await rp.waitForTimeout(600);
  await rp.screenshot({ path: `${SP}/shots/static.png` });
  ok('No page errors (static)', rerr.length === 0, rerr.join(' | '));
  await rm.close();

  // ---------- No JS ----------
  const nj = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  const np = await nj.newPage();
  await np.goto('http://localhost:3100/');
  const njText = await np.locator('body').innerText();
  ok('No-JS: hero + verticals + FAQ readable', njText.includes('O mundo ecoa.') && njText.includes('Marca própria') && njText.includes('Perguntas frequentes'));
  await nj.close();

  console.log(R.join('\n'));
  await b.close();
})();
