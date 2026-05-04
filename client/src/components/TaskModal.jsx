import { useEffect, useState } from "react";

const initialState = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: "",
  assignedTo: "",
};

export function TaskModal({ open, members, task, onClose, onSubmit }) {
  const [form, setForm] = useState(initialState);

  useEffect(() => {
    if (!task) {
      setForm(initialState);
      return;
    }

    setForm({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "todo",
      priority: task.priority || "medium",
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
      assignedTo: task.assignedTo?._id || "",
    });
  }, [task]);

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
          <h3>{task ? "Update task" : "Create task"}</h3>
          <button className="ghost-button" onClick={onClose}>
            Close
          </button>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <input
            required
            value={form.title}
            placeholder="Task title"
            onChange={(event) => updateField("title", event.target.value)}
          />
          <textarea
            value={form.description}
            placeholder="Describe the task"
            onChange={(event) => updateField("description", event.target.value)}
          />
          <select
            value={form.assignedTo}
            required
            onChange={(event) => updateField("assignedTo", event.target.value)}
          >
            <option value="">Assign to</option>
            {members.map((member) => (
              <option key={member._id} value={member._id}>
                {member.name}
              </option>
            ))}
          </select>
          <div className="split-inputs">
            <select
              value={form.status}
              onChange={(event) => updateField("status", event.target.value)}
            >
              <option value="todo">To do</option>
              <option value="in-progress">In progress</option>
              <option value="done">Done</option>
            </select>
            <select
              value={form.priority}
              onChange={(event) => updateField("priority", event.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <input
            type="date"
            value={form.dueDate}
            onChange={(event) => updateField("dueDate", event.target.value)}
          />
          <button className="primary-button" type="submit">
            {task ? "Save changes" : "Create task"}
          </button>
        </form>
      </div>
    </div>
  );
}
