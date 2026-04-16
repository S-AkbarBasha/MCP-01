import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import ComplaintCard from "../components/ComplaintCard";
import { api } from "../services/api";
import { getSocket } from "../services/socket";
import type { Complaint } from "../types";

export default function CitizenDashboard() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadComplaints() {
    const { data } = await api.get("/complaints");
    setComplaints(data.data);
  }

  useEffect(() => {
    loadComplaints().finally(() => setLoading(false));

    const socket = getSocket();
    socket?.on("status-updated", loadComplaints);
    socket?.on("comment-added", loadComplaints);

    return () => {
      socket?.off("status-updated", loadComplaints);
      socket?.off("comment-added", loadComplaints);
    };
  }, []);

  return (
    <AppLayout
      title="Citizen Dashboard"
      subtitle="Report and track civic issues in your area"
      nav={[
        { label: "Dashboard", to: "/citizen" },
        { label: "Report Issue", to: "/report" },
      ]}
    >
      <section className="card hero-callout">
        <h2>Raise an issue in under 60 seconds</h2>
        <p>Attach a photo, capture geolocation, and monitor progress from report to resolution.</p>
        <Link className="button-link" to="/report">
          Report New Complaint
        </Link>
      </section>

      <section className="section-gap">
        <h2>Your Complaints</h2>
        {loading ? <p>Loading complaints...</p> : null}
        {!loading && !complaints.length ? <p>No complaints filed yet.</p> : null}
        <div className="card-grid">
          {complaints.map((complaint) => (
            <ComplaintCard key={complaint._id} complaint={complaint} showTrack />
          ))}
        </div>
      </section>
    </AppLayout>
  );
}
