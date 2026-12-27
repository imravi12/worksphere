
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { createHash, randomBytes, timingSafeEqual } from "crypto";

import User from "../models/User";
import Workspace from "../models/Workspace";
import WorkspaceMember from "../models/WorkspaceMember";
import Project from "../models/Project";
import Task from "../models/Task";
import Activity from "../models/Activity";
import ApiError from "../utils/ApiError";
import asyncHandler from "../utils/asyncHandler";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/token";
import { registerSchema, loginSchema } from "../utils/authValidation";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite:
    process.env.NODE_ENV === "production"
      ? ("none" as const)
      : ("lax" as const),
};

const hashToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

const compareTokenHashes = (
  storedHash: string,
  incomingHash: string
): boolean => {
  const storedBuffer = Buffer.from(storedHash, "hex");
  const incomingBuffer = Buffer.from(incomingHash, "hex");

  if (
    storedBuffer.length !== 32 ||
    incomingBuffer.length !== 32
  ) {
    return false;
  }

  return timingSafeEqual(storedBuffer, incomingBuffer);
};

const createAuthTokens = (userId: string) => {
  const accessToken = generateAccessToken(userId);
  const refreshToken = generateRefreshToken(userId);

  return {
    accessToken,
    refreshToken,
    refreshTokenHash: hashToken(refreshToken),
  };
};

const setAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string
) => {
  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000,
    path: "/",
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/api/auth",
  });
};

export const register = asyncHandler(
  async (req: Request, res: Response) => {
    const result = registerSchema.safeParse(req.body);

    if (!result.success) {
      throw new ApiError(400, result.error.issues[0].message);
    }

    const { name, email, password } = result.data;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new ApiError(409, "Email is already registered");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    const tokens = createAuthTokens(user._id.toString());

    user.refreshTokenHash = tokens.refreshTokenHash;
    await user.save();

    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  }
);

export const login = asyncHandler(
  async (req: Request, res: Response) => {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      throw new ApiError(400, result.error.issues[0].message);
    }

    const { email, password } = result.data;

    const user = await User.findOne({ email }).select(
      "+password +refreshTokenHash"
    );

    if (!user) {
      throw new ApiError(401, "Invalid email or password");
    }

    const passwordMatched = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatched) {
      throw new ApiError(401, "Invalid email or password");
    }

    if (user.status !== "active") {
      throw new ApiError(403, "Your account is suspended");
    }

    const tokens = createAuthTokens(user._id.toString());

    user.refreshTokenHash = tokens.refreshTokenHash;
    await user.save();

    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  }
);

export const refresh = asyncHandler(
  async (req: Request, res: Response) => {
    const token = req.cookies?.refreshToken;

    if (!token) {
      throw new ApiError(401, "Refresh token is missing");
    }

    let decoded;

    try {
      decoded = verifyRefreshToken(token);
    } catch {
      throw new ApiError(401, "Invalid or expired refresh token");
    }

    const incomingHash = hashToken(token);

    const user = await User.findById(decoded.userId).select(
      "+refreshTokenHash"
    );

    if (
      !user ||
      user.status !== "active" ||
      !user.refreshTokenHash ||
      !compareTokenHashes(user.refreshTokenHash, incomingHash)
    ) {
      throw new ApiError(401, "Refresh token is invalid or has been revoked");
    }

    const tokens = createAuthTokens(user._id.toString());

    // Atomically replace the old refresh-token hash.
    const updateResult = await User.updateOne(
      {
        _id: user._id,
        refreshTokenHash: incomingHash,
        status: "active",
      },
      {
        $set: {
          refreshTokenHash: tokens.refreshTokenHash,
        },
      }
    );

    if (updateResult.modifiedCount !== 1) {
      throw new ApiError(401, "Refresh token has already been used");
    }

    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
    });
  }
);

export const logout = asyncHandler(
  async (req: Request, res: Response) => {
    const token = req.cookies?.refreshToken;

    if (token) {
      await User.updateOne(
        {
          refreshTokenHash: hashToken(token),
        },
        {
          $unset: {
            refreshTokenHash: 1,
          },
        }
      );
    }

    res.clearCookie("accessToken", {
      ...cookieOptions,
      path: "/",
    });

    res.clearCookie("refreshToken", {
      ...cookieOptions,
      path: "/api/auth",
    });

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  }
);

export const getMe = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await User.findById(req.userId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        status: user.status,
      },
    });
  }
);

