---
name: eth-validator-status
description: Check the user's two ETH validators via local playwright-query-service (provider beaconcha.in) and return a short, human-readable Traditional Chinese status summary. Use when the user asks about ETH validator status, 驗證機狀態, or whether validators are normal.
---

# ETH Validator Status

Use local microservice first. Do not use Brave Search unless the local service is unavailable.

## API Call

Send POST request to:
- `http://127.0.0.1:3400/v1/query`

Request body:

```json
{
  "provider": "beaconcha.in",
  "action": "validators_health",
  "params": {
    "threshold": 0.00190,
    "urls": [
      "https://beaconcha.in/validator/0xa0510cd1785ae7d260612459f4bb646c994bbee4ac01045ff365cc640c84fe5162b7016cc711aa16273f02b0f704b1df",
      "https://beaconcha.in/validator/0x91a06b682ff45ea08f05d23ed98fc2e718c0229214e19c22afef57a976e7a7e37f5ead1e8edbcf8a0b652f757dcfd2f9"
    ]
  },
  "timeoutMs": 30000
}
```

## Interpretation Rules

- `healthy === true`: 正常（前一天 consensus income > 0.00190）
- `healthy === false`: 異常（低於或等於門檻）
- `healthy === null` and `botChallenge === true`: 無法判定（網站防護驗證）
- `healthy === null` and no botChallenge: 無法判定（抓取失敗）

## Output Style

Return a short human-readable summary in Traditional Chinese:

1. 一句總結（例如：2 台中 1 台正常、1 台待確認）
2. 逐台條列（台 1 / 台 2）
   - 狀態：正常 / 異常 / 無法判定
   - consensus income（若有）
   - 必要時附一句建議（例如稍後重試）

Do not include raw JSON unless user asks for it.
