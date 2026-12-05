import path from "node:path";
import { Marked } from "marked";

export const ALLOWED_EXTENSIONS = [".txt", ".md"];
export const MAX_UPLOAD_BYTES = 1024 * 1024; // 1 MB

const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Raw HTML inside Markdown is escaped (shown as text), not rendered.
const marked = new Marked({
  renderer: {
    html(token) {
      return escapeHtml(token.text);
    },
  },
});

export function fileToDocument(originalName, buffer) {
  const ext = path.extname(originalName).toLowerCase();
  const text = buffer.toString("utf8").replace(/\r\n/g, "\n");
  const title = (path.basename(originalName, path.extname(originalName)).trim() || "Imported document").slice(0, 200);

  let content;
  if (ext === ".md") {
    content = marked.parse(text);
  } else {
    // Plain text: blank lines separate paragraphs, single newlines become <br>.
    content = text
      .split(/\n{2,}/)
      .map((para) => para.trim())
      .filter(Boolean)
      .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`)
      .join("");
  }
  return { title, content };
}
