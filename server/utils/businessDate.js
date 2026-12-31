const { DateTime } = require('luxon');
const env = require('../config/env');

const BUSINESS_CUTOFF_HOUR = 19; // 7:00 PM IST
const BUSINESS_MONTH_CLOSE_DAY = 25;

/**
 * Converts a JS Date or ISO string into a Luxon DateTime in Asia/Kolkata,
 * shifted to its effective business date (after 7 PM belongs to next day).
 */
const toBusinessDateTime = (input, zone = env.timezone) => {
  const dt =
    input instanceof Date
      ? DateTime.fromJSDate(input, { zone })
      : DateTime.fromISO(String(input), { zone });

  if (!dt.isValid) {
    throw new Error(`Invalid date input: ${input}`);
  }

  return dt.hour >= BUSINESS_CUTOFF_HOUR ? dt.plus({ days: 1 }) : dt;
};

/**
 * Returns the business date string (YYYY-MM-DD) in Asia/Kolkata.
 * Enquiries at or after 19:00 IST roll over to the next business day.
 */
const getBusinessDate = (input, zone = env.timezone) => {
  return toBusinessDateTime(input, zone).toFormat('yyyy-MM-dd');
};

/**
 * Returns the business month string (YYYY-MM) in Asia/Kolkata.
 * Business month closes on the 25th (26th..end of month belong to next month).
 */
const getBusinessMonth = (input, zone = env.timezone) => {
  const bdt = toBusinessDateTime(input, zone);
  const monthDt = bdt.day > BUSINESS_MONTH_CLOSE_DAY ? bdt.plus({ months: 1 }) : bdt;
  return monthDt.toFormat('yyyy-MM');
};

/**
 * Converts startDate / endDate filter strings into UTC Date bounds
 * using Asia/Kolkata business timezone.
 */
const getDateFilterRange = (startDate, endDate, zone = env.timezone) => {
  const range = {};
  if (startDate) {
    const dt = /^\d{4}-\d{2}-\d{2}$/.test(startDate)
      ? DateTime.fromISO(startDate, { zone }).startOf('day')
      : DateTime.fromISO(startDate, { zone });
    if (dt.isValid) range.$gte = dt.toJSDate();
  }
  if (endDate) {
    const dt = /^\d{4}-\d{2}-\d{2}$/.test(endDate)
      ? DateTime.fromISO(endDate, { zone }).endOf('day')
      : DateTime.fromISO(endDate, { zone });
    if (dt.isValid) range.$lte = dt.toJSDate();
  }
  return Object.keys(range).length > 0 ? range : null;
};

/**
 * MongoDB aggregation expression that shifts a date field by +5 hours
 * so 19:00 Asia/Kolkata rolls over to 00:00 of the next calendar day.
 */
const buildMongoShiftedDateExpr = (fieldPath) => ({
  $dateAdd: {
    startDate: fieldPath,
    unit: 'hour',
    amount: 24 - BUSINESS_CUTOFF_HOUR, // +5 hours
  },
});

/**
 * MongoDB aggregation expression returning 'YYYY-MM-DD' business date.
 */
const buildMongoBusinessDayExpr = (fieldPath, zone = env.timezone) => ({
  $dateToString: {
    format: '%Y-%m-%d',
    date: buildMongoShiftedDateExpr(fieldPath),
    timezone: zone,
  },
});

/**
 * MongoDB aggregation expression returning 'YYYY-MM' business month
 * (closing on the 25th of each month in Asia/Kolkata).
 */
const buildMongoBusinessMonthExpr = (fieldPath, zone = env.timezone) => ({
  $let: {
    vars: {
      parts: {
        $dateToParts: {
          date: buildMongoShiftedDateExpr(fieldPath),
          timezone: zone,
        },
      },
    },
    in: {
      $let: {
        vars: {
          effYear: {
            $cond: [
              {
                $and: [
                  { $gt: ['$$parts.day', BUSINESS_MONTH_CLOSE_DAY] },
                  { $eq: ['$$parts.month', 12] },
                ],
              },
              { $add: ['$$parts.year', 1] },
              '$$parts.year',
            ],
          },
          effMonth: {
            $cond: [
              { $gt: ['$$parts.day', BUSINESS_MONTH_CLOSE_DAY] },
              {
                $cond: [
                  { $eq: ['$$parts.month', 12] },
                  1,
                  { $add: ['$$parts.month', 1] },
                ],
              },
              '$$parts.month',
            ],
          },
        },
        in: {
          $concat: [
            { $toString: '$$effYear' },
            '-',
            {
              $cond: [
                { $lt: ['$$effMonth', 10] },
                { $concat: ['0', { $toString: '$$effMonth' }] },
                { $toString: '$$effMonth' },
              ],
            },
          ],
        },
      },
    },
  },
});

module.exports = {
  BUSINESS_CUTOFF_HOUR,
  BUSINESS_MONTH_CLOSE_DAY,
  toBusinessDateTime,
  getBusinessDate,
  getBusinessMonth,
  getDateFilterRange,
  buildMongoBusinessDayExpr,
  buildMongoBusinessMonthExpr,
};
