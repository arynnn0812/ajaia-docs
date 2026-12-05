export default function SignIn({ users, onSignIn }) {
  return (
    <div className="center">
      <div className="card signin">
        <h1>Ajaia Docs</h1>
        <p className="muted">
          Demo sign-in: pick a seeded user. (Mocked auth for this exercise, no passwords.)
        </p>
        <div className="user-list">
          {users.map((u) => (
            <button key={u.id} className="btn user-btn" onClick={() => onSignIn(u)}>
              <strong>{u.name}</strong>
              <span className="muted">{u.email}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
