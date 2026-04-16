import { Complaint } from "../models/Complaint.js";

export async function officerSummary(req, res) {
  const ward = req.query.ward || req.user.ward;

  const match = ward ? { ward } : {};
  const totalComplaints = await Complaint.countDocuments(match);
  const resolvedComplaints = await Complaint.countDocuments({ ...match, status: "Resolved" });
  const pendingComplaints = totalComplaints - resolvedComplaints;

  const byStatus = await Complaint.aggregate([
    { $match: match },
    { $group: { _id: "$status", count: { $sum: 1 } } },
    { $project: { _id: 0, status: "$_id", count: 1 } },
  ]);

  const byWard = await Complaint.aggregate([
    { $group: { _id: "$ward", count: { $sum: 1 } } },
    { $project: { _id: 0, ward: "$_id", count: 1 } },
    { $sort: { count: -1 } },
  ]);

  const byCategory = await Complaint.aggregate([
    { $match: match },
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $project: { _id: 0, category: "$_id", count: 1 } },
  ]);

  return res.json({
    ward,
    totals: {
      totalComplaints,
      resolvedComplaints,
      pendingComplaints,
    },
    byStatus,
    byWard,
    byCategory,
  });
}
