# Muhammedfuad Bashar: portfolio

A one-page portfolio in plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## Files

- `index.html`: the whole site
- `img/`: screenshots, logos and the profile picture

## Run it

Open `index.html` in a browser.

## Edit it

- Projects are the `<details name="project">` blocks in `index.html`.
- The Experience chart comes from the `jobs` list in the script. The two numbers on each row are the start and end, counted in months from January 2022.
- The Stack tab comes from the `stack` list.
- The GitHub graph comes from the `commits` list: one character per day from 1 January, counted from his public repositories on 28 December 2026. It does not update itself. The three recent commits are in the HTML above it.
- "Play" turns the graph into music: each column is a week, higher notes are later in the week, louder notes are busier days. All sounds are made in the browser, so there are no audio files. Sound is off until someone turns it on.
- The Stack tab shows where each tool was used; edit the `where` list in the script.
- Colours are set once, at the top of the file under `:root`. Each project keeps one brand colour (`--g`, `--p`, `--b`, `--r`) in its row, preview, experience bar and buttons.
- Link previews: add `data-pv="farmnomad"` (or another project id) to any link to make its framed picture pop up on hover.

## Put it online

The Vercel project deploys this folder on every push to `main` (root directory `muhammedfuads-portfolio`, framework "Other", no build command).

Design by [Hafsoh Bashar](https://dhuni-designs.vercel.app).
