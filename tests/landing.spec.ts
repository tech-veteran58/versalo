import { expect, test, type Page } from '@playwright/test';

const lead = { event: 'generate_lead', plan: 'starter' };
const name = (page: Page) => page.getByRole('textbox', { name: 'Name', exact: true });
const email = (page: Page) => page.getByRole('textbox', { name: 'Email', exact: true });
const submit = (page: Page) => page.getByRole('button', { name: 'Try the demo signup' });
const analytics = (page: Page) => page.evaluate(() => window.dataLayer);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('exact headline, three benefits and Starter pricing', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sell in 30 languages by Friday');
  await expect(page.getByRole('region', { name: 'Make your store feel local.' }).getByRole('listitem')).toHaveCount(3);
  const starter = page.getByRole('article', { name: 'Starter' });
  await expect(starter.getByRole('heading', { name: 'Starter' })).toBeVisible();
  await expect(starter.locator('.price')).toHaveText('$19/month');
});

for (const [caseName, enteredName, enteredEmail, field, message] of [
  ['empty name', '', 'merchant@example.com', name, 'Enter your name.'],
  ['whitespace-only name', '   ', 'merchant@example.com', name, 'Enter your name.'],
  ['empty email', 'Sam', '', email, 'Enter your email address.'],
  ['invalid email', 'Sam', 'invalid-email', email, 'Enter a valid email address.'],
  ['consecutive dots in the email local part', 'Sam', 'a..b@example.com', email, 'Enter a valid email address.'],
  ['leading dot in the email local part', 'Sam', '.sam@example.com', email, 'Enter a valid email address.'],
  ['trailing dot in the email local part', 'Sam', 'sam.@example.com', email, 'Enter a valid email address.'],
  ['overlong email local part', 'Sam', 'a'.repeat(65) + '@example.com', email, 'Enter a valid email address.'],
  ['unqualified email domain', 'Sam', 'sam@example', email, 'Enter a valid email address.'],
] as const) {
  test(`rejects ${caseName} with an inline error and no conversion`, async ({ page }) => {
    await name(page).fill(enteredName);
    await email(page).fill(enteredEmail);
    await submit(page).click();
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(field(page)).toHaveAccessibleDescription(message);
    expect(await analytics(page)).toEqual([]);
  });
}

test('keeps inline errors during invalid edits and clears them after correction', async ({ page }) => {
  await submit(page).click();
  await name(page).fill('   ');
  await email(page).fill('invalid');
  await expect(name(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(name(page)).toHaveAccessibleDescription('Enter your name.');
  await expect(email(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(email(page)).toHaveAccessibleDescription('Enter a valid email address.');
  await name(page).fill('Sam');
  await email(page).fill('sam.test+store@example.co.uk');
  await expect(name(page)).toHaveAttribute('aria-invalid', 'false');
  await expect(email(page)).toHaveAttribute('aria-invalid', 'false');
  await submit(page).click();
  expect(await analytics(page)).toEqual([lead]);
});

test('signup succeeds without a reload, sends the exact payload once and clears fields', async ({ page }) => {
  const navigations: string[] = [];
  const requests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname !== '/favicon.svg') requests.push(request.url());
  });
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url());
  });
  await name(page).fill('  Sam  ');
  await email(page).fill('merchant@example.com');
  await submit(page).dblclick();
  await expect(page.getByRole('status')).toHaveText('Demo signup complete. Thanks for trying Versalo!');
  await expect(page.locator('#signup-name')).toHaveValue('');
  await expect(page.locator('#signup-email')).toHaveValue('');
  expect(navigations).toEqual([]);
  expect(requests).toEqual([]);
  expect(await analytics(page)).toEqual([lead]);
  await page.locator('#signup-form').evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  expect(await analytics(page)).toEqual([lead]);
});

