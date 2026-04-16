import { Complaint } from "../models/Complaint.js";
import { User } from "../models/User.js";
import { STATUS, VALID_TRANSITIONS } from "../constants/status.js";
import { logActivity } from "../services/activityService.js";
import { getIO } from "../config/socket.js";
import { enqueueEmail } from "../services/notificationService.js";

export async function assignComplaint(req, res) {
  const { complaintId, staffId } = req.body;

  const [complaint, staff] = await Promise.all([
    Complaint.findById(complaintId),
    User.findOne({ _id: staffId, role: "staff", isActive: true }),
  ]);

  if (!complaint) return res.status(404).json({ message: "Complaint not found" });
  if (!staff) return res.status(404).json({ message: "Staff not found" });

  const oldStatus = complaint.status;
  complaint.assignedTo = staff._id;
  complaint.status = STATUS.ASSIGNED;
  await complaint.save();

  await logActivity({
    complaintId: complaint._id,
    userId: req.user._id,
    action: "ASSIGNED",
    message: `Assigned to ${staff.name}`,
    statusFrom: oldStatus,
    statusTo: STATUS.ASSIGNED,
  });

  getIO().to(`user:${staff._id}`).emit("complaint-assigned", complaint);
  getIO().to(`complaint:${complaint._id}`).emit("status-updated", complaint);

  await enqueueEmail({
    to: staff.email,
    subject: `Complaint assigned: ${complaint.title}`,
    text: `Hello ${staff.name},\n\nA complaint has been assigned to you by ${req.user.name}.\nComplaint ID: ${complaint._id}\nStatus: ${complaint.status}`,
  });

  return res.json({ message: "Complaint assigned", complaint });
}

export async function updateStatus(req, res) {
  const { id } = req.params;
  const { status, note } = req.body;

  const complaint = await Complaint.findById(id).populate("createdBy", "email name");
  if (!complaint) return res.status(404).json({ message: "Complaint not found" });

  if (req.user.role === "staff") {
    if (!complaint.assignedTo || String(complaint.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ message: "Only assigned staff can update this complaint" });
    }
  }

  const allowed = VALID_TRANSITIONS[complaint.status] || [];
  if (!allowed.includes(status)) {
    return res.status(400).json({
      message: `Invalid transition from ${complaint.status} to ${status}`,
      allowed,
    });
  }

  const previousStatus = complaint.status;
  complaint.status = status;
  if (status === STATUS.RESOLVED) complaint.resolvedAt = new Date();
  await complaint.save();

  await logActivity({
    complaintId: complaint._id,
    userId: req.user._id,
    action: "STATUS_UPDATED",
    message: note || `Status changed to ${status}`,
    statusFrom: previousStatus,
    statusTo: status,
  });

  getIO().to(`complaint:${complaint._id}`).emit("status-updated", complaint);
  getIO().to(`user:${complaint.createdBy._id}`).emit("status-updated", complaint);

  if (complaint.createdBy?.email) {
    await enqueueEmail({
      to: complaint.createdBy.email,
      subject: `Complaint update: ${complaint.title}`,
      text: `Hello ${complaint.createdBy.name},\n\nYour complaint ${complaint._id} is now: ${status}.\nUpdate note: ${note || "No note provided"}`,
    });
  }

  return res.json({ message: "Status updated", complaint });
}

export async function getMyTasks(req, res) {
  const tasks = await Complaint.find({ assignedTo: req.user._id }).sort({ updatedAt: -1 });
  return res.json({ tasks });
}
