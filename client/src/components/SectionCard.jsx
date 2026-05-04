export function SectionCard({ title, eyebrow, action, children, className = "" }) {
  return (
    <section className={`section-card ${className}`}>
      <div className="section-card__header">
        <div>
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h3>{title}</h3>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
