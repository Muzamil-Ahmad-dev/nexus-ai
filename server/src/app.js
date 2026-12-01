import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import chatRoutes from "./modules/chat/chat.routes.js";
import memoryRoutes from "./modules/memory/memory.routes.js";
import structuredRoutes from "./modules/structured/structured.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import conversationRoutes from "./modules/conversations/conversation.routes.js";
import taskPlanRoutes from "./modules/taskPlans/taskPlan.routes.js";
import documentRoutes from "./modules/documents/document.routes.js";

import {
  requireAuth,
} from "./middlewares/auth.middleware.js";

import {
  protectCSRF,
} from "./middlewares/csrf.middleware.js";

const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json({ limit: "512kb" }));

app.use(cookieParser());

app.use("/api", protectCSRF);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Nexus AI API is running",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Protected AI routes
app.use("/api/chat", requireAuth, chatRoutes);

app.use("/api/memory", requireAuth, memoryRoutes);

app.use("/api/structured", requireAuth, structuredRoutes);

app.use(
  "/api/conversations",
  requireAuth,
  conversationRoutes
);

app.use(
  "/api/task-plans",
  requireAuth,
  taskPlanRoutes
);

app.use(
  "/api/documents",
  requireAuth,
  documentRoutes
);

export default app;
