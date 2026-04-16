import { ActivityLog } from "../models/ActivityLog.js";

export async function logActivity({ complaintId, userId, action, message, statusFrom, statusTo }) {
  return ActivityLog.create({
    complaintId,
    userId,
    action,
    message,
    statusFrom: statusFrom || null,
    statusTo: statusTo || null,
  });
}
