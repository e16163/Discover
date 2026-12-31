"""Run with: python -m unittest"""
import copy, importlib.util, json, subprocess, sys, tempfile, unittest
from pathlib import Path

root = Path(__file__).parent
spec = importlib.util.spec_from_file_location("make_page", root / "skills/discover/make_page.py")
mp = importlib.util.module_from_spec(spec); spec.loader.exec_module(mp)
night = json.loads((root / "example/discover/nights/2026-12-31.json").read_text())
result = json.loads((root / "example/result.json").read_text())

class Discover(unittest.TestCase):
    def test_committed_pages_match_a_fresh_build(self):
        self.assertEqual((root / "dashboard.html").read_text(), mp.make([night], project="example"))
        public = (root / "index.html").read_text()
        for r in night["results"]:
            self.assertIn(mp.section(r).replace(" released this month", ""), public)
        from routes import build, two_opt, length
        original = build("Nearest neighbor")
        for path in (original, build("Cheapest insertion"), build("Farthest insertion"), two_opt(original)):
            self.assertIn(f"{length(path):,} km", public)

    def test_workspace_assets_and_featured_claim(self):
        page = (root / "inspect.html").read_text(encoding="utf-8")
        for name in ("workspace.js", "workspace.css"):
            self.assertIn(name, page)
            self.assertTrue((root / name).is_file())
        rows = result["rows"]
        self.assertEqual(len({row["id"] for row in rows}), 403)
        featured = next(row for row in rows if row["id"] == "1310")
        self.assertEqual((featured["bm25"], featured["merged"]), (107, 5))

    def test_page_numbers_come_from_the_scored_run(self):
        self.assertEqual(night["questions"], result["questions"])
        for r in night["results"]:
            got = result["fixes"][r["fix"]]
            self.assertEqual([r["before"], r["after"], r["fixed"], r["broke"]], [result["before"], got["after"], got["fixed"], got["broke"]])
            self.assertTrue(got["worked"] or "apply" not in r)

    def test_scored_run_adds_up_from_its_rows(self):
        rows = result["rows"]
        self.assertEqual(len(rows), result["questions"])
        self.assertEqual(sum(r["bm25"] <= 5 for r in rows), result["before"])
        for name, got in result["fixes"].items():
            self.assertEqual(sum(r[name] <= 5 for r in rows), got["after"])
            self.assertEqual(sum(r[name] <= 5 < r["bm25"] for r in rows), got["fixed"])
            self.assertEqual(sum(r["bm25"] <= 5 < r[name] for r in rows), got["broke"])

    def test_bad_numbers_and_links_are_refused(self):
        for key, value in (("after", 9999), ("idea", "x" * 25), ("paper", {"title": "x", "url": "javascript:alert(1)"})):
            bad = copy.deepcopy(night); bad["results"][0][key] = value
            with self.assertRaises(AssertionError): mp.make([bad])

    def test_paper_text_cannot_become_markup(self):
        for key, value in (("title", "<script>alert(1)</script>"), ("apply", '"><script>alert(1)</script>')):
            bad = copy.deepcopy(night); bad["results"][0][key] = value
            self.assertNotIn("<script>alert(1)", mp.make([bad]))

    def test_report_reads_without_scripts(self):
        body = mp.make([night], project="example").split("<script>")[0]
        for text in (night["headline"], "341", night["results"][2]["title"]): self.assertIn(text, body)

    def test_page_keeps_skipped_papers_and_earlier_nights(self):
        old = copy.deepcopy(night); old["headline"] = "An older headline"
        page = mp.make([old, night], [{"title": "Skipped one", "url": "javascript:x", "status": "rejected", "reason": "Too slow"}, {"title": "Tested one", "status": "tested"}])
        for text in ("An older headline", "Skipped one", "Too slow"): self.assertIn(text, page)
        self.assertNotIn("Tested one", page); self.assertNotIn("javascript:x", page)
        self.assertIn("What are you stuck on?", mp.make([]))

    def test_second_run_of_the_day_shows_first(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp) / "project/discover"; (folder / "nights").mkdir(parents=True)
            for name, headline in (("2026-12-31", "Morning run"), ("2026-12-31-2", "Evening run")):
                (folder / f"nights/{name}.json").write_text(json.dumps({**night, "headline": headline}), encoding="utf-8")
            for run in ("run-001", "run-002"): (Path(tmp) / "routines/discover" / run).mkdir(parents=True)
            subprocess.run([sys.executable, root / "skills/discover/make_page.py", "project/discover"], check=True, cwd=tmp)
            for page in (folder, Path(tmp) / "routines/discover/run-002"):
                self.assertIn("<h1>Evening run</h1>", (page / "dashboard.html").read_text(encoding="utf-8"))
            self.assertFalse((Path(tmp) / "routines/discover/run-001/dashboard.html").exists())

    def test_page_needs_nothing_from_the_network(self):
        page = mp.make([night], project="example")
        self.assertIn('name="qualia-dashboard" content="1"', page)
        self.assertNotIn(".woff2)", page); self.assertNotIn("src=", page)

