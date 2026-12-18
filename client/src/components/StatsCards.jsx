/**
 * Dashboard summary cards + completion progress bar,
 * fed by GET /api/tasks/stats.
 */
export default function StatsCards({ stats }) {
  if (!stats) return null;

  const cards = [
    { label: 'Total tasks', value: stats.total },
    { label: 'To do', value: stats.byStatus.todo },
    { label: 'In progress', value: stats.byStatus['in-progress'] },
    { label: 'Done', value: stats.byStatus.done },
    { label: 'High priority', value: stats.byPriority.high },
    { label: 'Due today', value: stats.dueToday ?? 0 },
    { label: 'Overdue', value: stats.overdue, danger: stats.overdue > 0 },
  ];

  const percentage = stats.completionPercentage ?? 0;

  return (
    <>
      <section className="stats-grid" aria-label="Task statistics">
        {cards.map((card) => (
          <div key={card.label} className={`card stat-card${card.danger ? ' stat-danger' : ''}`}>
            <span className="stat-value">{card.value}</span>
            <span className="stat-label">{card.label}</span>
          </div>
        ))}
      </section>

      <section className="card progress-card" aria-label="Completion progress">
        <div className="progress-header">
          <span>Completion progress</span>
          <strong>
            {stats.byStatus.done} of {stats.total} done ({percentage}%)
          </strong>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label={`${percentage}% of tasks done`}
        >
          <div className="progress-fill" style={{ width: `${percentage}%` }} />
        </div>
      </section>
    </>
  );
}
