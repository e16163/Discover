"""Collect candidates and score the project's held-out predictions. See SKILL.md."""
import argparse
import calendar
from datetime import date
import json
from math import comb
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlencode
from urllib.request import urlopen
import xml.etree.ElementTree as ET


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)


def key(url):
    return re.sub(r"v\d+$", "", url.split("?")[0].lower().rstrip("/").replace("http:", "https:"))


def words(text):
    return " ".join(re.findall(r"\w+", text.casefold()))


def cutoff(today):
    month = (today.month - 7) % 12 + 1
    year = today.year - int(today.month <= 6)
    return date(year, month, min(today.day, calendar.monthrange(year, month)[1]))


def candidates(xml, history, today):
    urls = {key(p["url"]) for p in history if p.get("url")}
    titles = {words(p["title"]) for p in history}
    for entry in ET.fromstring(xml).findall("{*}entry"):
        def field(name):
            return " ".join(entry.findtext("{*}" + name, "").split())
        title, url = field("title"), key(field("id"))
        if not url.startswith("https://arxiv.org/abs/"):
            raise ValueError("Unexpected arXiv response: " + title)
        published = date.fromisoformat(field("published")[:10])
        if cutoff(today) <= published <= today and url not in urls and words(title) not in titles:
            titles.add(words(title))
            urls.add(url)
            yield dict(title=title, url=url, published=str(published), abstract=field("summary"))


def search(query, history, today):
    params = urlencode(dict(search_query=query, sortBy="relevance", max_results=60))
    with urlopen("https://export.arxiv.org/api/query?" + params, timeout=30) as response:
        return list(candidates(response.read(), history, today))


def score(plan, rows, papers, history, today):
    ideas = plan["ideas"]
    if not 1 <= len(ideas) <= 3 or not rows:
        raise ValueError("Need one to three ideas and scored cases")
    ids = {row["id"] for row in rows}
    if len(ids) != len(rows) or ids != set(plan["case_ids"]) or len(ids) != len(plan["case_ids"]):
        raise ValueError("Expected the exact held-out IDs once each")
    for row in rows:
        if len(row["passes"]) != len(ideas)+1 or any(type(x) is not bool for x in row["passes"]):
            raise ValueError("Expected a Boolean baseline and one Boolean per idea")
    sources = {key(p["url"]): p for p in papers}
    seen = {key(p["url"]) for p in history if p.get("url")}
    approaches = {words(p["approach"]) for p in history if p.get("approach")}
    tests = len(ideas) + sum(p["status"] == "tested" for p in history)
    before = sum(row["passes"][0] for row in rows)
    results = []
    for i, idea in enumerate(ideas, 1):
        url = key(idea["url"])
        paper = sources.get(url)
        approach = words(idea["approach"])
        if not paper or url in seen or not approach or approach in approaches:
            raise ValueError("Unknown or repeated paper or method: " + url)
        if not cutoff(today) <= date.fromisoformat(paper["published"]) <= today:
            raise ValueError("Paper outside six-month window")
        if not idea["why"].strip() or not idea["method"].strip():
            raise ValueError("Explain the project connection and paper method")
        seen.add(url)
        approaches.add(approach)
        changes = [int(r["passes"][i])-int(r["passes"][0]) for r in rows]
        fixed, broke = changes.count(1), changes.count(-1)
        n = fixed+broke
        p = min(1, 2*sum(comb(n,k) for k in range(min(fixed,broke)+1))/(1<<n))
        win = fixed > broke and p < 0.05/tests
        results.append(dict(title=idea["title"], summary=idea["why"]+" "+idea["method"],
                            paper={k:paper[k] for k in ("title","url","published")},
                            before=before, after=before+fixed-broke, fixed=fixed, broke=broke,
                            approach=approach, p=p, verdict="Clear gain." if win else "No clear gain."))
    winner = max((r for r in results if r["verdict"] == "Clear gain."), key=lambda r:r["after"], default=None)
    headline = "No clear improvement this morning"
    if winner:
        idea = ideas[results.index(winner)]
        headline = f'{winner["title"]} helped on {winner["fixed"]} cases and hurt on {winner["broke"]}'
        if idea.get("apply"):
            winner.update(idea=idea["title"][:24], apply=idea["apply"])
    return dict(daily=True, date=today.strftime("%B %d, %Y"), problem=plan["problem"], headline=headline,
                stuck=f'{plan["problem"]} The original passed {before} of {len(rows)} cases.',
                questions=len(rows), results=results,
                notes=[f"Exact paired test, two-sided. Cutoff 0.05 divided by {tests} comparisons.",
                       plan["metric"]])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("--day", type=date.fromisoformat, default=date.today())
    parser.add_argument("--search", help="Public arXiv query. Omit to score the saved run.")
    args = parser.parse_args()
    root, today = args.folder, args.day
    work = root / "work" / str(today)
    record = root / "history.json"
    history = load(record)["papers"] if record.exists() else []
    target = root / "nights" / f"{today}.json"
    if target.exists():
        parser.error("Today's report already exists")
    pool = work / "papers.json"
    if args.search:
        papers = load(pool) if pool.exists() else []
        papers += search(args.search, history+papers, today)
        save(pool, papers)
        print(len(papers), "candidates in", pool)
        return
    result = score(load(work/"plan.json"), load(work/"scores.json"), load(pool), history, today)
    from make_page import check
    check(result)
    for r in result["results"]:
        history.append(dict(**r["paper"], approach=r["approach"], status="tested",
                            reason=r["summary"], night=str(today)))
    save(target, result)
    save(record, {"papers":history})
    subprocess.run([sys.executable, Path(__file__).with_name("make_page.py"), root], check=True)


if __name__ == "__main__":
    main()
