# Modern Encarta / World Explorer

An offline-first, source-grounded educational encyclopaedia.

**13,703 articles.** Every one names the sources behind its claims, is labelled
with where its text came from, and keeps a full append-only revision history.
The 57 written for this project go further: four independently written reading
levels, structured facts that distinguish an established fact from an estimate
or a contested interpretation, and citations to the institution that produced
the data. The whole application runs locally with no internet connection and no
cloud account.

---

## Download the app

On Windows, run the installer to add Modern Encarta to your Start menu and
desktop. The portable build opens directly. All builds run offline after download
and include their own Python runtime.

| Machine | Download |
|---|---|
| **Windows 64-bit installer** | [ModernEncarta-windows-setup.exe](https://github.com/mqfarooqi1/encyclo/releases/latest/download/ModernEncarta-windows-setup.exe) |
| **Windows portable** | [ModernEncarta-windows.exe](https://github.com/mqfarooqi1/encyclo/releases/latest/download/ModernEncarta-windows.exe) |
| **macOS** | [ModernEncarta-macos](https://github.com/mqfarooqi1/encyclo/releases/latest/download/ModernEncarta-macos) |
| **Linux** | [ModernEncarta-linux](https://github.com/mqfarooqi1/encyclo/releases/latest/download/ModernEncarta-linux) |

The first launch takes about twenty seconds: it builds the 13,703-article
database and the search index on your machine, reporting progress as it goes.
Every launch after that is immediate, and your browser opens automatically at
<http://127.0.0.1:8000>.

Your bookmarks, notes and progress live separately from the library
(`%LOCALAPPDATA%\ModernEncarta`, `~/Library/Application Support/ModernEncarta`,
or `~/.local/share/modern-encarta`), so replacing the app never touches them.

The binaries are not code-signed. Windows SmartScreen will say the publisher is
unknown — choose **More info → Run anyway**. On macOS, right-click and choose
**Open**. On macOS and Linux, `chmod +x` the file first.

Landing page: **<https://mqfarooqi1.github.io/encyclo/>**.

## Australian Curriculum · Kindergarten, Year 3 & Year 5

Open **School years** from the main navigation and choose a year. Kindergarten
also has its own shortcut in Kids Mode. It offers **60 Foundation activities**
covering early counting, sounds and stories, shapes, simple puzzles, observing,
making and getting along. Children tap pictures to answer, count objects and
put pictures in order, then try a follow-up activity together. Read-aloud is
available when the browser has an installed offline English voice. Each year's
progress saves in the browser used to open the app.

The Year 3 and Year 5 library has **524
lessons**, with 258 for Year 3 and 266 for Year 5. Search for a topic or filter
by subject, hands-on project, interactive model or reasoning activity. The lessons cover maths, science, English,
humanities, technologies, the arts, health and physical education, languages and
thinking skills. Each pairs a worked example or explanation with a quick check
and a practical or discussion challenge. Longer projects include step-by-step
instructions and an extension. Interactive models let children change the size
of an array, compare fraction bars and explore shadows. **Practise maths**
generates fresh problems with hints for 16 skills across the two years.

Choose **Weekly study plan** for 30 flexible weeks per year. Each week links to
five offline activities with maths, science, a fun challenge and a discussion
prompt. Choose any week and tick an activity once you finish it. Completed
activities and quick checks are saved separately by year in the browser used to
open the app. Friday’s projects in Weeks 19–30 have a materials list, steps,
an extra challenge and an example explanation. Use **Hands-on projects** on
the year home page to browse by subject or search for materials you already have.

Open **Puzzle Club** for 30 riddles and puzzles per year. Kids can choose an
answer, enter a number or tap cards into order. Each puzzle offers two hints,
a worked explanation, an extra challenge and a related offline lesson. Every
study week has a matching puzzle warm-up. Solved puzzles save in the same browser.

The **Investigation Lab** has 20 cases for each year. Children read a short
scenario and a table of clues, answer one question at a time, then explain a
choice in their own words. An example response and an extra activity are there
to compare with their work. The lab saves checked answers and written notes
in the browser. All cases, charts, artwork and linked lessons are bundled for
offline use.

Both years have at least one mapped lesson for every Mathematics and Science
content description in Australian Curriculum v9.0. The other learning areas
include selected topics and enrichment. **For grown-ups** shows the content
code where a lesson is mapped and links to ACARA. Reasoning activities include
example responses to compare with a learner's own ideas.

---

## Running from source

Requires **Python 3.11+** and nothing else. No Node, no build step, no
compilation, no third-party packages.

```bash
python desktop.py
```

That does everything the packaged app does: builds the library if needed, serves
it, and opens a browser. To drive the steps yourself:

```bash
python run.py setup
```

```bash
python run.py serve
```

Then open <http://127.0.0.1:8000>.

`setup` runs the migrations, validates and loads the content packs, builds the
search index, scores article quality and runs the fact checker. It is safe to
re-run at any time.

---

## Two tiers of content, kept visibly separate

The library has two kinds of article, and the app never blurs them.

**Authored** (`content/packs/core/`). Written for this project, four reading
levels each, cited claim by claim to the institution that produced the data —
NASA, USGS, the Smithsonian, the IUCN Red List, IPCC. Slow to produce and the
reason the project has a point of view.

**Imported** (`content/packs/wikipedia/`). Lead sections brought in from English
and Simple English Wikipedia under CC BY-SA 4.0, giving the two reading levels
from two genuinely different texts. Every imported article cites the exact
revision it came from, is recorded at source **tier 3** (a tertiary reference,
never tier 1), and carries a banner in the app saying it is imported rather than
written here.

Authored always wins: the importer is handed the slugs already in `core` and
refuses to produce an article for any of them. No text is paraphrased or
simplified by the importer — inventing sentences no source supports is the exact
failure this project exists to prevent.

**Kids Mode contains only authored articles.** An import is not marked kids-safe
and carries no children's reading band, because nobody has read it and the
harvest reaches into wars, battles, diseases and anatomy. The Simple English
text is offered at `teen`: it is written for readers with limited English, adult
learners included, rather than for children. A reviewer can promote an imported
article after reading it — the opposite default cannot be undone once a child
has seen the page.

```bash
ENCARTA_ALLOW_NETWORK=1 python run.py import-wikipedia
```

Network access is off by default and is needed only for this command; the
application itself never uses it.

## Why it is built this way

Most of the design follows from one decision: **the product must be trustworthy
before it is anything else.** Concretely:

| Principle | How it is enforced |
|---|---|
| No claim without evidence | The content validator refuses to load an article with no citations, or whose body cites a marker that does not exist. A published article with zero citations is a hard error. |
| Uncertainty is visible | Every structured fact carries an `epistemic` value — `fact`, `estimate`, `interpretation`, `opinion`, `uncertain`, `contested` — and anything that is not `fact` is badged in the UI. |
| Reading levels are authored, not truncated | The validator rejects a children's level that is byte-identical to a harder one, and warns when a children's level has adult sentence length. |
| AI cannot invent | The assistant only ever sees retrieved passages, and retrieval requires *every* salient query term to match. With no grounding, the model is never called at all. Citations the model emits are verified against the passages it was given, and fabricated ones are surfaced to the reader. |
| History cannot be rewritten | Revisions are append-only. An edit creates a new revision and repoints the article; nothing is updated in place. Migrations are checksummed and refuse to run if an applied file was edited. |
| Personal data stays personal | Bookmarks, notes and progress live in a physically separate SQLite file that content updates never touch. |

The trust chain the whole schema is organised around:

```
SOURCE → EVIDENCE → ARTICLE → CITATION → VERSION → REVIEW
```

---

## What is built

**Content and evidence**
- 34-table content schema with append-only revisions and full provenance
- Source catalogue with a 4-tier reliability ranking and explicit verification state
- Many-to-many fact↔citation model, so one source can support several facts honestly
- Media schema carrying licence, creator, attribution and redistributability

**Reading**
- Four independently authored reading levels per article, with graceful fallback
- Quick-facts panel with per-fact epistemic badges and citation links
- Inline citation markers that jump to a source entry stating the exact claim it supports
- Knowledge graph with pan/zoom exploration, and readable inverse relation labels
- Deep-time timeline spanning 4.5 billion years to the present
- Comparison mode built from shared `comparable_key` facts
- "How big?" scale strips, generated from any article carrying a comparable size fact
- Read-aloud at the reader's own level, using on-device speech — no network, no service

**Explorer Trails — quizzing as a journey**
- Two trails (ages 6–8 and 9–12) on a drawn board of 14 stations that unlock in sequence
- 22 quizzes, 125 questions across every category, each with a mandatory explanation
- Four question types: multiple choice, true/false, **ordering** and **matching**
- 18 badges awarded for finishing stations and trails, stored locally
- Stars (1–3) per station; replaying and doing worse never takes progress away
- Deliberately **no** streaks, daily targets or notifications — see below

**Search**
- SQLite FTS5 with prefix indexes, BM25 column weighting, and trust-weighted ranking
  (exact title → relevance → source quality → age fit — deliberately *not* popularity)
- Synonym expansion (`largest dinosaur`, `red planet`, `cavemen`, `pyramids`)
- Did-you-mean correction built from the index's own term dictionary, no external dictionary
- Hostile input can never reach FTS5 as syntax

**Operations**
- Forward-only checksummed migrations
- Quality scoring across 8 weighted components
- Automated fact checker for missing citations, dangling markers, broken sources,
  duplicate titles, unit inconsistencies and overdue reviews
- Editorial dashboard with issues, review queue and pack inventory
- Structured audit log of every content mutation

**Safety**
- Kids Mode: its own home page with fewer, larger choices, age-gated content,
  a forced children's reading level, and no unsupervised AI surface
- Strict CSP, no remote assets of any kind, path-traversal guard, secret-redacting logs
- AI provider abstraction: `none` (default), Anthropic, OpenAI, or a local model.
  Outbound network calls are refused unless explicitly enabled.

---

## Current state

**Complete and tested:** database, migrations, content pipeline, validation,
search, knowledge graph, timeline, quizzes, Explorer Trails, badges, learning
paths, comparison, reading levels, read-aloud, quality scoring, fact checking,
admin dashboard, HTTP API, frontend, AI grounding layer.
**187 tests, `ruff` and `mypy` clean.**

**Content: 13,703 articles and 15,786 sources**, across fifteen categories —
space, dinosaurs, animals, the human body, science, history, geography,
countries, people, technology, the environment, arts, ideas, engineering and
mathematics. `setup` builds the whole thing from empty in about 19 seconds.

| | Authored | Imported | Total |
|---|---:|---:|---:|
| Articles | 57 | 13,646 | **13,703** |
| Sources | 64 | 15,722 | **15,786** |
| Reading levels written | 228 | — | — |
| In Kids Mode | 57 | 0 | **57** |

The 57 authored articles carry all four reading levels, structured facts with
epistemic labels, per-claim citations to tier-1 sources, 187 graph relations,
123 timeline events, 22 quizzes with 125 questions, 2 Explorer Trails with
14 stations, 18 badges and 5 learning paths. They score 81–95 for quality.

The 13,646 imported articles are lead sections under CC BY-SA 4.0, each citing
the exact revision it came from. 2,076 of them carry a second, independently
written reading level from Simple English Wikipedia. They score 39–62, because
they have no structured facts, no tier-1 citation and no quiz — and the score
says so rather than hiding it.

Both packs validate with **zero errors**. The 150 warnings are all
`reading_level_too_hard`: Wikipedia lead sections use long sentences, and the
validator says so instead of pretending otherwise.

### A note on rewards

Badges are earned for *finishing* something. There are no streaks, no daily
goals, no notifications, and nothing that rewards returning tomorrow rather than
learning today. A child who has understood the material should have no reason to
be pulled back by the software. Replaying a station and scoring worse never
takes a star away, because punishing a second attempt discourages the exact
behaviour the product wants.

**Deliberately not done yet** — these are honest gaps, not hidden ones:

| Gap | Why |
|---|---|
| Only 57 articles are authored | The other 13,646 are imported reference text, labelled as such on every page and excluded from Kids Mode. Writing an article at four levels with per-claim citations is the cost; importing under a licence is the honest way to have a library as well. |
| Limited article imagery | Articles use generated covers. The learning hub and Investigation Lab share an original bundled photograph-style illustration. |
| Source links show "unverified" | Correct and intentional. A URL is only promoted to `verified` by the link checker, which needs network access (`ENCARTA_ALLOW_NETWORK=1`). |
| Maps show places, not vector basemaps | Place data and R-Tree spatial indexing are in place; an offline basemap needs a licensed tile set. |
| Update pipeline is schema + review queue | Proposal, diff, audit and approval tables exist and are enforced; the retrieval agent that generates proposals is not written. |

---

## Website and releases

`site/` holds a static landing page with a download link. It is deployed to
GitHub Pages by the `Publish site` workflow — enable it once under
**Settings → Pages → Source: GitHub Actions**.

The desktop release workflow builds and smoke-tests the portable app for each
platform and builds, installs and tests the Windows installer before publishing
the assets for a version tag. To build the Windows packages locally with
[PyInstaller](https://pyinstaller.org/) and [Inno Setup 6](https://jrsoftware.org/inno-setup):

```powershell
python scripts/build_app.py
& "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe" scripts/windows-installer.iss
```

The installer is written to `dist/ModernEncarta-windows-setup.exe`.

## Commands

```bash
python run.py setup      # migrate, load, index, score, check
python run.py validate   # validate content packs without loading
python run.py load core  # load one pack
python run.py index      # rebuild the search index
python run.py score      # recompute quality scores
python run.py check      # run the automated fact checker
python run.py stats      # database statistics
python run.py serve      # run the application
```

---

## Documentation

| Document | Contents |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layers, data flow, stack rationale |
| [DATABASE.md](docs/DATABASE.md) | Schema, every table and why it exists |
| [CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) | Authoring articles and the validation rules |
| [SOURCE_POLICY.md](docs/SOURCE_POLICY.md) | Source tiers and verification |
| [AI_SAFETY.md](docs/AI_SAFETY.md) | Grounding guarantees and what the AI may not do |
| [OFFLINE_ARCHITECTURE.md](docs/OFFLINE_ARCHITECTURE.md) | Offline-first design and content packs |
| [DEVELOPMENT.md](docs/DEVELOPMENT.md) | Setup, testing, conventions |
| [LICENSING.md](docs/LICENSING.md) | Content, media and code licensing |
| [ROADMAP.md](docs/ROADMAP.md) | Phase plan and current position |
| [CONTRIBUTING.md](docs/CONTRIBUTING.md) | How to add content or code |

---

## Licence

Code: **Apache-2.0** (see `LICENSE`). Original article text: **CC BY-SA 4.0**.
Third-party sources are credited per article and are not redistributed —
this project stores bibliographic references, not source content.

The [fieldwork desk illustration](src/encarta/web/static/media/fieldwork-desk.webp)
was created for the learning hub with built-in ImageGen. The prompt asked for a
sunlit Australian primary school fieldwork desk with a magnifying glass over a
eucalyptus leaf, an unlettered notebook with a bar chart, river stones, a blue
ruler, a pencil and a folded-paper bridge in a landscape editorial photograph.

This project takes inspiration from the *idea* of a rich offline educational
encyclopaedia. It contains no Microsoft Encarta content, code, imagery or
branding.
