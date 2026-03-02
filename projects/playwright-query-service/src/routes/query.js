const express = require('express');
const { validateQueryRequest } = require('../schemas/request.schema');
const { runQuery } = require('../services/query-service');

const router = express.Router();

router.post('/', async (req, res, next) => {
  const started = Date.now();
  try {
    const payload = validateQueryRequest(req.body);
    const timeoutMs = Number(req.body.timeoutMs || process.env.REQUEST_TIMEOUT_MS || 20000);
    const headless = String(process.env.PLAYWRIGHT_HEADLESS || 'true') !== 'false';

    const data = await runQuery({ ...payload, timeoutMs, headless });

    res.json({
      success: true,
      code: 'OK',
      data,
      meta: {
        latencyMs: Date.now() - started,
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
