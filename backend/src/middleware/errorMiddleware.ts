
import {
  Request,
  Response,
  NextFunction,
} from "express";
import mongoose from "mongoose";

import ApiError from "../utils/ApiError";

interface MongoErrorLike extends Error {
  code?: number;
}

const errorMiddleware = (
  err: MongoErrorLike,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = err instanceof ApiError ? err.statusCode : 500;
  let message = err.message || "Internal Server Error";

  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    const firstIssue = Object.values(err.errors)[0];
    message = firstIssue?.message || "Validation error";
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "Duplicate resource already exists";
  } else if (statusCode === 500 && process.env.NODE_ENV === "production") {
    message = "Internal Server Error";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  });
};

export default errorMiddleware;
