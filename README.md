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

> It changes the status your colleagues see based on a schedule rather than your activity: use it in line with your
> organization's policies. What it reads and stores is in [PRIVACY.md](PRIVACY.md).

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

## Use

Everything is set in the extension, no file to edit, in 129 languages (English and French checked by a person, the others
marked as not checked).

- **Options** (right-click the toolbar icon, then **Options**): the schedule (four times and a status for each part of the
  day), the settings, the appearance (theme, colour vision, contrast, movement, text size and spacing) and the debug log.
- **Popup** (left-click the icon): the status of the schedule, the last status set, and **Resume the automation** after a
  change made by hand in Teams.

The status of the schedule is applied again every 60 seconds, and a small mouse move every 90 seconds keeps Teams from going
"Away". A status that you set by hand in Teams pauses the automation until the next change of the schedule, or until you
resume it. Outside the day, and all day on Saturday and Sunday, the "outside hours" status applies.

## Develop

Everything runs through `make`, in the Node image. How to build, test, add a language and release is in the
[HOWTO](HOWTO.md); how the extension is made is in [its architecture](HOWTO.md#architecture).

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
