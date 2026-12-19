import { test, expect, type Page } from '@playwright/test';

const pronto = (p: Page) => p.waitForFunction(() => document.documentElement.dataset.pronto === '1', null, { timeout: 30_000 });
const arrivato = (p: Page, id: string) =>
  p.waitForFunction((x) => {
    const s = (window as any).__sede;
    return s && !s.inViaggio() && s.stanza() === x;
  }, id, { timeout: 60_000 });

test('ogni stanza ha il suo testo nell\'HTML, senza JavaScript', async ({ request }) => {
  for (const [url, testo] of [['/', 'Ogni chiamata, di ogni sede'], ['/reception/', 'La voce è la nuova interfaccia.'], ['/soluzioni/', 'Soluzioni verticali.'], ['/partner/', 'Il vostro marchio. Il nostro motore.'], ['/tecnologia/', 'La nuova frontiera.'], ['/casi/', 'Casi studio.']]) {
    const html = await (await request.get(url)).text();
    expect(html).toMatch(/<h1[ >]/);
    expect(html).toContain(testo);
  }
});

test('senza 3D resta una pagina normale', async ({ page }) => {
  await page.goto('/reception/?senza3d');
  await expect(page.locator('h1')).toHaveText('Reception');
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('esterno → reception → partner (ascensore) → indietro', async ({ page }) => {
  await page.goto('/?misure');
  await pronto(page);
  await page.screenshot({ path: 'shots/01-esterno.png' });

  await page.getByRole('link', { name: 'Reception' }).click();
  await arrivato(page, 'reception');
  await expect(page).toHaveURL(/\/reception\/$/);
  await expect(page.locator('h1')).toHaveText('Reception');
  await page.screenshot({ path: 'shots/02-reception.png' });

  await page.getByRole('navigation').getByRole('link', { name: 'Partner' }).click();
  await page.waitForFunction(() => !document.querySelector('.piano')?.hasAttribute('hidden'), null, { timeout: 30_000 });
  await page.screenshot({ path: 'shots/03-ascensore.png' });
  await arrivato(page, 'partner');
  expect(await page.evaluate(() => (window as any).__sede.piano())).toBe(2);
  await expect(page).toHaveURL(/\/partner\/$/);
  await page.screenshot({ path: 'shots/04-partner.png' });

  await page.goBack();
  await arrivato(page, 'reception');
  expect(await page.evaluate(() => (window as any).__sede.piano())).toBe(0);
  await expect(page.locator('h1')).toHaveText('Reception');
});

test('il pulsante Salta porta subito a destinazione', async ({ page }) => {
  await page.goto('/reception/');
  await pronto(page);
  await page.getByRole('navigation').getByRole('link', { name: 'Tecnologia' }).click();
  const t0 = Date.now();
  await page.getByRole('button', { name: /Salta/ }).click();
  await arrivato(page, 'tecnologia');
  expect(Date.now() - t0).toBeLessThan(8000);
  await page.screenshot({ path: 'shots/05-tecnologia.png' });
});

test('aperto direttamente su un piano alto', async ({ page }) => {
  await page.goto('/tecnologia/');
  await pronto(page);
  expect(await page.evaluate(() => (window as any).__sede.piano())).toBe(3);
});

test('caricamento lento: l\'ascensore avvisa e aspetta', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/reception/?lento=15000');
  await pronto(page);
  await page.getByRole('navigation').getByRole('link', { name: 'Tecnologia' }).click();
  await expect(page.locator('.piano')).toContainText('Sto preparando il piano', { timeout: 30_000 });
  await arrivato(page, 'tecnologia');
});

test('movimento ridotto: taglio con dissolvenza, niente volo', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/');
  await pronto(page);
  // l'esterno finisce di caricarsi in sottofondo (piazza, alberi): si misura il taglio, non quel caricamento
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => (window as any).__sede.terraPronta());
  const t0 = Date.now();
  await page.getByRole('navigation').getByRole('link', { name: 'Casi' }).click();
  await arrivato(page, 'casi');
  // in SwiftShader il volo vero esterno→Casi dura ~25 s, il taglio ~6 s: sotto i 12 s è di sicuro un taglio
  expect(Date.now() - t0).toBeLessThan(12000);
  await ctx.close();
});

