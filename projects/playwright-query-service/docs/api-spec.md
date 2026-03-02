# API Spec

## GET /health

Returns service health status.

## POST /v1/query

Request body:

- `provider` (string)
- `action` (string)
- `params` (object, optional)
- `timeoutMs` (number, optional)

### Supported queries

1. Yahoo headlines
- `provider: "yahoo-news"`
- `action: "top_headlines"`
- `params.limit`: 1~30

2. Beacon validator health
- `provider: "beaconcha.in"`
- `action: "validators_health"`
- `params.threshold` (number, optional): default from `CONSENSUS_INCOME_THRESHOLD` (0.00190)
- `params.urls` (string[], optional): if omitted, use `BEACON_VALIDATOR_URLS` from env

### Beacon response key fields

- `data.summary.okCount`
- `data.summary.failCount`
- `data.summary.unknownCount`
- `data.summary.allHealthy`
- `data.checks[].consensusIncome1d`
- `data.checks[].healthy`
