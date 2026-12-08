
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { createHash, timingSafeEqual } from "crypto";

import User from "../models/User";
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
