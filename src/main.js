import { createEngine, splitLon, houseOf } from "./engine.js";
import { BODIES, STARS, DEEP_SKY, ANGLES, SIGNS, ELEMENT_COLORS, HOUSE_SYSTEMS } from "./points.js";
import { LOTS } from "./lots.js";
import { zoneFor, toUTC } from "./time.js";
import { searchPlace } from "./geocode.js";
import { parseCoord } from "./coords.js";
import { ChartScene, GLYPH_FONT } from "./wheel.js";
import { ASPECTS, speedRank } from "./aspects.js";
import { SPANS, sampleSpan, findCrossings } from "./spiral.js";
import "@fontsource/noto-sans-symbols/400.css";
import "@fontsource/noto-sans-symbols-2/400.css";

const $ = (s) => document.querySelector(s);
const form = $("#birth-form");
const STORAGE_KEY = "natal-sky-3d:birth";

// The example chart shown until the user enters their own data: the launch of Apollo 11.
const SAMPLE = {
  name: "Example: Apollo 11 launch", date: "1969-07-16", time: "09:32",
  place: "Kennedy Space Center, Florida, USA", lat: "28.6084", lon: "-80.6043", hsys: "P",
};

let engine;
let natal = null;
let wheel = null;
let skyDate = null; // null means "now", kept current
let sky = null; // positions at skyDate

// ---------- startup ----------

for (const h of HOUSE_SYSTEMS) form.hsys.add(new Option(h.name, h.code));
fillForm(JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || SAMPLE);
updateZoneInfo();

// Colour theme, remembered between visits.
const THEME_KEY = "natal-sky-3d:theme";
let savedTheme = "night";
try {
  savedTheme = localStorage.getItem(THEME_KEY) || "night";
} catch {}
if (!document.querySelector(`#theme option[value="${savedTheme}"]`)) savedTheme = "night"; // e.g. the old Gold theme
document.documentElement.dataset.theme = savedTheme;
$("#theme").value = savedTheme;

// Start-up runs at the end of this file, once every helper below is defined.


// ---------- form ----------

function fillForm(v) {
  for (const [k, val] of Object.entries(v)) {
    const el = form.elements[k];
    if (!el) continue;
    if (el.type === "checkbox") el.checked = !!val;
    else el.value = val;
  }
  $("#offset-label").hidden = !form.useOffset.checked;
}

function readForm() {
  const f = form.elements;
  const lat = parseCoord(f.lat.value, "lat");
  const lon = parseCoord(f.lon.value, "lon");
  if (lat === null) throw new Error("Latitude should be a number from -90 to 90, like 28.61 or 28N36.");
  if (lon === null) throw new Error("Longitude should be a number from -180 to 180, like -80.60 or 80W36.");
  if (!f.date.value || !f.time.value) throw new Error("Please enter the birth date and time.");
  const useOffset = f.useOffset.checked;
  const offset = parseFloat(f.offset.value);
  if (useOffset && !Number.isFinite(offset)) throw new Error("Please enter the UTC offset in hours, like -7.");
  const zone = zoneFor(lat, lon);
  const t = toUTC({ date: f.date.value, time: f.time.value, zone, offsetHours: useOffset ? offset : undefined });
  return { name: f.name.value.trim(), lat, lon, hsys: f.hsys.value, ...t };
}

function calculate() {
  showError("");
  try {
    const input = readForm();
    natal = { ...input, chart: engine.chart({ date: input.utc, lat: input.lat, lon: input.lon, hsys: input.hsys }) };
    const save = Object.fromEntries(["name", "date", "time", "place", "lat", "lon", "hsys", "offset"].map((k) => [k, form.elements[k].value]));
    save.useOffset = form.useOffset.checked;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    renderSummary();
    wheel?.setChart(natal.chart);
    updateSky();
  } catch (err) {
    showError(err.message);
  }
}

function showError(msg) {
  $("#form-error").textContent = msg;
}

