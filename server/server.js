const express = require("express");
const path = require("path");
const dotenv = require("dotenv");
const cookieParser = require("cookie-parser");
const errorHandler = require("error-handler");
const routes = require("./app/routes");
const jwtSession = require("./middleware/jwt-session");
const helmet = require("helmet");
const { truncate } = require("fs");
const swaggerUi = require("swagger-ui-express");
const { openapiSpec, swaggerUiOptions } = require("./app/docs/openapi");
const scheduler = require("./app/jobs/scheduler");
const { parseTrustProxy } = require("./app/utils/trust-proxy");

dotenv.config();
const port = process.env.PORT || 5000;

const app = express();

// So the rate limiters see each client's own IP address when the app runs
// behind a load balancer or reverse proxy. See app/utils/trust-proxy.js.
const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);
if (trustProxy !== undefined) {
  app.set("trust proxy", trustProxy);
}

const helmetConfig = {
  useDefaults: truncate,
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "'unsafe-eval'",
        "'unsafe-inline'",
        "https://navbar.lacity.org",
        "https://www.googletagmanager.com"
      ],
      objectSrc: ["'none'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "https://www.googletagmanager.com"],
      fontSrc: [
        "'self'",
        "https://fonts.googleapis.com",
        "https://fonts.gstatic.com"
      ],
      connectSrc: [
        "'self'",
        "https://www.google-analytics.com",
        "https://google.com"
      ],
      upgradeInsecureRequests: process.env.NODE_ENV === "production" ? [] : null
    },
    reportOnly: false
  }
};

// const helmetConfig = {
//   useDefaults: true,
//   contentSecurityPolicy: false
// };

app.use(helmet(helmetConfig));
// app.use(pino);

if (process.env.NODE_ENV === "production") {
  app.use((req, res, next) => {
    // Most web servers will set the secure property of the
    // request, but Heroku sets x-forwarded-proto to http if
    // not secure
    if (req.header("x-forwarded-proto") !== "https")
      // redirect to https with same host & url
      res.redirect(`https://${req.header("host")}${req.url}`);
    else next();
  });
}

// Set headers & end pre-flight requests
// app.use(cors());
// app.use((req, res, next) => {
//   res.setHeader(
//     "Content-Security-Policy",
//     "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' "
//   );
//   next();
// });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// For use of GoDaddy SSL cert
app.use(express.static(".well-known"));

// Serve static files from the React app
app.use(express.static(path.join(__dirname, "client/build")));
app.use(express.static("public"));

// TODO: Is following line needed for something. Already added above with
// {extended: true} option.
app.use(express.urlencoded({ extended: false }));

const apiDocsEnabled =
  process.env.ENABLE_API_DOCS === "true" &&
  process.env.NODE_ENV !== "production";

// Web API routes
app.use("/api", routes);

if (process.env.NODE_ENV === "production") {
  app.use("/api-docs", (_req, res) => res.sendStatus(404));
  app.all("/api-docs.json", (_req, res) => res.sendStatus(404));
} else if (apiDocsEnabled) {
  app.get(
    "/api-docs.json",
    jwtSession.validateRoles(["isAdmin"]),
    (_req, res) => res.json(openapiSpec)
  );
  app.use(
    "/api-docs",
    jwtSession.validateRoles(["isAdmin"]),
    swaggerUi.serve,
    swaggerUi.setup(openapiSpec, swaggerUiOptions)
  );
}

// Serve static files from the React app
app.use(express.static(path.join(__dirname, "client/build")));
app.use(express.static("public"));

// The "catchall" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.all("*", (_req, res) => {
  res.sendFile(path.join(__dirname + "/client/build/index.html"));
});

app.use((err, req, res) => {
  console.error(req.url, err);
  res.status(500);
  res.send(err);
});

app.use(errorHandler);

if (process.env.TEST_ENV !== "true") {
  // Start Web API server
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
  // Start scheduler
  scheduler.start();
}

module.exports = app;
