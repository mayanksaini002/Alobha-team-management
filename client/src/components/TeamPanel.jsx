import { SectionCard } from "./SectionCard";

export function TeamPanel({
  teams,
  activeTeamId,
  onSelectTeam,
  onOpenTeamModal,
  canCreateTeam,
}) {
  return (
    <SectionCard
      title="Teams"
      eyebrow="Workspace"
      action={
        canCreateTeam ? (
          <button className="ghost-button" onClick={onOpenTeamModal}>
            New team
          </button>
        ) : null
      }
    >
      <div className="team-list">
        {teams.map((team) => (
          <button
            key={team._id}
            className={`team-chip ${activeTeamId === team._id ? "team-chip--active" : ""}`}
            onClick={() => onSelectTeam(team._id)}
          >
            <span>{team.name}</span>
            <small>{team.members.length} members</small>
          </button>
        ))}
      </div>
    </SectionCard>
  );
}
