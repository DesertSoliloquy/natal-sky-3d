# Natal Sky 3D

A browser app that shows a natal chart in 3D and compares it with where the planets, asteroids and stars are right now.

**Status:** all four steps are done. Try it at [desertsoliloquy.github.io/natal-sky-3d](https://desertsoliloquy.github.io/natal-sky-3d/).

## Plan

1. **Calculation engine and birth data entry** (done). Planets, Chiron, Lilith, the Nodes, Ceres, Pallas, Juno, Vesta, 32 fixed stars, the Galactic Center, the Great Attractor and the Super Galactic Center. Placidus, Whole Sign, Porphyry, Koch and Regiomontanus houses. Arabic Parts. City search or typed latitude and longitude, with historical time zones.
2. **The 2D natal wheel in a 3D scene** (done). Coloured wheel, 5° marks, glyphs, house cusps, aspect lines in a colour per aspect, an orb slider, mouse and touch rotation, scroll-wheel zoom.
3. **The sky shell** (done). A see-through sphere around the wheel with the current sky at its real ecliptic latitude, and lines to the natal points they aspect.
4. **The time spiral and hosting** (done). A helix of future positions, and a folder of plain files to upload to any web server.

## Accuracy

The engine was checked against independent chart software: every planet, the Node, Lilith, Chiron, the Part of Fortune, the Part of Spirit, the Vertex, the Ascendant, the Midheaven and their houses matched to the arcminute. The tests in `tests/` use the Apollo 11 launch (16 July 1969, 09:32 EDT, Kennedy Space Center) as the example chart. Run `npm test` to repeat the check.

The bundled ephemeris files cover the years 1800 to 2400.

## Running it

You need [Node.js](https://nodejs.org/) 20 or later.

```sh
npm install
npm run dev      # opens a local copy at http://localhost:5173
npm test         # runs the accuracy and parsing tests
npm run build    # writes the finished site to dist/
```

## Putting it on your own server

See [DEPLOY.md](DEPLOY.md). In short: run `npm run build` and upload everything inside `dist/`, including the hidden `.htaccess` file, to any folder on your web server.

## Licences

This project's own code is under the [MIT licence](LICENSE).

It uses the [Swiss Ephemeris](https://www.astro.com/swisseph/) by Astrodienst, through the [sweph-wasm](https://github.com/ptprashanttripathi/sweph-wasm) package. The Swiss Ephemeris is licensed under the [GNU AGPL v3](https://www.gnu.org/licenses/agpl-3.0.html) (or a paid professional licence). A site that serves this app together with the Swiss Ephemeris must offer its source code to its users under the AGPL. Linking to this public repository does that.

Place search uses [OpenStreetMap Nominatim](https://nominatim.org/), © OpenStreetMap contributors, within its [usage policy](https://operations.osmfoundation.org/policies/nominatim/). Time zones come from [tz-lookup](https://github.com/darkskyapp/tz-lookup) (CC0) and [Luxon](https://moment.github.io/luxon/) (MIT).
