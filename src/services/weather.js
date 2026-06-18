const axios = require('axios');

const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast';
const OW_BASE = 'https://api.openweathermap.org/data/2.5';

const WMO_CODES = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Icy fog', 51: 'Light drizzle', 53: 'Drizzle',
  55: 'Heavy drizzle', 61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
  71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow', 77: 'Snow grains',
  80: 'Slight showers', 81: 'Moderate showers', 82: 'Violent showers',
  85: 'Slight snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail',
};

async function fetchWeatherRange(lat, lon, dateFrom, dateTo) {
  const { data } = await axios.get(OPEN_METEO, {
    params: {
      latitude: lat,
      longitude: lon,
      daily: [
        'temperature_2m_max', 'temperature_2m_min', 'precipitation_sum',
        'weathercode', 'windspeed_10m_max', 'uv_index_max',
        'sunrise', 'sunset',
      ].join(','),
      temperature_unit: 'celsius',
      windspeed_unit: 'kmh',
      start_date: dateFrom,
      end_date: dateTo,
      timezone: 'auto',
    },
    timeout: 10000,
  });

  const { daily } = data;
  return daily.time.map((date, i) => ({
    date,
    tempMax: daily.temperature_2m_max[i],
    tempMin: daily.temperature_2m_min[i],
    tempMaxF: toF(daily.temperature_2m_max[i]),
    tempMinF: toF(daily.temperature_2m_min[i]),
    precipitation: daily.precipitation_sum[i],
    weatherCode: daily.weathercode[i],
    condition: WMO_CODES[daily.weathercode[i]] ?? 'Unknown',
    windspeedKmh: daily.windspeed_10m_max[i],
    uvIndex: daily.uv_index_max[i],
    sunrise: daily.sunrise[i],
    sunset: daily.sunset[i],
    packingSuggestions: getPackingTips(daily.temperature_2m_max[i], daily.weathercode[i]),
  }));
}

async function fetchCurrentWeather(lat, lon) {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) return null;

  const { data } = await axios.get(`${OW_BASE}/weather`, {
    params: { lat, lon, appid: apiKey, units: 'metric' },
    timeout: 8000,
  });

  return {
    temp: data.main.temp,
    feelsLike: data.main.feels_like,
    humidity: data.main.humidity,
    pressure: data.main.pressure,
    visibility: data.visibility,
    windSpeed: data.wind.speed,
    windDeg: data.wind.deg,
    condition: data.weather[0]?.description,
    icon: `https://openweathermap.org/img/wn/${data.weather[0]?.icon}@2x.png`,
    cloudiness: data.clouds.all,
  };
}

async function fetchAirQuality(lat, lon) {
  const { data } = await axios.get('https://air-quality-api.open-meteo.com/v1/air-quality', {
    params: {
      latitude: lat, longitude: lon,
      hourly: 'us_aqi,pm2_5,pm10,european_aqi',
      forecast_days: 1,
      timezone: 'auto',
    },
    timeout: 8000,
  });

  const idx = 12;
  return {
    usAqi: data.hourly.us_aqi[idx],
    pm25: data.hourly.pm2_5[idx],
    pm10: data.hourly.pm10[idx],
    europeanAqi: data.hourly.european_aqi[idx],
    category: aqiCategory(data.hourly.us_aqi[idx]),
  };
}

function toF(c) {
  return c !== null ? Math.round(c * 9 / 5 + 32) : null;
}

function aqiCategory(aqi) {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

function getPackingTips(maxTempC, code) {
  const tips = [];
  if (maxTempC < 5) tips.push('Heavy coat, gloves, thermal layers');
  else if (maxTempC < 15) tips.push('Jacket or light coat');
  else if (maxTempC < 25) tips.push('Light layers, long sleeves');
  else tips.push('Light clothing, shorts/t-shirt');

  if ([61,63,65,80,81,82].includes(code)) tips.push('Umbrella / rain jacket');
  if ([71,73,75,77,85,86].includes(code)) tips.push('Snow boots, warm waterproof layers');
  if (code >= 95) tips.push('Stay indoors if possible — thunderstorms');
  return tips;
}

module.exports = { fetchWeatherRange, fetchCurrentWeather, fetchAirQuality };
