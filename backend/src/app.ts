
import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes";
import workspaceRoutes from "./routes/workspaceRoutes";
import projectRoutes from "./routes/projectRoutes";
import taskRoutes from "./routes/taskRoutes";

import notFoundMiddleware from "./middleware/notFoundMiddleware";
import errorMiddleware from "./middleware/errorMiddleware";
import activityRoutes from "./routes/activityRoutes";
import csrfMiddleware from "./middleware/csrfMiddleware";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

app.use(csrfMiddleware);

app.use(morgan("dev"));

// Health check
app.get("/api/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "WorkSphere API is running successfully",
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

app.use("/api/workspaces", workspaceRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/activities", activityRoutes);
// 404 middleware - must come after routes
app.use(notFoundMiddleware);

// Centralized error handler - must come last
app.use(errorMiddleware);

export default app;
