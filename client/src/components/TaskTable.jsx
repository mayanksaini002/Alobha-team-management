function formatDate(value) {
  if (!value) return "No deadline";
  return new Date(value).toLocaleDateString();
}

export function TaskTable({
  tasks,
  canManage,
  currentUserId,
  onEdit,
  onDelete,
}) {
  return (
    <div className="table-shell">
      <table>
        <thead>
          <tr>
            <th>Task</th>
            <th>Assignee</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Due</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => {
            const canEdit = canManage || task.assignedTo?._id === currentUserId;
            return (
              <tr key={task._id}>
                <td>
                  <strong>{task.title}</strong>
                  <p>{task.description || "No description provided."}</p>
                </td>
                <td>{task.assignedTo?.name || "Unassigned"}</td>
                <td>
                  <span className={`pill pill--${task.status}`}>{task.status}</span>
                </td>
                <td>
                  <span className={`pill pill--priority-${task.priority}`}>{task.priority}</span>
                </td>
                <td>{formatDate(task.dueDate)}</td>
                <td className="table-actions">
                  {canEdit ? (
                    <button className="ghost-button" onClick={() => onEdit(task)}>
                      Edit
                    </button>
                  ) : null}
                  {canManage ? (
                    <button className="danger-button" onClick={() => onDelete(task._id)}>
                      Delete
                    </button>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
