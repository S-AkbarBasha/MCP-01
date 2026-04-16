import { Link } from "react-router-dom";
import type { Complaint } from "../types";

export default function ComplaintCard({
  complaint,
  showTrack = false,
}: {
  complaint: Complaint;
  showTrack?: boolean;
}) {
  const createdBy =
    typeof complaint.createdBy === "object" && complaint.createdBy
      ? complaint.createdBy.name
      : "Citizen";

  const assignedTo =
    typeof complaint.assignedTo === "object" && complaint.assignedTo
      ? complaint.assignedTo.name
      : complaint.assignedTo
        ? "Assigned"
        : "Unassigned";

  return (
    <article className="card complaint-card">
      <div className="card-head">
        <h3>{complaint.title}</h3>
        <span className={`status status-${complaint.status.replace(/\s+/g, "-").toLowerCase()}`}>
          {complaint.status}
        </span>
      </div>
      <p>{complaint.description}</p>
      <div className="grid-meta">
        <span>Category: {complaint.category}</span>
        <span>Ward: {complaint.ward}</span>
        <span>Created By: {createdBy}</span>
        <span>Assigned To: {assignedTo}</span>
      </div>
      <div className="grid-meta">
        <span>
          Location: {complaint.location.lat.toFixed(4)}, {complaint.location.lng.toFixed(4)}
        </span>
        <span>{new Date(complaint.createdAt).toLocaleString()}</span>
      </div>
      {showTrack ? (
        <Link className="button-link" to={`/track/${complaint._id}`}>
          Track complaint
        </Link>
      ) : null}
    </article>
  );
}
