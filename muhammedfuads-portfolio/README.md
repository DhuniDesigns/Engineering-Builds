# Muhammedfuad Bashar: portfolio

A portfolio (work and about) in plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## Files

- `index.html`: the whole site
- `img/`: screenshots, logos and the profile picture

## Run it

Open `index.html` in a browser.

## Edit it

- Loader: `#load` in the page, `load()` and `arrive()` in the script. It plays on every fresh load, not on the back button, and only fades when the visitor has reduced motion on. Click the picture to see it again.
- Projects: each one has a sheet in `#pile`, a button in `#names` and an `<article>` in `#info`, joined by the same `data-k`. The order is the `order` list in the script.
- The About page is `#v-about` in the same file, at `/#about`. The flight path stops are the buttons in `#stops` and the text in `#log`; the questions are the `qa` list.
- The Experience timeline comes from the `jobs` list in the script. The two numbers on each row are the start and end, counted in months from January 2022.
- The commit squares on the About page come from `data-n` on each `.sq` block, counted by hand on 28 December 2026.
- The Stack tab comes from the `stack` list.
- The GitHub graph comes from the `commits` list: one character per day from 1 January, counted from his public repositories on 28 December 2026. It does not update itself. The three recent commits are in the HTML above it.
- "Play" runs through the graph week by week, with a soft tap for each day that has commits. Only the piano plays notes; every other sound is a short click made from filtered noise. All sounds are made in the browser, so there are no audio files. Sound is off until someone turns it on.
- The Stack tab shows where each tool was used; edit the `where` list in the script.
- Colours are set once, at the top of the file under `:root`. There is one accent, an ink blue: `--a`.
- Link previews: the FarmNomad, BerryStamp and GitHub links in the intro pop up a framed picture on hover (`data-pv` on the link, addresses in the `site` list in the script).

## Put it online

The Vercel project deploys this folder on every push to `main` (root directory `muhammedfuads-portfolio`, framework "Other", no build command).

Design by [Hafsoh Bashar](https://dhuni-designs.vercel.app).
