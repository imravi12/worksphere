
import Activity, { ActivityAction } from "../models/Activity";

interface LogActivityOptions {
  workspaceId: string;
  actorId: string;
  action: ActivityAction;
  description: string;
  projectId?: string;
  taskId?: string;
  targetUserId?: string;
}

const logActivity = async ({
  workspaceId,
  actorId,
  action,
  description,
  projectId,
  taskId,
  targetUserId,
}: LogActivityOptions): Promise<void> => {
  try {
    await Activity.create({
      workspace: workspaceId,
      actor: actorId,
      action,
      description,
      ...(projectId && { project: projectId }),
      ...(taskId && { task: taskId }),
      ...(targetUserId && { targetUser: targetUserId }),
    });
  } catch (error) {
    // Activity logging should not break the main operation.
    console.error("Activity logging failed:", error);
  }
};

export default logActivity;
