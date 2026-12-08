"""Upload one approved Short to YouTube (Data API v3, resumable videos.insert). Standard library only.

Usage: python tools/upload_youtube.py <video.mp4> <publish.json> [--out result.json]
Credentials come from the environment (GitHub Actions secrets): YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN.
publish.json: {"title", "description", "tags": [...], "privacy": "private"|"unlisted"|"public", "publishAt"?: ISO time}
Always sets containsSyntheticMedia=true (AI disclosure), selfDeclaredMadeForKids=false, category 27 (Education).
Note: a new, unaudited Google API project can only publish PRIVATE videos (YouTube locks them).
"""
import argparse, json, os, sys, urllib.error, urllib.parse, urllib.request

TOKEN_URL = "https://oauth2.googleapis.com/token"
UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status"


def access_token():
    body = urllib.parse.urlencode({
        "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
        "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token"}).encode()
    with urllib.request.urlopen(urllib.request.Request(TOKEN_URL, body), timeout=30) as r:
        return json.load(r)["access_token"]


def explain(e):
    """print Google's error body (reason) instead of a bare HTTP code"""
    try: print("Google says:", e.read().decode()[:2000], file=sys.stderr)
    except Exception: pass


def scopes(tok):
    try:
        with urllib.request.urlopen("https://oauth2.googleapis.com/tokeninfo?access_token=" + tok, timeout=30) as r:
            return json.load(r).get("scope", "")
    except Exception as e:
        return f"(tokeninfo failed: {e})"


def main():
    try:
        return run()
    except urllib.error.HTTPError as e:
        explain(e); raise


def run():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("meta"); ap.add_argument("--out", default="upload_result.json")
    a = ap.parse_args()
    meta = json.load(open(a.meta))
    title = meta["title"][:100]
    if "#shorts" not in title.lower() and "#shorts" not in meta.get("description", "").lower():
        meta["description"] = meta.get("description", "") + "\n\n#Shorts"
    status = {"privacyStatus": meta.get("privacy", "private"), "selfDeclaredMadeForKids": False, "containsSyntheticMedia": True}
    if meta.get("publishAt"):
        status["publishAt"] = meta["publishAt"]; status["privacyStatus"] = "private"
    resource = {"snippet": {"title": title, "description": meta.get("description", "")[:5000], "tags": meta.get("tags", [])[:30],
                            "categoryId": str(meta.get("categoryId", 27)), "defaultLanguage": "en", "defaultAudioLanguage": "en"},
                "status": status}
    tok = access_token()
    print("token scopes:", scopes(tok))
    size = os.path.getsize(a.video)
    init = urllib.request.Request(UPLOAD_URL, json.dumps(resource).encode(), method="POST", headers={
        "Authorization": f"Bearer {tok}", "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)})
    with urllib.request.urlopen(init, timeout=60) as r:
        loc = r.headers["Location"]
    with open(a.video, "rb") as f:
        put = urllib.request.Request(loc, f.read(), method="PUT", headers={"Authorization": f"Bearer {tok}", "Content-Type": "video/mp4"})
    with urllib.request.urlopen(put, timeout=600) as r:
        res = json.load(r)
    vid = res["id"]
    out = {"id": vid, "url": f"https://youtube.com/shorts/{vid}", "status": res.get("status"), "title": title}
    json.dump(out, open(a.out, "w"), indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    sys.exit(main())
