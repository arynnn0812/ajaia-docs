import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { query } from "../db.js";
import { ALLOWED_EXTENSIONS, MAX_UPLOAD_BYTES, fileToDocument } from "../importFile.js";

const router = Router();

const titleSchema = z.string().trim().min(1, "Title cannot be empty").max(200, "Title is too long (max 200 characters)");
const createSchema = z.object({ title: titleSchema.optional() });
const updateSchema = z
  .object({
    title: titleSchema.optional(),
    content: z.string().max(500_000, "Document is too large").optional(),
  })
  .refine((v) => v.title !== undefined || v.content !== undefined, { message: "Nothing to update" });
const shareSchema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email") });

const firstError = (result) => result.error.issues[0]?.message || "Invalid request";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      const err = new Error(`Unsupported file type "${ext || "none"}". Supported: ${ALLOWED_EXTENSIONS.join(", ")}`);
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const DOC_FIELDS = `d.id, d.title, d.content, d.owner_id, d.created_at, d.updated_at,
  u.name AS owner_name, u.email AS owner_email, (d.owner_id = $2) AS is_owner`;

// Loads the document only if the current user owns it or it is shared with them.
// Anyone else gets 404, so the API never reveals that a document exists.
async function loadDocWithAccess(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(404).json({ error: "Document not found" });
  const { rows } = await query(
    `SELECT ${DOC_FIELDS}
       FROM documents d JOIN users u ON u.id = d.owner_id
      WHERE d.id = $1
        AND (d.owner_id = $2 OR EXISTS (
              SELECT 1 FROM document_shares s WHERE s.document_id = d.id AND s.user_id = $2))`,
    [id, req.user.id]
  );
  if (!rows[0]) return res.status(404).json({ error: "Document not found" });
  req.doc = rows[0];
  next();
}

function requireOwner(req, res, next) {
  if (!req.doc.is_owner) return res.status(403).json({ error: "Only the owner can manage sharing" });
  next();
}

async function listShares(documentId) {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, s.created_at
       FROM document_shares s JOIN users u ON u.id = s.user_id
      WHERE s.document_id = $1 ORDER BY s.created_at`,
    [documentId]
  );
  return rows;
}

router.get("/", async (req, res) => {
  const owned = await query(
    `SELECT id, title, updated_at FROM documents WHERE owner_id = $1 ORDER BY updated_at DESC`,
    [req.user.id]
  );
  const shared = await query(
    `SELECT d.id, d.title, d.updated_at, u.name AS owner_name, u.email AS owner_email
       FROM document_shares s
       JOIN documents d ON d.id = s.document_id
       JOIN users u ON u.id = d.owner_id
      WHERE s.user_id = $1 ORDER BY d.updated_at DESC`,
    [req.user.id]
  );
  res.json({ owned: owned.rows, shared: shared.rows });
});

router.post("/", async (req, res) => {
  const parsed = createSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: firstError(parsed) });
  const { rows } = await query(
    `INSERT INTO documents (owner_id, title, content) VALUES ($1, $2, '') RETURNING id`,
    [req.user.id, parsed.data.title ?? "Untitled document"]
  );
  res.status(201).json(await getDoc(rows[0].id, req.user.id));
});

// Must be registered before "/:id" routes so "import" is not treated as an id.
router.post("/import", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded (form field name must be 'file')" });
  if (req.file.size === 0) return res.status(400).json({ error: "The file is empty" });
  const { title, content } = fileToDocument(req.file.originalname, req.file.buffer);
  if (!content.trim()) return res.status(400).json({ error: "The file has no readable content" });
  const { rows } = await query(
    `INSERT INTO documents (owner_id, title, content) VALUES ($1, $2, $3) RETURNING id`,
    [req.user.id, title, content]
  );
  res.status(201).json(await getDoc(rows[0].id, req.user.id));
});

router.get("/:id", loadDocWithAccess, (req, res) => res.json(req.doc));

router.patch("/:id", loadDocWithAccess, async (req, res) => {
  const parsed = updateSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: firstError(parsed) });
  const { title, content } = parsed.data;
  await query(
    `UPDATE documents
        SET title = COALESCE($2, title), content = COALESCE($3, content), updated_at = now()
      WHERE id = $1`,
    [req.doc.id, title ?? null, content ?? null]
  );
  res.json(await getDoc(req.doc.id, req.user.id));
});

router.get("/:id/shares", loadDocWithAccess, requireOwner, async (req, res) => {
  res.json(await listShares(req.doc.id));
});

router.post("/:id/shares", loadDocWithAccess, requireOwner, async (req, res) => {
  const parsed = shareSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: firstError(parsed) });
  const { rows } = await query("SELECT id FROM users WHERE email = $1", [parsed.data.email]);
  const target = rows[0];
  if (!target) return res.status(404).json({ error: "No user with that email" });
  if (target.id === req.user.id) return res.status(400).json({ error: "You already own this document" });
  await query(
    `INSERT INTO document_shares (document_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [req.doc.id, target.id]
  );
  res.status(201).json(await listShares(req.doc.id));
});

router.delete("/:id/shares/:userId", loadDocWithAccess, requireOwner, async (req, res) => {
  await query("DELETE FROM document_shares WHERE document_id = $1 AND user_id = $2", [
    req.doc.id,
    Number(req.params.userId) || 0,
  ]);
  res.json(await listShares(req.doc.id));
});

async function getDoc(id, userId) {
  const { rows } = await query(
    `SELECT ${DOC_FIELDS} FROM documents d JOIN users u ON u.id = d.owner_id WHERE d.id = $1`,
    [id, userId]
  );
  return rows[0];
}

export default router;
