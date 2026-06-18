const axios = require('axios');

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search';

async function geocode(query) {
  const { data } = await axios.get(NOMINATIM_BASE, {
    params: { q: query, format: 'json', limit: 1, addressdetails: 1 },
    headers: { 'User-Agent': 'WeatherApp-Assessment/1.0' },
    timeout: 8000,
  });

  if (!data || data.length === 0) return null;

  const place = data[0];
  return {
    displayName: place.display_name,
    latitude: parseFloat(place.lat),
    longitude: parseFloat(place.lon),
    countryCode: place.address?.country_code?.toUpperCase() ?? null,
  };
}

module.exports = { geocode };
