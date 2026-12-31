"""Turn night.json into one self-contained dashboard. Usage: python make_page.py night.json dashboard.html"""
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

def section(r):
    stats = "".join(f"<div><dt>{k.title()}</dt><dd>{int(r[k])}</dd></div>" for k in ("before", "after", "fixed", "broke"))
    example = f"<p>{e(r['example'])}</p>" if r.get("example") else ""
    button = f"""<button data-idea="{e(r['idea'])}" data-apply="{e(r['apply'])}">Copy request for Qualia</button><div class="quiet" role="status"></div>""" if r.get("apply") else ""
    paper = f"""<a href="{e(r['paper']['url'])}" target="_blank" rel="noopener">{e(r['paper']['title'])}</a>"""
    return f"""<section><h2>{e(r['title'])}</h2><p>{e(r['summary'])}</p><dl>{stats}</dl>{example}<p class="quiet">{e(r['verdict'])} Paper: {paper}</p>{button}</section>\n"""

def make(night):
    check(night)
    here = Path(__file__).parent
    page = (here / "page.html").read_text(encoding="utf-8")
    for font in ("inter", "newsreader"):
        data = base64.b64encode((here / f"{font}.woff2").read_bytes()).decode()
        page = page.replace(f"url({font}.woff2)", f"url(data:font/woff2;base64,{data})")
    notes = "".join(f'<p class="quiet">{e(n)}</p>' for n in night["notes"])
    body = f"""<p class="date">Discover · {e(night['date'])}</p><h1>{e(night['headline'])}</h1><p>{e(night['stuck'])}</p>\n""" + "".join(map(section, night["results"])) + f"<section>{notes}</section>"
    return page.replace("<main>{}</main>", f"<main>{body}</main>")

if __name__ == "__main__":
    Path(sys.argv[2]).write_text(make(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))), encoding="utf-8")
