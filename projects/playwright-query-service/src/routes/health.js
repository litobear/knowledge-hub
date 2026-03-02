const express = require('express');

const router = express.Router();

router.get('/', (_req, res) => {
  res.json({
    success: true,
    code: 'OK',
    data: {
      service: 'playwright-query-service',
      status: 'healthy'
    },
    meta: {
      timestamp: new Date().toISOString()
    }
  });
});

module.exports = router;
