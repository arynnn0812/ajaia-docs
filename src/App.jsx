import { useEffect, useState } from "react";
import { api, getUserId, setUserId } from "./api.js";
import SignIn from "./components/SignIn.jsx";
import DocList from "./components/DocList.jsx";
import DocPage from "./components/DocPage.jsx";

// Tiny hash router: "#/" = document list, "#/doc/42" = document 42.
// Using the URL means a refresh reopens the same document.
function parseHash() {
  const m = window.location.hash.match(/^#\/doc\/(\d+)$/);
  return m ? Number(m[1]) : null;
}

export default function App() {
  const [users, setUsers] = useState(null);
  const [user, setUser] = useState(null);
  const [docId, setDocId] = useState(parseHash());
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .users()
      .then((list) => {
        setUsers(list);
        const saved = list.find((u) => String(u.id) === getUserId());
        if (saved) setUser(saved);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const onHash = () => setDocId(parseHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const openDoc = (id) => (window.location.hash = `#/doc/${id}`);
  const goHome = () => (window.location.hash = "#/");

  const signIn = (u) => {
    setUserId(u.id);
    setUser(u);
  };
  const signOut = () => {
    setUserId(null);
    setUser(null);
    goHome();
  };

  if (error) return <div className="center error">Could not load the app: {error}</div>;
  if (!users) return <div className="center muted">Loading…</div>;
  if (!user) return <SignIn users={users} onSignIn={signIn} />;

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={goHome}>Ajaia Docs</button>
        <div className="topbar-right">
          <span className="muted">Signed in as <strong>{user.name}</strong> ({user.email})</span>
          <button className="btn" onClick={signOut}>Switch user</button>
        </div>
      </header>
      <main>
        {docId ? (
          <DocPage key={`${user.id}-${docId}`} docId={docId} onBack={goHome} />
        ) : (
          <DocList key={user.id} onOpen={openDoc} />
        )}
      </main>
    </div>
  );
}
