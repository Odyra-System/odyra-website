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
  let massimo = 0;
  for (let i = 0; i < 25; i++) {
    await page.waitForTimeout(80);
    const r = await robot(page);
    expect(r.stato).toBe('parla');
    massimo = Math.max(massimo, r.livello);
    if (i === 12) await page.screenshot({ path: 'shots/robot-parla.png' });
  }
  expect(massimo).toBeGreaterThan(0.2);
});

test('andando a un altro piano il robottino indica l\'ascensore, poi si ferma fuori scena', async ({ page }) => {
  await page.goto('/reception/');
  await pronto(page);
  await page.evaluate(() => (window as any).__sede.vai('experience'));
  await page.waitForTimeout(300);
  expect((await robot(page)).stato).toBe('guida');
  await page.waitForFunction(() => { const s = (window as any).__sede; return !s.inViaggio() && s.stanza() === 'experience'; }, null, { timeout: 60_000 });
  expect((await robot(page)).attivo).toBe(false);
});
