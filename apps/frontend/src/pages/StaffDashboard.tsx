import { useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import ComplaintCard from "../components/ComplaintCard";
import { api } from "../services/api";
import { getSocket } from "../services/socket";
import type { Complaint } from "../types";

const statuses = ["In Progress", "Resolved"];

export default function StaffDashboard() {
  const [tasks, setTasks] = useState<Complaint[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, string>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});

  async function loadTasks() {
    const { data } = await api.get("/assignments/my-tasks");
    setTasks(data.tasks);
  }

  useEffect(() => {
    loadTasks();
    const socket = getSocket();
    socket?.on("complaint-assigned", loadTasks);
    socket?.on("status-updated", loadTasks);
    return () => {
      socket?.off("complaint-assigned", loadTasks);
      socket?.off("status-updated", loadTasks);
    };
  }, []);

  async function updateTask(complaintId: string) {
    const status = statusMap[complaintId];
    if (!status) return;
    await api.patch(`/assignments/${complaintId}/status`, {
      status,
      note: noteMap[complaintId] || `Updated to ${status}`,
    });
    await loadTasks();
  }

  return (
    <AppLayout
      title="Staff Dashboard"
      subtitle="Update assigned complaint progress"
      nav={[{ label: "Staff Dashboard", to: "/staff" }]}
    >
      <section className="section-gap">
        <h2>Assigned Tasks</h2>
        {!tasks.length ? <p>No tasks assigned yet.</p> : null}
        <div className="card-grid">
          {tasks.map((task) => (
            <div className="card" key={task._id}>
              <ComplaintCard complaint={task} />
              <div className="form">
                <label>Status update</label>
                <select
                  value={statusMap[task._id] || ""}
                  onChange={(e) =>
                    setStatusMap((prev) => ({
                      ...prev,
                      [task._id]: e.target.value,
                    }))
                  }
                >
                  <option value="">Select status</option>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <label>Work log note</label>
                <textarea
                  rows={3}
                  value={noteMap[task._id] || ""}
                  onChange={(e) =>
                    setNoteMap((prev) => ({
                      ...prev,
                      [task._id]: e.target.value,
                    }))
                  }
                />
                <button onClick={() => updateTask(task._id)}>Save Update</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </AppLayout>
  );
}
