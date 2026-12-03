# Maps, places and live data

Checked on 2026-11-26. Working code: `examples/map-agent.html`, `examples/live-data.html`,
`snippets/agent-tools.js`.

## Maps on a static site

| Library | Version | Notes |
|---|---|---|
| Leaflet | 1.9.4 | simple, works with raster tiles, many plugins; `examples/map-agent.html` uses it |
| MapLibre GL JS | 6.19.0 | vector maps you can style yourself (colours, fonts, 3D buildings); needs more setup |

Map tiles (the pictures or vector data of the map itself) come from a tile service:

- OpenStreetMap's own tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) are free for light use
  with the credit "© OpenStreetMap contributors" on the map. They are not meant for heavy traffic; a
  class project with a few hundred visitors is fine.
- OpenFreeMap (https://openfreemap.org) offers free vector tiles and styles for MapLibre, without a
  key or a usage limit.
- Commercial services (MapTiler, Stadia, Mapbox) need a key. A key in a public website is public, so
  use one only when the service lets you restrict it to your site's address.

A custom map style is part of the student's design (`design.md`); MapLibre styles are JSON files the
agent can edit.

## Places and geography

| Service | Gives | Rules |
|---|---|---|
| Nominatim (OpenStreetMap) | coordinates for a name or address, and the reverse | at most one request per second, no automatic bulk queries; credit OpenStreetMap |
| Open-Meteo geocoding | coordinates for city and town names | free, no key |
| Overpass API (OpenStreetMap) | every mapped object of a kind in an area: cafes, trees, benches, museums, bus stops | shared and often busy; it answered with a 502 server error in our test, so handle errors and keep queries small |

For a project about one area, download the data once (with Overpass Turbo, https://overpass-turbo.eu,
export as GeoJSON) and commit the GeoJSON file to `site/data/`. The site then works without the
service and loads instantly. Record the source, date and license (OpenStreetMap data is ODbL: credit
it, and share changes to the data under the same license) in `wiki/datasets.md`.

GeoJSON is the common format for points, lines and areas; Leaflet (`L.geoJSON(data)`) and MapLibre
read it directly.

## Live data from open APIs

Services that answer requests from web pages, without a key:

- Open-Meteo: weather, forecasts, historical weather, air quality
- World Bank and Eurostat: statistics by country and year
- Wikipedia, Wikidata: facts, places, people, with coordinates for many entries
- Museums: the Art Institute of Chicago, the Met, the Rijksmuseum (some need a free key; check
  whether it may be public)

`examples/live-data.html` puts live numbers into a language model's prompt and compares the answer
with one without the numbers: the model only knows the facts you give it.

If a service does not allow requests from web pages, the browser blocks the answer (a "CORS" error in
the console). Then download the data yourself, save it as JSON in `site/data/`, and update it by hand
or with a scheduled GitHub Action.
