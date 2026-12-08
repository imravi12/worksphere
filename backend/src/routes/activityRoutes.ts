
import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware";
import { requireWorkspaceMember } from "../middleware/workspaceMiddleware";
import { validateObjectId } from "../middleware/validateObjectId";
import { getActivities } from "../controllers/activityController";

const router = Router();

router.use(authMiddleware);

router.get(
  "/:workspaceId",
  validateObjectId("workspaceId"),
  requireWorkspaceMember,
  getActivities
);

export default router;
