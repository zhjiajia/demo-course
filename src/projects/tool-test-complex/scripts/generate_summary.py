from __future__ import annotations

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
INPUT_PATH = ROOT / "input" / "items.json"
OUTPUT_DIR = ROOT / "output"
SUMMARY_TXT_PATH = OUTPUT_DIR / "summary.txt"
SUMMARY_JSON_PATH = OUTPUT_DIR / "summary.json"


def main() -> None:
    data = json.loads(INPUT_PATH.read_text(encoding="utf-8"))
    items = data["items"]

    total_items = len(items)
    total_points = sum(item["points"] for item in items)
    top_item = max(items, key=lambda item: item["points"])["id"]
    ids = [item["id"] for item in items]

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    summary_lines = [
        f"TOTAL_ITEMS: {total_items}",
        f"TOTAL_POINTS: {total_points}",
        f"TOP_ITEM: {top_item}",
        f"IDS: {','.join(ids)}",
    ]
    SUMMARY_TXT_PATH.write_text("\n".join(summary_lines) + "\n", encoding="utf-8")

    summary_json = {
        "total_items": total_items,
        "total_points": total_points,
        "top_item": top_item,
        "ids": ids,
    }
    SUMMARY_JSON_PATH.write_text(
        json.dumps(summary_json, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