function updateZoneInfo() {
  const lat = parseCoord(form.lat.value, "lat");
  const lon = parseCoord(form.lon.value, "lon");
  const el = $("#zone-info");
  if (lat === null || lon === null) {
    el.textContent = "Enter a place to find its time zone.";
    return;
  }
  const zone = zoneFor(lat, lon);
  try {
    if (form.useOffset.checked || !form.date.value || !form.time.value) {
      el.textContent = zone ? `Zone: ${zone}` : "No time zone found here. Set the UTC offset yourself.";
      return;
    }
    const t = toUTC({ date: form.date.value, time: form.time.value, zone });
    const sign = t.offsetHours >= 0 ? "+" : "−";
    el.innerHTML = `<b>${zone}</b>, UTC ${sign}${fmtHours(Math.abs(t.offsetHours))} (${t.abbreviation}) on that date.<br>` +
      `That is ${t.utc.toISOString().slice(0, 16).replace("T", " ")} UTC.`;
  } catch {
    el.textContent = zone ? `Zone: ${zone}` : "";
  }
}

function fmtHours(h) {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return mm ? `${hh}:${String(mm).padStart(2, "0")}` : `${hh}`;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  calculate();
});
form.addEventListener("input", (e) => {
  if (["lat", "lon", "date", "time", "useOffset"].includes(e.target.name)) updateZoneInfo();
  if (e.target.name === "useOffset") $("#offset-label").hidden = !e.target.checked;
});
form.hsys.addEventListener("change", calculate);
$("#load-example").addEventListener("click", () => {
  fillForm({ ...SAMPLE, useOffset: false, offset: "" });
  updateZoneInfo();
  calculate();
});

// ---------- place search ----------

const results = $("#place-results");
async function doSearch() {
  const q = form.place.value.trim();
  if (!q) return;
  results.hidden = false;
  results.innerHTML = "<li class='hint'>Searching…</li>";
  try {
    const rows = await searchPlace(q);
    results.innerHTML = "";
    if (!rows.length) results.innerHTML = "<li class='hint'>No places found. Try adding the state or country.</li>";
    for (const r of rows) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = r.label;
      b.addEventListener("click", () => {
        form.place.value = r.label.split(",").slice(0, 3).join(",");
        form.lat.value = r.lat.toFixed(4);
        form.lon.value = r.lon.toFixed(4);
        results.hidden = true;
        updateZoneInfo();
      });
      li.append(b);
      results.append(li);
    }
  } catch (err) {
    results.innerHTML = `<li class="error">${err.message}. You can type the latitude and longitude instead.</li>`;
  }
}
$("#place-search").addEventListener("click", doSearch);
form.place.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    doSearch();
  }
});

// ---------- panels ----------

for (const [btn, panel] of [["#toggle-form", "#form-panel"], ["#toggle-table", "#table-panel"]]) {
  $(btn).addEventListener("click", () => {
    const p = $(panel);
    p.hidden = !p.hidden;
    $(btn).setAttribute("aria-pressed", String(!p.hidden));
  });
}

// ---------- the sky at another moment ----------

function updateSky() {
  if (!engine || !natal) return;
  const when = skyDate || new Date();
  sky = { date: when, points: engine.positions(engine.julianDay(when)) };
  for (const p of Object.values(sky.points)) p.house = houseOf(p.lon, natal.chart.cusps);
  if (!skyDate) $("#sky-date").value = toLocalInput(when);
  if (wheel) {
    if (wheel.options.spiral) updateSpiral(false);
    wheel.setTransits(sky.points, when);
  } else renderTables();
}

