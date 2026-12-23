# Grades after AI

**Is an A still worth what it was?** A one-page data story about twenty years of university grades, before and after ChatGPT, for anyone deciding whether a degree is worth it.

Live site: https://m-plus-mints.github.io/grades-after-ai/

By team M+Mints (Data Visualization, University of Genoa, 2026): Amirhossein Mahdinejad, Mehrsa Malek Zadeh Amoli and Mohammad Hashemi.

## The story

| Part | What it says | Charts |
|---|---|---|
| The question | AI can do the tasks that grades are meant to measure | 100 squares, still empty |
| More A's | 46 of 100 grades were an A in 2006, 58 in 2019, 71 in 2025 | The squares fill as you scroll; a slider shows any year |
| Before AI | The rise began long before ChatGPT, and the biggest jump was in 2020 | 100% stacked bar that highlights one period at a time, fan chart; more: ridgeline |
| Where it happened | Every large subject and course level, but not equally | Dumbbell, grouped bar, bar; more: heatmap, split violin, box plot |
| Beyond grades | How common a degree is depends on where you live | Choropleth map |
| So, is it worth it? | An A says less on its own; AI is at most part of the reason | Three small summaries and three tips |

`methodology.html` documents sources, cleaning, processing, limits, and who did what.

## Data

- **Grades:** [University of Illinois GPA dataset](https://github.com/wadefagen/datasets/tree/main/gpa), compiled by Wade Fagen-Ulmschneider from University of Illinois public releases. Spring and Fall terms, 2006 to 2025.
- **Degrees:** U.S. Census Bureau, American Community Survey 2024 1-year estimates, [table B15003](https://data.census.gov/table/ACSDT1Y2024.B15003), via Census Reporter.
- **Map shapes:** U.S. Census Bureau boundaries, via the [us-atlas](https://github.com/topojson/us-atlas) package.

No values are imputed: the scripts aggregate the published counts and estimates as reported.

## Structure

| Path | What it is |
|---|---|
| `index.html` | The story |
| `methodology.html` | Sources, method, limits and team |
| `style.css` | All styling, including chart colours (the SVG uses CSS classes only) |
| `favicon.png`, `apple-touch-icon.png` | The M+Mints logo, for the browser tab and the phone home screen |
| `js/theme.js` | Light and dark theme (light is the default) |
| `js/ui.js` | Chart loading, menu, reading progress, scroll steps, chart entrances, legend filters, data tables |
| `js/charts.js` | Shared chart helpers and the charts about the share of A grades |
| `js/distributions.js` | The charts about course averages |
| `js/map.js` | The map |
| `js/steps.js` | Stops: the wheel, trackpad and Page Up/Down keys move one stage at a time |
| `js/story.js` | The opening squares and the small pictures of the ending |
| `data/*.json` | Small pre-aggregated files that the charts load |
| `scripts/*.py` | Build `data/` from the public sources |

No build step: plain HTML, CSS and JavaScript with [D3.js](https://d3js.org/) v7.

## Design

- **Scrolling:** in two scenes the picture stays in place and changes as the text moves past. Scrolling stops at every stage (`.stop`), so one flick never skips a chart; a stage taller than the screen scrolls normally first. Readers who ask for reduced motion scroll freely. The menu follows the story and marks the part being read. "See more" boxes hold the charts for curious readers.
- **Emphasis:** the marks a chart's title talks about keep their full colour and the rest go paler, until the reader points at the chart.
- **Colour:** purple and yellow-orange, defined once as tokens at the top of `style.css`. Purple shades mean grades, yellow-orange against purple means 2019 against 2025, and yellow-orange shades mean the share of degree holders on the map.
- **Typography:** Roboto Slab for headings, Fira Sans for text.
- **Access:** every chart except the opening squares and the ending has a "Show the numbers" table, legend entries single out one group, and animations are off for readers who ask their device for reduced motion.
- **Small screens:** the main charts have their own narrow version; the "See more" charts scroll sideways.

## Run it locally

The charts load JSON files, so use a local server instead of opening the file directly:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Rebuild the data

```bash
pip install -r requirements.txt
python scripts/prepare_data.py
python scripts/prepare_map_data.py
```

The first script downloads the raw grades (about 12 MB) into `data/raw/`, which git ignores. The second needs `curl`.
