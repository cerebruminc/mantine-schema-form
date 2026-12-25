import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

// Mantine 8 exposes its search field as a textbox and Mantine 9 as a combobox.
const picker = process.env.MANTINE?.startsWith('8.') ? 'textbox' : 'combobox';
const fixture = pathToFileURL(resolve('test/index.html')).href;
const saved = async (page: Page) => JSON.parse(await page.getByTestId('saved').innerText());

test('external Save announces the second address and submits the corrected list once', async ({ page }) => {
  await page.goto(fixture);
  const input = page.getByRole(picker, { name: 'Recipients', exact: true });
  const save = page.getByRole('button', { name: 'Save' });
  await expect(input).toHaveAccessibleDescription('Press Enter to add an email');
  await page.getByText('Recipients', { exact: true }).click();
  await expect(input).toBeFocused();
  await input.pressSequentially('bad');
  await input.press('Enter');
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription(/Entry 2.*email.*Press Enter/);
  await expect(page.locator('[id$="-error"]')).toHaveText(/Entry 2.*email/);
  await expect(page.getByTestId('paths')).toHaveText('[".recipients.1"]');
  expect(await saved(page)).toEqual([]);

  await page.keyboard.press('Backspace');
  await page.keyboard.type('second@example.test');
  await page.keyboard.press('Enter');
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('[id$="-error"]')).toHaveCount(0);
  await save.click();
  await expect(page.getByRole('status')).toHaveText('Saved');
  expect(await saved(page)).toEqual([{ recipients: ['first@example.test', 'second@example.test'] }]);
});

test('a second form has distinct ids and keeps its focus for keyboard removal and clearing', async ({
  page,
}) => {
  await page.goto(`${fixture}#pair`);
  const inputs = page.getByRole(picker, { name: 'Recipients', exact: true });
  await expect(inputs).toHaveCount(2);
  const ids = await page.locator('[id]').evaluateAll((els) => els.map((el) => el.id));
  expect(new Set(ids).size).toBe(ids.length);
  const second = inputs.nth(1);
  await second.fill('bad');
  await second.press('Enter');
  await page.getByRole('button', { name: 'Save' }).nth(1).click();
  await expect(second).toBeFocused();
  await expect(inputs.first()).not.toHaveAttribute('aria-invalid', 'true');
  if (picker === 'combobox') {
    await second.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Remove bad' })).toBeFocused();
    await page.keyboard.press('Enter');
  } else {
    await second.press('Backspace');
  }
  await expect(second).not.toHaveAttribute('aria-invalid', 'true');
  await expect(second).toBeFocused();
  await second.press('Tab');
  await expect(page.getByRole('button', { name: 'Clear Recipients' }).last()).toBeFocused();
  await page.keyboard.press('Space');
  await expect(second).toBeFocused();
  await expect(page.getByText('first@example.test', { exact: true })).toHaveCount(1);
});

test('only grouped arrays collect item messages, including in repeated objects', async ({ page }) => {
  await page.goto(`${fixture}#nested`);
  await page.getByRole('button', { name: 'Save' }).click();
  const groups = page.getByRole(picker, { name: 'Recipients', exact: true });
  await expect(groups.nth(1)).toBeFocused();
  await expect(groups.first()).not.toHaveAttribute('aria-invalid', 'true');
  await expect(groups.nth(1)).toHaveAccessibleDescription(
    /Check the list.*Entry 2.*email.*Entry 2.*work address/,
  );
  const row = page.locator('input[value="broken"]');
  await expect(row).toHaveAttribute('aria-invalid', 'true');
  await expect(row).toHaveAccessibleDescription(/email/);
  await expect(row).not.toHaveAccessibleDescription(/Entry 2/);
  await expect(page.getByTestId('paths')).toContainText('.1.rows.1');
});

test('dialog keeps typed options, mask edits and pending text through keyboard submit', async ({ page }) => {
  await page.goto(`${fixture}#dialog`);
  const dialog = page.getByRole('dialog');
  const tier = dialog.getByRole(picker, { name: 'Tier', exact: true });
  await tier.click();
  await expect(dialog.getByRole('option')).toHaveCount(2);
  await tier.press('ArrowDown');
  await tier.press('Enter');
  await expect(tier).toHaveValue('Zero');
  const enabled = dialog.getByRole(picker, { name: 'Enabled', exact: true });
  await enabled.fill('No');
  await enabled.press('ArrowDown');
  await enabled.press('Enter');
  const numbers = dialog.getByRole(picker, { name: 'Numbers', exact: true });
  await numbers.focus();
  await numbers.press('Backspace');
  await numbers.fill('4');
  await numbers.press('ArrowDown');
  await numbers.press('Enter');
  const code = dialog.getByLabel(/^Code/);
  await code.pressSequentially('12');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(code).toBeFocused();
  await expect(code).toHaveAccessibleDescription(/pattern.*Use four digits/);
  await page.keyboard.type('34');
  await expect(code).toHaveValue('12-34');
  const note = dialog.getByLabel('Note', { exact: true });
  await note.fill('last keystroke');
  await note.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Saved');
  expect(await saved(page)).toEqual([
    { tier: 0, enabled: false, items: [4], code: '12-34', note: 'last keystroke' },
  ]);
  await dialog.getByRole('button', { name: 'Clear Tier' }).press('Enter');
  await dialog.getByRole('button', { name: 'Save' }).click();
  expect((await saved(page))[1].tier).toBe('');
});

test('a labelled empty option remains selectable and host widgets take precedence', async ({ page }) => {
  await page.goto(`${fixture}#overrides`);
  await expect(page.getByText('Custom list of 1')).toBeVisible();
  await page.getByRole(picker, { name: 'Choice', exact: true }).click();
  await page.getByRole(picker, { name: 'Choice' }).fill('No pre');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /^Dates/ })).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  expect((await saved(page))[0]).toMatchObject({ choice: '', range: ['2026-05-05', '2026-05-12'] });
  await page.getByRole('button', { name: 'Clear Dates' }).press('Enter');
  await page.getByRole('button', { name: 'Save' }).click();
  expect((await saved(page))[1].range).toBeNull();
});

test('the README keyboard walkthrough shows the invalid path and the corrected list', async ({ page }) => {
  await page.goto(pathToFileURL(resolve('example/index.html')).href);
  const input = page.getByRole(picker, { name: 'Recipients', exact: true });
  const save = page.getByRole('button', { name: 'Save recipients' });
  const event = page.getByRole('complementary', { name: 'Last form event' });
  await input.fill('lee');
  await input.press('Enter');
  await input.press('Tab');
  await expect(save).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveAccessibleDescription(/Entry 2.*email/);
  await expect(event).toContainText('.recipients.1');

  await page.keyboard.press('Backspace');
  await page.keyboard.type('lee@demo.test');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(event).toContainText('onSubmit');
  expect(JSON.parse(await event.locator('pre').innerText())).toEqual({
    recipients: ['sam@demo.test', 'lee@demo.test'],
  });
});
