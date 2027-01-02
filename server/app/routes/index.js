const router = require("express").Router();
const {
  readLimiter,
  writeMethodsLimiter
} = require("../../middleware/rateLimiter");

const aboutRoutes = require("./about.routes");
const accountRoutes = require("./account.routes");
const calculationRoutes = require("./calculation.routes");
const faqCategoryRoutes = require("./faqCategory.routes");
const projectRoutes = require("./project.routes");
const feedbackRoutes = require("./feedback.routes");
const emailRoutes = require("./email.routes");
const configRoutes = require("./config.routes");
const droRoutes = require("./dro.routes");
const projectShare = require("./projectShare.routes");
const debugRoutes = require("./debug.routes");

module.exports = router;

// Rate-limit every request to the web API: reads (GET) and writes (POST, PUT,
// PATCH, DELETE) have separate limits. These go before all the routes, so new
// endpoints are limited too. See middleware/rateLimiter.js for the limits and
// the one exempt endpoint.
router.use(readLimiter);
router.use(writeMethodsLimiter);

router.use("/about", aboutRoutes);
router.use("/accounts", accountRoutes);
router.use("/calculations", calculationRoutes);
router.use("/projects", projectRoutes);
router.use("/faqcategories", faqCategoryRoutes);
router.use("/feedbacks", feedbackRoutes);
router.use("/emails", emailRoutes);
router.use("/configs", configRoutes);
router.use("/dro", droRoutes);
router.use("/projectShare", projectShare);
router.use("/debug", debugRoutes);
