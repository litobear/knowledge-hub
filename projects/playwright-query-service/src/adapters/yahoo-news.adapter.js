const { chromium } = require('playwright');
const { AppError } = require('../utils/errors');

async function yahooTopHeadlines({ limit = 10, timeoutMs = 20000, headless = true }) {
  const browser = await chromium.launch({ headless });
  const context = await browser.newContext({ locale: 'zh-TW' });
  const page = await context.newPage();

  try {
    await page.goto('https://tw.news.yahoo.com/', {
      waitUntil: 'domcontentloaded',
      timeout: timeoutMs
    });

    const items = await page.evaluate((max) => {
      const anchors = Array.from(document.querySelectorAll('a[href$=".html"]'));
      const out = [];
      const seen = new Set();

      for (const a of anchors) {
        const title = (a.textContent || '').replace(/\s+/g, ' ').trim();
        let href = a.getAttribute('href') || '';
        if (!title || title.length < 8) continue;
        if (!href) continue;
        if (href.startsWith('/')) href = `https://tw.news.yahoo.com${href}`;
        if (!href.includes('tw.news.yahoo.com')) continue;
        if (seen.has(title)) continue;

        seen.add(title);
        out.push({ title, url: href });
        if (out.length >= max) break;
      }

      return out;
    }, Math.min(Math.max(Number(limit) || 10, 1), 30));

    return {
      provider: 'yahoo-news',
      action: 'top_headlines',
      headlines: items
    };
  } catch (err) {
    throw new AppError('UPSTREAM_QUERY_FAILED', err.message || 'Yahoo query failed', 502);
  } finally {
    await context.close();
    await browser.close();
  }
}

module.exports = { yahooTopHeadlines };
