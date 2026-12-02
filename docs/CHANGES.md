# What changed from Free My TV

This project starts from [Free My TV](https://github.com/simbasjungles/free-my-tv) release 1.5.0 (MIT) and keeps its
web home screen, LG and Samsung packaging and build tools. The Android app is left out.

## How much is new

Measured on the files that ship (the web app, the LG packaging and its service): **7,693 lines, of which 2,243 are
new or changed (29%)**; about **71% is still Free My TV's**. So this is a derivative of their work and their idea,
credited as such, with their licence notice kept.

| File | Lines | New or changed |
| --- | --- | --- |
| `web/home.js` | about 3,000 | about 1,100 |
| `web/data.js` | about 1,500 | about 600 |
| `web/home.css` | about 850 | about 230 |
| `web/tv.js` | about 890 | about 50 |
| `webos/service/service.js` | about 220 | about 110 |
| `webos/service/homewatch.js` (Home helper) | about 150 | all new |

## What is new or different

- **Layout:** a top line with the time and round glass buttons (Search, Live TV, HDMI, Settings); tabs for Recently
  watched, Movies, Shows, Explore, Language and OTT; a wide focused card with one each side; glass focus style.
- **LG Home button:** a helper on the TV that brings this screen back when LG Home opens, and lands on Recently
  watched after the TV wakes.
- **Deep links on LG** for Prime Video, Apple TV, JioHotstar (and Netflix, wired), with Watchmode and JustWatch as
  sources, and a log on the TV.
- **Search:** a search bar, genres with language and Movies/Series buttons, recent titles first, results only from
  installed apps.
- **Drawer rows:** Now Streaming and Popular per app, fetched ahead quietly and kept on the TV.
- **Languages and apps:** a language picker per tab, an OTT filter, Xstream Play routing for India.
- **All Apps:** Reorder mode, pinned Developer Mode / Reorder / Edit cells, new apps placed after a chosen app.
- **Ratings:** TMDB from 5 votes, else IMDb's score through JustWatch.
- **Screensaver:** centred clock and weather.
- **Editions:** neutral and India presets; personal choices became settings (`own_services`, `row_services`,
  `languages`, `lead_language`, `home_app`, `apps_order`).
