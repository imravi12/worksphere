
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

const router = Router();

router.use(authMiddleware);
router.use("/:workspaceId", requireWorkspaceMember);

router.get("/:workspaceId", getTasks);
router.post("/:workspaceId", requireManager, createTask);
router.patch("/:workspaceId/:taskId", requireManager, updateTask);
router.delete("/:workspaceId/:taskId", requireManager, deleteTask);

export default router;
