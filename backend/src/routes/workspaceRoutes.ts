
import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware";
import {
  createWorkspace,
  getMyWorkspaces,
  getWorkspaceMembers,
  addWorkspaceMember,
  getWorkspaceStats,
} from "../controllers/workspaceController";
import {
  requireWorkspaceMember,
  requireManager,
} from "../middleware/workspaceMiddleware";
import { validateObjectId } from "../middleware/validateObjectId";

const router = Router();

router.use(authMiddleware);

router.post("/", createWorkspace);
router.get("/", getMyWorkspaces);

router.get(
  "/:workspaceId/members",
  validateObjectId("workspaceId"),
  requireWorkspaceMember,
  getWorkspaceMembers
);

router.post(
  "/:workspaceId/members",
  validateObjectId("workspaceId"),
  requireWorkspaceMember,
  requireManager,
  addWorkspaceMember
);

router.get(
  "/:workspaceId/stats",
  validateObjectId("workspaceId"),
  requireWorkspaceMember,
  getWorkspaceStats
);

export default router;