test('si resta nella sede: nessun link al sito vecchio, Prenota apre il pannello', async ({ page }) => {
  for (const p of ['/', '/reception/', '/soluzioni/', '/partner/', '/tecnologia/', '/casi/']) {
    await page.goto(p);
    expect(await page.locator('body a[href^="http"]').count()).toBe(0);
  }
  await page.goto('/casi/');
  await page.waitForFunction(() => document.documentElement.dataset.pronto === '1', null, { timeout: 90_000 });
  await page.locator('main [data-prenota]').click();
  await expect(page.locator('dialog.prenota')).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/casi/');
});

test('reception: pannelli a sezioni e fumetto di Vera', async ({ page }) => {
  await page.goto('/reception/');
  await pronto(page);
  await arrivato(page, 'reception');
  const pannelli = page.locator('main[data-pannelli]');
  await expect(pannelli.locator('.pannelli-num')).toHaveText('01');
  await expect(pannelli.locator('.pannelli-tratti button')).toHaveCount(5);
  await expect(pannelli.locator('.sezione:visible h2')).toHaveText('La voce è la nuova interfaccia.');
  await pannelli.getByRole('button', { name: 'Sezione successiva' }).click();
  await expect(pannelli.locator('.pannelli-num')).toHaveText('02');
  await expect(pannelli.locator('.sezione:visible h2')).toHaveText('Odyra System. Il Voice Operating Layer.');
  await pannelli.getByRole('button', { name: 'Sezione precedente' }).click();
  await expect(pannelli.locator('.pannelli-num')).toHaveText('01');
  const fumetto = page.locator('.fumetto');
  await expect(fumetto).toContainText('Sono Vera');
  await fumetto.getByRole('button', { name: 'Portami ai piani' }).click();
  await expect(pannelli.locator('.pannelli-num')).toHaveText('05');
  await expect(fumetto.getByRole('button', { name: 'Portami ai piani' })).toBeHidden();
  await page.screenshot({ path: 'shots/reception-pannelli.png' });
  await pannelli.getByRole('link', { name: /Tecnologia/ }).click();
  await arrivato(page, 'tecnologia');
  expect(await page.locator('body a[href^="http"]').count()).toBe(0);
});

test('piani: pannelli a sezioni anche ai piani, barra della voce presente', async ({ page }) => {
  await page.goto('/partner/');
  await pronto(page);
  await arrivato(page, 'partner');
  const pannelli = page.locator('main[data-pannelli="partner"]');
  await expect(pannelli.locator('.pannelli-tratti button')).toHaveCount(4);
  await expect(pannelli.locator('.sezione:visible h2')).toHaveText('Il vostro marchio. Il nostro motore.');
  await pannelli.getByRole('button', { name: 'Sezione successiva' }).click();
  await expect(pannelli.locator('.sezione:visible h2')).toHaveText('Un modello costruito per crescere insieme.');
  await expect(page.locator('.parla')).toBeVisible();
  await expect(page.locator('.fumetto')).toContainText('NINA');
});

test('domanda scritta: compare il tasto invia, il fumetto risponde; ai piani il fumetto è del robot del piano', async ({ page }) => {
  await page.goto('/reception/');
  await pronto(page);
  await arrivato(page, 'reception');
  const campo = page.locator('.parla input');
  const invia = page.getByRole('button', { name: 'Invia la domanda' });
  await expect(invia).toBeHidden();
  await campo.fill('Chi siete?');
  await expect(invia).toBeVisible();
  await invia.click();
  await expect(campo).toHaveValue(/Chi siete\?|^$/);
  await expect(page.locator('.fumetto')).toContainText(/Presto potrai scrivermi|…/); // qui la voce non è configurata
  await page.getByRole('navigation').getByRole('link', { name: 'Tecnologia' }).click();
  await arrivato(page, 'tecnologia');
  await expect(page.locator('.fumetto')).toContainText('MAX');
});

test('voce: mai sull\'esterno, parte da sola entrando in reception', async ({ page }) => {
  await page.goto('/');
  await pronto(page);
  await arrivato(page, 'esterno');
  await page.mouse.click(400, 300); // clic sull'esterno
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.documentElement.dataset.vocePartita)).toBeUndefined();
  await page.getByRole('link', { name: /Entra nella sede/ }).click();
  await arrivato(page, 'reception');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.vocePartita)).toBe('reception');
  await page.getByRole('navigation').getByRole('link', { name: 'Esterno' }).click();
  await arrivato(page, 'esterno');
  await expect(page.locator('main[data-pannelli]')).toHaveCount(0);
});

