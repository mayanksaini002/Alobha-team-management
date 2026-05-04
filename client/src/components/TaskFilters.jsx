const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "todo", label: "To do" },
  { value: "in-progress", label: "In progress" },
  { value: "done", label: "Done" },
];

const PRIORITY_OPTIONS = [
  { value: "", label: "All priorities" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export function TaskFilters({ filters, members, onChange }) {
  return (
    <div className="filters-grid">
      <input
        value={filters.search}
        placeholder="Search title or description"
        onChange={(event) => onChange("search", event.target.value)}
      />
      <select
        value={filters.status}
        onChange={(event) => onChange("status", event.target.value)}
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <select
        value={filters.priority}
        onChange={(event) => onChange("priority", event.target.value)}
      >
        {PRIORITY_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <select
        value={filters.assignedTo}
        onChange={(event) => onChange("assignedTo", event.target.value)}
      >
        <option value="">All assignees</option>
        {members.map((member) => (
          <option key={member._id} value={member._id}>
            {member.name}
          </option>
        ))}
      </select>
      <select
        value={filters.sortBy}
        onChange={(event) => onChange("sortBy", event.target.value)}
      >
        <option value="createdAt">Newest</option>
        <option value="dueDate">Due date</option>
        <option value="priority">Priority</option>
        <option value="status">Status</option>
      </select>
      <select
        value={filters.order}
        onChange={(event) => onChange("order", event.target.value)}
      >
        <option value="desc">Descending</option>
        <option value="asc">Ascending</option>
      </select>
    </div>
  );
}
