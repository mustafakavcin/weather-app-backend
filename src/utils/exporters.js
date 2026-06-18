const { Parser } = require('json2csv');
const { Builder } = require('xml2js');
const PDFDocument = require('pdfkit');

function toJSON(records) {
  return JSON.stringify(records.map(normalise), null, 2);
}

function toCSV(records) {
  const rows = records.map(normalise);
  if (rows.length === 0) return '';
  const parser = new Parser({ fields: Object.keys(rows[0]) });
  return parser.parse(rows);
}

function toXML(records) {
  const builder = new Builder({ rootName: 'weatherRecords', xmldec: { version: '1.0', encoding: 'UTF-8' } });
  return builder.buildObject({ record: records.map(normalise) });
}

function toMarkdown(records) {
  const rows = records.map(normalise);
  if (rows.length === 0) return '# Weather Records\n\n_No records found._';

  const cols = Object.keys(rows[0]);
  const header = `| ${cols.join(' | ')} |`;
  const sep = `| ${cols.map(() => '---').join(' | ')} |`;
  const body = rows.map(r => `| ${cols.map(c => r[c] ?? '').join(' | ')} |`).join('\n');
  return `# Weather Records\n\n${header}\n${sep}\n${body}\n`;
}

function toPDFStream(records, res) {
  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);

  doc.fontSize(18).text('Weather Records', { align: 'center' });
  doc.moveDown();

  for (const rec of records) {
    const n = normalise(rec);
    doc.fontSize(13).fillColor('#2563eb').text(`${n.location_name} (${n.date_from} → ${n.date_to})`);
    doc.fontSize(10).fillColor('black');
    const weather = JSON.parse(rec.weather_data || '{}');
    if (Array.isArray(weather.daily)) {
      for (const d of weather.daily.slice(0, 7)) {
        doc.text(`  ${d.date}: ${d.condition} | ${d.tempMin}°C – ${d.tempMax}°C | Rain: ${d.precipitation}mm | UV: ${d.uvIndex}`);
      }
    }
    if (n.notes) doc.fontSize(9).fillColor('#555').text(`Notes: ${n.notes}`);
    doc.moveDown(0.5).fillColor('black');
  }

  doc.end();
}

function normalise(rec) {
  return {
    id: rec.id,
    location_query: rec.location_query,
    location_name: rec.location_name,
    latitude: rec.latitude,
    longitude: rec.longitude,
    country_code: rec.country_code,
    date_from: rec.date_from,
    date_to: rec.date_to,
    notes: rec.notes ?? '',
    created_at: rec.created_at,
    updated_at: rec.updated_at,
  };
}

module.exports = { toJSON, toCSV, toXML, toMarkdown, toPDFStream };
