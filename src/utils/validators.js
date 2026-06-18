const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const OPEN_METEO_EARLIEST = '1940-01-01';
const OPEN_METEO_FORECAST_DAYS = 16;

function validateDateRange(dateFrom, dateTo) {
  if (!DATE_REGEX.test(dateFrom) || !DATE_REGEX.test(dateTo)) {
    return 'Dates must be in YYYY-MM-DD format.';
  }

  const from = new Date(dateFrom);
  const to = new Date(dateTo);
  const earliest = new Date(OPEN_METEO_EARLIEST);
  const maxFuture = new Date();
  maxFuture.setDate(maxFuture.getDate() + OPEN_METEO_FORECAST_DAYS);

  if (isNaN(from) || isNaN(to)) return 'Invalid date value.';
  if (from > to) return 'date_from must be before or equal to date_to.';
  if (from < earliest) return `date_from cannot be before ${OPEN_METEO_EARLIEST}.`;
  if (to > maxFuture) return `date_to cannot exceed ${OPEN_METEO_FORECAST_DAYS} days in the future.`;

  const diffDays = (to - from) / (1000 * 60 * 60 * 24);
  if (diffDays > 366) return 'Date range cannot exceed 366 days.';

  return null;
}

function validateCoordinates(lat, lon) {
  const latN = parseFloat(lat);
  const lonN = parseFloat(lon);
  if (isNaN(latN) || latN < -90 || latN > 90) return 'Latitude must be between -90 and 90.';
  if (isNaN(lonN) || lonN < -180 || lonN > 180) return 'Longitude must be between -180 and 180.';
  return null;
}

module.exports = { validateDateRange, validateCoordinates };
