# NetSpectra

**A simulated livestock movement network that shows one region farm by farm and the rest of the country region by region, with statistics for how it changes from day to day.**

[![Version](https://img.shields.io/badge/version-v0.11--alpha-1d2ccf)](#)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
[![Last Commit](https://img.shields.io/github/last-commit/EvoLandEco/NetSpectra)](https://github.com/EvoLandEco/NetSpectra)

**[Open the simulator](https://qtj.me/explorations/hybrid-networks.html)** in the browser, or download `hybrid_simulator.html` and open it from disk.

![The simulator. A map of the Netherlands in blue, with the region Oost-Groningen opened up in a circle that shows its farms. Lines are movements of one day. Below, a bar for each of the ten days. On the right, the model in sentences with adjustable numbers.](assets/screenshots/UI-A.png)

## The idea

Movement networks are often studied either farm by farm, which is a lot of detail, or region by region, which hides where things happen. A hybrid network keeps both:

- one region of interest is shown at the level of farms,
- every other region is a single point, and
- movements join farms and regions in both directions.

NetSpectra simulates such a network for ten days on the 40 COROP regions of the Netherlands. It then describes each day with three families of statistics that look further than the number of links per farm:

- **Turnover.** Movements (TEA) and places (TNA) that go on, come back, are new or have ended since the day before.
- **π-mass.** The share of time that a random walk along the movements spends on farms.
- **Magnetic Laplacian spectra.** A fingerprint of the network that takes the direction of movements into account.

![Three charts with one column per day: places that take part, the share of a random walk on farms, and the eigenvalues of the magnetic Laplacian.](assets/screenshots/UI-B.png)

[Hybrid Dynamic Networks and Higher-Order Statistics](https://qtj.me/writing/hybrid-corop-farm/) gives the definitions and explains how to read these figures.

## The model

The chosen region is opened up into 5 to 100 farms, placed at random within its borders. The other 39 regions are points.

- From one day to the next, a movement goes on with a fixed probability.
- Every ordered pair without a movement can start one. The probability is set once for two farms and once for all other pairs.
- A new movement has a volume between 1 and 120, which then varies by up to 15% a day.

Each day is a directed network, and the statistics are computed from it as follows:

- **TEA and TNA** compare the set of movements, or of places that take part, with the day before and with all earlier days.
- **π-mass** follows a lazy random walk on the largest set of places that can all reach one another. It is the stationary probability summed over farms.
- **The spectra** are all eigenvalues of the normalised magnetic Laplacian on all places. The charge `q` sets how far a one-way movement turns the phase; at 0, direction does not count.
- Volumes can be counted or left out in the walk and the spectrum.

## Using it

- Press a region on the map, or choose it in the text, to open it farm by farm.
- Drag a blue number, or select it and press the arrow keys. The network is drawn again from the same seed, so the difference comes from that setting.
- Play the ten days, or drag across the bars under the map. All charts move to the same day.
- Point at a farm or a region to see its movements.
- Start from a ready-made setting: Mixed trade, Steady partners, New partners daily or Busy farm cluster.
- Save the picture (PNG), all movements (CSV) or the daily figures with all eigenvalues (CSV).
- Copy the link. The address holds the settings, the seed and the day.

## Files

| File | What it holds |
| --- | --- |
| `hybrid_simulator.html` | The whole simulator, with its map, styles and fonts. It uses no external libraries and works offline. |
| `assets/files/` | The regions and one point per region as GeoJSON, in the Dutch national grid (EPSG:28992) |
| `tools/make-map.mjs` | Puts these two files into the simulator, with simplified borders |

### Another country

Replace the two GeoJSON files. They need coordinates in metres and the properties `statcode` and `statnaam`. Change the settings at the top of the script, then run

```bash
npm install --no-save topojson-server
node tools/make-map.mjs
```

Afterwards, change the first region (`region` in `FIRST` and `READY`) and the words about the Netherlands in the page.

### In a page of your own

```html
<iframe src="hybrid_simulator.html" title="Hybrid network simulator" scrolling="no" style="width: 100%; min-height: 1180px; border: 0"></iframe>
```

With `scrolling="no"`, the simulator sets the height of its frame, provided that both come from the same site. It also follows the light or dark theme of the page around it (`class="dark"` or `data-theme` on `<html>`).

## Changes in v0.11

- A new interface: the chosen region opens up beside the map, all statistics share the same ten columns, and the model is written in sentences.
- One file that opens from disk. It no longer needs a local server or libraries from other sites.
- Spectra are exact for every day and are ready at once, so the quality setting is gone.
- The volume of a movement that goes on can rise as well as fall. In earlier versions it could only fall.
- A seed gives the same movements as before.

## License

MIT License. The regions come from [Statistics Netherlands](https://www.cbs.nl/en-gb/our-services/methods/definitions/corop-region). The fonts, Funnel Display and Funnel Sans, are under the SIL Open Font License 1.1.
