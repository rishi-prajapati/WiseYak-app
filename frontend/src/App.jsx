import { useState, useEffect } from "react";

const API = "/api";

const DEPARTMENTS = ["Engineering", "Product", "Design", "Marketing", "HR", "Finance", "Operations"];

function Avatar({ src, name, size = 48 }) {
  const initials = name ? name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "?";
  const colors = ["0D9488", "065A82", "1C7293", "02C39A", "6366F1", "EC4899", "F59E0B"];
  const color = colors[name ? name.charCodeAt(0) % colors.length : 0];
  if (src) return (
    <img src={src} alt={name} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", border: "2px solid #e2e8f0" }} />
  );
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: `#${color}`, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: size * 0.35, flexShrink: 0 }}>
      {initials}
    </div>
  );
}

function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 16, padding: 32, width: "100%", maxWidth: 480, position: "relative", boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
        <button onClick={onClose} style={{ position: "absolute", top: 16, right: 16, background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}>✕</button>
        {children}
      </div>
    </div>
  );
}

function UserForm({ initial, onSubmit, onClose, loading }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", department: "", ...initial });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(initial?.profile_picture || null);

  function handleFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const fd = new FormData();
    fd.append("name", form.name);
    fd.append("email", form.email);
    if (form.phone) fd.append("phone", form.phone);
    if (form.department) fd.append("department", form.department);
    if (file) fd.append("profile_picture", file);
    onSubmit(fd);
  }

  const inp = (label, key, type = "text", required = false) => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 }}>{label}{required && <span style={{ color: "#ef4444" }}> *</span>}</label>
      <input type={type} value={form[key] || ""} onChange={e => setForm({ ...form, [key]: e.target.value })} required={required}
        style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 14, outline: "none", boxSizing: "border-box", transition: "border 0.2s" }}
        onFocus={e => e.target.style.borderColor = "#065A82"} onBlur={e => e.target.style.borderColor = "#e2e8f0"} />
    </div>
  );

  return (
    <form onSubmit={handleSubmit}>
      <h2 style={{ margin: "0 0 24px", color: "#0f172a", fontSize: 20 }}>{initial?.id ? "Edit User" : "Add New User"}</h2>

      {/* Avatar upload */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
        <Avatar src={preview} name={form.name} size={64} />
        <div>
          <label style={{ display: "inline-block", padding: "8px 16px", background: "#f1f5f9", border: "1.5px solid #e2e8f0", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#374151" }}>
            📷 Choose Photo
            <input type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
          </label>
          <p style={{ margin: "4px 0 0", fontSize: 11, color: "#94a3b8" }}>JPG, PNG up to 5MB</p>
        </div>
      </div>

      {inp("Full Name", "name", "text", true)}
      {inp("Email Address", "email", "email", true)}
      {inp("Phone Number", "phone")}

      <div style={{ marginBottom: 16 }}>
        <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Department</label>
        <select value={form.department || ""} onChange={e => setForm({ ...form, department: e.target.value })}
          style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 14, outline: "none", boxSizing: "border-box", background: "#fff" }}>
          <option value="">Select department</option>
          {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
        <button type="button" onClick={onClose} style={{ flex: 1, padding: "11px", border: "1.5px solid #e2e8f0", borderRadius: 8, background: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 600, color: "#64748b" }}>Cancel</button>
        <button type="submit" disabled={loading} style={{ flex: 2, padding: "11px", border: "none", borderRadius: 8, background: loading ? "#94a3b8" : "#065A82", color: "#fff", cursor: loading ? "not-allowed" : "pointer", fontSize: 14, fontWeight: 700 }}>
          {loading ? "Saving..." : initial?.id ? "Update User" : "Add User"}
        </button>
      </div>
    </form>
  );
}

function UserCard({ user, onEdit, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!confirm(`Delete ${user.name}?`)) return;
    setDeleting(true);
    await onDelete(user.id);
    setDeleting(false);
  }

  return (
    <div style={{ background: "#fff", borderRadius: 16, padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.08)", border: "1px solid #f1f5f9", display: "flex", alignItems: "center", gap: 20, transition: "box-shadow 0.2s" }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.12)"}
      onMouseLeave={e => e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.08)"}>
      <Avatar src={user.profile_picture ? `${window.location.origin.replace('3000','8000')}${user.profile_picture}` : null} name={user.name} size={56} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: "#0f172a", marginBottom: 2 }}>{user.name}</div>
        <div style={{ fontSize: 13, color: "#64748b", marginBottom: 4 }}>{user.email}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {user.department && <span style={{ fontSize: 11, fontWeight: 600, background: "#EBF5FF", color: "#065A82", padding: "2px 10px", borderRadius: 20 }}>{user.department}</span>}
          {user.phone && <span style={{ fontSize: 11, color: "#94a3b8" }}>📞 {user.phone}</span>}
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={() => onEdit(user)} style={{ padding: "8px 16px", border: "1.5px solid #e2e8f0", borderRadius: 8, background: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#374151" }}>Edit</button>
        <button onClick={handleDelete} disabled={deleting} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "#fef2f2", cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#ef4444" }}>
          {deleting ? "..." : "Delete"}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [modal, setModal] = useState(null); // null | "add" | user object
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function fetchUsers() {
    try {
      const res = await fetch(`${API}/users`);
      const data = await res.json();
      setUsers(data);
    } catch (e) {
      setError("Failed to connect to backend");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchUsers(); }, []);

  async function handleCreate(fd) {
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/users`, { method: "POST", body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail); }
      await fetchUsers();
      setModal(null);
      showToast("User created successfully!");
    } catch (e) { showToast(e.message, "error"); }
    finally { setSubmitting(false); }
  }

  async function handleUpdate(fd) {
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/users/${modal.id}`, { method: "PUT", body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail); }
      await fetchUsers();
      setModal(null);
      showToast("User updated successfully!");
    } catch (e) { showToast(e.message, "error"); }
    finally { setSubmitting(false); }
  }

  async function handleDelete(id) {
    try {
      await fetch(`${API}/users/${id}`, { method: "DELETE" });
      await fetchUsers();
      showToast("User deleted.");
    } catch (e) { showToast("Failed to delete user", "error"); }
  }

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    const matchSearch = !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.department?.toLowerCase().includes(q);
    const matchDept = !deptFilter || u.department === deptFilter;
    return matchSearch && matchDept;
  });

  const depts = [...new Set(users.map(u => u.department).filter(Boolean))];

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: 24, right: 24, zIndex: 2000, padding: "12px 24px", borderRadius: 10, background: toast.type === "error" ? "#fef2f2" : "#f0fdf4", border: `1px solid ${toast.type === "error" ? "#fecaca" : "#bbf7d0"}`, color: toast.type === "error" ? "#dc2626" : "#16a34a", fontWeight: 600, fontSize: 14, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
          {toast.type === "error" ? "❌" : "✅"} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ background: "#065A82", padding: "0 32px", display: "flex", alignItems: "center", height: 64, boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "#02C39A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>👥</div>
          <div>
            <div style={{ color: "#fff", fontWeight: 800, fontSize: 18, lineHeight: 1 }}>Wiseyak</div>
            <div style={{ color: "#93c5fd", fontSize: 11, lineHeight: 1.2 }}>User Directory</div>
          </div>
        </div>
        <div style={{ flex: 1 }} />
        <button onClick={() => setModal("add")} style={{ padding: "9px 20px", background: "#02C39A", border: "none", borderRadius: 8, color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}>
          + Add User
        </button>
      </div>

      {/* Stats bar */}
      <div style={{ background: "#fff", borderBottom: "1px solid #f1f5f9", padding: "12px 32px", display: "flex", gap: 32 }}>
        {[
          { label: "Total Users", value: users.length },
          { label: "Departments", value: depts.length },
          { label: "Showing", value: filtered.length },
        ].map(s => (
          <div key={s.label}>
            <span style={{ fontSize: 22, fontWeight: 800, color: "#065A82" }}>{s.value}</span>
            <span style={{ fontSize: 12, color: "#94a3b8", marginLeft: 6 }}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Main */}
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "32px 16px" }}>

        {/* Filters */}
        <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
          <input placeholder="🔍  Search by name, email, department..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, padding: "10px 16px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, outline: "none", background: "#fff" }} />
          <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
            style={{ padding: "10px 16px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, outline: "none", background: "#fff", minWidth: 160 }}>
            <option value="">All Departments</option>
            {depts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {/* User list */}
        {loading ? (
          <div style={{ textAlign: "center", padding: 80, color: "#94a3b8", fontSize: 16 }}>Loading users...</div>
        ) : error ? (
          <div style={{ textAlign: "center", padding: 80, color: "#ef4444", fontSize: 16 }}>{error}</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: 80, color: "#94a3b8" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>👥</div>
            <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>No users found</div>
            <div style={{ fontSize: 14 }}>{search || deptFilter ? "Try adjusting your filters" : "Add your first user to get started"}</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {filtered.map(u => <UserCard key={u.id} user={u} onEdit={setModal} onDelete={handleDelete} />)}
          </div>
        )}
      </div>

      {/* Add Modal */}
      <Modal open={modal === "add"} onClose={() => setModal(null)}>
        <UserForm onSubmit={handleCreate} onClose={() => setModal(null)} loading={submitting} />
      </Modal>

      {/* Edit Modal */}
      <Modal open={modal && modal !== "add"} onClose={() => setModal(null)}>
        {modal && modal !== "add" && (
          <UserForm initial={modal} onSubmit={handleUpdate} onClose={() => setModal(null)} loading={submitting} />
        )}
      </Modal>
    </div>
  );
}
