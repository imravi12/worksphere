
import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware";
import {
  createWorkspace,
  getMyWorkspaces,
  getWorkspaceMembers,
  addWorkspaceMember,
} from "../controllers/workspaceController";
import {
  requireWorkspaceMember,
  requireManager,
} from "../middleware/workspaceMiddleware";

const router = Router();

router.use(authMiddleware);

router.post("/", createWorkspace);
router.get("/", getMyWorkspaces);

router.get(
  "/:workspaceId/members",
  requireWorkspaceMember,
  getWorkspaceMembers
);

router.post(
  "/:workspaceId/members",
  requireWorkspaceMember,
  requireManager,
  addWorkspaceMember
);

export default router;
