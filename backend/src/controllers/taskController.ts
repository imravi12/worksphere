
import { Request, Response } from "express";
import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler";
import ApiError from "../utils/ApiError";
import Task from "../models/Task";
import Project from "../models/Project";
import WorkspaceMember from "../models/WorkspaceMember";
import logActivity from "../utils/logActivity";

const parseOptionalDueDate = (value: unknown): Date | undefined => {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, "Invalid due date");
  }
  return parsed;
};

// CREATE TASK
export const createTask = asyncHandler(
  async (req: Request, res: Response) => {
    const {
      title,
      description = "",
      projectId,
      assignedTo,
      priority = "medium",
      dueDate,
    } = req.body;

    const workspaceId = String(req.params.workspaceId);
    const userId = String(req.userId);

    if (
      !title ||
      typeof title !== "string" ||
      title.trim().length < 2
    ) {
      throw new ApiError(
        400,
        "Task title must be at least 2 characters"
      );
    }

    if (!["low", "medium", "high"].includes(priority)) {
      throw new ApiError(400, "Invalid task priority");
    }

    if (!projectId || !mongoose.Types.ObjectId.isValid(String(projectId))) {
      throw new ApiError(400, "Valid project ID is required");
    }

    const project = await Project.findOne({
      _id: projectId,
      workspace: workspaceId,
    });

    if (!project) {
      throw new ApiError(404, "Project not found in this workspace");
    }

    if (assignedTo) {
      if (!mongoose.Types.ObjectId.isValid(String(assignedTo))) {
        throw new ApiError(400, "Invalid assigned user ID");
      }

      const member = await WorkspaceMember.findOne({
        workspace: workspaceId,
        user: assignedTo,
      });

      if (!member) {
        throw new ApiError(
          400,
          "Assigned user is not a workspace member"
        );
      }
    }

    const parsedDueDate = parseOptionalDueDate(dueDate);

    const task = await Task.create({
      title: title.trim(),
      description,
      project: projectId,
      workspace: workspaceId,
      assignedTo: assignedTo || undefined,
      createdBy: userId,
      priority,
      dueDate: parsedDueDate,
    });

    await logActivity({
      workspaceId,
      actorId: userId,
      action: "task_created",
      description: `created task "${task.title}"`,
      taskId: task._id.toString(),
      projectId: String(projectId),
    });

    if (assignedTo) {
      await logActivity({
        workspaceId,
        actorId: userId,
        action: "task_assigned",
        description: `assigned task "${task.title}"`,
        taskId: task._id.toString(),
        targetUserId: String(assignedTo),
      });
    }

    const populatedTask = await Task.findById(task._id)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .populate("project", "name");

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      task: populatedTask,
    });
  }
);

