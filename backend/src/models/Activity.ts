
import mongoose, { Schema, Document } from "mongoose";

export type ActivityAction =
  | "task_created"
  | "task_updated"
  | "task_assigned"
  | "task_unassigned"
  | "task_status_changed"
  | "task_deleted"
  | "project_created"
  | "project_updated"
  | "project_deleted"
  | "member_added";

export interface IActivity extends Document {
  workspace: mongoose.Types.ObjectId;
  actor: mongoose.Types.ObjectId;
  action: ActivityAction;
  description: string;
  project?: mongoose.Types.ObjectId;
  task?: mongoose.Types.ObjectId;
  targetUser?: mongoose.Types.ObjectId;
  createdAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      enum: [
        "task_created",
        "task_updated",
        "task_assigned",
        "task_unassigned",
        "task_status_changed",
        "task_deleted",
        "project_created",
        "project_updated",
        "project_deleted",
        "member_added",
      ],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
    },
    task: {
      type: Schema.Types.ObjectId,
      ref: "Task",
    },
    targetUser: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

activitySchema.index({ workspace: 1, createdAt: -1 });
activitySchema.index({ workspace: 1, action: 1, createdAt: -1 });

export default mongoose.model<IActivity>("Activity", activitySchema);
