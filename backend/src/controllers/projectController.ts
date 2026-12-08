
import { Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ApiError from "../utils/ApiError";
import Project from "../models/Project";
import logActivity from "../utils/logActivity";

// CREATE PROJECT
export const createProject = asyncHandler(
  async (req: Request, res: Response) => {
    const {
      name,
      description = "",
      status = "planning",
      dueDate,
    } = req.body;

    const workspaceId = String(req.params.workspaceId);

    if (
      !name ||
      typeof name !== "string" ||
      name.trim().length < 2
    ) {
      throw new ApiError(
        400,
        "Project name must contain at least 2 characters"
      );
    }

    if (!["planning", "active", "completed"].includes(status)) {
      throw new ApiError(400, "Invalid project status");
    }

    const project = await Project.create({
      name: name.trim(),
      description,
      status,
      dueDate: dueDate || undefined,
      workspace: workspaceId,
      createdBy: req.userId,
    });

    await logActivity({
      workspaceId,
      actorId: String(req.userId),
      action: "project_created",
      description: `created project "${project.name}"`,
      projectId: String(project._id),
    });

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      project,
    });
  }
);

// GET PROJECTS WITH SEARCH, FILTERS AND PAGINATION
export const getProjects = asyncHandler(
  async (req: Request, res: Response) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const filter: Record<string, unknown> = {
      workspace: String(req.params.workspaceId),
    };

    // Filter by project status
    if (req.query.status) {
      const status = String(req.query.status);

      if (!["planning", "active", "completed"].includes(status)) {
        throw new ApiError(400, "Invalid project status");
      }

      filter.status = status;
    }

    // Search by project name or description
    if (req.query.search) {
      const search = String(req.query.search)
        .trim()
        .slice(0, 100);

      if (search) {
        const escapedSearch = search.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );

        filter.$or = [
          {
            name: {
              $regex: escapedSearch,
              $options: "i",
            },
          },
          {
            description: {
              $regex: escapedSearch,
              $options: "i",
            },
          },
        ];
      }
    }

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Project.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      projects,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    });
  }
);

// UPDATE PROJECT
export const updateProject = asyncHandler(
  async (req: Request, res: Response) => {
    const allowed = [
      "name",
      "description",
      "status",
      "dueDate",
    ];

    const updates: Record<string, unknown> = {};

    // Accept only allowed fields
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new ApiError(400, "No valid updates provided");
    }

    // Validate project name
    if (
      updates.name !== undefined &&
      (
        typeof updates.name !== "string" ||
        updates.name.trim().length < 2
      )
    ) {
      throw new ApiError(
        400,
        "Project name must contain at least 2 characters"
      );
    }

    if (typeof updates.name === "string") {
      updates.name = updates.name.trim();
    }

    // Validate project status
    if (
      updates.status !== undefined &&
      !["planning", "active", "completed"].includes(
        String(updates.status)
      )
    ) {
      throw new ApiError(400, "Invalid project status");
    }

    const project = await Project.findOneAndUpdate(
      {
        _id: req.params.projectId,
        workspace: String(req.params.workspaceId),
      },
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!project) {
      throw new ApiError(404, "Project not found");
    }

    await logActivity({
      workspaceId: String(req.params.workspaceId),
      actorId: String(req.userId),
      action: "project_updated",
      description: `updated project "${project.name}"`,
      projectId: String(project._id),
    });

    res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project,
    });
  }
);

// DELETE PROJECT
export const deleteProject = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = String(req.params.workspaceId);

    const project = await Project.findOneAndDelete({
      _id: req.params.projectId,
      workspace: workspaceId,
    });

    if (!project) {
      throw new ApiError(404, "Project not found");
    }

    await logActivity({
      workspaceId,
      actorId: String(req.userId),
      action: "project_deleted",
      description: `deleted project "${project.name}"`,
      projectId: String(project._id),
    });

    res.status(200).json({
      success: true,
      message: "Project deleted successfully",
    });
  }
);
