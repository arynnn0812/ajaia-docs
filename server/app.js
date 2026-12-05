import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import express from "express";
import multer from "multer";
import { query } from "./db.js";
import { requireUser } from "./auth.js";
import documentsRouter from "./routes/documents.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.get("/api/users", async (req, res) => {
  const { rows } = await query("SELECT id, name, email FROM users ORDER BY id");
  res.json(rows);
});

app.use("/api/documents", requireUser, documentsRouter);

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

// Serve the built React app in production (one deployable service).
const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/.*/, (req, res) => res.sendFile(path.join(distDir, "index.html")));
}

// Central error handler (Express 5 forwards async errors here automatically).
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message = err.code === "LIMIT_FILE_SIZE" ? "File is too large (max 1 MB)" : err.message;
    return res.status(status).json({ error: message });
  }
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Request is too large" });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body" });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

export default app;
