import os
import re
import time
import json
import sqlite3
import hashlib
from datetime import datetime
from dateutil import tz
import feedparser
import requests

DB_PATH = os.getenv("DB_PATH", "/data/state.db")
CHECK_INTERVAL_MIN = int(os.getenv("CHECK_INTERVAL_MIN", "10"))
TZ_NAME = os.getenv("TZ", "UTC")
SUMMARY_TIMES = [x.strip() for x in os.getenv("SUMMARY_TIMES", "08:00,20:00").split(",") if x.strip()]
MAJOR_KEYWORDS = [x.strip().lower() for x in os.getenv("MAJOR_KEYWORDS", "hack,exploit,etf approved,sec sues,delist,insolvency,bankruptcy,bridge attack").split(",") if x.strip()]
TRACK_KEYWORDS = [x.strip().lower() for x in os.getenv("TRACK_KEYWORDS", "bitcoin,btc,ethereum,eth,solana,sol,xrp,binance,coinbase,etf,stablecoin").split(",") if x.strip()]

LINE_CHANNEL_ACCESS_TOKEN = os.getenv("LINE_CHANNEL_ACCESS_TOKEN", "")
LINE_TO = os.getenv("LINE_TO", "")

SOURCES = [
    "https://www.coindesk.com/arc/outboundfeeds/rss/",
    "https://www.theblock.co/rss.xml",
    "https://decrypt.co/feed",
    "https://blog.binance.com/en/rss",
    "https://www.coinbase.com/blog.rss",
]


def now_local():
    return datetime.now(tz=tz.gettz(TZ_NAME))


def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("""
    CREATE TABLE IF NOT EXISTS seen_items (
      id TEXT PRIMARY KEY,
      title TEXT,
      url TEXT,
      published TEXT,
      source TEXT,
      major INTEGER DEFAULT 0,
      sent_at TEXT
    )
    """)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT
    )
    """)
    conn.commit()
    conn.close()


def item_id(title, link):
    return hashlib.sha256(f"{title}|{link}".encode()).hexdigest()


def contains_any(text, arr):
    t = text.lower()
    return any(k in t for k in arr)


def is_major(text):
    return contains_any(text, MAJOR_KEYWORDS)


def is_relevant(text):
    return contains_any(text, TRACK_KEYWORDS) or is_major(text)


def line_push(message_text):
    if not LINE_CHANNEL_ACCESS_TOKEN or not LINE_TO:
        print("[warn] LINE token or target missing; skip push")
        print(message_text)
        return
    url = "https://api.line.me/v2/bot/message/push"
    headers = {
        "Authorization": f"Bearer {LINE_CHANNEL_ACCESS_TOKEN}",
        "Content-Type": "application/json",
    }
    payload = {
        "to": LINE_TO,
        "messages": [{"type": "text", "text": message_text[:5000]}],
    }
    resp = requests.post(url, headers=headers, data=json.dumps(payload), timeout=15)
    if resp.status_code >= 300:
        print("[error] LINE push failed", resp.status_code, resp.text)


def fetch_entries():
    rows = []
    for src in SOURCES:
        try:
            feed = feedparser.parse(src)
            for e in feed.entries[:30]:
                title = (e.get("title") or "").strip()
                link = (e.get("link") or "").strip()
                summary = re.sub("<[^<]+?>", " ", e.get("summary", ""))
                text = f"{title} {summary}"
                if not title or not link:
                    continue
                if not is_relevant(text):
                    continue
                rows.append({
                    "title": title,
                    "link": link,
                    "published": e.get("published", ""),
                    "source": src,
                    "major": 1 if is_major(text) else 0,
                })
        except Exception as ex:
            print(f"[warn] source failed: {src} -> {ex}")
    return rows


def save_and_alert(items):
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    major_new = []
    for it in items:
        iid = item_id(it['title'], it['link'])
        cur.execute("SELECT 1 FROM seen_items WHERE id=?", (iid,))
        if cur.fetchone():
            continue
        cur.execute(
            "INSERT INTO seen_items(id,title,url,published,source,major,sent_at) VALUES(?,?,?,?,?,?,?)",
            (iid, it['title'], it['link'], it['published'], it['source'], it['major'], datetime.utcnow().isoformat()),
        )
        if it['major'] == 1:
            major_new.append(it)
    conn.commit()
    conn.close()

    if major_new:
        lines = ["🚨 Crypto 重大事件快報"]
        for i, it in enumerate(major_new[:5], start=1):
            lines.append(f"{i}. {it['title']}")
        line_push("\n".join(lines))


def should_send_summary(now_dt):
    hm = now_dt.strftime("%H:%M")
    if hm not in SUMMARY_TIMES:
        return False
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("SELECT value FROM meta WHERE key='last_summary_slot'")
    row = cur.fetchone()
    today_slot = now_dt.strftime("%Y-%m-%d") + " " + hm
    if row and row[0] == today_slot:
        conn.close()
        return False
    cur.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('last_summary_slot',?)", (today_slot,))
    conn.commit()
    conn.close()
    return True


def send_summary():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("""
      SELECT title FROM seen_items
      WHERE sent_at >= datetime('now','-12 hours')
      ORDER BY sent_at DESC LIMIT 8
    """)
    rows = [r[0] for r in cur.fetchall()]
    conn.close()
    if not rows:
        line_push("📰 Crypto 摘要：過去 12 小時未抓到符合關鍵字的新訊息。")
        return
    msg = ["📰 Crypto 早/晚摘要"]
    for i, t in enumerate(rows, start=1):
        msg.append(f"{i}. {t}")
    line_push("\n".join(msg))


def run_once():
    items = fetch_entries()
    save_and_alert(items)
    n = now_local()
    if should_send_summary(n):
        send_summary()


if __name__ == "__main__":
    init_db()
    print(f"[info] crypto-signal-service started, every {CHECK_INTERVAL_MIN} min")
    while True:
        try:
            run_once()
        except Exception as e:
            print("[error] run loop", e)
        time.sleep(CHECK_INTERVAL_MIN * 60)
