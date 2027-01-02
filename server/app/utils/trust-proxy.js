// Reads the TRUST_PROXY environment variable into a value for Express's
// "trust proxy" setting (https://expressjs.com/en/guide/behind-proxies.html).
//
// Behind a load balancer or reverse proxy, every request comes from the
// proxy's IP address unless Express trusts it to report the client's address
// in the X-Forwarded-For header. The rate limiters (middleware/rateLimiter.js)
// count requests by IP address, so without this setting all users would share
// one limit.
//
// TRUST_PROXY can be:
// - unset or empty: don't trust any proxy (Express's default). Use this when
//   clients connect to the server directly, as in local development.
// - a number of proxy hops, e.g. 1 for a single load balancer. Preferred.
// - IP addresses, subnets or the names Express knows (loopback,
//   linklocal, uniquelocal), comma-separated, e.g. "loopback, 10.0.0.0/8".
// - true or false. true trusts any X-Forwarded-For header, so clients could
//   pick their own IP address and get past the rate limits: avoid it.
//
// Returns undefined when the setting should be left alone.
const parseTrustProxy = value => {
  const setting = (value || "").trim();
  if (setting === "") return undefined;
  if (setting.toLowerCase() === "true") return true;
  if (setting.toLowerCase() === "false") return false;
  if (/^\d+$/.test(setting)) return parseInt(setting, 10);
  return setting;
};

module.exports = { parseTrustProxy };
