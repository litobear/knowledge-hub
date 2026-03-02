# crypto-signal-service

每 10 分鐘巡檢加密貨幣新聞來源，符合重大事件即時推 LINE，並在固定時間發送摘要。

## 路徑
`/home/ubuntu/.openclaw/workspace/projects/直接幫你做一版 crypto-signal-service`

## 啟動
```bash
cd "/home/ubuntu/.openclaw/workspace/projects/直接幫你做一版 crypto-signal-service"
cp .env.example .env
# 編輯 .env 放入 LINE_CHANNEL_ACCESS_TOKEN 與 LINE_TO
sudo docker compose up -d --build
```

## 主要功能
- 每 10 分鐘巡檢（可調 `CHECK_INTERVAL_MIN`）
- 重大事件即時推播（`MAJOR_KEYWORDS`）
- 每日早/晚摘要（`SUMMARY_TIMES`）
- 完全不依賴 X API

## 常用指令
```bash
sudo docker compose ps
sudo docker compose logs -f --tail=100
sudo docker compose restart
```
