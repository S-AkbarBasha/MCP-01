import { Complaint } from "../models/Complaint.js";
import { ActivityLog } from "../models/ActivityLog.js";
import { STATUS } from "../constants/status.js";
import { logActivity } from "../services/activityService.js";
import { getIO } from "../config/socket.js";
import { enqueueEmail } from "../services/notificationService.js";

export async function createComplaint(req, res) {
  const { title, description, category, lat, lng, ward } = req.body;
  const image = req.file ? `/uploads/${req.file.filename}` : "";

  const complaint = await Complaint.create({
    title,
    description,
    category,
    image,
    location: { lat: Number(lat), lng: Number(lng) },
    ward,
    status: STATUS.REPORTED,
    createdBy: req.user._id,
  });

  await logActivity({
    complaintId: complaint._id,
    userId: req.user._id,
    action: "CREATED",
    message: "Complaint reported by citizen",
    statusTo: STATUS.REPORTED,
  });

  getIO().emit("complaint-created", complaint);

  return res.status(201).json({ message: "Complaint submitted", complaint });
}

export async function listComplaints(req, res) {
  const { status, category, ward, page = 1, limit = 10 } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (ward) filter.ward = ward;

  if (req.user.role === "citizen") {
    filter.createdBy = req.user._id;
  }
  if (req.user.role === "staff") {
    filter.assignedTo = req.user._id;
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [items, total] = await Promise.all([
    Complaint.find(filter)
      .populate("createdBy", "name email role")
      .populate("assignedTo", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Complaint.countDocuments(filter),
  ]);

  return res.json({
    data: items,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  });
}

export async function getComplaintById(req, res) {
  const complaint = await Complaint.findById(req.params.id)
    .populate("createdBy", "name email role ward")
    .populate("assignedTo", "name email role ward");

  if (!complaint) {
    return res.status(404).json({ message: "Complaint not found" });
  }

  const creatorId = typeof complaint.createdBy === "object" && complaint.createdBy ? complaint.createdBy._id : complaint.createdBy;
  if (req.user.role === "citizen" && String(creatorId) !== String(req.user._id)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const timeline = await ActivityLog.find({ complaintId: complaint._id })
    .populate("userId", "name role")
    .sort({ createdAt: 1 });

  return res.json({ complaint, timeline });
}

export async function addComment(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return res.status(404).json({ message: "Complaint not found" });
  }

  const log = await logActivity({
    complaintId: complaint._id,
    userId: req.user._id,
    action: "COMMENT",
    message: req.body.message,
  });

  getIO().to(`complaint:${complaint._id}`).emit("comment-added", {
    complaintId: complaint._id,
    comment: log,
  });

  return res.status(201).json({ message: "Comment added", comment: log });
}

export async function getTimeline(req, res) {
  const timeline = await ActivityLog.find({ complaintId: req.params.id })
    .populate("userId", "name role")
    .sort({ createdAt: 1 });

  return res.json({ timeline });
}

export async function citizenTrack(req, res) {
  const complaint = await Complaint.findById(req.params.id).populate("assignedTo", "name role");
  if (!complaint) {
    return res.status(404).json({ message: "Complaint not found" });
  }

  const trackCreatorId = typeof complaint.createdBy === "object" && complaint.createdBy ? complaint.createdBy._id : complaint.createdBy;
  if (String(trackCreatorId) !== String(req.user._id)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const timeline = await ActivityLog.find({ complaintId: complaint._id }).sort({ createdAt: 1 });

  return res.json({
    complaintId: complaint._id,
    status: complaint.status,
    assignedTo: complaint.assignedTo,
    createdAt: complaint.createdAt,
    updatedAt: complaint.updatedAt,
    timeline,
  });
}

export async function notifyOnAssignment(complaint, staffUser, officerUser) {
  if (!staffUser?.email) return;

  await enqueueEmail({
    to: staffUser.email,
    subject: `New complaint assigned: ${complaint.title}`,
    text: `Hello ${staffUser.name},\n\nOfficer ${officerUser.name} assigned complaint ${complaint._id}. Current status: ${complaint.status}.\n\nPlease update progress in dashboard.`,
  });
}