// GET TASKS WITH SEARCH, FILTERS AND PAGINATION
export const getTasks = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = String(req.params.workspaceId);

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const filter: Record<string, unknown> = {
      workspace: workspaceId,
    };

    // Filter by project
    if (req.query.projectId) {
      const projectIdParam = String(req.query.projectId);
      if (!mongoose.Types.ObjectId.isValid(projectIdParam)) {
        throw new ApiError(400, "Invalid project filter");
      }
      filter.project = projectIdParam;
    }

    // Filter by status
    if (req.query.status) {
      const status = String(req.query.status);

      if (!["todo", "in-progress", "done"].includes(status)) {
        throw new ApiError(400, "Invalid task status");
      }

      filter.status = status;
    }

    // Filter by priority
    if (req.query.priority) {
      const priority = String(req.query.priority);

      if (!["low", "medium", "high"].includes(priority)) {
        throw new ApiError(400, "Invalid task priority");
      }

      filter.priority = priority;
    }

    // Employees can only see their assigned tasks
    if (req.workspaceRole === "employee") {
      filter.assignedTo = req.userId;
    } else if (req.query.assignedTo === "me") {
      filter.assignedTo = req.userId;
    } else if (req.query.assignedTo === "unassigned") {
      filter.assignedTo = null;
    } else if (req.query.assignedTo) {
      const assigneeParam = String(req.query.assignedTo);
      if (!mongoose.Types.ObjectId.isValid(assigneeParam)) {
        throw new ApiError(400, "Invalid assignee filter");
      }
      filter.assignedTo = assigneeParam;
    }

    // Search by title or description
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
            title: {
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

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate("assignedTo", "name email")
        .populate("createdBy", "name email")
        .populate("project", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Task.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      tasks,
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

// UPDATE TASK
export const updateTask = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = String(req.params.workspaceId);
    const userId = String(req.userId);

    const task = await Task.findOne({
      _id: req.params.taskId,
      workspace: workspaceId,
    });

    if (!task) {
      throw new ApiError(404, "Task not found");
    }

    const isEmployee = req.workspaceRole === "employee";

    // EMPLOYEE: Can only update status of assigned tasks
    if (isEmployee) {
      if (task.assignedTo?.toString() !== userId) {
        throw new ApiError(
          403,
          "You can only update your assigned tasks"
        );
      }

      const allowedKeys = Object.keys(req.body);

      if (
        allowedKeys.length !== 1 ||
        allowedKeys[0] !== "status"
      ) {
        throw new ApiError(
          403,
          "Employees can only update task status"
        );
      }

      const { status } = req.body;

      if (!["todo", "in-progress", "done"].includes(status)) {
        throw new ApiError(400, "Invalid task status");
      }

      const oldStatus = task.status;

      task.status = status;
      await task.save();

      if (oldStatus !== status) {
        await logActivity({
          workspaceId,
          actorId: userId,
          action: "task_status_changed",
          description: `changed task "${task.title}" status from ${oldStatus} to ${status}`,
          taskId: task._id.toString(),
        });
      }
    } else {
      // OWNER / MANAGER: Can update task details and assignment
      const {
        title,
        description,
        status,
        priority,
        dueDate,
        assignedTo,
      } = req.body;

      if (title !== undefined) {
        if (
          typeof title !== "string" ||
          title.trim().length < 2
        ) {
          throw new ApiError(
            400,
            "Task title must be at least 2 characters"
          );
        }

        task.title = title.trim();
      }

      if (description !== undefined) {
        task.description = description;
      }

      if (status !== undefined) {
        if (!["todo", "in-progress", "done"].includes(status)) {
          throw new ApiError(400, "Invalid task status");
        }

        task.status = status;
      }

      if (priority !== undefined) {
        if (!["low", "medium", "high"].includes(priority)) {
          throw new ApiError(400, "Invalid task priority");
        }

        task.priority = priority;
      }

      if (dueDate !== undefined) {
        task.dueDate = parseOptionalDueDate(dueDate);
      }

      if (assignedTo !== undefined) {
        if (assignedTo) {
          if (!mongoose.Types.ObjectId.isValid(String(assignedTo))) {
            throw new ApiError(400, "Invalid assigned user ID");
          }

          const member = await WorkspaceMember.findOne({
            workspace: workspaceId,
            user: assignedTo,
          });

          if (!member) {
            throw new ApiError(
              400,
              "Assigned user is not a workspace member"
            );
          }
        }

        const previousAssignee = task.assignedTo?.toString();
        const newAssignee = assignedTo
          ? String(assignedTo)
          : undefined;

        if (previousAssignee !== newAssignee) {
          task.assignedTo = newAssignee as typeof task.assignedTo;

          await logActivity({
            workspaceId,
            actorId: userId,
            action: newAssignee
              ? "task_assigned"
              : "task_unassigned",
            description: newAssignee
              ? `assigned task "${task.title}"`
              : `unassigned task "${task.title}"`,
            taskId: task._id.toString(),
            ...(newAssignee && {
              targetUserId: newAssignee,
            }),
          });
        }
      }

      await task.save();

      await logActivity({
        workspaceId,
        actorId: userId,
        action: "task_updated",
        description: `updated task "${task.title}"`,
        taskId: task._id.toString(),
      });
    }

    const updatedTask = await Task.findById(task._id)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .populate("project", "name");

    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      task: updatedTask,
    });
  }
);

// DELETE TASK
export const deleteTask = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = String(req.params.workspaceId);
    const userId = String(req.userId);

    const task = await Task.findOneAndDelete({
      _id: req.params.taskId,
      workspace: workspaceId,
    });

    if (!task) {
      throw new ApiError(404, "Task not found");
    }

    await logActivity({
      workspaceId,
      actorId: userId,
      action: "task_deleted",
      description: `deleted task "${task.title}"`,
      taskId: task._id.toString(),
    });

    res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  }
);
