
import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware";
import {
  requireWorkspaceMember,
  requireManager,
} from "../middleware/workspaceMiddleware";
import {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
} from "../controllers/taskController";
import { validateObjectId } from "../middleware/validateObjectId";

const router = Router();

router.use(authMiddleware);

router.use(
  "/:workspaceId",
  validateObjectId("workspaceId"),
  requireWorkspaceMember
);

router.get("/:workspaceId", getTasks);

router.post("/:workspaceId", requireManager, createTask);

// Role and assignment permissions are checked inside updateTask.
router.patch(
  "/:workspaceId/:taskId",
  validateObjectId("taskId"),
  updateTask
);

router.delete(
  "/:workspaceId/:taskId",
  validateObjectId("taskId"),
  requireManager,
  deleteTask
);

export default router;
