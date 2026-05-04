import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { SectionCard } from "../components/SectionCard";
import { StatCard } from "../components/StatCard";
import { TaskFilters } from "../components/TaskFilters";
import { TaskModal } from "../components/TaskModal";
import { TaskTable } from "../components/TaskTable";
import { TeamModal } from "../components/TeamModal";
import { TeamPanel } from "../components/TeamPanel";
import { UserManagementPanel } from "../components/UserManagementPanel";
import { UserModal } from "../components/UserModal";
import { useAuth } from "../context/AuthContext";

const defaultFilters = {
  search: "",
  status: "",
  priority: "",
  assignedTo: "",
  sortBy: "createdAt",
  order: "desc",
  page: 1,
  limit: 8,
};

export function DashboardPage() {
  const { user, logout, setUser } = useAuth();
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [activeTeamId, setActiveTeamId] = useState("");
  const [dashboard, setDashboard] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState(defaultFilters);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [teamModalMode, setTeamModalMode] = useState("create");
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [error, setError] = useState("");

  const activeTeam = useMemo(
    () => teams.find((team) => team._id === activeTeamId),
    [teams, activeTeamId]
  );

  const canCreateTeam = user.role === "super-admin";
  const canManageTasks =
    user.role === "super-admin" || activeTeam?.admin?._id === user._id;
  const canManageMembers = canManageTasks;

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!activeTeamId) {
      setDashboard(null);
      setTasks([]);
      setPagination(null);
      return;
    }

    async function loadTeamWorkspace() {
      try {
        await Promise.all([loadDashboard(activeTeamId), loadTasks(activeTeamId, filters)]);
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Unable to load team workspace");
      }
    }

    loadTeamWorkspace();
  }, [activeTeamId, filters]);

  async function loadInitialData() {
    try {
      const requests = [api.get("/teams")];

      if (user.role === "super-admin") {
        requests.push(api.get("/users"));
      }

      const [teamResponse, userResponse] = await Promise.all(requests);

      setTeams(teamResponse.data.teams);
      setUsers(userResponse?.data?.users || []);
      setActiveTeamId(teamResponse.data.teams[0]?._id || "");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load workspace");
    }
  }

  async function loadDashboard(teamId) {
    const response = await api.get(`/teams/${teamId}/dashboard`);
    setDashboard(response.data);
  }

  async function loadTasks(teamId, currentFilters) {
    const response = await api.get("/tasks", {
      params: {
        teamId,
        ...currentFilters,
      },
    });

    setTasks(response.data.tasks);
    setPagination(response.data.pagination);
  }

  async function loadAssignableUsers(teamId) {
    const response = await api.get("/users/assignable", {
      params: { teamId },
    });

    setAssignableUsers(response.data.users);
  }

  function updateFilter(key, value) {
    setFilters((current) => ({
      ...current,
      [key]: value,
      page: key === "page" ? value : 1,
    }));
  }

  async function refreshActiveTeam() {
    if (!activeTeamId) return;
    await Promise.all([loadDashboard(activeTeamId), loadTasks(activeTeamId, filters)]);
  }

  async function refreshSession() {
    const response = await api.get("/auth/me");
    setUser(response.data.user);
  }

  async function handleTaskSubmit(form) {
    const payload = {
      ...form,
      dueDate: form.dueDate || null,
    };

    try {
      if (editingTask) {
        await api.patch(`/tasks/${editingTask._id}`, payload);
      } else {
        await api.post("/tasks", { ...payload, teamId: activeTeamId });
      }

      setTaskModalOpen(false);
      setEditingTask(null);
      await refreshActiveTeam();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save task");
    }
  }

  async function handleDeleteTask(taskId) {
    try {
      await api.delete(`/tasks/${taskId}`);
      await refreshActiveTeam();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete task");
    }
  }

  async function handleCreateTeam(form) {
    try {
      const response = await api.post("/teams", form);
      const nextTeam = response.data.team;

      setTeams((current) => [nextTeam, ...current]);
      setActiveTeamId(nextTeam._id);
      setTeamModalOpen(false);
      setTeamModalMode("create");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create team");
    }
  }

  async function handleUpdateTeam(form) {
    try {
      const response = await api.patch(`/teams/${activeTeamId}/members`, {
        adminId: form.adminId,
        memberIds: form.memberIds,
      });

      const nextTeam = response.data.team;
      setTeams((current) =>
        current.map((team) => (team._id === nextTeam._id ? nextTeam : team))
      );
      setTeamModalOpen(false);
      setTeamModalMode("create");
      await refreshSession();
      await loadInitialData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update team");
    }
  }

  async function handleCreateUser(form) {
    try {
      const response = await api.post("/users", form);
      setUsers((current) => [response.data.user, ...current]);
      setUserModalOpen(false);
      setEditingUser(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create user");
    }
  }

  async function handleUpdateUser(form) {
    try {
      const payload = {
        name: form.name,
        role: form.role,
      };

      if (form.password) {
        payload.password = form.password;
      }

      const response = await api.patch(`/users/${editingUser._id}`, payload);
      const nextUser = response.data.user;

      setUsers((current) =>
        current.map((userItem) => (userItem._id === nextUser._id ? nextUser : userItem))
      );
      setUserModalOpen(false);
      setEditingUser(null);
      if (editingUser?._id === user._id) {
        await refreshSession();
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update user");
    }
  }

  async function handleDeleteUser(userItem) {
    const confirmed = window.confirm(
      `Delete ${userItem.name}? This removes their account permanently.`
    );

    if (!confirmed) {
      return;
    }

    try {
      await api.delete(`/users/${userItem._id}`);
      setUsers((current) => current.filter((entry) => entry._id !== userItem._id));
      if (activeTeamId) {
        await loadInitialData();
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete user");
    }
  }

  function openCreateTask() {
    setEditingTask(null);
    setTaskModalOpen(true);
  }

  function openEditTask(task) {
    setEditingTask(task);
    setTaskModalOpen(true);
  }

  function openCreateUser() {
    setEditingUser(null);
    setUserModalOpen(true);
  }

  function openEditUser(userItem) {
    setEditingUser(userItem);
    setUserModalOpen(true);
  }

  async function openManageMembers() {
    try {
      await loadAssignableUsers(activeTeamId);
      setTeamModalMode("manage");
      setTeamModalOpen(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load team members");
    }
  }

  return (
    <div className="dashboard-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Operations cockpit</p>
          <h1>Team Task Manager</h1>
        </div>
        <div className="topbar__actions">
          <div className="user-badge">
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <button className="ghost-button" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {error ? <div className="banner-error">{error}</div> : null}

      <div className="dashboard-grid">
        <aside>
          <TeamPanel
            teams={teams}
            activeTeamId={activeTeamId}
            onSelectTeam={setActiveTeamId}
            onOpenTeamModal={() => {
              setTeamModalMode("create");
              setTeamModalOpen(true);
            }}
            canCreateTeam={canCreateTeam}
          />
        </aside>

        <main className="content-stack">
          {user.role === "super-admin" ? (
            <UserManagementPanel
              users={users}
              currentUserId={user._id}
              onCreate={openCreateUser}
              onEdit={openEditUser}
              onDelete={handleDeleteUser}
            />
          ) : null}

          <SectionCard
            title={activeTeam?.name || "No team selected"}
            eyebrow="Team dashboard"
            action={
              activeTeamId ? (
                <div className="header-actions">
                  {canManageMembers ? (
                    <button className="ghost-button" onClick={openManageMembers}>
                      Manage members
                    </button>
                  ) : null}
                  {canManageTasks ? (
                    <button className="primary-button" onClick={openCreateTask}>
                      New task
                    </button>
                  ) : null}
                </div>
              ) : null
            }
          >
            <p className="muted-copy">
              {activeTeam?.description || "Select a team to review task activity and assignments."}
            </p>
            <div className="stats-grid">
              <StatCard label="Total tasks" value={dashboard?.summary?.total || 0} />
              <StatCard label="To do" value={dashboard?.summary?.todo || 0} tone="todo" />
              <StatCard
                label="In progress"
                value={dashboard?.summary?.inProgress || 0}
                tone="progress"
              />
              <StatCard label="Done" value={dashboard?.summary?.done || 0} tone="done" />
              <StatCard
                label="High priority"
                value={dashboard?.summary?.highPriority || 0}
                tone="alert"
              />
            </div>
          </SectionCard>

          <SectionCard title="Task workspace" eyebrow="Filter and manage">
            <TaskFilters
              filters={filters}
              members={activeTeam?.members || []}
              onChange={updateFilter}
            />
            <TaskTable
              tasks={tasks}
              canManage={canManageTasks}
              currentUserId={user._id}
              onEdit={openEditTask}
              onDelete={handleDeleteTask}
            />
            {pagination ? (
              <div className="pagination-bar">
                <button
                  className="ghost-button"
                  disabled={pagination.page <= 1}
                  onClick={() => updateFilter("page", pagination.page - 1)}
                >
                  Previous
                </button>
                <span>
                  Page {pagination.page} of {pagination.pages || 1}
                </span>
                <button
                  className="ghost-button"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => updateFilter("page", pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            ) : null}
          </SectionCard>

          <SectionCard title="Recent activity" eyebrow="Latest changes">
            <div className="activity-list">
              {dashboard?.recentTasks?.length ? (
                dashboard.recentTasks.map((task) => (
                  <div className="activity-item" key={task._id}>
                    <strong>{task.title}</strong>
                    <span>{`${task.assignedTo?.name || "Unknown"} | ${task.status}`}</span>
                  </div>
                ))
              ) : (
                <p className="muted-copy">No task activity yet.</p>
              )}
            </div>
          </SectionCard>
        </main>
      </div>

      <TaskModal
        open={taskModalOpen}
        members={activeTeam?.members || []}
        task={editingTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleTaskSubmit}
      />

      <TeamModal
        open={teamModalOpen}
        users={teamModalMode === "create" ? users : assignableUsers}
        onClose={() => {
          setTeamModalOpen(false);
          setTeamModalMode("create");
        }}
        team={teamModalMode === "manage" ? activeTeam : null}
        allowDetailsEdit={teamModalMode === "create"}
        onSubmit={teamModalMode === "manage" ? handleUpdateTeam : handleCreateTeam}
      />

      {user.role === "super-admin" ? (
        <UserModal
          open={userModalOpen}
          user={editingUser}
          onClose={() => {
            setUserModalOpen(false);
            setEditingUser(null);
          }}
          onSubmit={editingUser ? handleUpdateUser : handleCreateUser}
        />
      ) : null}
    </div>
  );
}
