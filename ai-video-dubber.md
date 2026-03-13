# Video English → Chinese Dubbing Pipeline

將影片中的 **英文配音轉換成中文配音**通常需要以下 AI pipeline：

```
Video
↓
Speech-to-Text (STT)
↓
Translation
↓
Text-to-Speech (TTS)
↓
Lip Sync / Audio Replacement
↓
New Dubbed Video
```

---

# 1. 常見 AI 處理流程

| Step | 技術 | 常用工具 |
|-----|------|------|
| 1 | 語音辨識 (STT) | Whisper |
| 2 | 翻譯 | LLM / NLLB / DeepL |
| 3 | 中文語音生成 (TTS) | XTTS / CosyVoice / ElevenLabs |
| 4 | 嘴型同步 | Wav2Lip / SadTalker |
| 5 | 影片合成 | FFmpeg |

---

# 2. 推薦開源專案

## KrillinAI

GitHub 
https://github.com/krillinai/KrillinAI

功能：

- 影片語音辨識
- 自動翻譯
- AI配音
- 生成新影片
- 支援多語言

Pipeline

```
Video
↓
Whisper STT
↓
Translation
↓
TTS Voice
↓
FFmpeg merge
```

特點：

- 一鍵 pipeline
- Docker 部署
- 適合 YouTube / TikTok 翻譯

---

## Linly-Dubbing

GitHub 
https://github.com/Kedreamix/Linly-Dubbing

功能：

- AI 配音
- 自動字幕
- Voice cloning
- Lip sync

Pipeline

```
Video
↓
Whisper
↓
Translate
↓
Voice cloning
↓
LipSync
↓
Export video
```

---

## Open-Dubbing

GitHub 
https://github.com/Softcatala/open-dubbing

功能：

- 語音翻譯
- 自動配音
- CLI pipeline

適合：

- 自建 dubbing pipeline
- 研究用途

---

# 3. 常見 AI 模型組合

如果要自己建立系統，可以用：

```
Whisper
+
LLM Translation
+
XTTS / CosyVoice
+
Wav2Lip
+
FFmpeg

````

說明：

| 模組 | 功能 |
|----|----|
| Whisper | 語音辨識 |
| LLM | 翻譯 |
| XTTS / CosyVoice | 中文語音生成 |
| Wav2Lip | 嘴型同步 |
| FFmpeg | 影片合成 |

---

# 4. 影片處理 CLI 範例

## 1. 擷取影片音訊

```bash
ffmpeg -i video.mp4 audio.wav
````

## 2. 語音辨識

```bash
whisper audio.wav --model large
```

## 3. 翻譯文字

```bash
translate subtitles.en.txt > subtitles.zh.txt
```

## 4. 生成中文語音

```bash
tts --text subtitles.zh.txt --voice zh
```

## 5. 合成影片

```bash
ffmpeg -i video.mp4 -i zh_audio.wav -map 0:v -map 1:a -c:v copy output.mp4
```

---

# 5. 完整 AI Dubbing Pipeline

```
video.mp4
 ↓
Whisper STT
 ↓
Translation
 ↓
Chinese TTS
 ↓
Lip Sync (optional)
 ↓
FFmpeg merge
 ↓
dubbed_video.mp4
```

---

# 6. Docker 部署 (範例)

```
docker run \
-v ./videos:/data \
krillinai/dubbing \
process video.mp4 --target zh
```

---

# 7. 常見應用場景

| 用途 | 說明 |
| ------------ | -------------- |
| YouTube 影片翻譯 | 外國影片中文化 |
| 線上課程 | 國外課程配音 |
| 短影音 | TikTok / Reels |
| 教育內容 | 教學影片翻譯 |
| 內容創作 | AI 多語言影片 |

---

# 8. 延伸技術

| 技術 | 功能 |
| ------------------- | ------- |
| Voice Cloning | 模仿原講者聲音 |
| Lip Sync | 同步嘴型 |
| Multilingual TTS | 多語言配音 |
| Speaker Diarization | 多人語音分離 |
