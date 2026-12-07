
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
import { validateObjectId } from "../middleware/validateObjectId";

const router = Router();

router.use(authMiddleware);

router.use(
  "/:workspaceId",
  validateObjectId("workspaceId"),
  requireWorkspaceMember
);

router.get("/:workspaceId", getProjects);

router.post("/:workspaceId", requireManager, createProject);

router.patch(
  "/:workspaceId/:projectId",
  validateObjectId("projectId"),
  requireManager,
  updateProject
);

router.delete(
  "/:workspaceId/:projectId",
  validateObjectId("projectId"),
  requireManager,
  deleteProject
);

export default router;
