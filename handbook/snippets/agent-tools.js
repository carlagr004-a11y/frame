// From the AI Showcase project. Tools an agent can call, using free web services that need no key
// and allow requests from web pages (CORS). Never put an API key into a public website: anyone can
// read it in the page's code.
//
// Each tool: name and description (what the model reads), parameters (JSON Schema), run (your code).
// Keep results short; small models have small context windows.

/** @param {string} url */
async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${new URL(url).host} answered HTTP ${response.status}`);
  return response.json();
}

const cut = (/** @type {string} */ text, max = 600) => (text.length > max ? `${text.slice(0, max)}...` : text);

export const datetimeTool = {
  name: 'datetime',
  description: 'Get the current date, time, weekday and time zone of the user.',
  parameters: { type: 'object', properties: {} },
  async run() {
    const now = new Date();
    return {
      date: now.toISOString().slice(0, 10),
      time: now.toTimeString().slice(0, 5),
      weekday: now.toLocaleDateString('en-GB', { weekday: 'long' }),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
  },
};

/** Place name to coordinates, with Open-Meteo's free geocoding service. */
export const geocodeTool = {
  name: 'find_place',
  description: 'Find a city, town or place by name and return its coordinates and country.',
  parameters: { type: 'object', properties: { name: { type: 'string', description: 'Place name, e.g. "Dessau"' } }, required: ['name'] },
  async run({ name }) {
    const json = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`);
    const hit = json.results?.[0];
    if (!hit) return { found: false, name };
    return { name: hit.name, country: hit.country, latitude: hit.latitude, longitude: hit.longitude, population: hit.population };
  },
};

const WEATHER = /** @type {Record<number, string>} */ ({
  0: 'clear sky', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'rime fog',
  51: 'light drizzle', 53: 'drizzle', 55: 'dense drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain',
  71: 'light snow', 73: 'snow', 75: 'heavy snow', 80: 'rain showers', 81: 'rain showers', 82: 'violent rain showers',
  95: 'thunderstorm', 96: 'thunderstorm with hail', 99: 'thunderstorm with heavy hail',
});

export const weatherTool = {
  name: 'weather',
  description: 'Get the current weather for a place name.',
  parameters: { type: 'object', properties: { place: { type: 'string', description: 'City or place name' } }, required: ['place'] },
  async run({ place }) {
    const hit = await geocodeTool.run({ name: place });
    if (hit.found === false) return hit;
    const f = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`);
    const c = f.current ?? {};
    return { place: `${hit.name}, ${hit.country}`, temperature_celsius: c.temperature_2m, conditions: WEATHER[c.weather_code] ?? `code ${c.weather_code}`, wind_kmh: c.wind_speed_10m };
  },
};

export const wikipediaTool = {
  name: 'wikipedia',
  description: 'Search English Wikipedia and return the summary of the best matching article.',
  parameters: { type: 'object', properties: { query: { type: 'string', description: 'What to look up' } }, required: ['query'] },
  async run({ query }) {
    const search = await getJson(`https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(query)}&limit=1`);
    const page = search.pages?.[0];
    if (!page) return { found: false, query };
    const summary = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page.key)}`);
    return { title: summary.title, summary: cut(summary.extract ?? ''), url: summary.content_urls?.desktop?.page };
  },
};

export const artworksTool = {
  name: 'artworks',
  description: 'Search the collection of the Art Institute of Chicago. Returns up to three artworks with title, artist, date and an image link.',
  parameters: { type: 'object', properties: { query: { type: 'string', description: 'Artist, title, style or subject' } }, required: ['query'] },
  async run({ query }) {
    const fields = 'id,title,artist_title,date_display,image_id,is_public_domain';
    const json = await getJson(`https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(query)}&limit=3&fields=${fields}`);
    return (json.data ?? []).map((/** @type {any} */ a) => ({
      title: a.title, artist: a.artist_title, date: a.date_display, public_domain: a.is_public_domain,
      image: a.image_id ? `https://www.artic.edu/iiif/2/${a.image_id}/full/400,/0/default.jpg` : null,
    }));
  },
};

/**
 * Places of one kind near a point, from OpenStreetMap through the Overpass API. "kind" is an OSM tag
 * such as amenity=cafe, amenity=library, tourism=museum, leisure=park. Overpass is a shared free
 * service: keep the radius small and do not query it in a loop.
 */
export const nearbyTool = {
  name: 'nearby',
  description: 'List places of one kind near coordinates, from OpenStreetMap. kind is an OSM tag like "amenity=cafe", "tourism=museum" or "leisure=park".',
  parameters: {
    type: 'object',
    properties: {
      latitude: { type: 'number' },
      longitude: { type: 'number' },
      kind: { type: 'string', description: 'OSM tag, key=value' },
      radius_m: { type: 'number', description: 'Search radius in metres, at most 2000' },
    },
    required: ['latitude', 'longitude', 'kind'],
  },
  async run({ latitude, longitude, kind, radius_m = 800 }) {
    const [key, value] = String(kind).split('=');
    const radius = Math.min(2000, Number(radius_m) || 800);
    const query = `[out:json][timeout:15];nwr(around:${radius},${latitude},${longitude})["${key}"${value ? `="${value}"` : ''}];out center 10;`;
    const json = await getJson(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
    return (json.elements ?? []).map((/** @type {any} */ e) => ({
      name: e.tags?.name ?? '(no name)',
      latitude: e.lat ?? e.center?.lat,
      longitude: e.lon ?? e.center?.lon,
    }));
  },
};
