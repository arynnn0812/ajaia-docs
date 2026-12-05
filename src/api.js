const USER_KEY = "ajaia.userId";

export const getUserId = () => localStorage.getItem(USER_KEY);
export const setUserId = (id) => (id ? localStorage.setItem(USER_KEY, String(id)) : localStorage.removeItem(USER_KEY));

async function request(path, { method = "GET", body, formData } = {}) {
  const headers = {};
  const userId = getUserId();
  if (userId) headers["x-user-id"] = userId;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new Error("Network error: could not reach the server");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  users: () => request("/api/users"),
  listDocs: () => request("/api/documents"),
  createDoc: (title) => request("/api/documents", { method: "POST", body: title ? { title } : {} }),
  getDoc: (id) => request(`/api/documents/${id}`),
  updateDoc: (id, patch) => request(`/api/documents/${id}`, { method: "PATCH", body: patch }),
  importFile: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return request("/api/documents/import", { method: "POST", formData: fd });
  },
  listShares: (id) => request(`/api/documents/${id}/shares`),
  share: (id, email) => request(`/api/documents/${id}/shares`, { method: "POST", body: { email } }),
  unshare: (id, userId) => request(`/api/documents/${id}/shares/${userId}`, { method: "DELETE" }),
};
