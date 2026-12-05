import { query } from "./db.js";

// Mocked authentication: the client sends the selected demo user's id in the
// x-user-id header. This is NOT secure auth; it only identifies which seeded user
// is acting so that ownership and sharing rules can be enforced on the server.
export async function requireUser(req, res, next) {
  const raw = req.get("x-user-id");
  const id = Number(raw);
  if (!raw || !Number.isInteger(id) || id <= 0) {
    return res.status(401).json({ error: "Sign in first (missing or invalid x-user-id header)" });
  }
  const { rows } = await query("SELECT id, name, email FROM users WHERE id = $1", [id]);
  if (!rows[0]) return res.status(401).json({ error: "Unknown user" });
  req.user = rows[0];
  next();
}
