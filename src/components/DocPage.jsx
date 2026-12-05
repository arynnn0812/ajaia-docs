import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import Editor from "./Editor.jsx";
import ShareDialog from "./ShareDialog.jsx";

const SAVE_DELAY_MS = 1000;
const STATUS_TEXT = { saved: "All changes saved", unsaved: "Unsaved changes…", saving: "Saving…", error: "Save failed" };

// This component is keyed by docId in App, so each document gets a fresh instance.
// Pending autosaves always use the docId captured here and are flushed on unmount,
// so content can never be written into a different document.
export default function DocPage({ docId, onBack }) {
  const [doc, setDoc] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState("");
  const [status, setStatus] = useState("saved");
  const [saveError, setSaveError] = useState("");
  const [sharing, setSharing] = useState(false);

  const pending = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    api
      .getDoc(docId)
      .then((d) => {
        setDoc(d);
        setTitle(d.title);
      })
      .catch((e) => setLoadError(e.status === 404 ? "This document doesn't exist or you don't have access to it." : e.message));
  }, [docId]);

  // Saves run one at a time (chained), so an older save can never finish after a newer one
  // and overwrite it on a slow connection.
  const saveChain = useRef(Promise.resolve());

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    saveChain.current = saveChain.current.then(async () => {
      if (pending.current === null) return;
      const content = pending.current;
      pending.current = null;
      setStatus("saving");
      try {
        await api.updateDoc(docId, { content });
        // Only mark saved if nothing new was typed while the request was in flight.
        setStatus(pending.current === null ? "saved" : "unsaved");
        setSaveError("");
      } catch (e) {
        if (pending.current === null) pending.current = content; // keep it for a retry
        setStatus("error");
        setSaveError(e.message);
      }
    });
    return saveChain.current;
  }, [docId]);

  const onChange = (html) => {
    pending.current = html;
    setStatus("unsaved");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  // Save anything pending when leaving the document; warn on tab close.
  useEffect(() => {
    const beforeUnload = (e) => {
      if (pending.current !== null) {
        flush();
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      flush();
    };
  }, [flush]);

  const saveTitle = async () => {
    const next = title.trim();
    if (!next) {
      setTitleError("Title cannot be empty");
      setTitle(doc.title);
      return;
    }
    setTitleError("");
    if (next === doc.title) return;
    try {
      const updated = await api.updateDoc(docId, { title: next });
      setDoc((d) => ({ ...d, title: updated.title }));
      setTitle(updated.title);
    } catch (e) {
      setTitleError(e.message);
      setTitle(doc.title);
    }
  };

  if (loadError)
    return (
      <div className="page">
        <div className="alert">{loadError}</div>
        <button className="btn" onClick={onBack}>← Back to documents</button>
      </div>
    );
  if (!doc) return <div className="page muted">Loading document…</div>;

  return (
    <div className="page doc-page">
      <div className="doc-header">
        <button className="btn link" onClick={onBack}>← Documents</button>
        <div className="title-wrap">
          <input
            className="title-input"
            value={title}
            maxLength={200}
            aria-label="Document title"
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          />
          {titleError && <span className="field-error">{titleError}</span>}
        </div>
        <span className={`status ${status}`} title={saveError}>
          {STATUS_TEXT[status]}
          {status === "error" && (
            <button className="btn link" onClick={flush}>Retry</button>
          )}
        </span>
        {doc.is_owner ? (
          <button className="btn primary" onClick={() => setSharing(true)}>Share</button>
        ) : (
          <span className="badge">Shared by {doc.owner_name}</span>
        )}
      </div>
      <Editor initialContent={doc.content} onChange={onChange} />
      {sharing && <ShareDialog docId={doc.id} onClose={() => setSharing(false)} />}
    </div>
  );
}
