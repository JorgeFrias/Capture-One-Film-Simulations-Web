# Rendering the site photos

`tools/render.sh` renders the photos listed in `render-set.tsv` through the film styles in Capture One, then writes them into `assets/img/` in the site's image format.

## One-time setup

1. Open the Capture One session that holds the site's raw files: `…/Capture One Film Sims Projects/Layered Sytles Demo Shots`. The second column of `render-set.tsv` is the raw's file name without its extension (for example `DSCF2874`), so you don't need to rename anything.
2. The session already has a process recipe called **Site Render**: JPEG, sRGB Color Space Profile, full size, disabled so the normal Process button ignores it. For a new session, make one like it. The script sets the output folder, file name, quality and GPS option each time it runs.
3. In Capture One's settings, turn on Stack Styles.
4. The first run asks macOS to let Terminal control Capture One. Click Allow.

## Run

```bash
tools/render.sh
```

To render only some lines, pass a regex that matches their output names:

```bash
tools/render.sh '^scene-03-(after|kodak)'
```

What it does:

- Copies each style it needs into `Styles/_Render Temp/` and gives each copy a unique name ("RT Fuji - Fortia SP - 01 Base"). This is needed because Capture One applies styles by name, and about 70 of them are called "01 Base". The script never writes to the Layered clone. It removes the temp folder after a successful run and keeps it if the run fails.
- If Capture One doesn't list the copies yet, the script stops and keeps the folder. Capture One needed one restart the first time the folder appeared; after that it picked up new copies without a restart.
- For each line, it clones the source image's first variant, resets the clone to Capture One's defaults and removes its layers (two raws came in with an older look from their .xmp sidecars), then applies the styles, in order, to the clone's Background layer. Then it processes the clone with **Site Render** to `…/Capture One Film Sims Projects/site-renders/<stem>.jpg` and prints the clone's layers and their opacities, so you can check them. Each film style adds one layer at 70%, or 100% for black and white stocks. 01 Skin Tone adds its own layer at 100%. The base curve and grain styles have no layer of their own in their files, so they land on the Background layer.
- `convert.sh` crops each render to 3:2 around the centre and writes `<stem>-800.avif`, `<stem>-1600.avif` (sips quality 60) and `<stem>-1200.jpg` (sips quality 75) to `assets/img/`. It strips all metadata and fails if any GPS data is left.

The clones stay in the session after a run. Delete them by hand if you don't want them.

Environment overrides: `OUT=<folder>` and `RECIPE=<name>`.

## Naming

| Stem | Contents |
|---|---|
| `scene-0N-before` | Background edit only |
| `scene-0N-after` | 01 Film Standard + Fuji ▸ Fortia SP ▸ 01 Base (70%) |
| `scene-03-curve` | 01 Film Standard only |
| `scene-03-util` | after + 01 Skin Tone (Warm & Even) |
| `scene-03-grain` | after + 03 Classic 35mm (ISO 400) |
| `scene-03-<brand>-<stock>` | 01 Film Standard + `<Stock>` ▸ 01 Base (70%, or 100% for black and white), for a film switcher |

The page already uses the `before` and `after` stems. Two ways the page could use the rest, if wanted:

- **Layer lab:** switch the lab's `<picture>` sources to `scene-03-curve`, `-util` and `-grain` when those layers are picked. A real grain render could replace the CSS grain overlay.
- **Film switcher:** add a radio group like the hero's `.swap` fieldset whose values are the stock stems, with `data-base="assets/img/"`.
