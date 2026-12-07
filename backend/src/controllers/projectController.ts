
import { Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ApiError from "../utils/ApiError";
import Project from "../models/Project";
import Workspace from "../models/Workspace";

export const createProject = asyncHandler(
  async (req: Request, res: Response) => {
    const { name, description = "", status = "planning", dueDate } = req.body;
    const workspaceId = String(req.params.workspaceId);

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      throw new ApiError(400, "Project name must contain at least 2 characters");
    }

    if (!["planning", "active", "completed"].includes(status)) {
      throw new ApiError(400, "Invalid project status");
    }

    const project = await Project.create({
      name: name.trim(),
      description,
      status,
      dueDate,
      workspace: workspaceId,
      createdBy: req.userId,
    });

    res.status(201).json({
      success: true,
      project,
    });
  }
);

export const getProjects = asyncHandler(
  async (req: Request, res: Response) => {
    const projects = await Project.find({
      workspace: req.params.workspaceId,
    })
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      projects,
    });
  }
);

export const updateProject = asyncHandler(
  async (req: Request, res: Response) => {
    const allowed = ["name", "description", "status", "dueDate"];
    const updates: Record<string, unknown> = {};

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (
      updates.status !== undefined &&
      !["planning", "active", "completed"].includes(String(updates.status))
    ) {
      throw new ApiError(400, "Invalid project status");
    }

    const project = await Project.findOneAndUpdate(
      {
        _id: req.params.projectId,
        workspace: req.params.workspaceId,
      },
      updates,
      { new: true, runValidators: true }
    );

    if (!project) {
      throw new ApiError(404, "Project not found");
    }

    res.status(200).json({
      success: true,
      project,
    });
  }
);

export const deleteProject = asyncHandler(
  async (req: Request, res: Response) => {
    const project = await Project.findOneAndDelete({
      _id: req.params.projectId,
      workspace: req.params.workspaceId,
    });

    if (!project) {
      throw new ApiError(404, "Project not found");
    }

    res.status(200).json({
      success: true,
      message: "Project deleted successfully",
    });
  }
);
