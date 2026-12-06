
import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Parse incoming JSON requests
app.use(express.json());

// Parse URL-encoded data
app.use(express.urlencoded({ extended: true }));

// HTTP request logger
app.use(morgan("dev"));

// Health check API
app.get("/api/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "WorkSphere API is running successfully",
    timestamp: new Date().toISOString(),
  });
});

export default app;
