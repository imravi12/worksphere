
import { Request, Response, NextFunction } from "express";
import ApiError from "../utils/ApiError";
import { verifyAccessToken } from "../utils/token";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

const authMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  try {
    const token = req.cookies?.accessToken;

    if (!token) {
      throw new ApiError(401, "Authentication required");
    }

    const decoded = verifyAccessToken(token);

    req.userId = decoded.userId as string;

    next();
  } catch {
    next(new ApiError(401, "Invalid or expired access token"));
  }
};

export default authMiddleware;
