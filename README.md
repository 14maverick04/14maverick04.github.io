# 14maverick04.github.io

Personal website of Jerin Thomas, built with [Hugo](https://gohugo.io) and the
[Anatole](https://github.com/lxndrblz/anatole) theme, deployed to GitHub Pages
at [www.jerinthomas.in](https://www.jerinthomas.in).

Notes ("Notables") live under `content/note/`. There are two ways to author
one: a plain Markdown note, or a [Quarto](https://quarto.org) note when you want
executable code, callouts, or math.

## Prerequisites

- **Hugo** `0.172.x` (extended) — matches the version pinned in CI
  (`.github/workflows/cd.yaml`). The theme needs at least `0.158.0`.
  `brew install hugo` gives the latest release.
- **Dart Sass** — the theme compiles its SCSS with it, and Hugo runs it as
  an external program. Install the standalone release from
  [sass/dart-sass](https://github.com/sass/dart-sass/releases) and put its
  `sass` on your `PATH` (CI pins the version in `cd.yaml`).
- **Quarto** `1.10.x` — only needed for `.qmd` notes.
- **Python 3 + Jupyter** (`pip install jupyter`) — only needed if a `.qmd`
  note runs Python code chunks.

## Local preview

```bash
# Plain Markdown only:
hugo server -D          # -D includes drafts

# With Quarto notes (renders .qmd, then runs hugo server with live reload):
quarto preview
```

Drafts show in both previews without `-D`, because
`config/development/config.toml` turns them on for the local server. The
production build in CI still leaves drafts out.

Open the printed `http://localhost:<port>/` URL.

---

## Creating a simple note (plain Markdown)

1. Create a Markdown file under `content/note/`, e.g.
   `content/note/My-Note.md`.

2. Add front matter and content. Match the existing notes:

   ```markdown
   ---
   title: 'My Note'
   date: 2026-07-30T12:00:00-04:00
   draft: false          # set true while drafting; it won't publish
   image: '/images/profile.jpg'
   tags: ["example"]
   ---

   ## Section

   Write standard Markdown here. Fenced code blocks render as static,
   syntax-highlighted code (they do **not** execute).
   ```

   > Math works in any note with no per-note flag: `$$...$$` or `\[...\]`
   > for display, `\(...\)` for inline. Hugo turns it into HTML at build
   > time (the passthrough setting in `config.toml`), and KaTeX's stylesheet
   > loads only on pages that contain math.

3. Preview: `hugo server -D`, then open the note under `/note/my-note/`.

4. When ready to publish, set `draft: false` and commit. Pushing to `main`
   deploys automatically.

---

## Creating a note with Quarto (`.qmd`)

Use this when you want **executable code**, **callouts**, cross-references, or
richer authoring. Quarto renders the `.qmd` (running any code) into a plain
`.md`, which Hugo then builds — Quarto is a pre-processor, not a replacement.

> **Note:** Quarto executes **Python, R, Julia, and Observable JS** — *not* Go.
> A Go block in a `.qmd` stays a static code block. Code runs at **render
> time** (its output is baked into the page); there is no in-browser "Run"
> button on the published site.

1. Create a folder for the note with an `index.qmd` inside, e.g.
   `content/note/My-Quarto-Note/index.qmd`. Use the same front matter as above.
   The folder (a Hugo page bundle) keeps generated figures next to the page so
   their links work. Add the generated `index.md` to `.gitignore`.

2. Add an executable code chunk with the `{language}` syntax and, optionally,
   a callout:

   ````markdown
   ## Executable code

   ```{python}
   #| label: demo
   print(2 ** 10)
   ```

   ::: {.callout-note}
   This renders as a styled note box.
   :::
   ````

   The chunk's output (`1024`) is captured during render and embedded in the
   generated page.

3. Preview with live reload:

   ```bash
   quarto preview
   ```

   Edit the `.qmd` and save — Quarto re-executes the code and the browser
   refreshes with the new output.

4. Build once (what CI does): `quarto render` produces an `index.md` (plus an
   `index_files/` folder for figures) beside the `.qmd`, then `hugo` builds the
   site.

Any Python package a chunk imports must be installed locally and added to the
`pip install` step in `.github/workflows/cd.yaml`.

`content/note/sample-quarto/index.qmd` is a working reference for callouts,
math, Python output, and a cross-referenced matplotlib figure. It's a `draft`, so delete it once you have
real content.

---

## Embedding an Excalidraw drawing

The `excalidraw` shortcode shows a drawing as a read-only canvas that readers
can pan and zoom. It reads an Obsidian `.excalidraw.md` file (compressed or
not) or a plain `.excalidraw` file exported from excalidraw.com.

1. Put the drawing under `static/diagrams/`, e.g.
   `static/diagrams/my-diagram.excalidraw.md`. Keep it out of `content/`, or
   Hugo publishes it as a page of raw, compressed text. Files under `static/`
   are served as-is.

2. Add the shortcode where the drawing should appear in a note:

   ```markdown
   {{< excalidraw src="/diagrams/my-diagram.excalidraw.md" >}}
   ```

   Optional parameters:

   | Parameter | Default | Purpose |
   |-----------|---------|---------|
   | `src`     | (required) | Path of the drawing, starting from `static/` |
   | `height`  | `500px` | Height of the canvas. Below about `500px`, Excalidraw switches to its compact phone layout |
   | `title`   | none    | Caption under the drawing, also used as its accessible label |

   ```markdown
   {{< excalidraw src="/diagrams/my-diagram.excalidraw.md" title="Request flow" height="400px" >}}
   ```

3. Preview with `hugo server -D` and open the note. The drawing zooms to fit
   its box and follows the site's light/dark switch.

Notes:

- The viewer loads React and Excalidraw (about 1 MB+) from the
  [esm.sh](https://esm.sh) CDN, only on pages that use the shortcode.
- Images pasted into a drawing in Obsidian don't show. Obsidian stores them as
  links to separate files in the vault rather than inside the drawing.
- `content/note/excalidraw-test.md` (a draft) is a working reference using
  `static/diagrams/excalidraw-test.excalidraw.md`.
- Code: `layouts/shortcodes/excalidraw.html`, `static/js/excalidraw-embed.js`,
  and the `.excalidraw-embed` rules in `assets/css/styles.css`.

---

## How it fits together

- `quarto render` → executes `.qmd` code → writes plain `.md`
- `hugo` → builds `public/` from all `.md` (Quarto-generated and hand-written)
- CI (`.github/workflows/cd.yaml`) runs both on push to `main` and deploys
  `public/` to the `gh-pages` branch. Generated output (`public/`,
  `resources/`, `.quarto/`, `_freeze/`, and Quarto's `.md` from a `.qmd`) is
  gitignored and rebuilt by CI.

## Theme customizations

`themes/anatole/` is an unmodified copy of Anatole
[v1.21.0](https://github.com/lxndrblz/anatole/releases/tag/v1.21.0). Don't
edit it. Hugo uses a file in the site's `layouts/` instead of the theme's file
at the same path, so site changes live there:

| File | Change from the theme |
|------|-----------------------|
| `layouts/index.html` | UMass Amherst web ring below the homepage |
| `layouts/partials/head.html` | Homepage title is the page title alone; `og:image` from the page's `image`, cropped to 1200×627 |
| `layouts/partials/schema.html` | Homepage structured data is a WebSite + Person graph |
| `layouts/partials/sidebar.html` | Photo alt text is the author's name; the site title is never an `<h1>` |
| `assets/css/styles.css` | Site styles, including the inline `code` background the theme dropped |

To update the theme, replace `themes/anatole/` with the new release, then
compare each file above against the theme's new version of it and carry over
upstream changes.
