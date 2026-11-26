 import express from "express";
import cors from "cors";
import chatRoutes from "./modules/chat/chat.routes.js";

const app = express();

app.use(cors({
  origin: "http://localhost:5173"
}));

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Nexus AI API is running",
  });
});

app.use("/api/chat", chatRoutes);

export default app;