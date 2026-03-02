# API Spec

## GET /health

Returns service health status.

## POST /v1/query

Request body:

- `provider` (string)
- `action` (string)
- `params` (object, optional)
- `timeoutMs` (number, optional)

Current supported pair:

- `provider: "yahoo-news"`
- `action: "top_headlines"`
- `params.limit`: 1~30
