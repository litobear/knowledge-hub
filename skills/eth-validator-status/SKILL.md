---
name: eth-validator-status
description: 透過 beaconcha.in V2 API 查詢指定 dashboard 內驗證機狀態與收益（不再使用網頁抓取）。使用時機：使用者詢問 ETH 驗證機狀態、驗證機收益、是否正常。
---

# ETH Validator Status (API 版)

改用 Beaconcha.in API，**不再使用網頁抓取**（避免 bot challenge）。

## 必要環境變數

從 `~/.openclaw/workspace/.env.d/beaconchain.env` 載入：

- `BEACONCHAIN_API_KEY`
- `BEACONCHAIN_DASHBOARD_ID`

## 執行方式

```bash
python3 skills/eth-validator-status/scripts/check_from_beacon_api.py
```

可加 `--json` 取得原始結果。

## API 與資料來源

- `POST /api/v2/ethereum/validators/performance-aggregate`
  - 取得 epoch 區間與 dashboard 健康概況
- `POST /api/v2/ethereum/validators/rewards-list`（用最新 epoch）
  - 取得每台 validator 的收益（`total`）

## 狀態判讀

- 以最新 epoch 的 `finality` 與 `total`（收益）輸出
- `total` 由 wei 轉 ETH：`ETH = total / 1e18`

## 回覆格式（預設）

優先使用使用者指定格式：

- `驗證機 <index>，收益 <x.xxxxxxx> ETH。`
- `驗證機 <index>，收益 <x.xxxxxxx> ETH。`

若有錯誤（API key、rate limit、dashboard id），簡短說明錯誤原因並建議稍後重試。