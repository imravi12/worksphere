
import { Request, Response, NextFunction } from "express";
import WorkspaceMember from "../models/WorkspaceMember";
import ApiError from "../utils/ApiError";

declare global {
  namespace Express {
    interface Request {
      workspaceRole?: "owner" | "manager" | "employee";
    }
  }
}

export const requireWorkspaceMember = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const workspaceId = req.params.workspaceId;
    const userId = req.userId;

    if (!userId) {
      throw new ApiError(401, "Authentication required");
    }

    const membership = await WorkspaceMember.findOne({
      workspace: workspaceId,
      user: userId,
    });

    if (!membership) {
      throw new ApiError(403, "You are not a member of this workspace");
    }

    req.workspaceRole = membership.role;
    next();
  } catch (error) {
    next(error);
  }
};

export const requireManager = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (
    req.workspaceRole !== "owner" &&
    req.workspaceRole !== "manager"
  ) {
    next(new ApiError(403, "Manager permission required"));
    return;
  }

  next();
};
