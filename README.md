# Weather App Backend — AI Engineer Intern Technical Assessment

A production-quality Node.js/Express REST API with SQLite persistence, multiple weather data sources, YouTube & map integrations, and 5-format data export.

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Runtime | Node.js + Express | Assessment primary framework |
| Database | SQLite (better-sqlite3) | Zero-config, portable, sync API |
| Weather | Open-Meteo (free, no key) | Historical + 16-day forecast, sub-daily data |
| Geocoding | Nominatim / OpenStreetMap | Free, no key, fuzzy-match location validation |
| Real-time | OpenWeatherMap (optional key) | Live humidity, pressure, wind, icons |
| Air quality | Open-Meteo Air Quality | US AQI, PM2.5, PM10 |
| Videos | YouTube Data API v3 (optional key) | Location travel videos |
| Maps | OpenStreetMap embed (free) / Google Maps (optional key) | Embeddable map URLs |

---

## Quick Start

```bash
# 1. Clone / enter directory
cd weather-app

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env — the app works without any API keys (core features use free/no-key APIs)

# 4. Run
npm start          # production
npm run dev        # development (auto-reload via nodemon)
```

Server starts on **http://localhost:3000** (override with `PORT=` in `.env`).

---

## API Reference

### GET `/`
Returns the full API endpoint map.

### GET `/health`
Returns `{ status: "ok", timestamp }`.

---

### Weather Endpoints

#### `GET /api/weather/current?location=<query>`
Accepts any: city name, zip code, landmark, GPS coordinates, address.

Returns current day weather, real-time conditions (if OpenWeatherMap key set), air quality, YouTube videos, and map embed URL.

```bash
curl "http://localhost:3000/api/weather/current?location=Eiffel+Tower"
curl "http://localhost:3000/api/weather/current?location=10001"           # NYC zip
curl "http://localhost:3000/api/weather/current?location=40.7128,-74.006" # GPS
```

#### `POST /api/weather/search`
Geocode + date-range weather fetch + **stores to database** (CREATE).

```bash
curl -X POST http://localhost:3000/api/weather/search \
  -H "Content-Type: application/json" \
  -d '{ "location": "Istanbul", "date_from": "2026-06-01", "date_to": "2026-06-07", "notes": "Summer trip" }'
```

---

### CRUD Records Endpoints

#### `GET /api/records`         — READ all
```bash
curl "http://localhost:3000/api/records"
curl "http://localhost:3000/api/records?location=Paris&country=FR"
curl "http://localhost:3000/api/records?date_from=2026-06-01&date_to=2026-06-30"
```

#### `GET /api/records/:id`     — READ one
```bash
curl http://localhost:3000/api/records/1
```

#### `PATCH /api/records/:id`   — UPDATE
Updatable: `location`, `date_from`, `date_to`, `notes`. Re-fetches weather when location or dates change.
```bash
curl -X PATCH http://localhost:3000/api/records/1 \
  -H "Content-Type: application/json" \
  -d '{ "notes": "Updated note", "date_to": "2026-06-10" }'
```

#### `DELETE /api/records/:id`  — DELETE one
```bash
curl -X DELETE http://localhost:3000/api/records/1
```

#### `DELETE /api/records`      — Bulk DELETE
```bash
curl -X DELETE http://localhost:3000/api/records \
  -H "Content-Type: application/json" \
  -d '{ "ids": [1, 2, 3] }'
```

---

### Data Export

All export endpoints support optional query filters: `?ids=1,2&location=Paris&country=FR`

| Format   | Endpoint                    |
|----------|-----------------------------|
| JSON     | `GET /api/export/json`      |
| CSV      | `GET /api/export/csv`       |
| XML      | `GET /api/export/xml`       |
| Markdown | `GET /api/export/markdown`  |
| PDF      | `GET /api/export/pdf`       |

```bash
curl "http://localhost:3000/api/export/json"     -o records.json
curl "http://localhost:3000/api/export/csv"      -o records.csv
curl "http://localhost:3000/api/export/xml"      -o records.xml
curl "http://localhost:3000/api/export/markdown" -o records.md
curl "http://localhost:3000/api/export/pdf"      -o records.pdf
```

---

## Validation Rules

- **Location**: validated via Nominatim fuzzy-match geocoding — typos and partial names are handled
- **Dates**: must be `YYYY-MM-DD`, `date_from <= date_to`, no earlier than 1940-01-01, no more than 16 days in the future, max 366-day range
- **Coordinates**: lat -90 to 90, lon -180 to 180

---

## Creative Extras (going beyond the spec)

- **Dual temperature units** — every reading returns both deg C and deg F
- **Air quality index** — US AQI + EU AQI + PM2.5 + PM10 (Open-Meteo, free, no key)
- **Packing suggestions** — auto-generated clothing tips per day based on temperature + weather code
- **Sunrise / sunset** — included in every daily record
- **Bulk CRUD** — bulk delete by ID list
- **Filterable exports** — export specific records by location, country, or ID list
- **Graceful degradation** — YouTube, OpenWeatherMap, and Google Maps keys are optional; the app returns `available: false` messages instead of crashing

---

## Project Structure

```
weather-app/
├── src/
│   ├── server.js           # Express entry point, route mounting
│   ├── db/
│   │   └── database.js     # SQLite init, schema, connection singleton
│   ├── routes/
│   │   ├── weather.js      # GET /current, POST /search
│   │   ├── records.js      # Full CRUD on stored records
│   │   └── export.js       # JSON / CSV / XML / Markdown / PDF export
│   ├── services/
│   │   ├── geocoder.js     # Nominatim location validation
│   │   ├── weather.js      # Open-Meteo + OpenWeatherMap + air quality
│   │   └── youtube.js      # YouTube Data API v3
│   └── utils/
│       ├── validators.js   # Date and coordinate validation
│       └── exporters.js    # Format serializers (json2csv, xml2js, pdfkit)
├── .env.example
├── package.json
└── README.md
```
