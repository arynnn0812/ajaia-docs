import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function ShareDialog({ docId, onClose }) {
  const [shares, setShares] = useState(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.listShares(docId).then(setShares).catch((e) => setError(e.message));
  }, [docId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return setError("Enter an email address");
    setBusy(true);
    setError("");
    try {
      setShares(await api.share(docId, email.trim()));
      setEmail("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (userId) => {
    setError("");
    try {
      setShares(await api.unshare(docId, userId));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal" role="dialog" aria-modal="true" aria-label="Share document" onClick={(e) => e.stopPropagation()}>
        <h2>Share document</h2>
        <p className="muted small">People you add can open and edit this document. Only you (the owner) can manage access.</p>
        <form onSubmit={submit} className="share-form">
          <input
            type="email"
            placeholder="bob@demo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Email to share with"
            autoFocus
          />
          <button className="btn primary" disabled={busy}>{busy ? "Sharing…" : "Share"}</button>
        </form>
        {error && <div className="alert">{error}</div>}
        <h3>People with access</h3>
        {!shares && !error && <p className="muted">Loading…</p>}
        {shares && shares.length === 0 && <p className="muted">Only you.</p>}
        {shares && shares.length > 0 && (
          <ul className="share-list">
            {shares.map((u) => (
              <li key={u.id}>
                <span><strong>{u.name}</strong> <span className="muted">{u.email}</span> · Can edit</span>
                <button className="btn link" onClick={() => remove(u.id)}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
