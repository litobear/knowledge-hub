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