test('pannelli senza parlare: «Leggi tutto» apre tutte le sezioni, i tratti portano a una sezione', async ({ page }) => {
  await page.goto('/tecnologia/?senzavoce');
  await pronto(page);
  await arrivato(page, 'tecnologia');
  const pannelli = page.locator('main[data-pannelli="tecnologia"]');
  await pannelli.getByRole('button', { name: /Sezione 3:/ }).click();
  await expect(pannelli.locator('.sezione:visible h2')).toHaveText('Ragiona come un esperto.');
  await pannelli.getByRole('button', { name: 'Leggi tutto' }).click();
  await expect(pannelli.locator('.sezione:visible')).toHaveCount(5);
  await page.screenshot({ path: 'shots/pannelli-aperti.png' });
  await pannelli.getByRole('button', { name: 'Chiudi' }).click();
  await expect(pannelli.locator('.sezione:visible')).toHaveCount(1);
});

test('soluzioni: «Guarda le demo per settore» fa scegliere il settore e apre il video senza uscire dalla sede', async ({ page }) => {
  await page.goto('/soluzioni/?senzavoce');
  await pronto(page);
  await arrivato(page, 'soluzioni');
  await page.getByRole('button', { name: /Guarda le demo per settore/ }).click();
  const d = page.locator('dialog.spot');
  await expect(d.getByRole('heading', { name: 'Scegli il settore' })).toBeVisible();
  await expect(d.locator('.spot-carta')).toHaveCount(5);
  await d.getByRole('button', { name: /^Beauty/ }).click();
  await expect(d.locator('video')).toHaveAttribute('data-video', 'beauty');
  await d.getByRole('button', { name: 'Chiudi' }).click();
  await expect(d).toBeHidden();
});

test('reception: i due pulsanti aprono il video per le software house e per le aziende con più sedi', async ({ page }) => {
  await page.goto('/reception/?senzavoce');
  await pronto(page);
  await arrivato(page, 'reception');
  const d = page.locator('dialog.spot');
  for (const [nome, file] of [[/software house/, 'software-house'], [/più sedi/, 'catene']] as const) {
    await page.locator('main .azioni').getByRole('button', { name: nome }).click();
    await expect(d.locator('video')).toHaveAttribute('data-video', file);
    await d.getByRole('button', { name: 'Chiudi' }).click();
    await expect(d).toBeHidden();
  }
});

test('partner: «Guarda i video» fa scegliere chi sei, poi parte il video giusto', async ({ page }) => {
  await page.goto('/partner/?senzavoce');
  await pronto(page);
  await arrivato(page, 'partner');
  await page.getByRole('button', { name: /Guarda i video/ }).click();
  const d = page.locator('dialog.spot');
  await expect(d.getByRole('heading', { name: 'Chi sei?' })).toBeVisible();
  await d.getByRole('button', { name: /più sedi/ }).click();
  await expect(d.locator('video')).toHaveAttribute('data-video', 'catene');
  await expect(d.locator('video')).toBeVisible();
});

test('casi: nessun video al piano (solo i quadri dei partner)', async ({ page }) => {
  await page.goto('/casi/?senzavoce');
  await pronto(page);
  await expect(page.locator('[data-spot]')).toHaveCount(0);
});

test('caricamento: la schermata copre la sede finché il 3D non è pronto, poi sparisce', async ({ page }) => {
  await page.goto('/partner/?senzavoce');
  await expect(page.locator('#caricamento')).toBeVisible();
  await pronto(page);
  await expect(page.locator('#caricamento')).toHaveCount(0, { timeout: 5000 });
});

test('caricamento: senza 3D la schermata non blocca la pagina', async ({ page }) => {
  await page.goto('/partner/?senza3d');
  await expect(page.locator('#caricamento')).toHaveCount(0, { timeout: 5000 });
  await expect(page.locator('main h1, main h2').first()).toBeVisible();
});

test('video: con ?senzastream si legge il file locale 720p', async ({ page }) => {
  await page.goto('/soluzioni/?senzavoce&senzastream');
  await pronto(page);
  await arrivato(page, 'soluzioni');
  await page.getByRole('button', { name: /Guarda le demo per settore/ }).click();
  const d = page.locator('dialog.spot');
  await d.getByRole('button', { name: /^Dentale/ }).click();
  await expect(d.locator('video')).toHaveAttribute('src', '/video/spot/dentale.mp4');
  await expect(d.locator('video')).toHaveAttribute('data-sorgente', 'file');
});
