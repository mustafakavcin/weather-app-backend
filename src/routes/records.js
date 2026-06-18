const express = require('express');
const { getDb } = require('../db/database');
const { geocode } = require('../services/geocoder');
const { fetchWeatherRange, fetchAirQuality } = require('../services/weather');
const { validateDateRange } = require('../utils/validators');

const router = express.Router();

// READ — GET /api/records  (all records, with optional filters)
router.get('/', (req, res) => {
  const db = getDb();
  const { location, date_from, date_to, country } = req.query;

  let sql = 'SELECT * FROM weather_records WHERE 1=1';
  const params = [];

  if (location) { sql += ' AND location_name LIKE ?'; params.push(`%${location}%`); }
  if (date_from) { sql += ' AND date_to >= ?'; params.push(date_from); }
  if (date_to)   { sql += ' AND date_from <= ?'; params.push(date_to); }
  if (country)   { sql += ' AND country_code = ?'; params.push(country.toUpperCase()); }

  sql += ' ORDER BY created_at DESC';
  const rows = db.prepare(sql).all(...params);
  res.json({ total: rows.length, records: rows.map(parseWeatherData) });
});

// READ — GET /api/records/:id
router.get('/:id', (req, res) => {
  const row = getDb().prepare('SELECT * FROM weather_records WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Record not found.' });
  res.json(parseWeatherData(row));
});

// UPDATE — PATCH /api/records/:id
router.patch('/:id', async (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM weather_records WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Record not found.' });

  const { location, date_from, date_to, notes } = req.body;
  const fields = {};

  if (location !== undefined) {
    const geo = await geocode(location).catch(() => null);
    if (!geo) return res.status(400).json({ error: `Location "${location}" could not be resolved.` });
    fields.location_query = location;
    fields.location_name = geo.displayName;
    fields.latitude = geo.latitude;
    fields.longitude = geo.longitude;
    fields.country_code = geo.countryCode;
  }

  const newFrom = date_from ?? existing.date_from;
  const newTo   = date_to   ?? existing.date_to;
  if (date_from !== undefined || date_to !== undefined) {
    const err = validateDateRange(newFrom, newTo);
    if (err) return res.status(400).json({ error: err });
    fields.date_from = newFrom;
    fields.date_to   = newTo;
  }

  if (notes !== undefined) fields.notes = notes;

  if (Object.keys(fields).length === 0) {
    return res.status(400).json({ error: 'No updatable fields provided. Send location, date_from, date_to, or notes.' });
  }

  const shouldRefetch = fields.latitude || fields.date_from || fields.date_to;
  if (shouldRefetch) {
    const lat = fields.latitude ?? existing.latitude;
    const lon = fields.longitude ?? existing.longitude;
    const from = fields.date_from ?? existing.date_from;
    const to   = fields.date_to   ?? existing.date_to;

    const [dailyData, airData] = await Promise.allSettled([
      fetchWeatherRange(lat, lon, from, to),
      fetchAirQuality(lat, lon),
    ]);
    fields.weather_data = JSON.stringify({
      daily: dailyData.status === 'fulfilled' ? dailyData.value : [],
      airQuality: airData.status === 'fulfilled' ? airData.value : null,
    });
  }

  fields.updated_at = new Date().toISOString();

  const setClauses = Object.keys(fields).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE weather_records SET ${setClauses} WHERE id = ?`)
    .run(...Object.values(fields), req.params.id);

  const updated = db.prepare('SELECT * FROM weather_records WHERE id = ?').get(req.params.id);
  res.json(parseWeatherData(updated));
});

// DELETE — DELETE /api/records/:id
router.delete('/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM weather_records WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Record not found.' });
  db.prepare('DELETE FROM weather_records WHERE id = ?').run(req.params.id);
  res.json({ message: `Record ${req.params.id} deleted successfully.` });
});

// DELETE — DELETE /api/records  (bulk delete)
router.delete('/', (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'Provide an array of ids to delete.' });
  }
  const placeholders = ids.map(() => '?').join(',');
  const result = getDb().prepare(`DELETE FROM weather_records WHERE id IN (${placeholders})`).run(...ids);
  res.json({ deleted: result.changes });
});

function parseWeatherData(row) {
  try { return { ...row, weather_data: JSON.parse(row.weather_data) }; }
  catch { return row; }
}

module.exports = router;
