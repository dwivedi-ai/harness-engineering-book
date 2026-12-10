# Harness Engineering: the web book

This repository is a book you can read in a browser, written from the study in [dwivedi-ai/harness-engineering-research](https://github.com/dwivedi-ai/harness-engineering-research). The book rewrites that study for reading and study and leaves the study's own files unchanged. It has numbered figures, charts drawn from the study's committed experiment data, a glossary with hover definitions, exercises with worked answers, and light and dark themes.

## Reading it

Open `site/index.html` in a browser. Everything works from the file system: no server is needed, and the fonts (DM Sans for text, DM Mono for code) are bundled. If you prefer a local server:

```
npm run serve        # then open http://localhost:8137
```

Links to experiment data and source files (marked as repository links in the text) open those files in the study repository on GitHub. The address is `study_url` in `book.yml`.

## Building it

The charts read the study's experiment data, so the build needs a checkout of the study repository. Name its folder in `BOOK_STUDY_DIR`. If you leave it unset, the build looks one folder up, which is where the study is when the book sits in the study's `book/` folder.

```
npm install                                            # once
BOOK_STUDY_DIR=../harness-engineering-research npm run build   # Markdown in content/ -> HTML in site/
```

`node build/build.mjs --only <chapter-id>` rebuilds a single page. The build prints a warning for every unresolved cross-reference, glossary term, figure or repository path.

## Deploying it

The `Dockerfile` serves `site/` with nginx on port 8080, with a health check at `/health`. The nginx config is `deploy/nginx.conf`. The workflow `.github/workflows/deploy.yml` builds this image on every push to `main` and pushes it to the Launchpad app `harness-book`, which deploys each pushed image by itself. The image copies the committed `site/` and does not run the build, so rebuild and commit `site/` before you push a change.

The workflow logs in to Launchpad's registry with the repository secrets `XO_REGISTRY_USERNAME` and `XO_REGISTRY_PASSWORD`. That login expires (the current one on 2027-03-10). When it does, rotate the push login on the app's Launchpad page and update both secrets.

## How it is made

| Path | What it holds |
| --- | --- |
| `book.yml` | Title, parts and chapter order. Chapter ids here are used for cross-references. |
| `content/<id>.md` | One Markdown file per chapter, with a front-matter summary. |
| `figures/<chapter-id>--<name>.mjs` | Each figure as a small JS module that returns SVG. Charts read the experiments' committed `observed.*`, CSV and JSON files at build time. |
| `build/build.mjs` | The build: Markdown with containers for callouts, figures, tables and exercises; cross-references (`[[ch:…]]`, `[[fig:…]]`, `[[g:…]]`, `[[ev:…]]`, `[[repo:…]]`); page templates. |
| `build/lib/diagram.mjs`, `build/lib/chart.mjs` | Helpers for diagrams and charts (bars, stacked bars, dumbbells, waffles, grids), with "Show the data" tables and hover values. |
| `build/shot.mjs` | Takes screenshots of pages or single figures with Playwright, for checking layout. |
| `assets/` | Stylesheet and the small script for theme, progress bar, contents highlighting and tooltips. |
| `STYLE.md` | The writing guide every chapter follows: voice, faithfulness to the source, structure, markup, and figure rules. |
| `notes/` | Writers' brief and the flags they raised about the source; these are compiled into the appendix "Notes on the source material". |

## Screenshots

`node build/shot.mjs <chapter-id> [--fig <figure-anchor>] [--y <pixels|#anchor>] [--dark] [--width 390]` writes PNGs to `.shots/`. Playwright's Chromium needs some system libraries. On a machine without them and without root access, the `.deb` packages can be unpacked into a user directory and pointed to with `BOOK_CHROME_LIBS=/path/to/usr/lib/x86_64-linux-gnu`; the script defaults to `/tmp/chromelibs/root/usr/lib/x86_64-linux-gnu`.
