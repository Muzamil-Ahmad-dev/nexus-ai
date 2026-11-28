 import express from "express";
import cors from "cors";

import chatRoutes from "./modules/chat/chat.routes.js";

import memoryRoutes from "./modules/memory/memory.routes.js";

import structuredRoutes from "./modules/structured/structured.routes.js";

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

app.use(
  express.json({
    limit: "512kb",
  })
);

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Nexus AI API is running",
  });
});

app.use("/api/chat", chatRoutes);

app.use("/api/memory", memoryRoutes);

app.use("/api/structured", structuredRoutes);

export default app;