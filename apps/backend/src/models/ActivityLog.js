import { createJsonRepository } from "../storage/jsonRepository.js";
import { User } from "./User.js";

export const ActivityLog = createJsonRepository({
  collectionName: "activityLogs",
  defaults(record) {
    return {
      complaintId: record.complaintId,
      userId: record.userId,
      action: record.action,
      message: record.message,
      statusFrom: record.statusFrom ?? null,
      statusTo: record.statusTo ?? null,
    };
  },
  populateResolvers: {
    userId: async (userId, selectSpec) => {
      if (!userId) return null;
      const query = User.findById(userId);
      if (selectSpec) query.select(selectSpec);
      return query.lean();
    },
  },
});
