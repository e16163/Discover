"""Build the Discover page. Usage: python make_page.py PROJECT/discover [more places to write it]

Run it from the workspace folder. Reads nights/*.json (oldest first by name) and history.json, then writes dashboard.html
there and in the newest routines/discover run, which is the copy the sidebar opens."""
import base64, json, sys
from html import escape as e
from pathlib import Path

def check(night):
    results = night["results"]
    assert len(results) <= 3, "show at most three results"
    assert len(night["notes"]) <= 4, "keep it to four notes"
    for r in results:
        name, total = r["title"], night["questions"]
        assert r["after"] == r["before"] + r["fixed"] - r["broke"], f"{name}: before, after, fixed and broke disagree"
        assert 0 <= r["broke"] <= r["before"] <= total and 0 <= r["fixed"] <= total - r["before"], f"{name}: impossible counts"
        assert r["paper"]["url"].startswith("https://"), f"{name}: the paper needs an https link"
        if r.get("apply"): assert 0 < len(r["idea"]) <= 24 and "\n" not in r["idea"] and len(r["apply"]) <= 16000, f"{name}: Qualia allows 24 characters for an idea title and 16,000 for its text"

def link(paper):
    url = paper.get("url") or ""
    return f'<a href="{e(url)}" target="_blank" rel="noopener">{e(paper["title"])}</a>' if url.startswith("https://") else e(paper["title"])

def section(r):
    stats = "".join(f"<div><dt>{k.title()}</dt><dd>{int(r[k])}</dd></div>" for k in ("before", "after", "fixed", "broke"))
    example = f"<p>{e(r['example'])}</p>" if r.get("example") else ""
    button = f"""<button data-idea="{e(r['idea'])}" data-ask="{e(r['apply'])}">Try this fix</button><p class="quiet" role="status"></p>""" if r.get("apply") else ""
    published = e(r["paper"].get("published", ""))
    source = f"Published {published} · " if published else ""
    return f"""<section><h2>{e(r['title'])}</h2><p>{e(r['summary'])}</p><dl>{stats}</dl>{example}<p class="quiet">{e(r['verdict'])} Paper: {link(r['paper'])}</p>{button}</section>\n"""

def make(nights, papers=(), project="this project"):
    for night in nights: check(night)
    here = Path(__file__).parent
    page = (here / "page.html").read_text(encoding="utf-8")
    for font in ("inter", "newsreader"):
        data = base64.b64encode((here / f"{font}.woff2").read_bytes()).decode()
        page = page.replace(f"url({font}.woff2)", f"url(data:font/woff2;base64,{data})")
    last = nights[-1] if nights else None
    if last:
        body = f"""<p class="label">Discover · {e(last['date'])}</p><h1>{e(last['headline'])}</h1><p>{e(last['stuck'])}</p>\n""" + "".join(map(section, last["results"]))
        count = len(last["results"])
        if count and last.get("daily"):
            body = body.replace("</p><h1>", f" · {count} new {'idea' if count == 1 else 'ideas'} tested</p><h1>", 1)
        ask = "What should it work on next?"
    else:
        body, ask = '<p class="label">Discover</p><h1>Wake up to progress on your research</h1><p>Discover finds new papers that might fix what your project is stuck on, tests them, and shows you what worked.</p>\n', "What are you stuck on?"
    body += f"""<section><h2><label for="problem">{ask}</label></h2><textarea id="problem" rows="3" placeholder="My search misses papers that use different words for the same thing">{e((last or {}).get("problem", ""))}</textarea><button id="start" data-idea="Discover run" data-project="{e(project)}">Find and test fixes</button><p class="quiet" role="status"></p></section>\n"""
    skipped = [p for p in papers if p.get("status") != "tested"]
    more = ""
    if skipped:
        rows = "".join(f"<li>{link(p)}<br>{e(p.get('reason', ''))}</li>" for p in reversed(skipped))
        more += f"<details><summary>Papers it read and skipped ({len(skipped)})</summary><ul>{rows}</ul></details>"
    if len(nights) > 1:
        rows = "".join(f"<li>{e(n['headline'])}<br>{e(n['date'])}</li>" for n in reversed(nights[:-1]))
        more += f"<details><summary>Earlier results ({len(nights) - 1})</summary><ul>{rows}</ul></details>"
    if last and last["notes"]:
        more += "<details><summary>How this was tested</summary><ul>" + "".join(f"<li>{e(n)}</li>" for n in last["notes"]) + "</ul></details>"
    return page.replace("<main></main>", f"<main>{body}{more and f'<section>{more}</section>'}</main>")

if __name__ == "__main__":
    folder = Path(sys.argv[1])
    history = folder / "history.json"
    nights = [json.loads(p.read_text(encoding="utf-8")) for p in sorted(folder.glob("nights/*.json"), key=lambda p: p.stem)]
    papers = json.loads(history.read_text(encoding="utf-8"))["papers"] if history.exists() else []
    page = make(nights, papers, folder.parent.as_posix())
    runs = sorted(p for p in Path("routines/discover").glob("*") if p.is_dir())
    for place in [folder / "dashboard.html", *(run / "dashboard.html" for run in runs[-1:]), *map(Path, sys.argv[2:])]: place.write_text(page, encoding="utf-8")
