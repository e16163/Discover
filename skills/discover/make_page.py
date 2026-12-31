"""Turn night.json into one self-contained dashboard. Usage: python make_page.py night.json dashboard.html"""
import base64, json, sys
from pathlib import Path

def check(night):
    results = night["results"]
    assert len(results) <= 3, "show at most three results"
    for r in results:
        name, total = r["title"], night["questions"]
        assert r["after"] == r["before"] + r["fixed"] - r["broke"], f"{name}: before, after, fixed and broke disagree"
        assert 0 <= r["broke"] <= r["before"] <= total and 0 <= r["fixed"] <= total - r["before"], f"{name}: impossible counts"
        assert r["paper"]["url"].startswith("https://"), f"{name}: the paper needs an https link"
        if "apply" in r: assert 0 < len(r["idea"]) <= 24 and "\n" not in r["idea"] and len(r["apply"]) <= 16000, f"{name}: Qualia allows 24 characters for an idea title and 16,000 for its text"

def make(night):
    check(night)
    here = Path(__file__).parent
    page = (here / "page.html").read_text(encoding="utf-8")
    for font in ("inter", "newsreader"):
        data = base64.b64encode((here / f"{font}.woff2").read_bytes()).decode()
        page = page.replace(f"url({font}.woff2)", f"url(data:font/woff2;base64,{data})")
    data = json.dumps(night, ensure_ascii=False).replace("<", "\\u003c")
    return page.replace('id="night">{}<', f'id="night">{data}<')

if __name__ == "__main__":
    Path(sys.argv[2]).write_text(make(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))), encoding="utf-8")
