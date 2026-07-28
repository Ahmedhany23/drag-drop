import express from "express";
import dotenv from "dotenv";
import cors from 'cors';
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.route";
import listRoutes from "./routes/list.route";
import projectRoutes from "./routes/project.route";

dotenv.config();
const app = express();

app.use(cookieParser());

app.use(cors({
  origin: "http://localhost:3000",
  credentials: true,
}));

// Middleware
app.use(express.json());
app.use("/api/auth", authRoutes);

app.use("/api/lists", listRoutes);
app.use("/api/projects", projectRoutes);

app.get("/", (req, res) => {
  res.send("Hello World");
});

export default app;
