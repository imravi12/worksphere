
import { Request, Response, NextFunction } from "express";
import ApiError from "../utils/ApiError";

const notFoundMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  next(
    new ApiError(
      404,
      `Route not found: ${req.originalUrl}`
    )
  );
};

export default notFoundMiddleware;
