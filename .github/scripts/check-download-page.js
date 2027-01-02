// Download-page monitor (#3841, #6165): act like a user on the live download page, picking the newest Prebid.js
// release and every module, and check that the browser really downloads a working bundle.
// Usage: CHROME_BIN=/path/to/chrome node check-download-page.js [page URL]
// PUPPETEER_MODULE can point at a puppeteer-core install outside this repo.
const fs = require('fs');
const os = require('os');
const path = require('path');
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer-core');

const PAGE = process.argv[2] || 'https://docs.prebid.org/download.html';
const MIN_BUNDLE_BYTES = 1024;
const TIMEOUT_MS = 10 * 60 * 1000;

function summary(text) {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n');
}

async function waitForFile(dir, pattern, deadline) {
  while (Date.now() < deadline) {
    // Chrome writes "<name>.crdownload" until the file is complete.
    const done = fs.readdirSync(dir).find(name => pattern.test(name));
    if (done) return path.join(dir, done);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  return null;
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prebid-download-'));
  const failures = [];
  const notes = [];
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_BIN, headless: true });
  try {
    const page = await browser.newPage();
    // Errors elsewhere on the page (e.g. search on a preview without its index) are reported, not failed:
    // anything that breaks downloading fails below on its own.
    page.on('pageerror', error => notes.push('Page error: ' + error.message.slice(0, 300)));
    page.on('dialog', async dialog => {
      const message = dialog.message();
      // "removed from your download" is expected when the docs list modules newer than the release.
      (/removed from your download/.test(message) ? notes : failures).push('Alert: ' + message.slice(0, 500));
      await dialog.accept();
    });
    const cdp = await page.createCDPSession();
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });

    await page.goto(PAGE, { waitUntil: 'networkidle2', timeout: 120000 });
    await page.waitForFunction(
      () => [...document.querySelectorAll('#version_selector option')].some(o => /^\d+\.\d+\.\d+$/.test(o.value)),
      { timeout: 120000 });

    const version = await page.evaluate(() => {
      const version = [...document.querySelectorAll('#version_selector option')]
        .map(o => o.value).find(v => /^\d+\.\d+\.\d+$/.test(v));
      const selector = document.getElementById('version_selector');
      selector.value = version;
      selector.dispatchEvent(new Event('change', { bubbles: true }));
      return version;
    });
    // The checklist still represents the previous release while the version lookup is pending.
    await page.waitForFunction(() => {
      const button = document.getElementById('download-button');
      const status = document.getElementById('module-filter-status');
      return button && !button.disabled && (!status || !status.textContent.startsWith('Checking'));
    }, { timeout: 30000 });
    const modules = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('input.module-check-box')];
      boxes.forEach(box => { box.checked = true; });
      return boxes.length;
    });
    summary(`### Download page check\n\nPage: ${PAGE}\n\nVersion: ${version}, modules selected: ${modules}\n`);
    if (modules < 100) failures.push(`Only ${modules} module checkboxes on the page`);

    const started = Date.now();
    await page.click('#download-button');
    const deadline = started + TIMEOUT_MS;
    const bundlePath = await waitForFile(dir, new RegExp(`^prebid${version.replace(/\./g, '\\.')}\\.js$`), deadline);
    if (!bundlePath) {
      failures.push(`No prebid${version}.js was downloaded within ${TIMEOUT_MS / 60000} minutes`);
    } else {
      const source = fs.readFileSync(bundlePath, 'utf8');
      summary(`Bundle: ${path.basename(bundlePath)}, ${(source.length / 1048576).toFixed(2)} MB in ${Math.round((Date.now() - started) / 1000)} s\n`);
      if (source.length < MIN_BUNDLE_BYTES) failures.push(`Bundle is only ${source.length} bytes`);
      if (!source.includes('pbjs')) failures.push('Bundle does not contain Prebid.js code ("pbjs")');
      const config = await waitForFile(dir, /^prebid-config\.json$/, Date.now() + 30000);
      if (config) {
        const modules = JSON.parse(fs.readFileSync(config, 'utf8')).modules || [];
        if (!Array.isArray(modules) || modules.length === 0) failures.push('No modules in prebid-config.json');
        summary(`Modules in prebid-config.json: ${modules.length}\n`);
      } else {
        failures.push('prebid-config.json was not downloaded');
      }
      // Give a late error alert (e.g. for the disclosure file) a moment to appear.
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  } catch (error) {
    failures.push('Check crashed: ' + (error && error.message || error));
  } finally {
    await browser.close();
  }
  notes.forEach(note => summary('- Note: ' + note));
  failures.forEach(failure => summary('- **Failure:** ' + failure));
  if (failures.length) {
    failures.forEach(failure => console.log('::error::' + failure.replace(/\r?\n/g, ' ')));
    process.exit(1);
  }
  summary('Download page check passed.');
})();
