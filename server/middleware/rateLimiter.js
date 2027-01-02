const { rateLimit } = require("express-rate-limit");

// Limit for requests that change data: 100 per IP address per minute.
// writeMethodsLimiter applies it to every POST, PUT, PATCH and DELETE request
// to the /api router (app/routes/index.js), including endpoints added later.
// Don't add writeLimiter to those routes too, or their requests count twice.
const writeLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minutes
  max: 100, // limit each IP to 100 write requests per windowMs
  standardHeaders: true,
  legacyHeaders: false
});

const WRITE_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

// Write endpoints that must not be rate-limited, as paths within /api.
// Express matches routes case-insensitively and with or without a trailing
// slash, so these do too.
const WRITE_LIMIT_EXEMPTIONS = [
  // The Projects page calls this once for every plan that needs to move to
  // the current guidelines version, all at once, so a user with many plans
  // would go over the limit (client/src/hooks/useProject.js).
  { method: "PUT", path: /^\/projects\/updateCalculationId\/[^/]+\/?$/i }
];

const isExemptFromWriteLimit = req =>
  WRITE_LIMIT_EXEMPTIONS.some(
    ({ method, path }) => req.method === method && path.test(req.path)
  );

const writeMethodsLimiter = (req, res, next) =>
  WRITE_METHODS.includes(req.method) && !isExemptFromWriteLimit(req)
    ? writeLimiter(req, res, next)
    : next();

const loginLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false
});

const DEFAULT_READ_RATE_LIMIT = 600;

// Limit for GET (and HEAD) requests, per IP address per minute. Pages make
// several GET requests each, so this is well above the write limit.
// READ_RATE_LIMIT overrides it. It is read on each request, so it works
// whenever dotenv loads server/.env.
const getReadRateLimit = () => {
  const limit = parseInt(process.env.READ_RATE_LIMIT, 10);
  return limit > 0 ? limit : DEFAULT_READ_RATE_LIMIT;
};

// Applied to the whole /api router (app/routes/index.js), so it covers every
// GET endpoint, including ones added later.
const readLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: getReadRateLimit,
  standardHeaders: true,
  legacyHeaders: false,
  skip: req => req.method !== "GET" && req.method !== "HEAD"
});

module.exports = {
  writeLimiter,
  writeMethodsLimiter,
  loginLimiter,
  readLimiter
};
