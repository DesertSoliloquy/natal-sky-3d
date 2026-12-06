// Every point the app can show, with its glyph, colour and how to calculate it.
// Glyphs carry U+FE0E so browsers draw them as text, not emoji.

const T = "︎";

export const SIGNS = [
  { name: "Aries", glyph: "♈" + T, element: "fire" },
  { name: "Taurus", glyph: "♉" + T, element: "earth" },
  { name: "Gemini", glyph: "♊" + T, element: "air" },
  { name: "Cancer", glyph: "♋" + T, element: "water" },
  { name: "Leo", glyph: "♌" + T, element: "fire" },
  { name: "Virgo", glyph: "♍" + T, element: "earth" },
  { name: "Libra", glyph: "♎" + T, element: "air" },
  { name: "Scorpio", glyph: "♏" + T, element: "water" },
  { name: "Sagittarius", glyph: "♐" + T, element: "fire" },
  { name: "Capricorn", glyph: "♑" + T, element: "earth" },
  { name: "Aquarius", glyph: "♒" + T, element: "air" },
  { name: "Pisces", glyph: "♓" + T, element: "water" },
];

export const ELEMENT_COLORS = {
  fire: "#e8553e",
  earth: "#5fa83a",
  air: "#d9a520",
  water: "#3a7bd5",
};

// Swiss Ephemeris body numbers (SE_*).
export const BODIES = [
  { key: "sun", name: "Sun", glyph: "☉" + T, se: 0, color: "#f2a900", group: "planet" },
  { key: "moon", name: "Moon", glyph: "☽" + T, se: 1, color: "#8fa8c8", group: "planet" },
  { key: "mercury", name: "Mercury", glyph: "☿" + T, se: 2, color: "#3fae8c", group: "planet" },
  { key: "venus", name: "Venus", glyph: "♀" + T, se: 3, color: "#4caf50", group: "planet" },
  { key: "mars", name: "Mars", glyph: "♂" + T, se: 4, color: "#e53935", group: "planet" },
  { key: "jupiter", name: "Jupiter", glyph: "♃" + T, se: 5, color: "#d32f2f", group: "planet" },
  { key: "saturn", name: "Saturn", glyph: "♄" + T, se: 6, color: "#b08d6e", group: "planet" },
  { key: "uranus", name: "Uranus", glyph: "♅" + T, se: 7, color: "#00897b", group: "planet" },
  { key: "neptune", name: "Neptune", glyph: "♆" + T, se: 8, color: "#4f8ef0", group: "planet" },
  { key: "pluto", name: "Pluto", glyph: "♇" + T, se: 9, color: "#b06ad8", group: "planet" },
  { key: "node", name: "North Node (mean)", glyph: "☊" + T, se: 10, color: "#9fb3c8", group: "point" },
  { key: "truenode", name: "North Node (true)", glyph: "☊" + T, se: 11, color: "#607d8b", group: "point", optional: true },
  { key: "lilith", name: "Lilith (mean)", glyph: "⚸" + T, se: 12, color: "#a678e0", group: "point" },
  { key: "chiron", name: "Chiron", glyph: "⚷" + T, se: 15, color: "#c49a6c", group: "asteroid" },
  { key: "ceres", name: "Ceres", glyph: "⚳" + T, se: 17, color: "#d4a58f", group: "asteroid" },
  { key: "pallas", name: "Pallas", glyph: "⚴" + T, se: 18, color: "#7e57c2", group: "asteroid" },
  { key: "juno", name: "Juno", glyph: "⚵" + T, se: 19, color: "#ec407a", group: "asteroid" },
  { key: "vesta", name: "Vesta", glyph: "⚶" + T, se: 20, color: "#ff7043", group: "asteroid" },
];

// Fixed stars and deep-sky points, by their name in the Swiss Ephemeris star file.
// The first 30 follow the major stars on Astro-Seek's charts.
export const STARS = [
  { key: "polaris", name: "Polaris", se: "Polaris" },
  { key: "betelgeuse", name: "Betelgeuse", se: "Betelgeuse" },
  { key: "capella", name: "Capella", se: "Capella" },
  { key: "rigel", name: "Rigel", se: "Rigel" },
  { key: "aldebaran", name: "Aldebaran", se: "Aldebaran" },
  { key: "alcyone", name: "Alcyone", se: "Alcyone" },
  { key: "algol", name: "Algol", se: "Algol" },
  { key: "almach", name: "Almach", se: "Almach" },
  { key: "mirach", name: "Mirach", se: "Mirach" },
  { key: "alpheratz", name: "Alpheratz", se: "Alpheratz" },
  { key: "markab", name: "Markab", se: "Markab" },
  { key: "fomalhaut", name: "Fomalhaut", se: "Fomalhaut" },
  { key: "deneb", name: "Deneb Adige", se: "Deneb Adige" },
  { key: "vega", name: "Vega", se: "Vega" },
  { key: "altair", name: "Altair", se: "Altair" },
  { key: "antares", name: "Antares", se: "Antares" },
  { key: "toliman", name: "Toliman", se: "Rigil Kentaurus" },
  { key: "unukalhai", name: "Unukalhai", se: "Unukalhai" },
  { key: "zubenelgenubi", name: "Zuben Elgenubi", se: "Zuben Elgenubi" },
  { key: "zubeneschamali", name: "Zuben Eschamali", se: "Zuben Eschamali" },
  { key: "spica", name: "Spica", se: "Spica" },
  { key: "arcturus", name: "Arcturus", se: "Arcturus" },
  { key: "algorab", name: "Algorab", se: "Algorab" },
  { key: "alkaid", name: "Alkaid", se: "Alkaid" },
  { key: "denebola", name: "Denebola", se: "Denebola" },
  { key: "regulus", name: "Regulus", se: "Regulus" },
  { key: "asellus", name: "Asellus Australis", se: "Asellus Australis" },
  { key: "pollux", name: "Pollux", se: "Pollux" },
  { key: "castor", name: "Castor", se: "Castor" },
  { key: "procyon", name: "Procyon", se: "Procyon" },
  { key: "sirius", name: "Sirius", se: "Sirius" },
  { key: "canopus", name: "Canopus", se: "Canopus" },
];

export const DEEP_SKY = [
  { key: "galcenter", name: "Galactic Center", se: "Galactic Center", glyph: "GC" },
  { key: "greatattractor", name: "Great Attractor", se: "Great Attractor", glyph: "GA" },
  // Landscheidt's Super Galactic Center, near 2° Libra, is the Virgo Cluster.
  { key: "supergalcenter", name: "Super Galactic Center", se: "Virgo Cluster", glyph: "SGC" },
];

export const HOUSE_SYSTEMS = [
  { code: "P", name: "Placidus" },
  { code: "W", name: "Whole Sign (30° houses)" },
  { code: "O", name: "Porphyry" },
  { code: "K", name: "Koch" },
  { code: "R", name: "Regiomontanus" },
];

export const ANGLES = [
  { key: "asc", name: "Ascendant", glyph: "AC", index: 0 },
  { key: "mc", name: "Midheaven", glyph: "MC", index: 1 },
  { key: "vertex", name: "Vertex", glyph: "Vx", index: 3 },
];
