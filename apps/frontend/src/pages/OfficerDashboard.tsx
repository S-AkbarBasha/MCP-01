import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AppLayout from "../components/AppLayout";
import ComplaintCard from "../components/ComplaintCard";
import { api } from "../services/api";
import { getSocket } from "../services/socket";
import type { Complaint, DashboardSummary, User } from "../types";

type Hotspot = {
  clusterId: number;
  complaintCount: number;
  center: { lat: number; lng: number };
};

export default function OfficerDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<Record<string, string>>({});
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);
  const [prediction, setPrediction] = useState<any>(null);

  async function loadData() {
    const [summaryRes, complaintsRes, staffRes, hotspotsRes, predictionRes] = await Promise.all([
      api.get("/dashboard/summary"),
      api.get("/complaints"),
      api.get("/auth/staff"),
      api.get("/ml/hotspots"),
      api.get("/ml/predictions"),
    ]);

    setSummary(summaryRes.data);
    setComplaints(complaintsRes.data.data);
    setStaff(staffRes.data.staff.map((s: any) => ({ ...s, id: s._id })));
    setHotspots(hotspotsRes.data.hotspots || []);
    setPrediction(predictionRes.data);
  }

  useEffect(() => {
    loadData();
    const socket = getSocket();
    socket?.on("complaint-created", loadData);
    socket?.on("status-updated", loadData);
    return () => {
      socket?.off("complaint-created", loadData);
      socket?.off("status-updated", loadData);
    };
  }, []);

  async function assignComplaint(complaintId: string) {
    const staffId = selectedStaff[complaintId];
    if (!staffId) return;
    await api.post("/assignments/assign", { complaintId, staffId });
    await loadData();
  }

  return (
    <AppLayout
      title="Ward Officer Dashboard"
      subtitle="Monitor, assign, and predict complaint load"
      nav={[{ label: "Officer Dashboard", to: "/officer" }]}
    >
      <section className="stats-grid">
        <article className="card stat-card">
          <h3>Total Complaints</h3>
          <p>{summary?.totals.totalComplaints ?? 0}</p>
        </article>
        <article className="card stat-card">
          <h3>Resolved</h3>
          <p>{summary?.totals.resolvedComplaints ?? 0}</p>
        </article>
        <article className="card stat-card">
          <h3>Pending</h3>
          <p>{summary?.totals.pendingComplaints ?? 0}</p>
        </article>
      </section>

      <section className="chart-grid section-gap">
        <article className="card chart-card">
          <h3>Status Distribution</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={summary?.byStatus || []} dataKey="count" nameKey="status" outerRadius={88} fill="#0a9d8f" />
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </article>

        <article className="card chart-card">
          <h3>Category Trends</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={summary?.byCategory || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="category" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#ef7d00" />
            </BarChart>
          </ResponsiveContainer>
        </article>
      </section>

      <section className="card section-gap">
        <h3>ML Insights</h3>
        <p>
          Predicted complaints next week in {prediction?.ward}: {prediction?.nextWeekComplaints?.predictedNextWeekComplaints ?? "N/A"}
        </p>
        <p>
          Estimated resolution time: {prediction?.estimatedResolution?.estimatedResolutionDays ?? "N/A"} days
        </p>
        <h4>Hotspots</h4>
        <ul className="plain-list">
          {hotspots.map((hotspot) => (
            <li key={hotspot.clusterId}>
              Cluster {hotspot.clusterId}: {hotspot.complaintCount} complaints near (
              {hotspot.center.lat.toFixed(4)}, {hotspot.center.lng.toFixed(4)})
            </li>
          ))}
        </ul>
      </section>

      <section className="section-gap">
        <h2>Assign Complaints to Staff</h2>
        <div className="card-grid">
          {complaints.map((complaint) => (
            <div key={complaint._id} className="card">
              <ComplaintCard complaint={complaint} />
              <div className="assign-row">
                <select
                  value={selectedStaff[complaint._id] || ""}
                  onChange={(e) =>
                    setSelectedStaff((prev) => ({
                      ...prev,
                      [complaint._id]: e.target.value,
                    }))
                  }
                >
                  <option value="">Select staff</option>
                  {staff.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} - {member.ward}
                    </option>
                  ))}
                </select>
                <button onClick={() => assignComplaint(complaint._id)}>Assign</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </AppLayout>
  );
}
