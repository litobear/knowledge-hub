# playwright-query-service

Local microservice for headless browser queries using Playwright in Docker.

## Project path

`/home/ubuntu/.openclaw/workspace/projects/playwright-query-service`

## Quick start

```bash
cd /home/ubuntu/.openclaw/workspace/projects/playwright-query-service
./scripts/start.sh
```

## API

### Health

```bash
curl -s http://127.0.0.1:3400/health | jq
```

### Query (Yahoo 即時頭條)

```bash
curl -s http://127.0.0.1:3400/v1/query \
  -H 'content-type: application/json' \
  -d '{
    "provider":"yahoo-news",
    "action":"top_headlines",
    "params":{"limit":10},
    "timeoutMs":20000
  }' | jq
```

### Query (Beaconcha 驗證機健康檢查)

預設會從 `.env` 的 `BEACON_VALIDATOR_URLS` 讀取 URL 清單，並用 `CONSENSUS_INCOME_THRESHOLD`（預設 0.00190）判定是否健康。

```bash
curl -s http://127.0.0.1:3400/v1/query \
  -H 'content-type: application/json' \
  -d '{
    "provider":"beaconcha.in",
    "action":"validators_health",
    "params":{
      "threshold":0.00190
    },
    "timeoutMs":25000
  }' | jq
```

也可以在 request 內動態傳入網址清單（具擴充彈性）：

```bash
curl -s http://127.0.0.1:3400/v1/query \
  -H 'content-type: application/json' \
  -d '{
    "provider":"beaconcha.in",
    "action":"validators_health",
    "params":{
      "threshold":0.00190,
      "urls":[
        "https://beaconcha.in/validator/0x91a06...",
        "https://beaconcha.in/validator/0xa0510..."
      ]
    }
  }' | jq
```

## OpenClaw call examples

### curl

```bash
curl -s http://127.0.0.1:3400/v1/query \
  -H 'content-type: application/json' \
  -d '{"provider":"yahoo-news","action":"top_headlines","params":{"limit":5}}'
```

### JavaScript (Node 18+)

```js
const resp = await fetch('http://127.0.0.1:3400/v1/query', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    provider: 'yahoo-news',
    action: 'top_headlines',
    params: { limit: 5 },
    timeoutMs: 20000
  })
});

const data = await resp.json();
console.log(JSON.stringify(data, null, 2));
```
