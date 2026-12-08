
import { Request, Response, NextFunction } from "express";
import ApiError from "../utils/ApiError";

const allowedOrigin =
  process.env.CLIENT_URL || "http://localhost:5173";

const csrfMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const safeMethods = ["GET", "HEAD", "OPTIONS"];

  if (safeMethods.includes(req.method)) {
    return next();
  }

  const origin = req.get("origin");

  if (!origin || origin !== allowedOrigin) {
    return next(new ApiError(403, "Invalid request origin"));
  }

  next();
};

export default csrfMiddleware;
