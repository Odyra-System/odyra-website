import { test, expect, type Page } from '@playwright/test';

const pronto = (p: Page) => p.waitForFunction(() => document.documentElement.dataset.pronto === '1', null, { timeout: 30_000 });
const robot = (p: Page) => p.evaluate(() => {
  const r = (window as any).__sede.robot;
  return { stato: r.stato(), livello: r.livello(), attivo: r.attivo() };
});

test('il robottino c\'è alla reception, cambia stato e la bocca segue la voce', async ({ page }) => {
  await page.goto('/reception/?robot');
  await pronto(page);
  expect((await robot(page)).attivo).toBe(true);
  for (const s of ['ascolta', 'pensa', 'guida', 'riposo']) {
    await page.getByRole('button', { name: new RegExp(`^${s}$`, 'i') }).click();
    await page.waitForTimeout(900);
    expect((await robot(page)).stato).toBe(s);
    await page.screenshot({ path: `shots/robot-${s}.png` });
  }
  await page.getByRole('button', { name: /voce di prova/i }).click();
  // la voce dura ~4,5 s: si campiona finché parla (col rendering software i campioni sono pochi)
  let massimo = 0, campioni = 0;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(80);
    const r = await robot(page);
    if (r.stato !== 'parla') break;
    campioni++;
    massimo = Math.max(massimo, r.livello);
    if (campioni === 4) await page.screenshot({ path: 'shots/robot-parla.png' });
  }
  expect(campioni).toBeGreaterThan(2);
  expect(massimo).toBeGreaterThan(0.2);
  await expect.poll(async () => (await robot(page)).stato, { timeout: 15_000 }).toBe('riposo'); // a fine voce torna a riposo
});

test('andando a un altro piano il robottino indica l\'ascensore, poi si ferma fuori scena', async ({ page }) => {
  await page.goto('/reception/');
  await pronto(page);
  await page.evaluate(() => (window as any).__sede.vai('soluzioni'));
  await page.waitForTimeout(300);
  expect((await robot(page)).stato).toBe('guida');
  await page.waitForFunction(() => { const s = (window as any).__sede; return !s.inViaggio() && s.stanza() === 'soluzioni'; }, null, { timeout: 60_000 });
  expect((await robot(page)).attivo).toBe(false); // la receptionist resta giù; al piano c'è il suo specialista
});
