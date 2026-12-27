
import { Request, Response, NextFunction } from "express";
import ApiError from "../utils/ApiError";

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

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

  if (!origin || !allowedOrigins.includes(origin)) {
    return next(new ApiError(403, "Invalid request origin"));
  }

  next();
};

export default csrfMiddleware;
