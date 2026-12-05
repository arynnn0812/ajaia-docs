import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";

const fmt = (d) => new Date(d).toLocaleString();

export default function DocList({ onOpen }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("owned");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    api.listDocs().then(setData).catch((e) => setError(e.message));
  }, []);

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      const doc = await api.createDoc();
      onOpen(doc.id);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const doc = await api.importFile(file);
      onOpen(doc.id);
    } catch (err) {
      setError(`Import failed: ${err.message}`);
      setBusy(false);
    }
  };

  const docs = data ? data[tab] : [];

  return (
    <div className="page">
      <div className="list-header">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === "owned"} className={tab === "owned" ? "tab active" : "tab"} onClick={() => setTab("owned")}>
            My documents {data && <span className="count">{data.owned.length}</span>}
          </button>
          <button role="tab" aria-selected={tab === "shared"} className={tab === "shared" ? "tab active" : "tab"} onClick={() => setTab("shared")}>
            Shared with me {data && <span className="count">{data.shared.length}</span>}
          </button>
        </div>
        <div className="actions">
          <button className="btn" disabled={busy} onClick={() => fileRef.current?.click()}>Import file</button>
          <button className="btn primary" disabled={busy} onClick={create}>+ New document</button>
          <input ref={fileRef} type="file" accept=".txt,.md" hidden onChange={onFile} />
        </div>
      </div>
      <p className="hint muted">Import supports .txt and .md files up to 1 MB. Each import becomes a new editable document.</p>

      {error && <div className="alert">{error}</div>}
      {!data && !error && <p className="muted">Loading documents…</p>}

      {data && docs.length === 0 && (
        <div className="empty muted">
          {tab === "owned" ? "No documents yet. Create one or import a file." : "Nothing has been shared with you yet."}
        </div>
      )}

      {data && docs.length > 0 && (
        <ul className="doc-list">
          {docs.map((d) => (
            <li key={d.id}>
              <button className="doc-row" onClick={() => onOpen(d.id)}>
                <span className="doc-title">{d.title}</span>
                <span className="muted small">
                  {tab === "shared" && <span className="badge">Shared by {d.owner_name}</span>}
                  {tab === "owned" && <span className="badge owner">Owner</span>}
                  Edited {fmt(d.updated_at)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
