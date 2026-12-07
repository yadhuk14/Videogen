"""Collect trending candidates from free sources into one JSON list.

Usage: python tools/fetch_trends.py [--out runs/<date>/candidates.json] [--date YYYY-MM-DD]
Sources (each optional: a blocked/failed source is skipped and reported):
  wikipedia   top English Wikipedia articles yesterday (pageviews, minus evergreen/meta pages)
  bbc         BBC News top stories + science/technology RSS
  hn          Hacker News top stories (score)
Each candidate: {source, title, score, url, summary?}. Ranking/judging is done by Claude (topic-judge), not here.
"""
import argparse, datetime as dt, json, os, re, sys, urllib.request
import xml.etree.ElementTree as ET

UA = {"User-Agent": "shorts-factory-trends/0.1 (research script)"}
SKIP_WIKI = re.compile(r"^(Main_Page|Special:|Wikipedia:|Portal:|File:|Help:|Talk:|Template:|Category:|Deaths_in_|List_of_|\.xxx|XXX|Pornhub|xHamster|Cleopatra$)")
EVERGREEN = {"Google", "YouTube", "Facebook", "Instagram", "ChatGPT", "Wikipedia", "Bible", "United_States", "India", "Donald_Trump", "Taylor_Swift", "Cristiano_Ronaldo", "Lionel_Messi", "Elon_Musk"}


def get(url, timeout=20):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def wikipedia(day):
    y, m, d = day.strftime("%Y"), day.strftime("%m"), day.strftime("%d")
    data = json.loads(get(f"https://en.wikipedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/{y}/{m}/{d}"))
    out = []
    for a in data["items"][0]["articles"][:120]:
        t = a["article"]
        if SKIP_WIKI.search(t) or t in EVERGREEN:
            continue
        out.append({"source": "wikipedia", "title": t.replace("_", " "), "score": a["views"], "url": f"https://en.wikipedia.org/wiki/{t}"})
    return out[:60]


def bbc():
    out = []
    for feed in ("", "science_and_environment/", "technology/", "world/"):
        root = ET.fromstring(get(f"https://feeds.bbci.co.uk/news/{feed}rss.xml"))
        for i, it in enumerate(root.iter("item")):
            out.append({"source": "bbc/" + (feed.strip("/") or "top"), "title": it.findtext("title"), "summary": it.findtext("description"),
                        "url": it.findtext("link"), "score": 40 - i})
            if i >= 19:
                break
    return out


def hn():
    ids = json.loads(get("https://hacker-news.firebaseio.com/v0/topstories.json"))[:30]
    out = []
    for i in ids:
        s = json.loads(get(f"https://hacker-news.firebaseio.com/v0/item/{i}.json"))
        if s and s.get("title"):
            out.append({"source": "hn", "title": s["title"], "score": s.get("score", 0), "url": s.get("url") or f"https://news.ycombinator.com/item?id={i}"})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out")
    ap.add_argument("--date", help="Wikipedia day (default: yesterday UTC)")
    a = ap.parse_args()
    day = dt.date.fromisoformat(a.date) if a.date else dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=1)
    cands, report = [], {}
    for name, fn in (("wikipedia", lambda: wikipedia(day)), ("bbc", bbc), ("hn", hn)):
        try:
            got = fn(); cands += got; report[name] = len(got)
        except Exception as e:  # a blocked or broken source must not stop the run
            report[name] = f"FAILED: {type(e).__name__}: {e}"[:160]
    seen, uniq = set(), []
    for c in cands:
        k = re.sub(r"\W+", " ", (c["title"] or "").lower()).strip()
        if k and k not in seen:
            seen.add(k); uniq.append(c)
    res = {"date": str(day), "sources": report, "count": len(uniq), "candidates": uniq}
    out = a.out or os.path.join("runs", str(dt.date.today()), "candidates.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(res, open(out, "w"), indent=1, ensure_ascii=False)
    print(json.dumps(report), "->", out, f"({len(uniq)} candidates)")
    return 0 if any(isinstance(v, int) and v for v in report.values()) else 1


if __name__ == "__main__":
    sys.exit(main())
