import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient, getErrorMessage } from "../../api/client";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getHeatLevel(count, maxCount) {
  if (!count || count <= 0) return 0;
  if (maxCount <= 1) return 4;
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function buildWeeks(days) {
  if (!Array.isArray(days) || days.length === 0) return [];
  const firstDate = new Date(`${days[0].date}T00:00:00Z`);
  const leadingEmpty = firstDate.getUTCDay(); // 0 = Sun
  const padded = [
    ...Array.from({ length: leadingEmpty }, (_, i) => ({ empty: true, key: `pad-${i}` })),
    ...days.map((d) => ({ ...d, empty: false, key: d.date })),
  ];

  const weeks = [];
  for (let i = 0; i < padded.length; i += 7) {
    const slice = padded.slice(i, i + 7);
    const firstReal = slice.find((c) => !c.empty);
    const label =
      firstReal && (i === 0 || Number(firstReal.date.slice(8, 10)) <= 7)
        ? MONTH_NAMES[Number(firstReal.date.slice(5, 7)) - 1]
        : "";
    weeks.push({ key: `week-${i}`, label, cells: slice });
  }
  return weeks;
}

export default function HeatMapProfile({ userId }) {
  const [calendar, setCalendar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await apiClient.get(`/userProfile/${userId}/contributions`);
        if (active) setCalendar(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Unable to load contribution activity."));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [userId]);

  const maxCount = useMemo(
    () => (calendar?.days || []).reduce((max, d) => Math.max(max, d.count || 0), 0),
    [calendar]
  );

  const weeks = useMemo(() => buildWeeks(calendar?.days || []), [calendar]);

  if (loading) {
    return <div className="loading-state">Loading contributions...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div className="stack">
      <div className="card stack" style={{ minWidth: 0 }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ fontSize: "1rem" }}>
            {calendar?.total || 0} contribution{calendar?.total === 1 ? "" : "s"} in the last 365 days
          </h2>
          <span className="muted" style={{ fontSize: "0.8rem" }}>
            {calendar?.startDate} → {calendar?.endDate}
          </span>
        </div>

        <div className="heatmap-scroll" role="img" aria-label={`Contribution heatmap showing ${calendar?.total || 0} contributions in the last 365 days`}>
          <div className="heatmap-grid">
            {weeks.map((week) => (
              <div key={week.key} className="heatmap-week">
                <span className="heatmap-month">{week.label}</span>
                {week.cells.map((cell) =>
                  cell.empty ? (
                    <span key={cell.key} className="heatmap-cell heatmap-pad" aria-hidden="true" />
                  ) : (
                    <span
                      key={cell.key}
                      data-date={cell.date}
                      data-level={getHeatLevel(cell.count, maxCount)}
                      className="heatmap-cell"
                      title={`${cell.count} contribution${cell.count === 1 ? "" : "s"} on ${cell.date}`}
                    />
                  )
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="heatmap-legend muted">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span key={lvl} className="heatmap-cell" data-level={lvl} aria-hidden="true" />
          ))}
          <span>More</span>
        </div>

        {calendar?.total === 0 && (
          <p className="muted" style={{ fontSize: "0.85rem" }}>
            No recorded activity yet. Create a repository, star a project, or open an issue to start filling your graph.
          </p>
        )}
      </div>

      {calendar?.recentActivity?.length > 0 && (
        <div className="card stack">
          <h3 style={{ fontSize: "0.95rem" }}>Recent activity</h3>
          <ul className="activity-list">
            {calendar.recentActivity.map((item) => (
              <li key={item._id} className="activity-item">
                <span>{item.message}</span>
                <div className="row" style={{ fontSize: "0.75rem" }}>
                  {item.repository?._id && (
                    <Link to={`/repo/${item.repository._id}`} className="muted">
                      {item.repository.name}
                    </Link>
                  )}
                  <span className="muted">
                    {new Date(item.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
