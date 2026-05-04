import { useEffect, useState } from "react";

const initialState = {
  name: "",
  email: "",
  password: "",
  role: "team-member",
};

export function UserModal({ open, user, onClose, onSubmit }) {
  const [form, setForm] = useState(initialState);
  const roleOptions =
    user?.role === "super-admin"
      ? ["super-admin", "team-admin", "team-member"]
      : ["team-admin", "team-member"];

  useEffect(() => {
    if (!open) return;

    if (user) {
      setForm({
        name: user.name || "",
        email: user.email || "",
        password: "",
        role: user.role || "team-member",
      });
      return;
    }

    setForm(initialState);
  }, [open, user]);

  if (!open) return null;

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(form);
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-card__header">
          <h3>{user ? "Update user" : "Create user"}</h3>
          <button className="ghost-button" onClick={onClose}>
            Close
          </button>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <input
            required
            value={form.name}
            placeholder="Full name"
            onChange={(event) => updateField("name", event.target.value)}
          />
          <input
            required={!user}
            type="email"
            disabled={Boolean(user)}
            value={form.email}
            placeholder="Email address"
            onChange={(event) => updateField("email", event.target.value)}
          />
          <select
            value={form.role}
            onChange={(event) => updateField("role", event.target.value)}
          >
            {roleOptions.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
          <input
            type="password"
            value={form.password}
            placeholder={user ? "New password (optional)" : "Temporary password"}
            onChange={(event) => updateField("password", event.target.value)}
          />
          <button className="primary-button" type="submit">
            {user ? "Save user" : "Create user"}
          </button>
        </form>
      </div>
    </div>
  );
}
