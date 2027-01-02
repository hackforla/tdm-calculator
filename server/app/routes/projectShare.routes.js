const router = require("express").Router();
const jwtSession = require("../../middleware/jwt-session");
const projectShareController = require("../controllers/projectShare.controller");

module.exports = router;

router.get("/:id", jwtSession.validateUser, projectShareController.getById);
router.get(
  "/projectId/:projectId",
  jwtSession.validateUser,
  projectShareController.getByProjectId
);
router.post("/", jwtSession.validateUser, projectShareController.post);
router.delete("/:id", jwtSession.validateUser, projectShareController.del);
