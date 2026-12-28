"""HTTP layer, exercised through the WSGI interface rather than a live socket."""

from __future__ import annotations

import json
from io import BytesIO

import pytest

from encarta.db import Database
from encarta.web.api import create_app


@pytest.fixture
def app(config, loaded_db):
    return create_app(config, Database(loaded_db / "content.db", loaded_db / "user.db"))


def call(app, path, method="GET", body=None):
    payload = json.dumps(body).encode() if body is not None else b""
    path, _, query = path.partition("?")
    environ = {
        "REQUEST_METHOD": method,
        "PATH_INFO": path,
        "QUERY_STRING": query,
        "CONTENT_LENGTH": str(len(payload)),
        "wsgi.input": BytesIO(payload),
    }
    captured = {}

    def start_response(status, headers):
        captured["status"] = int(status.split()[0])
        captured["headers"] = dict(headers)

    chunks = app(environ, start_response)
    raw = b"".join(chunks)
    data = json.loads(raw) if captured["headers"].get("Content-Type", "").startswith("application/json") else raw
    return captured["status"], data, captured["headers"]


def test_health(app):
    status, data, _ = call(app, "/api/health")
    assert status == 200
    assert data["offline_capable"] is True


@pytest.mark.parametrize("year", [3, 5])
def test_weekly_study_plan_uses_local_lessons(app, year):
    status, plans, headers = call(app, "/curriculum/study-weeks.json")
    assert status == 200
    assert headers["Content-Type"].startswith("application/json")
    status, lessons, _ = call(app, f"/curriculum/year-{year}.json")
    assert status == 200
    by_id = {lesson["id"]: lesson for lesson in lessons}
    assert len(by_id) == len(lessons)

    weeks = plans[str(year)]
    assert len(weeks) == 30
    all_activities = []
    for week in weeks:
        assert all(week[key].strip() for key in ("title", "goal", "reflection"))
        assert len(week["lessons"]) == 5
        scheduled = [by_id[slug] for slug in week["lessons"]]
        assert [lesson["subject"] for lesson in scheduled[:3]] == ["maths", "science", "maths"]
        all_activities.extend(week["lessons"])
    assert len(set(all_activities)) == 150

    for week in weeks[18:]:
        project = by_id[week["lessons"][-1]]
        assert project["materials"] and all(item.strip() for item in project["materials"])
        assert len(project["steps"]) >= 3 and all(step.strip() for step in project["steps"])
        assert project["reasoning"]["prompt"].strip() and project["reasoning"]["example"].strip()
        assert project["stretch"].strip()


@pytest.mark.parametrize(("year", "maths_counts"), [
    (3, {"A": 3, "M": 6, "N": 7, "P": 2, "SP": 2, "ST": 3}),
    (5, {"A": 2, "M": 4, "N": 10, "P": 2, "SP": 3, "ST": 3}),
])
def test_curriculum_covers_maths_and_science_content_codes(app, year, maths_counts):
    status, lessons, _ = call(app, f"/curriculum/year-{year}.json")
    assert status == 200

    for subject, prefix, counts in (
        ("maths", f"AC9M{year}", maths_counts),
        ("science", f"AC9S{year}", {"H": 2, "I": 6, "U": 4}),
    ):
        expected = {f"{prefix}{strand}{i:02}" for strand, count in counts.items() for i in range(1, count + 1)}
        codes = {lesson["code"] for lesson in lessons if lesson["subject"] == subject and lesson["code"]}
        assert codes == expected

    reasoning = [lesson["reasoning"] for lesson in lessons if "reasoning" in lesson]
    assert len(reasoning) >= 10
    assert all(task["prompt"].strip() and task["example"].strip() for task in reasoning)


@pytest.mark.parametrize("year", [3, 5])
def test_investigation_lab_evidence_checks_and_lesson_links(app, year):
    status, bank, _ = call(app, "/curriculum/investigations.json")
    assert status == 200
    status, lessons, _ = call(app, f"/curriculum/year-{year}.json")
    assert status == 200
    lesson_ids = {lesson["id"] for lesson in lessons}
    investigations = bank[str(year)]
    assert len({item["id"] for item in investigations}) == len(investigations) == 20

    for item in investigations:
        assert all(item[field].strip() for field in ("title", "scenario", "prompt", "example", "extension"))
        assert item["lessons"] and set(item["lessons"]) <= lesson_ids
        evidence = item["evidence"]
        assert len(evidence["rows"]) >= 2
        assert all(len(row) == len(evidence["columns"]) for row in evidence["rows"])
        if "chart" in evidence:
            chart = evidence["chart"]
            assert 0 < chart < len(evidence["columns"])
            assert all(isinstance(row[chart], (int, float)) and row[chart] >= 0 for row in evidence["rows"])
            assert any(row[chart] > 0 for row in evidence["rows"])
        assert len(item["checks"]) == 2
        for check in item["checks"]:
            assert check["question"].strip()
            assert len(check["options"]) == 3 and 0 <= check["correct"] < 3
            assert len({choice["text"] for choice in check["options"]}) == 3
            assert all(choice["text"].strip() and choice["feedback"].strip() for choice in check["options"])


