
import { Request, Response } from "express";
import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler";
import ApiError from "../utils/ApiError";
import Workspace from "../models/Workspace";
import WorkspaceMember from "../models/WorkspaceMember";
import Project from "../models/Project";
import Task from "../models/Task";
import Activity from "../models/Activity";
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

export const getWorkspaceStats = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = String(req.params.workspaceId);
    const workspaceObjectId = new mongoose.Types.ObjectId(workspaceId);
    const isEmployee = req.workspaceRole === "employee";

    const taskMatch: Record<string, unknown> = {
      workspace: workspaceObjectId,
    };

    if (isEmployee && req.userId) {
      taskMatch.assignedTo = new mongoose.Types.ObjectId(String(req.userId));
    }

    const [
      projects,
      totalProjects,
      statusBuckets,
      projectBuckets,
      recentTasks,
      upcomingTasks,
      recentActivities,
    ] = await Promise.all([
      Project.find({ workspace: workspaceObjectId })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Project.countDocuments({ workspace: workspaceObjectId }),
      Task.aggregate<{ _id: string; count: number }>([
        { $match: taskMatch },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Task.aggregate<{
        _id: mongoose.Types.ObjectId;
        total: number;
        completed: number;
      }>([
        { $match: taskMatch },
        {
          $group: {
            _id: "$project",
            total: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] },
            },
          },
        },
      ]),
      Task.find(taskMatch)
        .populate("project", "name")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Task.find({
        ...taskMatch,
        dueDate: { $exists: true, $ne: null },
        status: { $ne: "done" },
      })
        .sort({ dueDate: 1 })
        .limit(5)
        .lean(),
      Activity.find({ workspace: workspaceObjectId })
        .populate("actor", "name")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const statusCounts: Record<string, number> = {
      todo: 0,
      "in-progress": 0,
      done: 0,
    };
    for (const bucket of statusBuckets) {
      statusCounts[bucket._id] = bucket.count;
    }

    const totalTasks =
      statusCounts.todo + statusCounts["in-progress"] + statusCounts.done;

    const projectStatsMap = new Map(
      projectBuckets.map((bucket) => [String(bucket._id), bucket])
    );

    const projectProgress = projects.map((project) => {
      const counts = projectStatsMap.get(String(project._id));
      return {
        _id: project._id,
        name: project.name,
        status: project.status,
        totalTasks: counts?.total || 0,
        completedTasks: counts?.completed || 0,
      };
    });

    res.status(200).json({
      success: true,
      stats: {
        totalProjects,
        totalTasks,
        todoTasks: statusCounts.todo,
        inProgressTasks: statusCounts["in-progress"],
        completedTasks: statusCounts.done,
      },
      projectProgress,
      recentTasks,
      upcomingTasks,
      recentActivities,
    });
  }
);
