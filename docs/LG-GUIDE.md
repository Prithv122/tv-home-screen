# LG edition: setup and guide

Tested on an LG webOS TV Lite 10.3 (apps run at 1280×720; the screen is laid out at 1920×1080 and scaled).
Older webOS versions should work for the UI; the Home-button helper needs webOS 6 or newer to be useful.

## 1. Before you start

- **A fixed address for the TV.** Give it a DHCP reservation in your router. Every script takes the TV's IP, and a
  changed IP looks like a broken TV.
- **Python 3** on your computer (Windows, macOS or Linux). Node is only needed for the tests.
- **A free TMDB key** (themoviedb.org → Settings → API). Without it the screen works but shows no titles.
- **Optional: a free Watchmode key** (2,500 calls a month). It finds the exact in-app address of a title; without it
  the app asks JustWatch through the TV instead.

## 2. LG Developer Mode

1. On the TV, install **Developer Mode** from LG Content Store.
2. Sign in with a free LG developer account (developer.lge.com).
3. In the Developer Mode app, turn **Dev Mode Status** on (the TV restarts), then turn **Key Server** on.
4. Developer Mode lasts **about 40 days**. Open the Developer Mode app and press **Extend** before then, or run
   `python3 webos/renew.py <ip>` now and then. When it lapses, LG removes the app.

## 3. Settings to change once with the remote

- **Settings → General → Home Auto Launch: Off.** Otherwise LG's own home opens first at power-on; the helper still
  replaces it, but you see it flash.
- **Picture settings:** turn off anything that "auto starts" a mode you don't want (for example Filmmaker Mode Auto
  Start); apps can't change these.

## 4. Build and install

```bash
cp presets/neutral.properties config.properties     # or presets/india.properties
# edit config.properties: tmdb_key, your city (latitude, longitude, city), shelf_apps if you like
python3 webos/apps.py 192.168.1.50                   # reads the TV's installed apps and icons into the build
python3 webos/pair.py 192.168.1.50                   # the TV asks: Allow. Saves the Home helper's key
python3 webos/build.py
python3 webos/install.py 192.168.1.50                # first time: type the passphrase the Developer Mode app shows
```

Then open the app once with the remote: that starts the Home helper. Press **Home**: within about two seconds you
should be on this home screen. Install again after every change.

## 5. How it takes over the Home button

LG lets no app replace its launcher. Instead a small helper (`webos/service/homewatch.js`) runs on the TV inside the
app's own service, watches which app is in front over LG's remote-control API (SSAP, with the key from `pair.py`),
and when LG Home opens it opens this app instead. Press Home twice within 5 seconds to stay on LG Home.

- It also notices when the TV wakes from standby (its timer ticks late) and opens the app on Recently watched.
- After a power cut it is not running until you open the app once: LG starts nothing by itself for Developer Mode
  apps.
- Its log: `luna-send-pub -n 1 luna://io.freemytv.service/homewatchLog '{}'` from the Developer Mode shell.

## 6. Linking apps: opening a title inside its app

When you press OK on a title, the app finds the title's address in that app (Watchmode first, then JustWatch through
the TV), turns it into the form the LG app reads, and launches the app with it (`params.contentTarget`). Tested:

| App (LG id) | Result | The form that works |
| --- | --- | --- |
| Prime Video (`amazon`) | Opens the title | The bare GTI (`amzn1.dv.gti.…`), taken from the Prime Video address. A web address only reaches the profile page |
| Apple TV (`com.apple.appletv`) | Opens the title | The tv.apple.com address; episodes use the show's address |
| JioHotstar (`hotstar`) | Opens the title | `https://livingroom.hotstar.com/<id>?utm_source=lgtv&utm_medium=partner_homepage` (the number from the hotstar.com address). Adding `/watch` after the id plays it at once. A bare id, `hotstar://…` or a hotstar.com page only opens the app's home |
| Netflix (`netflix`) | Wired, not confirmed | `m=https://www.netflix.com/title/<id>&source_type=4` |
| Xstream Play (`com.domain.xstreamplay`) | Opens the app's home only | A wrapper around the Airtel Xstream website that declares no link form; none of the forms tried opened a title |
| Disney+ | No LG app | |

Each app shows its profile picker first when it has one; the title opens after it. The app keeps a log of what it
sent: `luna-send-pub -n 1 luna://io.freemytv.service/opensLog '{}'`.

**Adding an app:** add a function to `TITLE_LINKS` in `web/tv.js` that turns the app's web address into its
`contentTarget`, then test on the TV with a known-good control (see [MISTAKES.md](MISTAKES.md)).

## 7. Live TV, channels and inputs

- The **Live TV** button opens the TV's own Live TV (or, in Home Settings, an HDMI input you pick instead, such as a
  set-top box). Channel switching stays in LG's Live TV app.
- **HDMI inputs** are in the drawer (Down from the bottom bar) and behind the HDMI button; their names come from the
  TV (`tv/getExternalInputList`), so rename them in the TV's input settings.
- The channel list is read only where the TV has a broadcast signal; without an antenna or cable there are no
  channels to show.

## 8. What LG allows and what it blocks

Allowed, and used here: Developer Mode apps with a JavaScript service; SSAP (launch any app with parameters, read
the foreground app, read settings and the input list); writing to `/var/tmp` and `/tmp` from the service.

Blocked (tested; don't spend time here without a new webOS version or a new permission):

| Wanted | Why it fails |
| --- | --- |
| Being the real launcher | No app can register as LG's home; the helper works around it |
| LG's own Continue watching / recommendations | They come from a service group Developer Mode apps don't get |
| Changing system settings (Home Auto Launch and others) | SSAP `setSystemSettings` is refused ("insufficient permissions") |
| Starting at boot by itself | The activity scheduler is refused to Developer Mode apps |
| Removing LG's apps | No ADB on LG; uninstall from the TV's menus |
| Reading other apps' files or histories | The service runs in a sandbox |

## 9. Troubleshooting

- **No titles:** check `tmdb_key` (Home Settings shows "TMDB rejected the key" when it's wrong) and `tmdb_region`.
- **Tabs show only the clock for a while after waking the TV:** the network isn't up yet; lists come back within
  seconds (they are also kept on the TV, so an old list shows meanwhile).
- **Home goes to LG's home:** open the app once (starts the helper); check `homewatchLog`; run `pair.py` again if the
  TV was reset.
- **A title opens the app's home, not the title:** see the deep-link table; check `opensLog` for what was sent.
- **Install fails:** Developer Mode lapsed (renew), Key Server is off, or the TV's address changed.
