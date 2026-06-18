const express = require('express');
const { getDb } = require('../db/database');
const { toJSON, toCSV, toXML, toMarkdown, toPDFStream } = require('../utils/exporters');

const router = express.Router();

function getRecords(query) {
  const db = getDb();
  const { ids, location, country } = query;
  let sql = 'SELECT * FROM weather_records WHERE 1=1';
  const params = [];
  if (ids) {
    const idList = ids.split(',').map(Number).filter(Boolean);
    if (idList.length) { sql += ` AND id IN (${idList.map(() => '?').join(',')})`; params.push(...idList); }
  }
  if (location) { sql += ' AND location_name LIKE ?'; params.push(`%${location}%`); }
  if (country)  { sql += ' AND country_code = ?'; params.push(country.toUpperCase()); }
  return db.prepare(sql).all(...params);
}

// GET /api/export/json
router.get('/json', (req, res) => {
  const records = getRecords(req.query);
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_records.json"');
  res.send(toJSON(records));
});

// GET /api/export/csv
router.get('/csv', (req, res) => {
  const records = getRecords(req.query);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_records.csv"');
  res.send(toCSV(records));
});

// GET /api/export/xml
router.get('/xml', (req, res) => {
  const records = getRecords(req.query);
  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_records.xml"');
  res.send(toXML(records));
});

// GET /api/export/markdown
router.get('/markdown', (req, res) => {
  const records = getRecords(req.query);
  res.setHeader('Content-Type', 'text/markdown');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_records.md"');
  res.send(toMarkdown(records));
});

// GET /api/export/pdf
router.get('/pdf', (req, res) => {
  const records = getRecords(req.query);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="weather_records.pdf"');
  toPDFStream(records, res);
});

module.exports = router;
