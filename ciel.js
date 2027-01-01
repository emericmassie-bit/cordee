// Soleil réel (calculé, donc juste hors ligne) et météo réelle (Open-Meteo).
// Sans ville choisie : soleil du centre de la France, sans météo.
export const DEFAULT_PLACE = { lat: 46.5, lon: 2.5 };

const rad = Math.PI / 180, sin = d => Math.sin(d * rad), cos = d => Math.cos(d * rad);
// Hauteur du soleil en degrés (négative la nuit) et sens : rising = il monte.
export function sun(date, { lat, lon }) {
  const d = date / 864e5 - 10957.5, g = 357.529 + .98560028 * d;
  const L = 280.459 + .98564736 * d + 1.915 * sin(g) + .02 * sin(2 * g), tilt = 23.439;
  const ra = Math.atan2(cos(tilt) * sin(L), cos(L)) / rad, dec = Math.asin(sin(tilt) * sin(L)) / rad;
  const h = 280.46062 + 360.98564737 * d + lon - ra;
  return { el: Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h)) / rad, rising: sin(h) < 0 };
}

// Codes météo WMO : [premier, dernier, nom, nuages 0-3, effet, force 1-3]
const CODES = [
  [0, 0, 'Ciel clair', 0], [1, 1, 'Plutôt clair', 1], [2, 2, 'Nuages épars', 2], [3, 3, 'Couvert', 3],
  [45, 48, 'Brouillard', 2, 'fog', 2], [51, 57, 'Bruine', 3, 'rain', 1], [61, 61, 'Pluie faible', 3, 'rain', 1],
  [63, 63, 'Pluie', 3, 'rain', 2], [65, 65, 'Forte pluie', 3, 'rain', 3], [66, 67, 'Pluie verglaçante', 3, 'rain', 2],
  [71, 71, 'Neige faible', 3, 'snow', 1], [73, 73, 'Neige', 3, 'snow', 2], [75, 75, 'Forte neige', 3, 'snow', 3], [77, 77, 'Neige en grains', 3, 'snow', 1],
  [80, 80, 'Averses', 2, 'rain', 1], [81, 81, 'Averses', 3, 'rain', 2], [82, 82, 'Fortes averses', 3, 'rain', 3],
  [85, 85, 'Averses de neige', 3, 'snow', 2], [86, 86, 'Averses de neige', 3, 'snow', 3], [95, 99, 'Orage', 3, 'storm', 3],
];
export function weather(code) {
  const c = CODES.find(([a, b]) => code >= a && code <= b);
  return c ? { name: c[2], clouds: c[3], fx: c[4] || '', force: c[5] || 0 } : null;
}

// 0,1° (une dizaine de km) suffit pour la météo : rien de plus précis n'est gardé ni envoyé.
export const coarse = n => Math.round(n * 10) / 10;
export const cleanPlace = p => (p && typeof p === 'object' && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Number.isFinite(p.lon) && Math.abs(p.lon) <= 180 && typeof p.name === 'string'
  ? { name: p.name.slice(0, 80), lat: coarse(p.lat), lon: coarse(p.lon) } : null);

async function get(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), credentials: 'omit' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
export async function fetchWeather({ lat, lon }) {
  const c = (await get(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m`)).current;
  if (!Number.isFinite(c?.temperature_2m) || !weather(c.weather_code)) throw new Error('réponse inattendue');
  return { lat, lon, at: Date.now(), code: c.weather_code, temp: Math.round(c.temperature_2m) || 0, wind: Number.isFinite(c.wind_speed_10m) ? c.wind_speed_10m : 0 };
}
export async function searchTown(name) {
  const r = (await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=6&language=fr&format=json`)).results;
  return (Array.isArray(r) ? r : []).map(t => ({ ...cleanPlace({ name: t.name, lat: t.latitude, lon: t.longitude }), detail: [t.admin2 || t.admin1, t.country].filter(x => typeof x === 'string').join(', ') })).filter(t => t.name);
}
