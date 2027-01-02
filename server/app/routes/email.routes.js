const router = require("express").Router();
const jwtSession = require("../../middleware/jwt-session");
const emailController = require("../controllers/email.controller");

router.post("/", jwtSession.validateRoles(["isAdmin"]), emailController.send);

module.exports = router;
