# OpenClaw Vertex / Gemini 模型切換片段

以下是你可直接參考的 `openclaw.json` 片段（先保守切法）。

## 方案 A（建議先用）
- Primary: `google/gemini-3-flash-preview`
- Fallback: `openai-codex/gpt-5.3-codex`

```json
{
  "agents": {
    "defaults": {
      "model": {
        "primary": "google/gemini-3-flash-preview",
        "fallbacks": [
          "openai-codex/gpt-5.3-codex"
        ]
      },
      "models": {
        "google/gemini-3-flash-preview": {},
        "openai-codex/gpt-5.3-codex": {}
      }
    }
  }
}
```

## 方案 B（成本優先）
- Primary: `google/gemini-2.0-flash-lite-preview-02-05`
- Fallback: `google/gemini-3-flash-preview`

```json
{
  "agents": {
    "defaults": {
      "model": {
        "primary": "google/gemini-2.0-flash-lite-preview-02-05",
        "fallbacks": [
          "google/gemini-3-flash-preview"
        ]
      },
      "models": {
        "google/gemini-2.0-flash-lite-preview-02-05": {},
        "google/gemini-3-flash-preview": {}
      }
    }
  }
}
```

## 套用後
1. `openclaw gateway restart`
2. 用 `/status` 檢查主模型是否切換成功
3. 跑 smoke test：

```bash
source /home/ubuntu/.openclaw/workspace/.env.d/google-sa.env
/home/ubuntu/.openclaw/workspace/.venv-gcal/bin/python /home/ubuntu/.openclaw/workspace/scripts/vertex_smoke_test.py
```
