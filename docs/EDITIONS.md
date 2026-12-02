# Editions

There is one codebase. An edition is a **preset** (which settings) plus a **target** (which kind of TV). Copy a preset
to `config.properties`, change the city and add your keys, then build for your TV.

| Edition | Preset | Build |
| --- | --- | --- |
| Neutral, any TV | `presets/neutral.properties` | `python3 webos/build.py --preview` (web UI), or `tizen/` for Samsung |
| India, any TV | `presets/india.properties` | as above |
| **LG, neutral** | `presets/neutral.properties` | `webos/` (see [LG-GUIDE.md](LG-GUIDE.md)) |
| **LG, India** | `presets/india.properties` | `webos/` |

## What the presets change

| Setting | Neutral | India | What it does |
| --- | --- | --- | --- |
| `tmdb_region` | `US` | `IN` | Which titles are on which app, and the release-date rules |
| `latitude`, `longitude`, `city` | New York | New Delhi | Weather and the night look. Set your own |
| `show_crypto`, `currency` | on, USD | off, INR | The price ticker |
| `own_services` | empty (every service) | `hotstar,prime,netflix,appletv` | Titles on these open in their own app |
| `row_services` | empty (the own services) | `hotstar,prime,netflix,xstream,appletv` | Drawer rows, in this order |
| `languages` | `en` | `hi,en,te,ta,ml,kn,bn,mr` | First in the language picker; the first three are a genre's buttons |
| `lead_language` | empty | empty (set `te`, `hi`...) | That language's top titles lead Movies and Shows |
| `home_app` | empty (first tile) | `hotstar` | Landing tile when nothing was watched; Down from the first title |
| `shelf_apps` | empty (popular apps) | JioHotstar, Prime Video, Netflix, YouTube, Xstream Play, Apple TV, Spotify | The bottom bar |
| `apps_order` | empty | `sonyliv,zee5,fancode,...` | All Apps order; new apps go in after FanCode |

Everything else is the same in both, and every setting can still be changed on the TV in Home Settings (the TV's
choice wins over the file after the first start).

## The India parts

- **JioHotstar** titles open on the title (see the deep-link table in [LG-GUIDE.md](LG-GUIDE.md)).
- **Xstream Play** (Airtel) bundles other services. TMDB has no "Xstream" provider, so a title on a partner
  (ZEE5, Sony LIV, Lionsgate Play, Hoichoi, ETV Win, aha, Sun NXT, Hungama, Eros Now, Manorama Max) opens in
  Xstream Play, labelled with the partner. It only switches on when the Xstream Play app is installed.
- The **OTT tab** picks which of these the titles come from, with Xstream Play's plans: All apps, Basic plan (every
  partner except ZEE5) or each partner on its own. Plans change: check Airtel's current list.
- **Languages:** Hindi, English and Telugu first; a genre's buttons combine (Telugu and Hindi together).

## Making your own preset

Copy `presets/neutral.properties`, change the lines in the table above, and keep it next to the others. Service keys
are the ones listed for `hide_services` in the file (netflix, prime, disney, hulu, paramount, peacock, globoplay, max,
appletv, hotstar, crunchyroll, now), plus `xstream`.