let spiralKey = "";
/** Work out the time spiral from the sky date over the chosen span. */
function updateSpiral(redraw = true) {
  if (!engine || !natal || !wheel) return;
  const days = Number($("#spiral-span").value);
  const start = sky?.date || new Date();
  // The Moon circles the zodiac every month, so it only shows on short spans.
  // Over three years or more, the Sun, Mercury, Venus and Mars wind round so often that they
  // hide the slow planets, so long spans show Jupiter outward plus Chiron, the Node and asteroids.
  const FAST = ["sun", "mercury", "venus", "mars"];
  const keys = BODIES.filter((b) => !b.optional && (b.key !== "moon" || days <= 90) && (days < 1000 || !FAST.includes(b.key)))
    .map((b) => b.key);
  const kinds = $("#spiral-all").checked
    ? ASPECTS.filter((a) => wheel.options.aspectKinds.has(a.key))
    : ASPECTS.filter((a) => a.key === "conjunction");
  // Skip the work when nothing that matters has changed (the "now" clock ticks every minute).
  const key = [days, Math.floor(start.getTime() / 3600000), natal.chart.jd, natal.chart.hsys, kinds.map((k) => k.key).join()].join("|");
  if (key === spiralKey && wheel.spiralData) return;
  spiralKey = key;
  const count = Math.min(2400, Math.max(720, Math.round(days * 1.5)));
  const span = sampleSpan((d) => engine.positions(engine.julianDay(d)), start, days, keys, count);
  const natalPts = Object.entries(natal.chart.points)
    .filter(([k]) => BODIES.some((b) => b.key === k && !b.optional) || k === "asc" || k === "mc")
    .map(([k, v]) => ({ key: k, lon: v.lon }));
  const crossings = findCrossings(span, natalPts, kinds);
  if (redraw) wheel.setSpiral(span, crossings);
  else wheel.spiralData = { span, crossings };
}

function toLocalInput(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---------- chart controls ----------

function setupControls() {
  $("#theme").addEventListener("change", (e) => {
    document.documentElement.dataset.theme = e.target.value;
    try {
      localStorage.setItem(THEME_KEY, e.target.value);
    } catch {}
    wheel.setTheme(e.target.value);
  });
  $("#save-jpg").addEventListener("click", saveJpg);
  $("#phase").addEventListener("change", (e) => {
    if (e.target.name === "phase") wheel.setOptions({ aspectPhase: e.target.value });
  });
  $("#star-aspects").addEventListener("change", (e) => {
    // The lines need the stars on the wheel, so switch them on too.
    if (e.target.checked && !wheel.options.layers.stars) {
      document.querySelector("[data-layer=stars]").checked = true;
      wheel.options.layers = { ...wheel.options.layers, stars: true };
    }
    wheel.setOptions({ starAspects: e.target.checked });
  });
  // On a narrow stage, start with the controls folded so they do not cover the wheel.
  if ($("#stage").clientWidth < 900) $("#controls details").open = false;
  const box = $("#aspect-kinds");
  for (const a of ASPECTS) {
    const l = document.createElement("label");
    l.className = "check";
    l.innerHTML = `<input type="checkbox" value="${a.key}" ${wheel.options.aspectKinds.has(a.key) ? "checked" : ""}/>` +
      `<span class="swatch ${a.major ? "" : "dashed"}" style="background:${a.color};color:${a.color}"></span>${a.name}`;
    box.append(l);
  }
  box.addEventListener("change", () => {
    const on = new Set([...box.querySelectorAll("input:checked")].map((i) => i.value));
    wheel.options.aspectKinds = on;
    if (wheel.options.spiral && $("#spiral-all").checked) updateSpiral(false);
    wheel.setOptions({});
  });
  $("#aspects-on").addEventListener("change", (e) => {
    wheel.setOptions({ aspects: e.target.checked });
    box.style.opacity = e.target.checked ? 1 : 0.45;
  });
  const orb = $("#orb");
  orb.addEventListener("input", () => {
    $("#orb-out").textContent = `${orb.value}°`;
    wheel.setOptions({ orb: Number(orb.value) });
  });
  for (const cb of document.querySelectorAll("[data-layer]")) {
    cb.addEventListener("change", () => {
      wheel.setOptions({ layers: { ...wheel.options.layers, [cb.dataset.layer]: cb.checked } });
    });
  }
  // Turn the wheel: a click turns it 15°, holding the button keeps it turning.
  for (const [id, dir] of [["#spin-ccw", 1], ["#spin-cw", -1]]) {
    const btn = $(id);
    let timer = null;
    const stop = () => {
      clearInterval(timer);
      timer = null;
    };
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      wheel.rotateBy(15 * dir);
      timer = setInterval(() => wheel.rotateBy(4 * dir), 60);
    });
    for (const ev of ["pointerup", "pointerleave", "pointercancel"]) btn.addEventListener(ev, stop);
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") wheel.rotateBy(15 * dir);
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.target.closest("input, select, textarea")) return;
    const step = e.shiftKey ? 1 : 5;
    if (e.key === "ArrowLeft") wheel.rotateBy(step);
    else if (e.key === "ArrowRight") wheel.rotateBy(-step);
    else return;
    e.preventDefault();
  });
  const spanSel = $("#spiral-span");
  for (const sp of SPANS) spanSel.add(new Option(sp.label, sp.days));
  spanSel.value = "365";
  $("#spiral-on").addEventListener("change", (e) => {
    if (e.target.checked) {
      // The shell and the spiral share the space above the wheel; show one at a time to start.
      $("#shell-on").checked = false;
      wheel.options.shell = false;
      wheel.options.spiral = true;
      updateSpiral();
    } else {
      wheel.setOptions({ spiral: false });
    }
    wheel.resetView(22, true);
  });
  spanSel.addEventListener("change", () => {
    if (wheel.options.spiral) {
      updateSpiral();
      wheel.resetView(22, true);
    }
  });
  $("#spiral-all").addEventListener("change", () => wheel.options.spiral && updateSpiral());
  $("#shell-on").addEventListener("change", (e) => {
    wheel.setOptions({ shell: e.target.checked });
    wheel.resetView(22, true);
  });
  $("#transit-aspects-on").addEventListener("change", (e) => wheel.setOptions({ transitAspects: e.target.checked }));
  const torb = $("#torb");
  torb.addEventListener("input", () => {
    $("#torb-out").textContent = `${torb.value}°`;
    wheel.setOptions({ transitOrb: Number(torb.value) });
    renderTables();
  });
  $("#sky-date").addEventListener("change", (e) => {
    const d = new Date(e.target.value); // local time, as typed
    if (!Number.isNaN(d.getTime())) {
      skyDate = d;
      updateSky();
    }
  });
  $("#sky-now").addEventListener("click", () => {
    skyDate = null;
    updateSky();
  });
  for (const [id, days] of [["#sky-back", -1], ["#sky-fwd", 1]]) {
    $(id).addEventListener("click", () => {
      skyDate = new Date((skyDate || new Date()).getTime() + days * 86400000);
      $("#sky-date").value = toLocalInput(skyDate);
      updateSky();
    });
  }
  $("#view-reset").addEventListener("click", () => wheel.resetView());
  $("#view-top").addEventListener("click", () => wheel.resetView(0, true));
}

