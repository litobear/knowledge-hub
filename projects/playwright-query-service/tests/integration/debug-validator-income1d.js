#!/usr/bin/env node
const fs = require('fs/promises');
const path = require('path');
const { chromium } = require('playwright');
const { extractConsensusIncome } = require('../../src/adapters/beaconchain.adapter');

function usage() {
  console.log(
    [
      'Usage:',
      '  node tests/integration/debug-validator-income1d.js <validatorUrl>',
      '',
      'Env:',
      '  DEBUG_HEADLESS=true|false   (default: false)',
      '  DEBUG_TIMEOUT_MS=30000      (default: 30000)',
      '  DEBUG_WAIT_MS=1500          (default: 1500)'
    ].join('\n')
  );
}

function findLines(text, pattern, limit = 20) {
  const lines = text.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const out = [];
  for (const line of lines) {
    if (pattern.test(line)) out.push(line);
    if (out.length >= limit) break;
  }
  return out;
}

function findWindows(text, regex, radius = 140, limit = 10) {
  const out = [];
  for (const m of text.matchAll(regex)) {
    const idx = m.index || 0;
    const from = Math.max(0, idx - radius);
    const to = Math.min(text.length, idx + (m[0] || '').length + radius);
    out.push(text.slice(from, to).replace(/\s+/g, ' ').trim());
    if (out.length >= limit) break;
  }
  return out;
}

async function main() {
  const url = process.argv[2];
  if (!url || !/^https:\/\/beaconcha\.in\/validator\//i.test(url)) {
    usage();
    process.exit(1);
  }

  const headless = String(process.env.DEBUG_HEADLESS || 'false') === 'true';
  const timeoutMs = Number(process.env.DEBUG_TIMEOUT_MS || 30000);
  const waitMs = Number(process.env.DEBUG_WAIT_MS || 1500);

  const browser = await chromium.launch({ headless });
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = path.resolve(__dirname, '../../tmp', `validator-debug-${stamp}`);
  await fs.mkdir(outDir, { recursive: true });

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await page.waitForTimeout(waitMs);

    const [title, finalUrl, text, html] = await Promise.all([
      page.title(),
      page.url(),
      page.evaluate(() => document.body?.innerText || ''),
      page.content()
    ]);

    const normalizedText = text.replace(/\r/g, '');
    const parsed = extractConsensusIncome(normalizedText);
    const botChallenge = /just a moment|attention required|cloudflare/i.test(
      `${title} ${normalizedText}`
    );

    const incomeLines = findLines(normalizedText, /income|consensus|1d|24h|eth/i);
    const windows = findWindows(normalizedText, /(income|consensus|1d|24h|eth)/gi);

    const screenshotPath = path.join(outDir, 'page.png');
    const htmlPath = path.join(outDir, 'page.html');
    const textPath = path.join(outDir, 'page.txt');
    const reportPath = path.join(outDir, 'report.json');

    await page.screenshot({ path: screenshotPath, fullPage: true });
    await fs.writeFile(htmlPath, html, 'utf8');
    await fs.writeFile(textPath, normalizedText, 'utf8');

    const report = {
      requestedUrl: url,
      finalUrl,
      title,
      headless,
      timeoutMs,
      waitMs,
      textLength: normalizedText.length,
      botChallenge,
      parsed,
      incomeLines,
      windows,
      files: {
        screenshotPath,
        htmlPath,
        textPath
      },
      checkedAt: new Date().toISOString()
    };

    await fs.writeFile(reportPath, JSON.stringify(report, null, 2), 'utf8');

    console.log(JSON.stringify(report, null, 2));
    console.log(`\nSaved debug artifacts under: ${outDir}`);
  } finally {
    await page.close();
    await context.close();
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
