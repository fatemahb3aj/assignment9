export default function StatsPanel({ stats }) {
  if (!stats) return null;

  return (
    <section className="stats-panel">
      <div>
        <strong>Total:</strong> {stats.total}
      </div>

      <div>
        <strong>Read:</strong> {stats.read}
      </div>

      <div>
        <strong>Unread:</strong> {stats.unread}
      </div>

      <div>
        <strong>Avg Rating:</strong>{" "}
        {stats.averageRating !== null
          ? `${stats.averageRating.toFixed(1)} / 5`
          : "N/A"}
      </div>
    </section>
  );
}