// ---------- save as JPG ----------

function saveJpg() {
  if (!wheel || !natal) return;
  const name = natal.name || "Natal chart";
  const place = form.place.value || `${natal.lat.toFixed(4)}°, ${natal.lon.toFixed(4)}°`;
  const sub = `${form.date.value} ${form.time.value} local time · ${place}` +
    (wheel.options.shell || wheel.options.spiral ? ` · sky at ${sky.date.toLocaleString()}` : "");
  const canvas = wheel.snapshot({
    title: name,
    subtitle: sub,
    footer: [
      "Astrology is bullshit. There is no such thing as an astrological effect.",
      "Natal Sky 3D · github.com/DesertSoliloquy/natal-sky-3d · MIT licence · Swiss Ephemeris (AGPL)",
    ],
  });
  canvas.toBlob((blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const safe = name.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "chart";
    a.download = `${safe}-${new Date().toISOString().slice(0, 10)}.jpg`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, "image/jpeg", 0.92);
}

// ---------- output ----------

function renderSummary() {
  const c = natal.chart;
  const hs = HOUSE_SYSTEMS.find((h) => h.code === c.hsys).name;
  const local = `${form.date.value} ${form.time.value}`;
  $("#chart-summary").innerHTML = `
    <h2>${esc(natal.name || "Natal chart")}</h2>
    <p>${esc(local)} local time · ${esc(form.place.value || "")}<br>
    ${natal.lat.toFixed(4)}°, ${natal.lon.toFixed(4)}° · ${hs} · ${c.isDay ? "Day" : "Night"} chart</p>`;
}

function fmtPos(p) {
  if (!p) return "<td></td>";
  const { sign, deg, min } = splitLon(p.lon);
  const s = SIGNS[sign];
  return `<td class="pos"><span class="deg">${deg}°${String(min).padStart(2, "0")}′</span>` +
    `<span class="sign" style="color:${ELEMENT_COLORS[s.element]}" title="${s.name}">${s.glyph}</span>` +
    `${p.retro ? '<span class="retro" title="Retrograde">℞</span>' : ""}</td>`;
}

function section(title, rows, now) {
  const body = rows.map((r) => {
    const n = natal.chart.points[r.key];
    if (!n) return "";
    const t = now?.[r.key];
    return `<tr>
      <td class="glyph" style="color:${r.color || "#cfd8ea"}">${r.glyph || ""}</td>
      <td class="name">${r.name}</td>
      ${fmtPos(n)}
      <td class="house">${n.house}</td>
      ${now ? fmtPos(t) : ""}
    </tr>`;
  }).join("");
  return `<table>
    <thead><tr><th colspan="2">${title}</th><th>Natal</th><th title="House">H</th>${now ? "<th>Sky</th>" : ""}</tr></thead>
    <tbody>${body}</tbody></table>`;
}

function renderTables() {
  if (!natal) return;
  if (!sky) return;
  const now = sky.points;
  $("#now-label").textContent = `“Sky” column: ${sky.date.toLocaleString()}${skyDate ? "" : " (now)"}`;
  const c = natal.chart;
  const cuspRows = c.cusps.map((lon, i) => {
    const { sign, deg, min } = splitLon(lon);
    const s = SIGNS[sign];
    return `<tr><td class="glyph">${i + 1}</td><td class="pos"><span class="deg">${deg}°${String(min).padStart(2, "0")}′</span><span class="sign" style="color:${ELEMENT_COLORS[s.element]}">${s.glyph}</span></td></tr>`;
  }).join("");

  $("#tables").innerHTML =
    section("Planets", BODIES.filter((b) => b.group === "planet"), now) +
    section("Points", BODIES.filter((b) => b.group === "point" && !b.optional), now) +
    section("Asteroids", BODIES.filter((b) => b.group === "asteroid"), now) +
    section("Angles", ANGLES, null) +
    section("Arabic Parts", LOTS.map((l) => ({ ...l, color: "#e0b0ff" })), null) +
    section("Galactic points", DEEP_SKY.map((d) => ({ ...d, color: "#9fe6ff" })), now) +
    section("Fixed stars", STARS.map((s) => ({ ...s, glyph: "✶", color: "#ffe28a" })), now) +
    `<table><thead><tr><th>House</th><th>Cusp</th></tr></thead><tbody>${cuspRows}</tbody></table>` +
    natalAspectTable() + starAspectTable() + transitTable() + upcomingTable();
}

const POINT_LIST = () => [...BODIES, ...ANGLES, ...STARS.map((s) => ({ ...s, glyph: "✶", color: "#e0b84a" })), ...DEEP_SKY.map((d) => ({ ...d, color: "#0aa5c8" }))];
const shortName = (n) => n.replace(/ \(.*\)/, "");
const fmtOrb = (o) => `${Math.floor(o)}°${String(Math.floor((o - Math.floor(o)) * 60)).padStart(2, "0")}′`;
const phaseCell = (x) => x.applying
  ? '<td class="phase-a" title="Applying: getting closer to exact">A</td>'
  : '<td class="phase-s" title="Separating: moving away from exact">S</td>';

/** One aspect table. The first point is the faster one, which applies to the second. */
function aspectTable(title, list, firstHeading, secondHeading) {
  if (!list?.length) return "";
  const pts = POINT_LIST();
  const find = (k) => pts.find((b) => b.key === k);
  const rows = [...list].sort((a, b) => a.orb - b.orb).map((x) => {
    const t = find(x.a);
    const n = find(x.b);
    return `<tr>
      <td class="glyph" style="color:${t.color || "inherit"}">${t.glyph}</td>
      <td class="name">${shortName(t.name)}</td>
      <td class="glyph" style="color:${x.aspect.color}" title="${x.aspect.name}">${x.aspect.glyph}</td>
      <td class="glyph" style="color:${n.color || "inherit"}">${n.glyph}</td>
      <td class="name">${shortName(n.name)}</td>
      <td class="house">${fmtOrb(x.orb)}</td>
      ${phaseCell(x)}
    </tr>`;
  }).join("");
  return `<table><thead><tr><th colspan="2">${firstHeading}</th><th></th><th colspan="2">${secondHeading}</th><th>Orb</th><th title="Applying or separating">A/S</th></tr></thead><tbody>${rows}</tbody></table>` +
    `<p class="hint">${title}</p>`;
}

function natalAspectTable() {
  if (!wheel?.options.aspects) return "";
  return aspectTable("Natal aspects. The faster body is listed first. A = applying, S = separating.", wheel.aspectList, "Natal", "Natal");
}

function starAspectTable() {
  if (!wheel?.options.starAspects) return "";
  return aspectTable("Natal points within 1° of an aspect to a fixed star or galactic point.", wheel.starAspectList, "Natal", "Star");
}

/** Sky-to-natal aspects, tightest first, matching the lines on the shell. */
function transitTable() {
  if (!wheel?.options.shell) return "";
  return aspectTable("Sky to natal. The moving sky body is listed first.", wheel.transitAspectList, "Sky", "Natal");
}

/** Exact aspects coming up on the time spiral, in date order. */
function upcomingTable() {
  const list = wheel?.options.spiral ? wheel.spiralCrossings : null;
  if (!list?.length) return "";
  const find = (k) => [...BODIES, ...ANGLES].find((b) => b.key === k);
  const rows = list.slice(0, 60).map((c) => {
    const t = find(c.body);
    const n = find(c.natal);
    return `<tr>
      <td class="house">${c.date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</td>
      <td class="glyph" style="color:${t.color}">${t.glyph}</td>
      <td class="glyph" style="color:${c.aspect.color}" title="${c.aspect.name}">${c.aspect.glyph}</td>
      <td class="glyph" style="color:${n.color || "#fff"}">${n.glyph}</td>
      <td class="name">${t.name.replace(/ \(.*\)/, "")} → ${n.name.replace(/ \(.*\)/, "")}</td>
    </tr>`;
  }).join("");
  const more = list.length > 60 ? `<p class="hint">Showing the first 60 of ${list.length}.</p>` : "";
  return `<table><thead><tr><th>Exact on</th><th colspan="4">Time spiral: sky to natal</th></tr></thead><tbody>${rows}</tbody></table>${more}`;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// ---------- start ----------

// Runs last: the helpers above must all exist before the first chart is drawn.
async function start() {
  // The glyphs are drawn onto canvases, so the symbol fonts must load first.
  await Promise.allSettled([
    document.fonts.load(`64px ${GLYPH_FONT}`, "☉☽☿♀♂♃♄♅♆♇☊⚸⚷⚳⚴⚵⚶♈♉♊♋♌♍♎♏♐♑♒♓"),
  ]);
  try {
    wheel = new ChartScene($("#canvas-host"), $("#tooltip"));
    wheel.onRebuild = () => renderTables();
    wheel.setTheme(savedTheme);
    setupControls();
  } catch (err) {
    $("#canvas-host").innerHTML = `<p class="error" style="padding:4rem 2rem">Your browser could not start 3D graphics (WebGL): ${esc(err.message)}</p>`;
  }

  try {
    engine = await createEngine({ epheUrl: new URL("./ephe/", document.baseURI).href });
    calculate();
    setInterval(() => {
      if (!skyDate) updateSky();
    }, 60_000); // keep "now" current
  } catch (err) {
    showError(`Could not start the calculation engine: ${err.message}`);
  }
}

start();
