#!/usr/bin/env python3
import argparse, json, os, time
from pathlib import Path
from urllib import request, error

BASE = "https://beaconcha.in/api/v2/ethereum/validators"


def load_env_file(path: Path):
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s or s.startswith("#") or "=" not in s:
            continue
        k, v = s.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip())


def post_json(url: str, api_key: str, payload: dict, timeout: int = 20):
    req = request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "openclaw-eth-validator-status-api/1.0",
        },
    )
    with request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def wei_to_eth_str(wei_str: str) -> str:
    try:
        eth = int(wei_str) / 1e18
        return f"{eth:.8f}"
    except Exception:
        return "0.00000000"


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--json", action="store_true")
    p.add_argument("--timeout", type=int, default=20)
    args = p.parse_args()

    load_env_file(Path.home() / ".openclaw/workspace/.env.d/beaconchain.env")

    api_key = os.getenv("BEACONCHAIN_API_KEY")
    dashboard_id = os.getenv("BEACONCHAIN_DASHBOARD_ID")
    chain = os.getenv("BEACONCHAIN_CHAIN", "mainnet")

    if not api_key or not dashboard_id:
        msg = "missing BEACONCHAIN_API_KEY or BEACONCHAIN_DASHBOARD_ID"
        if args.json:
            print(json.dumps({"ok": False, "error": msg}, ensure_ascii=False))
        else:
            print(f"ERROR: {msg}")
        return 1

    did = int(dashboard_id)

    # 1) aggregate -> latest epoch
    agg = post_json(
        f"{BASE}/performance-aggregate",
        api_key,
        {"chain": chain, "validator": {"dashboard_id": did}, "range": {"evaluation_window": "24h"}},
        timeout=args.timeout,
    )
    end_epoch = int(((agg.get("range") or {}).get("epoch") or {}).get("end"))

    # 2) rewards-list latest finalized epoch (retry once if 429)
    rows = []
    last_err = None
    for i in range(2):
        try:
            reward = post_json(
                f"{BASE}/rewards-list",
                api_key,
                {"chain": chain, "validator": {"dashboard_id": did}, "epoch": end_epoch - i},
                timeout=args.timeout,
            )
            rows = reward.get("data") or []
            if rows:
                break
        except error.HTTPError as e:
            last_err = f"HTTP {e.code}"
            if e.code == 429 and i == 0:
                time.sleep(2)
                continue
            raise

    out = {
        "ok": True,
        "dashboard_id": did,
        "epoch": end_epoch,
        "validators": [],
        "note": last_err,
    }

    for r in rows:
        v = r.get("validator") or {}
        out["validators"].append(
            {
                "index": v.get("index"),
                "public_key": v.get("public_key"),
                "reward_wei": r.get("total", "0"),
                "reward_eth": wei_to_eth_str(r.get("total", "0")),
            }
        )

    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=2))
    else:
        for item in out["validators"]:
            print(f"驗證機 {item['index']}，收益 {item['reward_eth']} ETH。")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
