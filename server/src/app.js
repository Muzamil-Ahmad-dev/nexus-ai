 import express from "express";
import cors from "cors";

import chatRoutes from "./modules/chat/chat.routes.js";

import memoryRoutes from "./modules/memory/memory.routes.js";

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

app.use(express.json({ limit: "512kb" }));

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Nexus AI API is running",
  });
});

// Chat routes
app.use("/api/chat", chatRoutes);

// Memory routes
app.use("/api/memory", memoryRoutes);

export default app;
