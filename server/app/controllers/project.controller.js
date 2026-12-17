const projectService = require("../services/project.service");
const {
  validate,
  validationErrorMiddleware
} = require("../../middleware/validate");
const projectSchema = require("../schemas/project");

const getAll = async (req, res) => {
  try {
    const projects = await projectService.getAll(req.user.id);
    res.status(200).json(projects);
    return;
  } catch (err) {
    console.error("Error in getAll:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const getById = async (req, res) => {
  try {
    const project = await getProject(req, res);
    res.status(200).json(project);
  } catch (err) {
    console.error("Error in getById:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const getByIdWithEmail = async (req, res) => {
  try {
    const project = await projectService.getByIdWithEmail(
      req.params.id,
      req.user.email
    );
    if (!project) {
      res
        .status(404)
        .send(
          "project " +
            req.params.id +
            " not shared with " +
            req.user.email +
            " or does not exist."
        );
      return;
    }
    res.status(200).json(project);
  } catch (err) {
    console.error("Error in getByIdWithEmail:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const post = async (req, res) => {
  try {
    if (req.body.loginId !== req.user.id) {
      res.status(403).send("You can only create your own projects.");
      return;
    }

    const response = await projectService.post(req.body);
    res.status(201).json(response);
  } catch (err) {
    console.error("Error in post:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const put = async (req, res) => {
  try {
    const project = await getProject(req, res);
    if (project.loginId !== req.user.id) {
      res.status(403).send("You can only make changes to your own projects.");
      return;
    }

    const result = await projectService.put(req.body);
    if (result === 1) {
      // Stored Proc rejected the update because project is a snapshot
      res.sendStatus(403);
    }
    res.sendStatus(204);
  } catch (err) {
    console.error("Error in put:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const updateCalculationId = async (req, res) => {
  try {
    /* User needs to be admin or author of project,
    though this is not enforced here. */
    const { id } = req.params;
    const {
      calculationId,
      isCalculationIdOverride,
      targetPoints,
      earnedPoints,
      projectLevel
    } = req.body;

    await projectService.updateCalculationId(
      id,
      calculationId,
      isCalculationIdOverride,
      req.user.id,
      targetPoints,
      earnedPoints,
      projectLevel
    );
    res.sendStatus(204);
  } catch (err) {
    console.error("Error in updateCalculationId:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const updateDroId = async (req, res) => {
  try {
    const { id } = req.params;
    const { droId } = req.body;

    await projectService.updateDroId(id, droId, req.user.id);
    res.sendStatus(204);
  } catch (err) {
    console.error("Error in updateDroId:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const updateAdminNotes = async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res
        .status(403)
        .json({ error: "You do not have permission to update the droId." });
    }

    const { id } = req.params;
    const { adminNotes } = req.body;

    await projectService.updateAdminNotes(id, adminNotes, req.user.id);
    res.sendStatus(204);
  } catch (err) {
    console.error("Error in updateAdminNotes:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const del = async (req, res) => {
  try {
    const project = await getProject(req, res);
    if (project.loginId !== req.user.id && !req.user.isAdmin) {
      res.status(403).send("You can only delete your own projects.");
      return;
    }

    await projectService.del(req.user.id, req.params.id);
    res.sendStatus(204);
  } catch (err) {
    console.error("Error in del:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

// HELPER FUNCTION:
const getProject = async (req, res) => {
  const project = await projectService.getById(req.user.id, req.params.id); //TODO: Check on purpose of sending req.user.id
  if (!project) {
    res.status(404).send("project " + req.params.id + " not found.");
    return;
  }
  return project;
};

const hide = async (req, res) => {
  try {
    const { ids, hide } = req.body;
    const result = await projectService.hide(ids, hide, req.user.id);

    if (result === 1) {
      res.sendStatus(403);
    } else {
      res.sendStatus(204);
    }
  } catch (err) {
    console.error("Error in hide:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const trash = async (req, res) => {
  const { ids, trash } = req.body;
  try {
    const result = await projectService.trash(ids, trash, req.user.id);
    if (result === 1) {
      res.sendStatus(403); // rejected if at least 1 project is not owned by user
    } else if (result === 2) {
      res.sendStatus(409); // rejected if at least 1 project has been submitted
    } else {
      res.sendStatus(204);
    }
  } catch (err) {
    console.error("Error in trash:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const submit = async (req, res) => {
  try {
    const { id } = req.body;

    const result = await projectService.submit(id, req.user.id);
    if (result === 1) {
      res.sendStatus(403);
    } else {
      res.sendStatus(204);
    }
  } catch (err) {
    console.error("Error in submit:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const snapshot = async (req, res) => {
  try {
    const { id, name } = req.body;

    const result = await projectService.snapshot(id, req.user.id, name);
    if (result === 1) {
      res.sendStatus(403);
    } else {
      res.sendStatus(204);
    }
  } catch (err) {
    console.error("Error in snapshot:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const verifyReplacement = async (req, res) => {
  try {
    const { id } = req.params;
    const projectId = parseInt(id, 10);
    if (isNaN(projectId)) {
      return res
        .status(400)
        .json({ valid: false, error: "Invalid project ID." });
    }

    const result = await projectService.verifyReplacement(
      projectId,
      req.user.id
    );
    if (result === 0) {
      return res.status(200).json({ valid: true });
    } else if (result === 1) {
      return res.status(404).json({
        valid: false,
        error: "Unable to find TDM Plan ID"
      });
    } else if (result === 2) {
      return res.status(409).json({
        valid: false,
        error: "Unable to find withdrawn submission for that project ID."
      });
    } else if (result === 3) {
      return res.status(409).json({
        valid: false,
        error: "Previous TDM Plan already has a replacement project."
      });
    } else {
      return res.status(500).json({
        valid: false,
        error: "Unexpected verification error."
      });
    }
  } catch (err) {
    console.error("Error in verifyReplacement:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const replaceByProject = async (req, res) => {
  try {
    const { id, replacedByProjectId } = req.body;

    const result = await projectService.replaceByProject(
      id,
      replacedByProjectId,
      req.user.id
    );
    if (result === 1) {
      res.sendStatus(403);
    } else {
      res.sendStatus(204);
    }
  } catch (err) {
    console.error("Error in replaceByProject:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const renameSnapshot = async (req, res) => {
  try {
    const { id, name } = req.body;

    const result = await projectService.renameSnapshot(id, req.user.id, name);
    if (result === 1) {
      res.sendStatus(403);
    } else {
      res.sendStatus(204);
    }
  } catch (err) {
    console.error("Error in renameSnapshot:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const getAllArchivedProjects = async (req, res) => {
  try {
    if (!req.user.isSecurityAdmin) {
      return res.status(403).json({
        error: "Access denied. Only security admins can view archived projects."
      });
    }
    const archivedProjects = await projectService.getAllArchivedProjects();
    res.status(200).json(archivedProjects);
    return;
  } catch (err) {
    console.error("Error in getAllArchivedProjects:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const updateTotals = async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({
        error: "Access denied. Only admins can update totals."
      });
    }
    const { id, targetPoints, earnedPoints, projectLevel } = req.body;
    const archivedProjects = await projectService.updateTotals(
      id,
      targetPoints,
      earnedPoints,
      projectLevel,
      req.user.id
    );
    res.status(200).json(archivedProjects);
    return;
  } catch (err) {
    console.error("Error in updateTotals:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const getSubmissions = async (req, res) => {
  try {
    const projects = await projectService.getSubmissions(req.user.id);
    res.status(200).json(projects);
    return;
  } catch (err) {
    console.error("Error in getSubmissions:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const getSubmissionsAdmin = async (req, res) => {
  try {
    const projects = await projectService.getSubmissionsAdmin(
      req.user.id,
      req.params.projectId
    );
    res.status(200).json(projects);
    return;
  } catch (err) {
    console.error("Error in getSubmissionsAdmin:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const getSubmissionsAdminByProjectId = async (req, res) => {
  try {
    const projects = await projectService.getSubmissionsAdmin(
      req.user.id,
      req.params.projectId
    );
    res.status(200).json(projects);
    return;
  } catch (err) {
    console.error("Error in getSubmissionsAdminByProjectId:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const putSubmission = async (req, res) => {
  if (Number(req.params.id) !== req.body.id) {
    res
      .status(400)
      .send("Project ID in the request body does not match the URL parameter.");
    return;
  }
  const { invoiceNumber } = req.body;
  if (invoiceNumber !== undefined && invoiceNumber !== null) {
    if (typeof invoiceNumber !== "string" || invoiceNumber.trim().length > 50) {
      res
        .status(400)
        .send("Invoice number must be a string of at most 50 characters.");
      return;
    }
    req.body.invoiceNumber = invoiceNumber.trim();
  }
  try {
    await projectService.putSubmission(req.user.id, req.body);
    res.sendStatus(204);
  } catch (err) {
    console.error("Error in putSubmission:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

const getSubmissionLogByProjectId = async (req, res) => {
  try {
    const projects = await projectService.getSubmissionLog(
      req.user.id,
      req.params.projectId
    );
    res.status(200).json(projects);
    return;
  } catch (err) {
    console.error("Error in getSubmissionLogByProjectId:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

module.exports = {
  getAll,
  getById,
  getByIdWithEmail,
  post: [validate({ body: projectSchema }), post, validationErrorMiddleware],
  put,
  del,
  hide,
  trash,
  submit,
  snapshot,
  updateDroId,
  updateCalculationId,
  updateAdminNotes,
  verifyReplacement,
  replaceByProject,
  renameSnapshot,
  getAllArchivedProjects,
  updateTotals,
  getSubmissions,
  getSubmissionsAdmin,
  getSubmissionsAdminByProjectId,
  putSubmission,
  getSubmissionLogByProjectId
};
