import { SectionCard } from "./SectionCard";

function formatJoinedDate(value) {
  if (!value) return "Unknown";
  return new Date(value).toLocaleDateString();
}

export function UserManagementPanel({ users, currentUserId, onCreate, onEdit, onDelete }) {
  return (
    <SectionCard
      title="User management"
      eyebrow="Super admin controls"
      action={
        <button className="primary-button" onClick={onCreate}>
          New user
        </button>
      }
    >
      <div className="table-shell">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Teams</th>
              <th>Joined</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user._id}>
                <td>
                  <strong>{user.name}</strong>
                  <p>{user.email}</p>
                </td>
                <td>
                  <span className="pill">{user.role}</span>
                </td>
                <td>{user.teams?.length || 0}</td>
                <td>{formatJoinedDate(user.createdAt)}</td>
                <td className="table-actions">
                  <button className="ghost-button" onClick={() => onEdit(user)}>
                    Edit
                  </button>
                  <button
                    className="danger-button"
                    disabled={user._id === currentUserId}
                    onClick={() => onDelete(user)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}