def test_curriculum_illustration_is_bundled(app, monkeypatch):
    monkeypatch.setattr("encarta.web.app.mimetypes.guess_type", lambda _: (None, None))
    status, data, headers = call(app, "/media/fieldwork-desk.webp")
    assert status == 200
    assert headers["Content-Type"] == "image/webp"
    assert data[:4] == b"RIFF" and data[8:12] == b"WEBP"


@pytest.mark.parametrize("year", ["3", "5"])
def test_puzzle_club_has_one_playable_warmup_per_week(app, year):
    status, bank, headers = call(app, "/curriculum/puzzles.json")
    assert status == 200 and headers["Content-Type"].startswith("application/json")
    status, plans, _ = call(app, "/curriculum/study-weeks.json")
    assert status == 200
    puzzles = bank[year]
    assert len(puzzles) == len({puzzle["id"] for puzzle in puzzles}) == len(plans[year]) == 30
    assert [puzzle["week"] for puzzle in puzzles] == list(range(1, 31))
    assert {puzzle["topic"] for puzzle in puzzles} == {"maths", "logic", "words", "science", "space"}

    for puzzle, week in zip(puzzles, plans[year], strict=True):
        assert puzzle["lesson"] in week["lessons"]
        assert all(puzzle[field].strip() for field in ("id", "title", "explanation", "stretch"))
        prompt = puzzle["prompt"]
        lines = [prompt] if isinstance(prompt, str) else prompt
        assert lines and all(line.strip() for line in lines)
        assert len(puzzle["hints"]) == len(set(puzzle["hints"])) == 2
        assert all(hint.strip() for hint in puzzle["hints"])
        answer = puzzle["answer"]
        if isinstance(answer, str):
            choices = puzzle["choices"]
            assert len(choices) == len(set(choices)) == 3 and answer in choices
            assert all(choice.strip() for choice in choices)
        elif isinstance(answer, list):
            assert 3 <= len(answer) <= 4 and len(answer) == len(set(answer))
            assert all(card.strip() for card in answer)
        else:
            assert type(answer) in {int, float}


def test_kindergarten_content_has_playable_picture_games(app):
    status, activities, headers = call(app, "/curriculum/kindergarten.json")
    assert status == 200 and headers["Content-Type"].startswith("application/json")
    assert len(activities) == len({activity["id"] for activity in activities}) == 60
    topics = {"numbers": 12, "sounds": 12, "shapes": 12, "puzzles": 6, "explore": 6, "make": 6, "friends": 6}
    assert {activity["topic"] for activity in activities} == set(topics)
    assert all(sum(activity["topic"] == topic for activity in activities) == count for topic, count in topics.items())
    assert sum("count" in activity.get("scene", {}) for activity in activities) == 5
    assert sum("order" in activity for activity in activities) == 7
    for activity in activities:
        assert activity["id"] not in topics
        fields = ("id", "title", "icon", "prompt", "hint", "feedback", "play")
        assert all(activity[field].strip() for field in fields)
        cards = activity["order"] if "order" in activity else activity["choices"]
        options = [card["label"] for card in cards]
        assert 2 <= len(options) <= 3 and len(options) == len(set(options))
        if "order" in activity:
            assert len(cards) == 3 and not {"answer", "choices"} & activity.keys()
        else:
            assert activity["answer"] in options
        scene = activity.get("scene", {})
        if "count" in scene:
            assert scene["icon"] and scene["item"]
            assert 1 <= scene["count"] <= 10 and str(scene["count"]) == activity["answer"]
        elif scene:
            assert scene["words"] and scene["icons"]


def test_security_headers_are_present(app):
    _, _, headers = call(app, "/api/health")
    assert "Content-Security-Policy" in headers
    assert headers["X-Content-Type-Options"] == "nosniff"
    assert headers["X-Frame-Options"] == "DENY"
    # The app must not be able to load remote code.
    assert "script-src 'self'" in headers["Content-Security-Policy"]


def test_bootstrap_reports_capabilities_honestly(app):
    status, data, _ = call(app, "/api/bootstrap")
    assert status == 200
    assert data["capabilities"]["ai"] is False       # no provider configured in tests
    assert len(data["reading_levels"]) == 4


