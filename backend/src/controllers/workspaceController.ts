
import { Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ApiError from "../utils/ApiError";
import Workspace from "../models/Workspace";
import WorkspaceMember from "../models/WorkspaceMember";
import User from "../models/User";
import logActivity from "../utils/logActivity";


export const createWorkspace = asyncHandler(
  async (req: Request, res: Response) => {
    const { name, description = "" } = req.body;

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      throw new ApiError(400, "Workspace name must contain at least 2 characters");
    }

    const workspace = await Workspace.create({
      name: name.trim(),
      description,
      owner: req.userId,
    });

    await WorkspaceMember.create({
      workspace: workspace._id,
      user: req.userId,
      role: "owner",
    });

    res.status(201).json({
      success: true,
      workspace,
    });
  }
);

export const getMyWorkspaces = asyncHandler(
  async (req: Request, res: Response) => {
    const memberships = await WorkspaceMember.find({
      user: req.userId,
    }).populate("workspace");

    res.status(200).json({
      success: true,
      workspaces: memberships.map((membership) => ({
        workspace: membership.workspace,
        role: membership.role,
      })),
    });
  }
);

export const getWorkspaceMembers = asyncHandler(
  async (req: Request, res: Response) => {
    const members = await WorkspaceMember.find({
      workspace: req.params.workspaceId,
    })
      .populate("user", "name email")
      .select("-__v");

    res.status(200).json({
      success: true,
      members,
    });
  }
);


export const addWorkspaceMember = asyncHandler(
  async (req: Request, res: Response) => {
    const { email, role } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      !["manager", "employee"].includes(role)
    ) {
      throw new ApiError(400, "Valid email and role are required");
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    });

    if (!user) {
      throw new ApiError(
        404,
        "User account not found. Ask them to register first."
      );
    }

    const existing = await WorkspaceMember.findOne({
      workspace: req.params.workspaceId,
      user: user._id,
    });

    if (existing) {
      throw new ApiError(409, "User is already a workspace member");
    }

    const member = await WorkspaceMember.create({
      workspace: String(req.params.workspaceId),
      user: user._id,
      role,
    });

    // Log member addition activity
    await logActivity({
      workspaceId: String(req.params.workspaceId),
      actorId: String(req.userId),
      action: "member_added",
      description: `added ${user.name} as a ${role}`,
      targetUserId: String(user._id),
    });

    res.status(201).json({
      success: true,
      member,
    });
  }
);
