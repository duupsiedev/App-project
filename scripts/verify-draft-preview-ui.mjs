import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { chromium } = await import(pathToFileURL(process.argv[2]).href);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", error => errors.push(error.message));
const workflow = () => page.evaluate(() => JSON.parse(localStorage.getItem("courio.mockState.v1")).emails.map(email => email.workflowState));
try {
  await page.goto("http://127.0.0.1:5173");
  await page.locator('[data-login-account="admin-owner"]').click();
  await page.locator('.auth-overlay').waitFor({ state: "hidden" });
  await page.evaluate(async () => {
    const api = await import('/App-project/src/api/mockApi.js');
    for (const email of (await api.listEmails()).slice(0, 2)) {
      await api.getEmailThread(email.id);
      await api.generateDraftReply(email.id);
    }
  });
  await page.reload();
  await page.locator('[data-destination="drafts"]').click();
  const before = await workflow();
  const rows = page.locator('#drafts .queue-item');
  await rows.nth(1).click();
  await rows.first().click();
  assert.equal(await page.locator('#draftsDetail [data-draft-editor]').count(), 0);
  assert.deepEqual(await workflow(), before, "Preview cannot advance workflow");
  await page.locator('#draftsDetail [data-review-draft]').click();
  await page.locator('#draftsDetail [data-draft-editor]').waitFor();
  assert.notDeepEqual(await workflow(), before, "Explicit review advances workflow");
  await page.locator('#draftsDetail [data-draft-editor]').fill("Unsaved important changes");
  await rows.nth(1).click();
  assert.equal(await page.locator('#draftsDetail [data-draft-editor]').inputValue(), "Unsaved important changes");
  await page.locator('#draftsDetail [data-save-draft]').click();
  await page.locator('#draftsDetail [data-save-draft]:enabled').waitFor();
  await rows.nth(1).click();
  assert.equal(await page.locator('#draftsDetail [data-draft-editor]').count(), 0);
  // Force another application render: a stale review must not reappear.
  await page.locator('.topbar-assistant').click();
  assert.equal(await page.locator('#draftsDetail [data-draft-editor]').count(), 0);
  assert.equal(await rows.nth(1).getAttribute('aria-pressed'), "true");
  assert.deepEqual(errors, []);
  console.log("PASS: preview-only selection, explicit review, unsaved-edit protection and no stale editor after rerender.");
} finally { await browser.close(); }