const ensureDemoWorkspace = async () => {
  const findOrCreateDemoUser = async (name: string, email: string) => {
    let user = await User.findOne({ email });
    if (!user) {
      const randomPassword = await bcrypt.hash(
        randomBytes(24).toString("hex"),
        10
      );
      user = await User.create({
        name,
        email,
        password: randomPassword,
      });
    }
    return user;
  };

  const [manager, employee] = await Promise.all([
    findOrCreateDemoUser("Demo Manager", "demo.manager@worksphere.app"),
    findOrCreateDemoUser("Demo Employee", "demo.employee@worksphere.app"),
  ]);

  let workspace = await Workspace.findOne({
    owner: manager._id,
    name: "Acme Product Studio",
  });

  if (!workspace) {
    workspace = await Workspace.create({
      name: "Acme Product Studio",
      description: "Sample multi-tenant workspace for exploring WorkSphere",
      owner: manager._id,
    });
  }

  await WorkspaceMember.updateOne(
    { workspace: workspace._id, user: manager._id },
    { $setOnInsert: { role: "owner" } },
    { upsert: true }
  );

  await WorkspaceMember.updateOne(
    { workspace: workspace._id, user: employee._id },
    { $setOnInsert: { role: "employee" } },
    { upsert: true }
  );

  const existingProjects = await Project.countDocuments({
    workspace: workspace._id,
  });

  if (existingProjects === 0) {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const [p1, p2, p3] = await Project.create([
      {
        name: "WorkSphere Web Portal",
        description:
          "Customer-facing SaaS dashboard with RBAC, analytics, and task workflows.",
        status: "active",
        workspace: workspace._id,
        createdBy: manager._id,
        dueDate: new Date(now + 12 * dayMs),
      },
      {
        name: "Mobile App v2",
        description:
          "Cross-platform iOS & Android companion app for real-time task updates.",
        status: "planning",
        workspace: workspace._id,
        createdBy: manager._id,
        dueDate: new Date(now + 25 * dayMs),
      },
      {
        name: "API Security Audit",
        description:
          "Token rotation, rate limiting, and query validation hardening.",
        status: "completed",
        workspace: workspace._id,
        createdBy: manager._id,
        dueDate: new Date(now - 2 * dayMs),
      },
    ]);

    const tasks = await Task.create([
      {
        title: "Design onboarding checklist flow",
        description: "Guide new workspace owners through project setup.",
        workspace: workspace._id,
        project: p1._id,
        createdBy: manager._id,
        assignedTo: employee._id,
        status: "in-progress",
        priority: "high",
        dueDate: new Date(now + 2 * dayMs),
      },
      {
        title: "Implement CSV activity export",
        description: "Allow managers to export workspace audit logs.",
        workspace: workspace._id,
        project: p1._id,
        createdBy: manager._id,
        assignedTo: employee._id,
        status: "todo",
        priority: "medium",
        dueDate: new Date(now + 5 * dayMs),
      },
      {
        title: "Set up push notification triggers",
        description: "Notify assignees when task status or priority changes.",
        workspace: workspace._id,
        project: p2._id,
        createdBy: manager._id,
        assignedTo: employee._id,
        status: "todo",
        priority: "high",
        dueDate: new Date(now + 9 * dayMs),
      },
      {
        title: "Verify JWT refresh token rotation",
        description: "Test atomic single-use refresh token replacement.",
        workspace: workspace._id,
        project: p3._id,
        createdBy: manager._id,
        assignedTo: manager._id,
        status: "done",
        priority: "high",
        dueDate: new Date(now - 3 * dayMs),
      },
      {
        title: "Audit workspace RBAC routes",
        description: "Ensure employees can only update assigned task status.",
        workspace: workspace._id,
        project: p3._id,
        createdBy: manager._id,
        assignedTo: employee._id,
        status: "done",
        priority: "medium",
        dueDate: new Date(now - 1 * dayMs),
      },
    ]);

    await Activity.create([
      {
        workspace: workspace._id,
        actor: manager._id,
        action: "project_created",
        description: `created project "${p1.name}"`,
        project: p1._id,
      },
      {
        workspace: workspace._id,
        actor: manager._id,
        action: "member_added",
        description: `added ${employee.name} as a employee`,
        targetUser: employee._id,
      },
      {
        workspace: workspace._id,
        actor: manager._id,
        action: "task_assigned",
        description: `assigned task "${tasks[0].title}"`,
        task: tasks[0]._id,
        targetUser: employee._id,
      },
      {
        workspace: workspace._id,
        actor: employee._id,
        action: "task_status_changed",
        description: `changed task "${tasks[4].title}" status from in-progress to done`,
        task: tasks[4]._id,
      },
    ]);
  }

  return { manager, employee };
};

export const demoLogin = asyncHandler(
  async (req: Request, res: Response) => {
    const role = req.body?.role === "employee" ? "employee" : "manager";
    const { manager, employee } = await ensureDemoWorkspace();
    const user = role === "employee" ? employee : manager;

    const tokens = createAuthTokens(user._id.toString());
    user.refreshTokenHash = tokens.refreshTokenHash;
    await user.save();

    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    res.status(200).json({
      success: true,
      message: `Signed in as ${user.name}`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  }
);
