import { useEffect, useState } from "react";

const initialState = {
  name: "",
  description: "",
  adminId: "",
  memberIds: [],
};

export function TeamModal({ open, users, team, allowDetailsEdit = true, onClose, onSubmit }) {
  const [form, setForm] = useState(initialState);
  const eligibleUsers = users.filter((user) => user.role !== "super-admin");

  useEffect(() => {
    if (!open) return;

    if (team) {
      setForm({
        name: team.name || "",
        description: team.description || "",
        adminId: team.admin?._id || "",
        memberIds: team.members?.map((member) => member._id) || [],
      });
      return;
    }

    setForm(initialState);
  }, [open, team]);

  if (!open) return null;

  function toggleMember(memberId) {
    setForm((current) => ({
      ...current,
      memberIds: current.memberIds.includes(memberId)
        ? current.memberIds.filter((id) => id !== memberId)
        : [...current.memberIds, memberId],
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(form);
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-card__header">
          <h3>{team ? "Manage team members" : "Create a team"}</h3>
          <button className="ghost-button" onClick={onClose}>
            Close
          </button>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          {allowDetailsEdit ? (
            <>
              <input
                required
                value={form.name}
                placeholder="Team name"
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
              />
              <textarea
                value={form.description}
                placeholder="Team description"
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
              />
            </>
          ) : null}
          <select
            required
            value={form.adminId}
            onChange={(event) => setForm((current) => ({ ...current, adminId: event.target.value }))}
          >
            <option value="">Choose a team admin</option>
            {eligibleUsers.map((user) => (
              <option key={user._id} value={user._id}>
                {user.name} ({user.email})
              </option>
            ))}
          </select>
          <div className="member-picker">
            {eligibleUsers.map((user) => (
              <label key={user._id} className="member-option">
                <input
                  type="checkbox"
                  checked={form.memberIds.includes(user._id)}
                  onChange={() => toggleMember(user._id)}
                />
                <span>
                  {user.name}
                  {user.isMember ? " - current member" : ""}
                </span>
              </label>
            ))}
          </div>
          <button className="primary-button" type="submit">
            {team ? "Save team" : "Create team"}
          </button>
        </form>
      </div>
    </div>
  );
}
