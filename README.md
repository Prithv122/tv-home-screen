# TV Home Screen

A fast, ad-free home screen for smart TVs: what to watch from the streaming apps you have, opened straight on the
title, your apps on one bar, and inputs, weather and search one press away. It runs as a web app, so the UI works on
any TV that can show one; the **LG edition** installs it on LG webOS TVs and makes it the screen the Home button opens.

> **Built on [Free My TV](https://github.com/simbasjungles/free-my-tv)** by Simba and contributors (MIT). About 70% of
> the web code here is still theirs; this repo is a reworked LG-focused version of their idea, with a new
> layout, search, per-app rows, language and app filters, and deep links into more apps. See
> [docs/CHANGES.md](docs/CHANGES.md) for what changed and how much.

## What you get

- **Top line:** the time, then Search, Live TV, HDMI inputs and Settings as round glass buttons.
- **Tabs:** Recently watched · Movies · Shows · Explore · Language · OTT (which apps the titles come from).
- **Titles** from TMDB, only from the streaming apps on your TV, with genre, length or seasons, app and rating.
  OK opens the title **inside its app** where the app allows it (see the LG deep-link table).
- **Bottom bar:** your apps; All Apps holds the rest, with a Reorder mode and an Edit bottom bar option.
- **Drawer** (Down from the bar): Now Streaming and Popular rows per app, inputs and shortcuts, weather.
- **Search:** a search bar, genres (Comedy first) with language and Movies/Series buttons, results only from apps
  your TV has.
- **Screensaver:** your titles' pictures, or a clock with the weather.

## Editions

The same code, set up two ways, for two kinds of TV:

| | Any TV (web UI) | LG webOS TV |
| --- | --- | --- |
| **Neutral** (US-style defaults) | `presets/neutral.properties` | `presets/neutral.properties` + `webos/` |
| **India** (JioHotstar, Xstream Play, Indian languages) | `presets/india.properties` | `presets/india.properties` + `webos/` |

Details, and what each setting does: [docs/EDITIONS.md](docs/EDITIONS.md).

## Quick start (LG)

You need Python 3, a free [TMDB API key](https://www.themoviedb.org/settings/api), and the TV in LG Developer Mode.
The full walk-through, with what LG allows and blocks, is in **[docs/LG-GUIDE.md](docs/LG-GUIDE.md)**.

```bash
cp presets/neutral.properties config.properties      # or presets/india.properties; then add your tmdb_key and city
python3 webos/apps.py 192.168.1.50                    # your TV's address: its apps and icons
python3 webos/pair.py 192.168.1.50                    # Allow on the TV: the Home button helper's key
python3 webos/build.py && python3 webos/install.py 192.168.1.50
```

Read **[docs/MISTAKES.md](docs/MISTAKES.md)** before you change anything: it lists what went wrong while this was
built and how to avoid it.

## Try it on a computer

```bash
python3 webos/build.py --preview
python3 -m http.server 8766 --directory out/webos     # then open http://127.0.0.1:8766/
```

The arrow keys, Enter and Backspace act as the remote. Without a TV the app list is a sample one.

## Other TVs

`web/` is plain HTML, CSS and ES5 JavaScript laid out at 1920×1080, with a thin bridge to the TV in `web/tv.js`.
`tizen/` packages it for Samsung (from Free My TV; not tested with these changes). For Google TV / Android TV,
use the original Free My TV, whose Android app is the real launcher there.

## Keys and privacy

Keys (`tmdb_key`, `watchmode_key`) go only in `config.properties`, and the TV's pairing key only in
`webos-ssap.local`. Both are git-ignored: never commit them. The app talks to TMDB, Watchmode (optional),
JustWatch (through the TV, for links and ratings) and Open-Meteo (weather); nothing else leaves the TV.

## Licence

MIT, as the original: see [LICENSE](LICENSE). Free My TV's copyright notice is kept.
