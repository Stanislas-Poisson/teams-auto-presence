<p align="center">
  <img src="assets/banner.png" width="720" alt="Teams Auto Presence: switches your Microsoft Teams presence on a schedule" />
</p>

# Teams Auto Presence

**Automatically switches your Microsoft Teams presence status on a configurable schedule.**

[![CI][ci-badge]][ci]
[![Release][release-badge]][releases]
[![License][license-badge]][license]
[![Manifest V3][mv3-badge]][manifest]

[![Chrome Web Store][chrome-badge]][chrome]
[![Edge Add-ons][edge-badge]][edge]

A Chrome, Edge, Brave, Opera and Firefox extension (Manifest V3) that switches your Teams presence status (Available,
Busy, Away, Offline, Do not disturb, Be right back) on a schedule: start of day, lunch break, end of day, weekend.

> It changes the status your colleagues see based on a schedule rather than your activity: use it in line with your
> organization's policies. What it reads and stores is in [PRIVACY.md](PRIVACY.md).

## Install

Install from the [Chrome Web Store][chrome] or [Microsoft Edge Add-ons][edge].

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

<!-- Badges -->

[ci-badge]: https://github.com/Stanislas-Poisson/teams-auto-presence/actions/workflows/ci.yml/badge.svg
[ci]: https://github.com/Stanislas-Poisson/teams-auto-presence/actions/workflows/ci.yml
[release-badge]: https://img.shields.io/github/v/release/Stanislas-Poisson/teams-auto-presence
[releases]: https://github.com/Stanislas-Poisson/teams-auto-presence/releases
[license-badge]: https://img.shields.io/github/license/Stanislas-Poisson/teams-auto-presence
[license]: LICENSE
[chrome-badge]: https://img.shields.io/chrome-web-store/v/ccecckoeekjnndicanahkpoblpgdocel?logo=googlechrome
[chrome]: https://chromewebstore.google.com/detail/teams-auto-presence/ccecckoeekjnndicanahkpoblpgdocel
[edge]: https://microsoftedge.microsoft.com/addons/detail/teams-auto-presence/fnmkgjfkboiegpdbccjjpgdkinddepna
[mv3-badge]: https://img.shields.io/badge/manifest-v3-4285F4?logo=googlechrome
[manifest]: manifests/base.json
[edge-badge]: https://img.shields.io/badge/edge%20add--ons-available-0078D7.svg?logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU%2BTWljcm9zb2Z0IEVkZ2U8L3RpdGxlPjxwYXRoIGZpbGw9IiNmZmYiIGQ9Ik0yMS44NiAxNy44NnEuMTQgMCAuMjUuMTIuMS4xMy4xLjI1dC0uMTEuMzNsLS4zMi40Ni0uNDMuNTMtLjQ0LjVxLS4yMS4yNS0uMzguNDJsLS4yMi4yM3EtLjU4LjUzLTEuMzQgMS4wNC0uNzYuNTEtMS42LjkxLS44Ni40LTEuNzQuNjR0LTEuNjcuMjRxLS45IDAtMS42OS0uMjgtLjgtLjI4LTEuNDgtLjc4LS42OC0uNS0xLjIyLTEuMTctLjUzLS42Ni0uOTItMS40NC0uMzgtLjc3LS41OC0xLjYtLjItLjgzLS4yLTEuNjcgMC0xIC4zMi0xLjk2LjMzLS45Ny44Ny0xLjguMTQuOTUuNTUgMS43Ny40MS44MiAxLjAyIDEuNS42LjY4IDEuMzggMS4yMS43OC41NCAxLjY0LjkuODYuMzYgMS43Ny41Ni45Mi4yIDEuOC4yIDEuMTIgMCAyLjE4LS4yNCAxLjA2LS4yMyAyLjA2LS43MmwuMi0uMS4yLS4wNXptLTE1LjUtMS4yN3EwIDEuMS4yNyAyLjE1LjI3IDEuMDYuNzggMi4wMy41MS45NiAxLjI0IDEuNzcuNzQuODIgMS42NiAxLjQtMS40Ny0uMi0yLjgtLjc0LTEuMzMtLjU1LTIuNDgtMS4zNy0xLjE1LS44My0yLjA4LTEuOS0uOTItMS4wNy0xLjU4LTIuMzNULjM2IDE0Ljk0UTAgMTMuNTQgMCAxMi4wNnEwLS44MS4zMi0xLjQ5LjMxLS42OC44My0xLjIzLjUzLS41NSAxLjItLjk2LjY2LS40IDEuMzUtLjY2Ljc0LS4yNyAxLjUtLjM5Ljc4LS4xMiAxLjU1LS4xMi43IDAgMS40Mi4xLjcyLjEyIDEuNC4zNS42OC4yMyAxLjMyLjU3LjYzLjM1IDEuMTYuODMtLjM1IDAtLjcuMDctLjMzLjA3LS42NS4yM3YtLjAycS0uNjMuMjgtMS4yLjc0LS41Ny40Ni0xLjA1IDEuMDQtLjQ4LjU4LS44NyAxLjI2LS4zOC42Ny0uNjUgMS4zOS0uMjcuNzEtLjQyIDEuNDQtLjE1LjcyLS4xNSAxLjM4ek0xMS45Ni4wNnExLjcgMCAzLjMzLjM5IDEuNjMuMzggMy4wNyAxLjE1IDEuNDMuNzcgMi42MiAxLjkzIDEuMTggMS4xNiAxLjk4IDIuNy40OS45NC43NiAxLjk2LjI4IDEgLjI4IDIuMDggMCAuODktLjIzIDEuNy0uMjQuOC0uNjkgMS40OC0uNDUuNjgtMS4xIDEuMjItLjY0LjUzLTEuNDUuODgtLjU0LjI0LTEuMTEuMzYtLjU4LjEzLTEuMTYuMTMtLjQyIDAtLjk3LS4wMy0uNTQtLjAzLTEuMS0uMTItLjU1LS4xLTEuMDUtLjI4LS41LS4xOS0uODQtLjUtLjEyLS4wOS0uMjMtLjI0LS4xLS4xNi0uMS0uMzMgMC0uMTUuMTYtLjM1LjE2LS4yLjM1LS41LjItLjI4LjM2LS42OC4xNi0uNC4xNi0uOTUgMC0xLjA2LS40LTEuOTYtLjQtLjkxLTEuMDYtMS42NC0uNjYtLjc0LTEuNTItMS4yOC0uODYtLjU1LTEuNzktLjg5LS44NC0uMy0xLjcyLS40NC0uODctLjE0LTEuNzYtLjE0LTEuNTUgMC0zLjA2LjQ1VC45NCA3LjU1cS43MS0xLjc0IDEuODEtMy4xMyAxLjEtMS4zOCAyLjUyLTIuMzVRNi42OCAxLjEgOC4zNy41OHExLjctLjUyIDMuNTgtLjUyWiIvPjwvc3ZnPg%3D%3D
