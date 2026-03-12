#!/usr/bin/env python3
"""
Vertex AI Gemini smoke test.

Usage:
  /home/ubuntu/.openclaw/workspace/.venv-gcal/bin/python scripts/vertex_smoke_test.py

Reads env vars (or defaults):
  GOOGLE_APPLICATION_CREDENTIALS
  GOOGLE_CLOUD_PROJECT
  GOOGLE_CLOUD_LOCATION
  VERTEX_MODEL (default: gemini-2.0-flash-001)
"""

import json
import os
import sys

import requests
from google.auth.transport.requests import Request
from google.oauth2 import service_account


def main() -> int:
    sa = os.getenv(
        "GOOGLE_APPLICATION_CREDENTIALS",
        "/home/ubuntu/.openclaw/workspace/.env.d/google-sa.json",
    )
    project = os.getenv("GOOGLE_CLOUD_PROJECT", "project-410ec881-ba84-4484-a9d")
    location = os.getenv("GOOGLE_CLOUD_LOCATION", "us-central1")
    model = os.getenv("VERTEX_MODEL", "gemini-2.0-flash-001")

    if not os.path.exists(sa):
        print(f"[ERR] service account file not found: {sa}")
        return 2

    creds = service_account.Credentials.from_service_account_file(
        sa, scopes=["https://www.googleapis.com/auth/cloud-platform"]
    )
    creds.refresh(Request())

    url = (
        f"https://{location}-aiplatform.googleapis.com/v1/projects/{project}/"
        f"locations/{location}/publishers/google/models/{model}:generateContent"
    )
    headers = {
        "Authorization": f"Bearer {creds.token}",
        "Content-Type": "application/json",
    }
    body = {
        "contents": [
            {"role": "user", "parts": [{"text": "Reply with OK only."}]}
        ]
    }

    r = requests.post(url, headers=headers, json=body, timeout=60)
    print(f"[HTTP] {r.status_code}")

    try:
        data = r.json()
    except Exception:
        print(r.text[:1000])
        return 1

    if r.status_code != 200:
        print(json.dumps(data, ensure_ascii=False, indent=2)[:2000])
        return 1

    text = (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [{}])[0]
        .get("text", "")
        .strip()
    )
    print(f"[MODEL] {data.get('modelVersion', model)}")
    print(f"[REPLY] {text}")
    print("[OK] Vertex Gemini smoke test passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
