require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const weatherRouter = require('./routes/weather');
const recordsRouter = require('./routes/records');
const exportRouter  = require('./routes/export');

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

app.use('/api/weather', weatherRouter);
app.use('/api/records', recordsRouter);
app.use('/api/export',  exportRouter);

app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.get('/', (req, res) => res.json({
  name: 'Weather App API',
  version: '1.0.0',
  endpoints: {
    weather: {
      'GET /api/weather/current?location=<query>': 'Current weather + air quality + map + YouTube',
      'POST /api/weather/search': '{ location, date_from, date_to, notes? } — fetch + store in DB',
    },
    records: {
      'GET /api/records': 'List all records (filters: location, date_from, date_to, country)',
      'GET /api/records/:id': 'Get one record',
      'PATCH /api/records/:id': 'Update location / dates / notes (re-fetches weather if changed)',
      'DELETE /api/records/:id': 'Delete one record',
      'DELETE /api/records': '{ ids: [1,2,3] } — bulk delete',
    },
    export: {
      'GET /api/export/json':     'Export records as JSON  (?ids=1,2&location=Paris&country=FR)',
      'GET /api/export/csv':      'Export records as CSV',
      'GET /api/export/xml':      'Export records as XML',
      'GET /api/export/markdown': 'Export records as Markdown',
      'GET /api/export/pdf':      'Export records as PDF',
    },
  },
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message ?? 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Weather API running on http://localhost:${PORT}`));