def test_article_endpoint(app):
    status, data, _ = call(app, "/api/article/tyrannosaurus-rex")
    assert status == 200
    assert data["title"] == "Tyrannosaurus rex"
    assert data["citations"]
    assert data["facts"]
    assert data["version"]


def test_article_alias_resolves(app):
    status, data, _ = call(app, "/api/article/t-rex")
    assert status == 200
    assert data["slug"] == "tyrannosaurus-rex"


def test_requesting_a_missing_level_falls_back_and_says_so(app):
    status, data, _ = call(app, "/api/article/solar-system?level=age6_8")
    assert status == 200
    assert data["reading_level"] in {"age6_8", "age9_12", "teen", "adult"}
    if data["reading_level"] != "age6_8":
        assert data["level_substituted"] is True


def test_unknown_article_is_404(app):
    status, _, _ = call(app, "/api/article/does-not-exist")
    assert status == 404


def test_search(app):
    status, data, _ = call(app, "/api/search?q=largest%20dinosaur")
    assert status == 200
    assert data["hits"]


def test_search_with_hostile_input_is_still_200(app):
    status, _, _ = call(app, "/api/search?q=%22%20OR%201%3D1%20--")
    assert status == 200


def test_graph_endpoint(app):
    status, data, _ = call(app, "/api/article/tyrannosaurus-rex/graph")
    assert status == 200
    assert data["nodes"] and data["edges"]


def test_timeline_endpoint(app):
    status, data, _ = call(app, "/api/timeline?limit=50")
    assert status == 200
    assert data
    assert all("start_year" in row for row in data)


def test_compare_requires_two_slugs(app):
    status, _, _ = call(app, "/api/compare?slugs=earth")
    assert status == 400
    status, data, _ = call(app, "/api/compare?slugs=earth,mars")
    assert status == 200
    assert len(data["articles"]) == 2
    assert data["rows"]


def test_quiz_questions_all_have_explanations(app):
    status, data, _ = call(app, "/api/quiz/trex-basics")
    assert status == 200
    for question in data["questions"]:
        assert question["explanation"].strip()
        assert any(o["is_correct"] for o in question["options"])


def test_bookmark_roundtrip(app):
    status, _, _ = call(app, "/api/bookmarks", "POST", {"slug": "earth"})
    assert status == 201
    _, data, _ = call(app, "/api/bookmarks")
    assert any(r["article_slug"] == "earth" for r in data)
    status, _, _ = call(app, "/api/bookmarks/earth", "DELETE")
    assert status == 200
    _, data, _ = call(app, "/api/bookmarks")
    assert not any(r["article_slug"] == "earth" for r in data)


def test_trail_endpoints(app):
    status, trails, _ = call(app, "/api/trails")
    assert status == 200
    assert any(t["key"] == "first-steps" for t in trails)

    status, trail, _ = call(app, "/api/trail/first-steps")
    assert status == 200
    assert trail["stations"]
    assert trail["stations"][0]["unlocked"] is True


def test_recording_a_station_awards_a_badge_and_unlocks(app):
    call(app, "/api/progress/trails", "DELETE")
    status, result, _ = call(
        app, "/api/trail/first-steps/dino-dig", "POST", {"score": 6, "total": 6}
    )
    assert status == 201
    assert result["passed"] is True
    assert result["stars"] == 3
    assert {b["key"] for b in result["badges_awarded"]} >= {"little-palaeontologist"}

    _, trail, _ = call(app, "/api/trail/first-steps")
    assert trail["stations"][1]["unlocked"] is True
    call(app, "/api/progress/trails", "DELETE")


def test_recording_rejects_nonsense_totals(app):
    status, _, _ = call(app, "/api/trail/first-steps/dino-dig", "POST", {"score": 1, "total": 0})
    assert status == 400


def test_recording_an_unknown_station_is_404(app):
    status, _, _ = call(app, "/api/trail/first-steps/nope", "POST", {"score": 1, "total": 1})
    assert status == 404


def test_badges_endpoint_explains_unearned_badges(app):
    status, badges, _ = call(app, "/api/badges")
    assert status == 200
    assert badges
    for badge in badges:
        assert badge["title"]
        assert badge["earned"] or badge["criteria"]


def test_quiz_payload_carries_ordering_and_matching_answers(app):
    """The client marks answers locally, so it needs sort_order and match_key."""
    _, quiz, _ = call(app, "/api/quiz/junior-space")
    matching = [q for q in quiz["questions"] if q["kind"] == "matching"]
    assert matching
    for option in matching[0]["options"]:
        assert option["match_key"]

    _, kids, _ = call(app, "/api/quiz/kids-dinosaurs")
    ordering = [q for q in kids["questions"] if q["kind"] == "ordering"]
    assert ordering
    assert [o["sort_order"] for o in ordering[0]["options"]] == list(
        range(len(ordering[0]["options"]))
    )


