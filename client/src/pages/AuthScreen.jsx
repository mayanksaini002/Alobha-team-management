import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export function AuthScreen() {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get("/auth/setup-status")
      .then((response) => {
        setRequiresSetup(response.data.requiresSetup);
        setMode(response.data.requiresSetup ? "register" : "login");
      })
      .catch(() => {
        setError("Unable to load authentication state");
      })
      .finally(() => {
        setCheckingSetup(false);
      });
  }, []);

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const action = mode === "login" ? login : register;
      await action(form);
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to continue");
    } finally {
      setSubmitting(false);
    }
  }

  if (checkingSetup) {
    return <div className="screen-center">Loading access controls...</div>;
  }

  return (
    <div className="auth-shell">
      <div className="auth-copy">
        <p className="eyebrow">Team orchestration</p>
        <h1>Ship team work with clear roles, clean dashboards, and calm operations.</h1>
        <p>
          A focused workspace for super admins, team admins, and members to manage
          teams and tasks without crossing access boundaries.
        </p>
      </div>

      <form className="auth-card" onSubmit={handleSubmit}>
        {requiresSetup ? (
          <div className="setup-note">
            <strong>Initial setup</strong>
            <p>Create the first super admin account for this workspace.</p>
          </div>
        ) : (
          <div className="auth-toggle">
            <button
              type="button"
              className={mode === "login" ? "auth-toggle--active" : ""}
              onClick={() => setMode("login")}
            >
              Login
            </button>
          </div>
        )}
        {mode === "register" ? (
          <input
            required
            value={form.name}
            placeholder="Full name"
            onChange={(event) => updateField("name", event.target.value)}
          />
        ) : null}
        <input
          required
          type="email"
          value={form.email}
          placeholder="Email address"
          onChange={(event) => updateField("email", event.target.value)}
        />
        <input
          required
          type="password"
          value={form.password}
          placeholder="Password"
          onChange={(event) => updateField("password", event.target.value)}
        />
        {error ? <p className="error-text">{error}</p> : null}
        <button className="primary-button" disabled={submitting} type="submit">
          {submitting
            ? "Working..."
            : mode === "login"
              ? "Enter workspace"
              : "Create super admin"}
        </button>
      </form>
    </div>
  );
}
