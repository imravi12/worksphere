
import { Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ApiError from "../utils/ApiError";
import Task from "../models/Task";
import Project from "../models/Project";
import WorkspaceMember from "../models/WorkspaceMember";

export const createTask = asyncHandler(
  async (req: Request, res: Response) => {
    const {
      title,
      description = "",
      projectId,
      priority = "medium",
      assignedTo,
      dueDate,
    } = req.body;

    const workspaceId = String(req.params.workspaceId);

    if (!title || typeof title !== "string" || title.trim().length < 2) {
      throw new ApiError(400, "Task title must contain at least 2 characters");
    }

    if (!["low", "medium", "high"].includes(priority)) {
      throw new ApiError(400, "Invalid task priority");
    }

    const project = await Project.findOne({
      _id: projectId,
      workspace: workspaceId,
    });

    if (!project) {
      throw new ApiError(404, "Project not found in this workspace");
    }

    if (assignedTo) {
      const member = await WorkspaceMember.findOne({
        workspace: workspaceId,
        user: assignedTo,
      });

      if (!member) {
        throw new ApiError(400, "Assignee must belong to this workspace");
      }
    }

    const task = await Task.create({
      title: title.trim(),
      description,
      project: projectId,
      workspace: workspaceId,
      createdBy: req.userId,
      assignedTo: assignedTo || undefined,
      priority,
      dueDate: dueDate || undefined,
    });

    res.status(201).json({
      success: true,
      task,
    });
  }
);

export const getTasks = asyncHandler(
  async (req: Request, res: Response) => {
    const filter: Record<string, unknown> = {
      workspace: req.params.workspaceId,
    };

    if (req.query.projectId) {
      filter.project = req.query.projectId;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    // Employees must only see tasks assigned to themselves.
    if (req.workspaceRole === "employee") {
      filter.assignedTo = req.userId;
    } else if (req.query.assignedTo === "me") {
      filter.assignedTo = req.userId;
    }

    const tasks = await Task.find(filter)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .populate("project", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      tasks,
    });
  }
);

export const updateTask = asyncHandler(
  async (req: Request, res: Response) => {
    const role = req.workspaceRole;
    const userId = req.userId;
    const workspaceId = String(req.params.workspaceId);
    const taskId = String(req.params.taskId);

    if (!userId) {
      throw new ApiError(401, "Authentication required");
    }

    const allowed = [
      "title",
      "description",
      "status",
      "priority",
      "assignedTo",
      "dueDate",
    ];

    const updates: Record<string, unknown> = {};

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new ApiError(400, "No valid updates provided");
    }

    if (
      updates.status !== undefined &&
      !["todo", "in-progress", "done"].includes(String(updates.status))
    ) {
      throw new ApiError(400, "Invalid task status");
    }

    // Employees can only update the status of their own assigned tasks.
    if (role === "employee") {
      const keys = Object.keys(updates);

      if (keys.length !== 1 || keys[0] !== "status") {
        throw new ApiError(
          403,
          "Employees can only update the status of assigned tasks"
        );
      }

      const updatedTask = await Task.findOneAndUpdate(
        {
          _id: taskId,
          workspace: workspaceId,
          assignedTo: userId,
        },
        { status: updates.status },
        { new: true, runValidators: true }
      );

      if (!updatedTask) {
        throw new ApiError(
          403,
          "Task not found or not assigned to your account"
        );
      }

      return res.status(200).json({
        success: true,
        task: updatedTask,
      });
    }

    // Only owners and managers can edit task details.
    if (role !== "owner" && role !== "manager") {
      throw new ApiError(403, "You do not have permission to update tasks");
    }

    if (
      updates.priority !== undefined &&
      !["low", "medium", "high"].includes(String(updates.priority))
    ) {
      throw new ApiError(400, "Invalid task priority");
    }

    // Validate a new assignee, including when changing an existing assignment.
    if (updates.assignedTo) {
      const member = await WorkspaceMember.findOne({
        workspace: workspaceId,
        user: updates.assignedTo,
      });

      if (!member) {
        throw new ApiError(400, "Assignee must belong to this workspace");
      }
    }

    // Allow managers to unassign a task by sending assignedTo: null.
    if (updates.assignedTo === null) {
      updates.assignedTo = undefined;
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: taskId,
        workspace: workspaceId,
      },
      updates,
      { new: true, runValidators: true }
    );

    if (!task) {
      throw new ApiError(404, "Task not found");
    }

    return res.status(200).json({
      success: true,
      task,
    });
  }
);

export const deleteTask = asyncHandler(
  async (req: Request, res: Response) => {
    const task = await Task.findOneAndDelete({
      _id: req.params.taskId,
      workspace: req.params.workspaceId,
    });

    if (!task) {
      throw new ApiError(404, "Task not found");
    }

    res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  }
);
