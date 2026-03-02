const { chromium } = require('playwright');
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
      matchedBy: 'income-1d-eth',
      regex: /income\s*1d[\s\S]{0,40}?([+-]?\d+(?:\.\d+)?)(?:\s*eth)?/i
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

        checks.push({
          url,
          title: snapshot.title,
          consensusIncome1d: value,
          threshold,
          healthy: value !== null ? value > threshold : null,
          matchedBy,
          botChallenge,
          error: botChallenge ? 'BOT_CHALLENGE_DETECTED' : undefined,
          checkedAt: new Date().toISOString()
        });
      } catch (err) {
        checks.push({
          url,
          consensusIncome1d: null,
          threshold,
          healthy: null,
          error: err.message,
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

module.exports = { checkBeaconValidators };