test('an unavailable analytics queue does not interrupt signup', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.evaluate(() => Object.freeze(window.dataLayer));
  await name(page).fill('Sam');
  await email(page).fill('sam@example.com');
  await submit(page).click();
  await expect(page.getByRole('status')).toHaveText('Demo signup complete. Thanks for trying Versalo!');
  await expect(page.locator('#signup-name')).toHaveValue('');
  await expect(page.locator('#signup-email')).toHaveValue('');
  expect(await analytics(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('initialization keeps an existing dataLayer and CTA clicks emit no events', async ({ page }) => {
  await page.addInitScript(() => { window.dataLayer = [{ event: 'existing' }]; });
  await page.reload();
  expect(await analytics(page)).toEqual([{ event: 'existing' }]);
  await page.getByRole('link', { name: 'Get started' }).click();
  await expect(page).toHaveURL(/#pricing$/);
  expect(await analytics(page)).toEqual([{ event: 'existing' }]);
});

test.describe('390px touch viewport', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });

  test('invalid submission, correction and repeated taps produce one conversion', async ({ page }) => {
    const initialUrl = page.url();
    await page.getByRole('link', { name: 'Get started' }).tap();
    expect(await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth])).toEqual([390, 390]);
    await name(page).fill('   ');
    await email(page).fill('missing-at.example.com');
    await submit(page).tap();
    await expect(name(page)).toHaveAccessibleDescription('Enter your name.');
    await expect(email(page)).toHaveAccessibleDescription('Enter a valid email address.');
    await expect(name(page)).toBeFocused();
    expect(await analytics(page)).toEqual([]);

    await name(page).fill('Sam');
    await email(page).fill('sam@example.com');
    await submit(page).scrollIntoViewIfNeeded();
    const target = (await submit(page).boundingBox())!;
    await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2);
    await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2);
    await expect(page.getByRole('status')).toHaveText('Demo signup complete. Thanks for trying Versalo!');
    await expect(submit(page)).toBeHidden();
    await expect(page).toHaveURL(initialUrl + '#pricing');
    expect(await analytics(page)).toEqual([lead]);
  });
});

for (const width of [320, 375, 390, 768, 1024, 1440]) {
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(submit(page)).toBeVisible();
  });
}

test('320px layout reflows with text enlarged to 200%', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(submit(page)).toBeVisible();
});

test('required metadata, structured data and branded assets', async ({ page, request }) => {
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle(/Versalo.*Shopify/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Shopify.*30 languages/);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(canonical).toMatch(/^https?:\/\//);
  const robots = new URL(canonical!).hostname === 'versalo.example' ? 'noindex, follow' : 'index, follow';
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', robots);
  const property = (key: string) => page.locator(`meta[property="og:${key}"]`);
  await expect(property('url')).toHaveAttribute('content', canonical!);
  await expect(property('title')).toHaveAttribute('content', await page.title());
  await expect(property('description')).toHaveAttribute('content', /Shopify.*30 languages/);
  await expect(property('image:width')).toHaveAttribute('content', '1200');
  await expect(property('image:height')).toHaveAttribute('content', '630');
  const image = new URL((await property('image').getAttribute('content'))!);
  await expect(property('image:alt')).toHaveAttribute('content', /Versalo.*30 languages/);
  expect(image.origin).toBe(new URL(canonical!).origin);
  const png = await request.get(image.pathname);
  expect(png.ok()).toBeTruthy();
  expect(png.headers()['content-type']).toMatch(/^image\/png\b/);
  const bytes = await png.body();
  expect(bytes.toString('ascii', 12, 16)).toBe('IHDR');
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
  const favicon = await page.locator('link[rel="icon"]').getAttribute('href');
  expect((await request.get(favicon!)).ok()).toBeTruthy();
  const schema = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(schema).toMatchObject({
    '@type': 'SoftwareApplication',
    name: 'Versalo',
    offers: { price: 19, priceCurrency: 'USD', priceSpecification: { unitCode: 'MON', unitText: 'month' } },
  });
  expect(schema.offers.priceSpecification).not.toHaveProperty('billingDuration');
});

test('keyboard access, field focus order and success announcement', async ({ page }) => {
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Get started' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(name(page)).toBeFocused();
  await page.keyboard.type('Sam');
  await page.keyboard.press('Tab');
  await expect(email(page)).toBeFocused();
  await page.keyboard.type('merchant@example.com');
  await page.keyboard.press('Tab');
  await expect(submit(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toBeFocused();
  expect(await analytics(page)).toEqual([lead]);
});

test('production page loads without console errors or broken requests', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', (response) => { if (!response.ok()) errors.push(response.url()); });
  page.on('requestfailed', (request) => errors.push(request.url()));
  await page.reload({ waitUntil: 'networkidle' });
  await expect(submit(page)).toBeEnabled();
  expect(errors).toEqual([]);
});
