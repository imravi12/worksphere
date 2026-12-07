
import mongoose, { Schema, Document } from "mongoose";

export type WorkspaceRole = "owner" | "manager" | "employee";

export interface IWorkspaceMember extends Document {
  workspace: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  role: WorkspaceRole;
}

const memberSchema = new Schema<IWorkspaceMember>(
  {
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: ["owner", "manager", "employee"],
      default: "employee",
    },
  },
  { timestamps: true }
);

memberSchema.index({ workspace: 1, user: 1 }, { unique: true });

export default mongoose.model<IWorkspaceMember>(
  "WorkspaceMember",
  memberSchema
);
