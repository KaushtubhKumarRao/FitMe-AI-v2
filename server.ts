import dotenv from "dotenv";
dotenv.config({ override: true });

//temperary
// console.log("JWT =", process.env.JWT_SECRET);

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required");
}

const JWT_SECRET = process.env.JWT_SECRET;

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import apiRouter from "./server/routes/api";
import { DBService } from "./server/services/dbService";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // 1. JSON parsing middleware for handling API payloads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // 2. Connect DB (MongoDB or Local Fallback) on initialization
  await DBService.connect();

  // 3. Mount Backend API Routes
  app.use("/api", apiRouter);

  // 4. Vite Dev Middleware / Production Static Asset routing
  if (process.env.NODE_ENV !== "production") {
    console.log("Vite launching in development middleware mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Vite launching in production compiled asset serving mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FitTrack server successfully listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Critical server launch failure", err);
});
