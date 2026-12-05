import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../server/app.js";
import { init, query, pool } from "../server/db.js";

// These tests run against the database in DATABASE_URL (use a dev database/branch).
// They create their own documents and delete them afterwards.

let alice, bob, carol;
const createdIds = [];
const as = (user) => ({ "x-user-id": String(user.id) });

beforeAll(async () => {
  await init();
  const { rows } = await query("SELECT id, email FROM users");
  const byEmail = Object.fromEntries(rows.map((u) => [u.email, u]));
  alice = byEmail["alice@demo.com"];
  bob = byEmail["bob@demo.com"];
  carol = byEmail["carol@demo.com"];
});

afterAll(async () => {
  if (createdIds.length) await query("DELETE FROM documents WHERE id = ANY($1)", [createdIds]);
  await pool.end();
});

describe("auth", () => {
  it("rejects document requests without a user", async () => {
    await request(app).get("/api/documents").expect(401);
  });
});

describe("documents and sharing access control", () => {
  let docId;

  it("Alice creates a document", async () => {
    const res = await request(app).post("/api/documents").set(as(alice)).send({ title: "Test plan" }).expect(201);
    docId = res.body.id;
    createdIds.push(docId);
    expect(res.body.title).toBe("Test plan");
    expect(res.body.is_owner).toBe(true);
  });

  it("Bob cannot read or edit Alice's private document (404)", async () => {
    await request(app).get(`/api/documents/${docId}`).set(as(bob)).expect(404);
    await request(app).patch(`/api/documents/${docId}`).set(as(bob)).send({ content: "<p>hack</p>" }).expect(404);
  });

  it("Alice shares the document with Bob", async () => {
    const res = await request(app)
      .post(`/api/documents/${docId}/shares`)
      .set(as(alice))
      .send({ email: "BOB@demo.com" })
      .expect(201);
    expect(res.body.map((u) => u.email)).toContain("bob@demo.com");
  });

  it("Bob sees it under 'shared', can read it and edit it", async () => {
    const list = await request(app).get("/api/documents").set(as(bob)).expect(200);
    expect(list.body.shared.map((d) => d.id)).toContain(docId);
    expect(list.body.owned.map((d) => d.id)).not.toContain(docId);

    const doc = await request(app).get(`/api/documents/${docId}`).set(as(bob)).expect(200);
    expect(doc.body.is_owner).toBe(false);

    const html = "<h1>Heading</h1><p><strong>bold</strong> <em>italic</em> <u>under</u></p><ul><li><p>item</p></li></ul>";
    await request(app).patch(`/api/documents/${docId}`).set(as(bob)).send({ content: html }).expect(200);
    const reread = await request(app).get(`/api/documents/${docId}`).set(as(alice)).expect(200);
    expect(reread.body.content).toBe(html); // formatting persisted as stored
  });

  it("Bob cannot share or view sharing for Alice's document (403)", async () => {
    await request(app).post(`/api/documents/${docId}/shares`).set(as(bob)).send({ email: "carol@demo.com" }).expect(403);
    await request(app).get(`/api/documents/${docId}/shares`).set(as(bob)).expect(403);
  });

  it("Carol still cannot access it (404)", async () => {
    await request(app).get(`/api/documents/${docId}`).set(as(carol)).expect(404);
  });

  it("rejects an empty title (400) and keeps the old one", async () => {
    const res = await request(app).patch(`/api/documents/${docId}`).set(as(alice)).send({ title: "   " }).expect(400);
    expect(res.body.error).toMatch(/empty/i);
    const doc = await request(app).get(`/api/documents/${docId}`).set(as(alice)).expect(200);
    expect(doc.body.title).toBe("Test plan");
  });

  it("rejects sharing with an unknown email (404) and with yourself (400)", async () => {
    await request(app).post(`/api/documents/${docId}/shares`).set(as(alice)).send({ email: "nobody@demo.com" }).expect(404);
    await request(app).post(`/api/documents/${docId}/shares`).set(as(alice)).send({ email: "alice@demo.com" }).expect(400);
  });
});

describe("file import", () => {
  it("imports a .md file as a new formatted document", async () => {
    const md = "# Notes\n\nSome **bold** text\n\n- one\n- two\n\n<script>alert(1)</script>";
    const res = await request(app)
      .post("/api/documents/import")
      .set(as(alice))
      .attach("file", Buffer.from(md), "meeting-notes.md")
      .expect(201);
    createdIds.push(res.body.id);
    expect(res.body.title).toBe("meeting-notes");
    expect(res.body.content).toContain("<h1>Notes</h1>");
    expect(res.body.content).toContain("<strong>bold</strong>");
    expect(res.body.content).toContain("<li>one</li>");
    expect(res.body.content).not.toContain("<script>");
  });

  it("imports a .txt file with escaped text", async () => {
    const res = await request(app)
      .post("/api/documents/import")
      .set(as(alice))
      .attach("file", Buffer.from("Line 1 <b>x</b>\nLine 2\n\nPara 2"), "todo.txt")
      .expect(201);
    createdIds.push(res.body.id);
    expect(res.body.content).toBe("<p>Line 1 &lt;b&gt;x&lt;/b&gt;<br>Line 2</p><p>Para 2</p>");
  });

  it("rejects unsupported file types (400)", async () => {
    const res = await request(app)
      .post("/api/documents/import")
      .set(as(alice))
      .attach("file", Buffer.from("%PDF-1.4"), "report.pdf")
      .expect(400);
    expect(res.body.error).toMatch(/unsupported/i);
  });

  it("rejects files over 1 MB (413)", async () => {
    await request(app)
      .post("/api/documents/import")
      .set(as(alice))
      .attach("file", Buffer.alloc(1024 * 1024 + 1, "a"), "big.txt")
      .expect(413);
  });
});