def test_admin_dashboard_and_issues(app):
    status, data, _ = call(app, "/api/admin/dashboard")
    assert status == 200
    assert data["stats"]["articles"] > 0
    status, issues, _ = call(app, "/api/admin/issues")
    assert status == 200
    assert isinstance(issues, list)


def test_category_total_counts_the_category_not_the_page(app):
    """`total` must be the real size, or paging silently hides the library.

    With a few dozen articles a page and the whole category were the same
    number, which is exactly why returning len(rows) went unnoticed.
    """
    status, first, _ = call(app, "/api/categories")
    assert status == 200
    biggest = max(first, key=lambda c: c["article_count"])

    status, page, _ = call(app, f"/api/category/{biggest['key']}?limit=2&offset=0")
    assert status == 200
    assert len(page["articles"]) <= 2
    assert page["total"] == biggest["article_count"]
    assert page["has_more"] is (page["total"] > len(page["articles"]))


def test_category_paging_walks_the_whole_category_without_repeating(app):
    _, meta, _ = call(app, "/api/categories")
    biggest = max(meta, key=lambda c: c["article_count"])

    seen, offset = [], 0
    while True:
        _, page, _ = call(app, f"/api/category/{biggest['key']}?limit=3&offset={offset}")
        seen.extend(a["slug"] for a in page["articles"])
        if not page["has_more"]:
            break
        offset += len(page["articles"])
        assert offset < 10_000, "paging failed to terminate"

    assert len(seen) == len(set(seen)), "an article appeared on two pages"
    assert len(seen) == biggest["article_count"]


def test_category_browse_leads_with_the_best_evidenced(app):
    """Alphabetical order buries the good articles once a category is large.

    Browsing "Space" A-Z across 951 articles opens on catalogue designations
    like "15 Ursae Majoris"; a reader looking for the planets never reaches
    one. Quality-first is the default, A-Z stays available.
    """
    _, meta, _ = call(app, "/api/categories")
    biggest = max(meta, key=lambda c: c["article_count"])
    key = biggest["key"]

    _, best, _ = call(app, f"/api/category/{key}?limit=10")
    assert best["sort"] == "quality"
    scores = [a["quality_score"] for a in best["articles"]]
    assert scores == sorted(scores, reverse=True)

    _, az, _ = call(app, f"/api/category/{key}?limit=10&sort=title")
    assert az["sort"] == "title"
    names = [a["title"] for a in az["articles"]]
    assert names == sorted(names)


def test_an_unknown_sort_falls_back_rather_than_erroring(app):
    _, data, _ = call(app, "/api/category/space?limit=3&sort=; DROP TABLE article")
    assert data["sort"] == "quality"
    assert data["articles"]


def test_method_not_allowed(app):
    status, _, _ = call(app, "/api/health", "POST")
    assert status == 405


def test_static_path_traversal_is_blocked(app):
    status, _, _ = call(app, "/../../pyproject.toml")
    assert status in (403, 404)


def test_unknown_frontend_route_serves_the_shell(app):
    """Deep links must survive a reload."""
    status, _body, headers = call(app, "/article/earth")
    assert status == 200
    assert headers["Content-Type"].startswith("text/html")


def test_packaged_app_keeps_user_data_outside_the_bundle(monkeypatch, tmp_path):
    """A frozen build must never try to write beside its own code.

    PyInstaller extracts the bundle to a temporary directory that is read-only
    in practice and deleted on exit. Defaulting the data directory there would
    lose every bookmark and note on close; defaulting it into site-packages for
    an installed wheel is only marginally better.
    """
    import sys

    from encarta import config as config_module

    monkeypatch.setattr(sys, "frozen", True, raising=False)
    monkeypatch.setattr(sys, "_MEIPASS", str(tmp_path / "bundle"), raising=False)

    root = config_module.project_root()
    data = config_module.default_data_dir()

    assert root == tmp_path / "bundle", "read-only files come from the bundle"
    assert not str(data).startswith(str(root)), (
        f"user data {data} must not live inside the bundle {root}"
    )
    assert data.name in ("ModernEncarta", "modern-encarta")


def test_source_checkout_still_keeps_data_beside_the_code(tmp_path):
    """The developer workflow must not change: ./data next to the checkout."""
    from encarta import config as config_module

    assert config_module.default_data_dir() == config_module.project_root() / "data"
