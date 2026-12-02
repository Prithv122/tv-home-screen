# Mistakes to avoid

What went wrong while this was built, as rules. **U** = always true here, **C** = true under the condition named.

## Working with the TV

1. **Never build what LG blocks.** Read the blocked list in [LG-GUIDE.md](LG-GUIDE.md) first; probe a permission with
   a tiny test before building on it. (U) Days can go into features (LG's Continue watching, changing settings,
   starting at boot) that a Developer Mode app can never get.
2. **Always test a deep link with a known-good control in the same run.** (U) "The app opened at its home" is
   ambiguous until a title that already works is launched alongside: it tells a wrong link form from a broken test.
3. **Always test deep links from a fresh start of the app, not only while it's already open.** (U) Some apps ignore a
   relaunch with new parameters; a warm test can blame the form when the app simply didn't listen.
4. **Always log on the TV what was sent, and read the log, instead of guessing.** (U) The service's `note` and
   `opensLog` answer "why didn't it open" in seconds.
5. **Never assume what a bundle or subscription includes.** (U) Check the provider's current list. A service was once
   routed to the wrong app because it was assumed to be part of a bundle.
6. **Always give the TV a fixed address.** (U) A changed IP made working installs look broken.
7. **Keep keys out of git and out of chat.** (U) `config.properties` and `webos-ssap.local` are git-ignored; a TMDB
   key in the app can be read by anyone with the package, so use a free key of your own.

## Changing the UI

8. **Always restate the remote, key by key (Up, Down, Left, Right, OK, Back), before building an interaction.** (U)
   Most rework came from a navigation that was built differently from what was meant.
9. **Always add a new overlay or sheet to `closeSheets`, `back`, `sheetOpen` and the hover rules in the same
   change.** (U) A picker that wasn't in `closeSheets` stayed open after the app was reopened.
10. **Always re-run the key-by-key navigation after editing `move()` or any chain of key branches.** (U) One missing
    brace sent Left/Right on a card to the bottom bar.
11. **Always check every user of shared data before changing it.** (U) Adding a language list to the shared pool
    silently turned Explore into that language only.
12. **Always measure gaps with `getBoundingClientRect` in the 1920×1080 frame, counting the focus grow and borders.**
    (U) Gaps adjusted by eye drifted; a 4 px underline broke an "even" layout.
13. **Grow focused things with `transform: scale()`, never by changing their size or font.** (U) A tab that changed
    font size pushed its neighbours sideways on every move.
14. **Never reuse a generic class name for a new part.** (U) A screensaver box named `.card` inherited the home cards'
    position and size.
15. **Never find an element by its position (`lastChild`) when something can be added after it.** (U) A hint line added
    to a sheet made the grid's later redraws go into the hint.
16. **Mind specificity when overriding:** a later rule loses to an earlier, more specific one (`.night .x.focus` beats
    `.x.focus`). (U) A day-theme focus style only applied at night.
17. **Fold overrides back into the rule they override.** (U) Appending "fixes" at the end of the stylesheet made the
    real style of one control live in four places. Check with a computed-style snapshot before and after.

## Speed on a TV

18. **Animate only `transform` and `opacity`.** (U) A fading shadow or gradient on every key press is a repaint the TV
    feels; no blur (`backdrop-filter`), it's too heavy.
19. **Load in the background only while the remote rests, one thing at a time, visible things first.** (U) Background
    downloads during a move made a row stutter.
20. **Keep lists on the TV and show the old one while a new one loads.** (U) The TV closes background apps; lists kept
    only in memory left tabs empty after waking.
21. **Retry a failed fetch in seconds, not minutes.** (U) Right after waking or leaving Live TV the network isn't ready;
    a one-minute retry left tabs empty for a minute.
22. **Never save a cache entry that is still loading.** (C: caches saved to storage) It comes back empty after a restart
    and looks "fresh".

## Previewing on a computer

23. **Park the mouse in a corner before key tests in the browser.** (C: preview) Hover moves the focus.
24. **Serve the preview with `--directory out/webos`; never start the server from inside that folder.** (C: Windows) It
    locks the folder and the next build fails.
25. **Use plain test backgrounds.** (C: design reviews) A colourful test gradient behind the UI gets judged as the
    design.
