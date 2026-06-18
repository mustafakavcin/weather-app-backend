const express = require('express');
const { geocode } = require('../services/geocoder');
const { fetchWeatherRange, fetchCurrentWeather, fetchAirQuality } = require('../services/weather');
const { searchVideos } = require('../services/youtube');
const { validateDateRange } = require('../utils/validators');
const { getDb } = require('../db/database');

const router = express.Router();

// GET /api/weather/current?location=Paris
router.get('/current', async (req, res) => {
  const { location } = req.query;
  if (!location) return res.status(400).json({ error: 'location query param is required.' });

  const geo = await geocode(location).catch(() => null);
  if (!geo) return res.status(404).json({ error: `Location "${location}" could not be resolved.` });

  const today = new Date().toISOString().slice(0, 10);
  const [weatherData, currentData, airData, youtubeData] = await Promise.allSettled([
    fetchWeatherRange(geo.latitude, geo.longitude, today, today),
    fetchCurrentWeather(geo.latitude, geo.longitude),
    fetchAirQuality(geo.latitude, geo.longitude),
    searchVideos(geo.displayName),
  ]);

  res.json({
    location: geo,
    today: weatherData.status === 'fulfilled' ? weatherData.value[0] : null,
    realtime: currentData.status === 'fulfilled' ? currentData.value : null,
    airQuality: airData.status === 'fulfilled' ? airData.value : null,
    youtube: youtubeData.status === 'fulfilled' ? youtubeData.value : null,
    mapEmbed: buildMapUrl(geo.latitude, geo.longitude),
    mapLink: `https://www.openstreetmap.org/?mlat=${geo.latitude}&mlon=${geo.longitude}&zoom=12`,
  });
});

// POST /api/weather/search — geocode + date-range weather + store in DB
router.post('/search', async (req, res) => {
  const { location, date_from, date_to, notes } = req.body;

  if (!location) return res.status(400).json({ error: 'location is required.' });
  if (!date_from || !date_to) return res.status(400).json({ error: 'date_from and date_to are required.' });

  const dateErr = validateDateRange(date_from, date_to);
  if (dateErr) return res.status(400).json({ error: dateErr });

  const geo = await geocode(location).catch(() => null);
  if (!geo) return res.status(404).json({ error: `Location "${location}" could not be resolved.` });

  const [dailyData, airData, ytData] = await Promise.allSettled([
    fetchWeatherRange(geo.latitude, geo.longitude, date_from, date_to),
    fetchAirQuality(geo.latitude, geo.longitude),
    searchVideos(geo.displayName),
  ]);

  const weatherPayload = {
    daily: dailyData.status === 'fulfilled' ? dailyData.value : [],
    airQuality: airData.status === 'fulfilled' ? airData.value : null,
  };

  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO weather_records
      (location_query, location_name, latitude, longitude, country_code, date_from, date_to, weather_data, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    location, geo.displayName, geo.latitude, geo.longitude,
    geo.countryCode, date_from, date_to, JSON.stringify(weatherPayload), notes ?? null,
  );

  res.status(201).json({
    id: result.lastInsertRowid,
    location: geo,
    dateRange: { from: date_from, to: date_to },
    weather: weatherPayload,
    youtube: ytData.status === 'fulfilled' ? ytData.value : null,
    mapEmbed: buildMapUrl(geo.latitude, geo.longitude),
    mapLink: `https://www.openstreetmap.org/?mlat=${geo.latitude}&mlon=${geo.longitude}&zoom=12`,
  });
});

function buildMapUrl(lat, lon) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (key) {
    return `https://www.google.com/maps/embed/v1/place?key=${key}&q=${lat},${lon}&zoom=12`;
  }
  return `https://www.openstreetmap.org/export/embed.html?bbox=${lon-0.1},${lat-0.1},${lon+0.1},${lat+0.1}&layer=mapnik&marker=${lat},${lon}`;
}

module.exports = router;
