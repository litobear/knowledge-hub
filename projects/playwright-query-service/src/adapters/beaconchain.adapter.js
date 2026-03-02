const { chromium } = require('playwright');
const fs = require('fs/promises');
const path = require('path');
const { AppError } = require('../utils/errors');

function parseNumber(text) {
  if (!text) return null;
  const cleaned = String(text).replace(/,/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function extractConsensusIncome(text) {
  if (!text) return { value: null, matchedBy: null };

  const patterns = [
    {
      matchedBy: 'income-1d-pipe-layout',
      regex: /income\s*1d\s*\|\s*7d\s*\|\s*31d[\s:|]*([+-]?\d+(?:\.\d+)?)/i
    },
    {
      matchedBy: 'income-1d-eth',
      regex: /income\s*1d[\s:|]*([+-]?\d+(?:\.\d+)?)(?:\s*eth)?/i
    },
    {
      matchedBy: '1d-consensus-income',
      regex: /(1d|24h)[\s\S]{0,80}?consensus\s*income[\s\S]{0,40}?([+-]?\d+(?:\.\d+)?)/i
    },
    {
      matchedBy: 'consensus-income-1d',
      regex: /consensus\s*income[\s\S]{0,80}?(1d|24h)[\s\S]{0,40}?([+-]?\d+(?:\.\d+)?)/i
    },
    {
      matchedBy: 'consensus-income-generic',
      regex: /consensus\s*income[\s\S]{0,60}?([+-]?\d+(?:\.\d+)?)/i
    }
  ];

  for (const p of patterns) {
    const m = text.match(p.regex);
    if (!m) continue;
    const numCandidate = m[m.length - 1];
    const value = parseNumber(numCandidate);
    if (value !== null) return { value, matchedBy: p.matchedBy };
  }

  return { value: null, matchedBy: null };
}

function normalizeUrls(urls) {
  return Array.from(
    new Set(
      (urls || [])
        .map((u) => String(u || '').trim())
        .filter(Boolean)
        .filter((u) => /^https:\/\/beaconcha\.in\/validator\//i.test(u))
    )
  );
}

function getArtifactRoot() {
  return path.resolve(process.cwd(), 'tmp', 'beacon-validator-artifacts');
}

function getValidatorId(url) {
  const id = String(url || '').split('/').pop() || 'unknown';
  return id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
}

async function saveValidatorArtifacts({ page, url, title, text, parsed, threshold, botChallenge, reason }) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dirName = `${stamp}-${getValidatorId(url)}`;
  const dir = path.join(getArtifactRoot(), dirName);
  await fs.mkdir(dir, { recursive: true });

  const screenshotPath = path.join(dir, 'page.png');
  const htmlPath = path.join(dir, 'page.html');
  const textPath = path.join(dir, 'page.txt');
  const reportPath = path.join(dir, 'report.json');

  const html = await page.content();

  await Promise.all([
    page.screenshot({ path: screenshotPath, fullPage: true }),
    fs.writeFile(htmlPath, html, 'utf8'),
    fs.writeFile(textPath, text || '', 'utf8'),
    fs.writeFile(
      reportPath,
      JSON.stringify(
        {
          url,
          title,
          threshold,
          parsed,
          botChallenge,
          reason,
          savedAt: new Date().toISOString()
        },
        null,
        2
      ),
      'utf8'
    )
  ]);

  return dir;
}

async function checkBeaconValidators({ urls = [], threshold = 0.0019, timeoutMs = 25000, headless = true }) {
  const normalizedUrls = normalizeUrls(urls);

  if (normalizedUrls.length === 0) {
    throw new AppError('BAD_REQUEST', 'No valid beaconcha.in validator URLs provided', 400);
  }

  const browser = await chromium.launch({ headless });
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
  });

  const checks = [];

  try {
    for (const url of normalizedUrls) {
      const page = await context.newPage();
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
        await page.waitForTimeout(1200);

        const snapshot = await page.evaluate(() => {
          const text = (document.body?.innerText || '').replace(/\s+/g, ' ').trim();
          return {
            title: document.title || '',
            text: text.slice(0, 120000)
          };
        });

        const botChallenge = /just a moment|attention required|cloudflare/i.test(`${snapshot.title} ${snapshot.text}`);
        const { value, matchedBy } = extractConsensusIncome(snapshot.text);
        const shouldSaveArtifacts = botChallenge || value === null;
        let artifactsPath;

        if (shouldSaveArtifacts) {
          try {
            artifactsPath = await saveValidatorArtifacts({
              page,
              url,
              title: snapshot.title,
              text: snapshot.text,
              parsed: { value, matchedBy },
              threshold,
              botChallenge,
              reason: botChallenge ? 'BOT_CHALLENGE_DETECTED' : 'INCOME_1D_NOT_FOUND'
            });
          } catch (artifactErr) {
            artifactsPath = `FAILED_TO_SAVE_ARTIFACTS: ${artifactErr.message}`;
          }
        }

        checks.push({
          url,
          title: snapshot.title,
          consensusIncome1d: value,
          threshold,
          healthy: value !== null ? value > threshold : null,
          matchedBy,
          botChallenge,
          error: botChallenge ? 'BOT_CHALLENGE_DETECTED' : undefined,
          artifactsPath,
          checkedAt: new Date().toISOString()
        });
      } catch (err) {
        let artifactsPath;
        try {
          const title = await page.title().catch(() => '');
          const text = await page.evaluate(() => document.body?.innerText || '').catch(() => '');
          artifactsPath = await saveValidatorArtifacts({
            page,
            url,
            title,
            text,
            parsed: { value: null, matchedBy: null },
            threshold,
            botChallenge: false,
            reason: `REQUEST_ERROR: ${err.message}`
          });
        } catch (artifactErr) {
          artifactsPath = `FAILED_TO_SAVE_ARTIFACTS: ${artifactErr.message}`;
        }

        checks.push({
          url,
          consensusIncome1d: null,
          threshold,
          healthy: null,
          error: err.message,
          artifactsPath,
          checkedAt: new Date().toISOString()
        });
      } finally {
        await page.close();
      }
    }

    const okCount = checks.filter((x) => x.healthy === true).length;
    const failCount = checks.filter((x) => x.healthy === false).length;
    const unknownCount = checks.filter((x) => x.healthy === null).length;

    return {
      provider: 'beaconcha.in',
      action: 'validators_health',
      threshold,
      summary: {
        total: checks.length,
        okCount,
        failCount,
        unknownCount,
        allHealthy: checks.length > 0 && failCount === 0 && unknownCount === 0
      },
      checks
    };
  } catch (err) {
    throw new AppError('UPSTREAM_QUERY_FAILED', err.message || 'beaconcha validator check failed', 502);
  } finally {
    await context.close();
    await browser.close();
  }
}

module.exports = {
  checkBeaconValidators,
  parseNumber,
  extractConsensusIncome,
  normalizeUrls
};
