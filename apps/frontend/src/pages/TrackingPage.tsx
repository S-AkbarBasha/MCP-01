import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import { api } from "../services/api";
import { getSocket } from "../services/socket";

type TimelineItem = {
  _id: string;
  action: string;
  message: string;
  statusFrom: string | null;
  statusTo: string | null;
  createdAt: string;
};

type TrackingData = {
  complaintId: string;
  status: string;
  timeline: TimelineItem[];
};

export default function TrackingPage() {
  const { id } = useParams();
  const [data, setData] = useState<TrackingData | null>(null);
  const [newComment, setNewComment] = useState("");

  async function loadTracking() {
    const result = await api.get(`/complaints/${id}/track`);
    setData(result.data);
  }

  useEffect(() => {
    if (!id) return;
    loadTracking();

    const socket = getSocket();
    socket?.emit("join-complaint", id);
    socket?.on("status-updated", loadTracking);
    socket?.on("comment-added", loadTracking);

    return () => {
      socket?.off("status-updated", loadTracking);
      socket?.off("comment-added", loadTracking);
    };
  }, [id]);

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim() || !id) return;
    await api.post(`/complaints/${id}/comments`, { message: newComment });
    setNewComment("");
    await loadTracking();
  }

  return (
    <AppLayout
      title="Complaint Tracking"
      subtitle="See every status update and communication log"
      nav={[
        { label: "Dashboard", to: "/citizen" },
        { label: "Report Issue", to: "/report" },
      ]}
    >
      <section className="card">
        <h2>Complaint ID: {data?.complaintId || id}</h2>
        <p>
          Current status: <strong>{data?.status || "Loading..."}</strong>
        </p>
      </section>

      <section className="card section-gap">
        <h3>Status Timeline</h3>
        <ul className="timeline">
          {data?.timeline?.map((item) => (
            <li key={item._id}>
              <div>
                <strong>{item.action}</strong>
                <p>{item.message}</p>
              </div>
              <small>{new Date(item.createdAt).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      </section>

      <form className="card form section-gap" onSubmit={submitComment}>
        <label>Add comment</label>
        <textarea rows={3} value={newComment} onChange={(e) => setNewComment(e.target.value)} />
        <button type="submit">Post Comment</button>
      </form>
    </AppLayout>
  );
}
