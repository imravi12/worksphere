
import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware";
import {
  requireWorkspaceMember,
  requireManager,
} from "../middleware/workspaceMiddleware";
import {
  createProject,
  getProjects,
  updateProject,
  deleteProject,
} from "../controllers/projectController";

const router = Router();

router.use(authMiddleware);
router.use("/:workspaceId", requireWorkspaceMember);

router.get("/:workspaceId", getProjects);
router.post("/:workspaceId", requireManager, createProject);
router.patch(
  "/:workspaceId/:projectId",
  requireManager,
  updateProject
);

router.delete(
  "/:workspaceId/:projectId",
  requireManager,
  deleteProject
);

export default router;
