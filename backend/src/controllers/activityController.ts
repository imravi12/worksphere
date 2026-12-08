
import { Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import Activity, { ActivityAction } from "../models/Activity";

const validActions: ActivityAction[] = [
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
];

export const getActivities = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = String(req.params.workspaceId);

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const filter: Record<string, unknown> = {
      workspace: workspaceId,
    };

    if (req.query.action) {
      const action = String(req.query.action);

      if (!validActions.includes(action as ActivityAction)) {
        return res.status(400).json({
          success: false,
          message: "Invalid activity filter",
        });
      }

      filter.action = action;
    }

    if (req.query.search) {
      const search = String(req.query.search).trim().slice(0, 100);

      if (search) {
        filter.description = {
          $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
          $options: "i",
        };
      }
    }

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .populate("actor", "name email")
        .populate("targetUser", "name email")
        .populate("project", "name")
        .populate("task", "title")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Activity.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      activities,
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