from skills.discover import daily

class Daily(unittest.TestCase):
    def test_arxiv_feed(self):
        xml = "<feed xmlns='http://www.w3.org/2005/Atom'>" + "".join(
            f"<entry><id>http://arxiv.org/abs/{i}v2</id><published>{day}T12:00:00Z</published><title>{title}</title></entry>"
            for i,day,title in [(1,"2026-12-02","Seen"),(2,"2026-01-01","Old"),(3,"2026-12-29","Fresh"),(4,"2026-12-30","Fresh!")]) + "</feed>"
        history = [{"title":"Another title","url":"https://arxiv.org/abs/1v1"}]
        papers = list(daily.candidates(xml,history,daily.date(2026,12,31)))
        self.assertEqual([p["title"] for p in papers],["Fresh"])

    def test_morning_replay(self):
        day = "2026-12-31"
        papers = [dict(r["paper"], published=day) for r in night["results"]]  # fixture dates
        ideas = [dict(url=r["paper"]["url"],approach=r["fix"],title=r["title"],why="Missed matches.",
                      method=r["summary"],apply="Try in a copy.") for r in night["results"]]
        rows = [dict(id=r["id"], passes=[r[k]<=5 for k in ["bm25","merged","specter3","crve"]])
                for r in result["rows"]]
        plan = dict(ideas=ideas,metric="Top five",problem="Missing papers.",case_ids=[r["id"] for r in rows])
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)/"discover"
            work = folder/"work"/day
            for name, value in [("plan",plan),("papers",papers),("scores",rows)]:
                daily.save(work/(name+".json"),value)
            cmd = [sys.executable,daily.__file__,folder,"--day",day]
            subprocess.run(cmd,cwd=tmp,check=True)
            scored = daily.load(folder/"nights"/(day+".json"))["results"]
            self.assertEqual([r["after"] for r in scored],[341,339,321])
            self.assertEqual(sum("apply" in r for r in scored),1)
            self.assertIn("3 new ideas tested",(folder/"dashboard.html").read_text())
            self.assertNotEqual(subprocess.run(cmd,cwd=tmp,capture_output=True).returncode,0)
            history = daily.load(folder/"history.json")["papers"]
            for cases, past in [(rows,history),(rows[:-1],[]),(rows+rows[:1],[])]:
                with self.assertRaises(ValueError):
                    daily.score(plan,cases,papers,past,daily.date.fromisoformat(day))
            for row in rows:
                row["passes"] = [False]*4
            flat = daily.score(plan,rows,papers,[],daily.date.fromisoformat(day))
            self.assertFalse(any("apply" in r for r in flat["results"]))

if __name__ == "__main__":
    unittest.main()
