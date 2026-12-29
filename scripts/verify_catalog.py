#!/usr/bin/env python3
"""Verify SKATEATLAS catalog YouTube links.

Checks every film and tutorial in src/data/skate_catalog.json:
- youtubeId, url, and thumbnailUrl stay consistent
- YouTube oEmbed returns HTTP 200 with a title and channel
- catalog title/skater/brand tokens overlap the live YouTube title
- trailer / extras / behind-the-scenes uploads are flagged unless the catalog
  title itself says that is the intended cut
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CATALOG = ROOT / "src" / "data" / "skate_catalog.json"

STOPWORDS = {
    "the", "a", "an", "and", "or", "of", "in", "on", "for", "to", "with", "part",
    "video", "full", "skate", "skateboarding", "skater", "official", "presents",
    "present", "how", "tutorial", "classic", "classics", "vol", "episode",
}

SUSPICIOUS = (
    "behind the scenes",
    "behind-the-scenes",
    "bts",
    "extras",
    "trailer",
    "teaser",
    "rough cut",
    "unseen",
)


def normalize(word: str) -> str:
    aliases = {"pushing": "push", "lipslides": "lipslide", "ollies": "ollie"}
    word = aliases.get(word, word)
    if word.endswith("s") and len(word) > 4:
        word = word[:-1]
    return word


def tokens(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return {normalize(w) for w in words if len(w) > 2 and w not in STOPWORDS}


def oembed(url: str, timeout: float) -> tuple[int | None, dict | None, str | None]:
    endpoint = "https://www.youtube.com/oembed?url=" + urllib.parse.quote(url, safe="") + "&format=json"
    req = urllib.request.Request(endpoint, headers={"User-Agent": "SkateAtlasCatalogVerifier/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, json.loads(resp.read().decode()), None
    except urllib.error.HTTPError as exc:
        return exc.code, None, str(exc)
    except Exception as exc:  # noqa: BLE001
        return None, None, str(exc)


def load_entries(catalog: dict) -> list[dict]:
    entries = []
    for video in catalog["videos"]:
        entries.append(
            {
                "id": video["id"],
                "kind": "video",
                "title": video["title"],
                "people": video.get("skater", ""),
                "brand": video.get("brand", ""),
                "cityId": video.get("cityId"),
                "youtubeId": video["youtubeId"],
                "url": video["url"],
                "thumbnailUrl": video["thumbnailUrl"],
            }
        )
    for tutorial in catalog["tutorials"]:
        entries.append(
            {
                "id": tutorial["id"],
                "kind": "tutorial",
                "title": f"{tutorial['title']} {tutorial['trickEn']}",
                "people": tutorial.get("instructor", ""),
                "brand": tutorial.get("trickEn", ""),
                "cityId": None,
                "youtubeId": tutorial["youtubeId"],
                "url": tutorial["url"],
                "thumbnailUrl": tutorial["thumbnailUrl"],
            }
        )
    return entries


def check_entry(entry: dict, timeout: float) -> dict:
    issues: list[str] = []
    yid = entry["youtubeId"]
    if yid not in entry["url"]:
        issues.append("url does not contain youtubeId")
    if yid not in entry["thumbnailUrl"]:
        issues.append("thumbnailUrl does not contain youtubeId")

    status, payload, error = oembed(entry["url"], timeout)
    yt_title = (payload or {}).get("title") or ""
    yt_author = (payload or {}).get("author_name") or ""
    if status != 200 or not yt_title:
        issues.append(f"oEmbed unavailable ({status or error})")
    else:
        catalog_tokens = tokens(entry["title"]) | tokens(entry["people"]) | tokens(entry["brand"])
        yt_tokens = tokens(yt_title) | tokens(yt_author)
        instructor = entry["people"].strip().lower()
        channel = yt_author.strip().lower()
        instructor_match = bool(instructor) and (instructor in channel or channel in instructor)
        if catalog_tokens and yt_tokens and catalog_tokens.isdisjoint(yt_tokens) and not instructor_match:
            issues.append("title/keyword mismatch")

        catalog_l = entry["title"].lower()
        yt_l = yt_title.lower()
        for flag in SUSPICIOUS:
            if flag in yt_l and flag not in catalog_l:
                issues.append(f"YouTube title looks like {flag}")
                break

    return {
        **entry,
        "oembedStatus": status,
        "youtubeTitle": yt_title,
        "youtubeChannel": yt_author,
        "issues": issues,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--timeout", type=float, default=20.0)
    parser.add_argument("--workers", type=int, default=10)
    parser.add_argument("--json", action="store_true", help="print machine-readable results")
    args = parser.parse_args()

    catalog = json.loads(args.catalog.read_text())
    city_ids = {city["id"] for city in catalog["cities"]}
    entries = load_entries(catalog)

    structural: list[str] = []
    seen: dict[str, str] = {}
    for video in catalog["videos"]:
        if video["cityId"] not in city_ids:
            structural.append(f"{video['id']} has unknown cityId {video['cityId']}")
        prev = seen.get(video["youtubeId"])
        if prev:
            structural.append(f"duplicate youtubeId {video['youtubeId']} ({prev}, {video['id']})")
        seen[video["youtubeId"]] = video["id"]
    for tutorial in catalog["tutorials"]:
        prev = seen.get(tutorial["youtubeId"])
        if prev:
            structural.append(f"duplicate youtubeId {tutorial['youtubeId']} ({prev}, {tutorial['id']})")
        seen[tutorial["youtubeId"]] = tutorial["id"]

    results = []
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(check_entry, entry, args.timeout) for entry in entries]
        for future in as_completed(futures):
            results.append(future.result())
    results.sort(key=lambda row: row["id"])

    failed = [row for row in results if row["issues"]]
    if args.json:
        print(json.dumps({"structural": structural, "results": results}, ensure_ascii=False, indent=2))
    else:
        print(f"Audited {len(results)} catalog entries ({len(catalog['videos'])} films, {len(catalog['tutorials'])} tutorials)")
        for issue in structural:
            print(f"STRUCT  {issue}")
        for row in results:
            mark = "FAIL" if row["issues"] else "OK  "
            print(f"{mark} {row['id']} | {row['youtubeTitle']} | {row['youtubeChannel']}")
            for issue in row["issues"]:
                print(f"     - {issue}")
        print(f"Failed: {len(failed) + len(structural)}")

    return 1 if failed or structural else 0


if __name__ == "__main__":
    sys.exit(main())
