<p align="center">
  <img src="assets/banner.png" width="720" alt="Teams Auto Presence: switches your Microsoft Teams presence on a schedule" />
</p>

# Teams Auto Presence

**Automatically switches your Microsoft Teams presence status on a configurable schedule.**

[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/manifest-v3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](manifests/base.json)
[![Chrome Web Store](https://img.shields.io/badge/Chrome_Web_Store-available-34A853?style=flat-square&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/teams-auto-presence/ccecckoeekjnndicanahkpoblpgdocel)

A Chrome, Edge, Brave, Opera and Firefox extension (Manifest V3) that switches your Teams presence status (Available,
Busy, Away, Offline, Do not disturb, Be right back) on a schedule: start of day, lunch break, end of day, weekend.

> This extension captures a Teams session token (in memory, never stored or sent anywhere other than Microsoft's own
> presence API) and changes the status your colleagues see based on a schedule rather than your actual activity. See
> [PRIVACY.md](PRIVACY.md) for the full detail of what is read and stored, and use it in line with your organization's
> policies.

## Install

[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/teams-auto-presence/ccecckoeekjnndicanahkpoblpgdocel).

From a release, or from the sources:

1. Download the zip of your browser from the [releases](https://github.com/Stanislas-Poisson/teams-auto-presence/releases)
   (`chromium` for Chrome, Edge, Brave and Opera, `firefox` for Firefox), or build it: `make build`, then take
   `dist/chromium/` or `dist/firefox/`.
2. Chromium browsers: open `chrome://extensions` (`edge://extensions`, `brave://extensions`, `opera://extensions`),
   turn on **Developer mode** and use **Load unpacked** on the unzipped folder.
3. Firefox (version 142 or later): open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick
   the `manifest.json` of the unzipped Firefox zip. A temporary add-on is removed when Firefox closes. Firefox does not
   grant the permission to work on Teams at install: open the popup and click **Allow access to Teams**, then reload
   your Teams tab.

## Configuration

Everything is set in the extension, no file to edit.

- **Options** (right-click the toolbar icon, then **Options**):
  - **Schedule**: four times (start of day, lunch break start and end, end of day) and the status of each part of the
    day (during work, during the lunch break, outside hours and weekend).
  - **Settings**: turn the automation off without removing the extension, the language (English, French and Arabic), the debug
    log.
  - **Appearance**: theme, colour vision modes, contrast, movement, size and spacing of the text.
  - **Debug log**: what the extension did on Teams, with times.
- **Popup** (left-click the toolbar icon): the status of the schedule, the last status set, whether a Teams session was
  captured, **Resume the automation** (after a change made by hand in Teams, to take over at once instead of at the next
  change of the schedule), and the debug switch. Once the debug mode is on, the console of the Teams tab (F12) shows
  every intercepted request and call, with a time. Turn it off when done.

## Behavior

- Every 60 seconds, the status of the schedule is applied again, without trusting a local cache: Teams can silently
  override a forced status.
- Every 90 seconds, a small mouse move keeps Teams from going to "Away" by itself.
- A status that you set by hand in Teams pauses the automation, as long as the status of the schedule stays the same.
  It takes over by itself at the next change of the schedule, or at once with **Resume the automation**.
- Before the start and after the end of the day, and all day on Saturday and Sunday, the "outside hours" status applies.

The extension reads the `x-skypetoken` header of the requests that Teams makes itself, then calls
`PUT /ups/global/v1/me/forceavailability/` with it. There is no Azure AD or app registration to set up.

## Architecture

A content script of the isolated world gets its own copy of `fetch`: wrapping it there never sees the requests of the
page. The script that watches the requests (`src/content/main.ts`) is therefore declared with `"world": "MAIN"`, and runs
in the page itself. It has no `chrome.*` API: the settings and the actions of the popup reach it through
`src/content/bridge.ts` (isolated world, with `chrome.storage` and `chrome.runtime`), which passes them with
`window.postMessage`, under the name `teams-auto-presence`.

```mermaid
flowchart LR
    A["options and popup<br/>(schedule, statuses, actions)"]
    B["content/bridge.ts<br/>(isolated world)"]
    C["content/main.ts<br/>(world MAIN)<br/>requests, schedule, presence API"]

    A <-->|chrome.storage| B
    B <-->|postMessage| C
```

The logic is written once, in TypeScript, and tested without a browser: `src/shared/presence.ts` (the schedule, the
statuses, the call) and `src/content/presence.ts` (the state of a Teams page). The options page and the Teams page use
the same code, so there is no copy to keep in step.

## Develop

Everything runs in the Node image through `make`, never on the host. The [HOWTO](HOWTO.md) says how to check, test and
release; `make help` lists the commands.

| Folder | What is in it |
| :--- | :--- |
| `src/content` | `main.ts` (the page of Teams), `bridge.ts` (the isolated world) and `presence.ts` (the state of a page). Built apart, one file each, because a content script cannot import a module. |
| `src/options`, `src/popup` | The pages, in Vue with `@zairakai/vue-components` and `@zairakai/mithril-scss`. |
| `src/shared` | The schedule and the statuses (`presence.ts`), the settings, the storage, the translations and the debug log. |
| `src/stores` | The Pinia stores: the settings, the log and the state of the presence. |
| `src/locales` | The texts, one nested file for each language, and the list of the languages. |
| `manifests`, `browsers.json` | The manifest, and what each browser changes in it. |
| `tests` | `unit` (Vitest) and `e2e` (a real browser, with axe, and a fake Teams page). |
| `store-assets` | The images and the texts of the store listings. |

<details>
<summary>Rebuilding the icons and the store visuals</summary>

The logo is an SVG file in `store-assets/svg/`. One script renders it to the PNG files of `public/icons/` and
`store-assets/`:

```sh
pip install cairosvg pillow
python3 store-assets/render.py
```

The screenshots and the promotional images of the listing are made by `store-assets/build-listing.mjs`, from the build
of the extension (`make build` first) in a headless Chrome:

```sh
node store-assets/build-listing.mjs
```

</details>

## Privacy

See [PRIVACY.md](PRIVACY.md) for the full detail of what is read, stored locally, and transmitted (nothing, other than
the call to Microsoft's own presence API).

## Statistics

<details>
<summary>Show the statistics</summary>

<p>
  <img src="https://raw.githubusercontent.com/Stanislas-Poisson/Stanislas-Poisson/main/assets/projects/teams-auto-presence.svg" width="416" alt="Statistics of teams-auto-presence" />
  <img src="https://raw.githubusercontent.com/Stanislas-Poisson/Stanislas-Poisson/main/assets/charts/projects/teams-auto-presence/activity.svg" width="416" alt="Activity of teams-auto-presence" />
  <img src="https://raw.githubusercontent.com/Stanislas-Poisson/Stanislas-Poisson/main/assets/charts/projects/teams-auto-presence/punch-card.svg" width="416" alt="Punch card of teams-auto-presence" />
  <img src="https://raw.githubusercontent.com/Stanislas-Poisson/Stanislas-Poisson/main/assets/charts/projects/teams-auto-presence/releases.svg" width="416" alt="Releases of teams-auto-presence" />
</p>

</details>

## License

MIT, see [LICENSE](LICENSE).

---

<img src="https://avatars.githubusercontent.com/u/3681410" width="80" height="80" style="border-radius:50%" alt="Stanislas Poisson" />

### Stanislas Poisson - Zairakai

*Software developer who automates the repetitive parts of work when he
can, and ships the result as a small open-source tool - this extension
being a good example. Also streams on Twitch as **Zairakai**, mixing
code and games with the chat.*

[![GitHub](https://img.shields.io/badge/GitHub-Stanislas--Poisson-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/Stanislas-Poisson)
[![GitLab](https://img.shields.io/badge/GitLab-Stanislas--Poisson-FC6D26?style=flat-square&logo=gitlab&logoColor=white)](https://gitlab.com/Stanislas-Poisson)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-stanislasp-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/stanislasp/)
[![Twitch](https://img.shields.io/badge/Twitch-zairakai-9146FF?style=flat-square&logo=twitch&logoColor=white)](https://twitch.tv/zairakai)
[![Linktree](https://img.shields.io/badge/Linktree-Zairakai-43E55E?style=flat-square&logo=linktree&logoColor=white)](https://linktr.ee/Zairakai)
[![Support the stream](https://img.shields.io/badge/Support-the_stream-FF5A5F?style=flat-square)](https://pots.lydia.me/collect/pots?id=18363-dons-stream)
