import { createJsonRepository } from "../storage/jsonRepository.js";
import { STATUS, STATUS_VALUES } from "../constants/status.js";
import { User } from "./User.js";

export const Complaint = createJsonRepository({
  collectionName: "complaints",
  defaults(record) {
    return {
      title: record.title?.trim(),
      description: record.description?.trim(),
      category: record.category,
      image: record.image || "",
      location: {
        lat: Number(record.location?.lat),
        lng: Number(record.location?.lng),
      },
      ward: record.ward?.trim(),
      status: STATUS_VALUES.includes(record.status) ? record.status : STATUS.REPORTED,
      createdBy: record.createdBy,
      assignedTo: record.assignedTo ?? null,
      estimatedResolutionDays: record.estimatedResolutionDays ?? null,
      resolvedAt: record.resolvedAt ?? null,
    };
  },
  populateResolvers: {
    createdBy: async (userId, selectSpec) => {
      if (!userId) return null;
      const query = User.findById(userId);
      if (selectSpec) query.select(selectSpec);
      return query.lean();
    },
    assignedTo: async (userId, selectSpec) => {
      if (!userId) return null;
      const query = User.findById(userId);
      if (selectSpec) query.select(selectSpec);
      return query.lean();
    },
  },
});

Complaint.aggregate = async function aggregate(pipeline = []) {
  const records = await Complaint.readRecords();
  let items = [...records];

  for (const stage of pipeline) {
    if (stage.$match) {
      items = items.filter((record) => {
        return Object.entries(stage.$match).every(([key, expected]) => {
          const actual = key
            .split(".")
            .reduce((value, part) => (value === null || value === undefined ? undefined : value[part]), record);

          if (expected && typeof expected === "object" && !Array.isArray(expected)) {
            if (Object.prototype.hasOwnProperty.call(expected, "$ne")) {
              return actual !== expected.$ne;
            }
          }

          return actual === expected;
        });
      });
    }

    if (stage.$group) {
      const fieldName = String(stage.$group._id || "").replace(/^\$/, "");
      const grouped = new Map();

      for (const record of items) {
        const key = fieldName ? record[fieldName] : null;
        grouped.set(key, (grouped.get(key) || 0) + 1);
      }

      items = [...grouped.entries()].map(([key, count]) => ({ _id: key, count }));
    }

    if (stage.$project) {
      items = items.map((record) => {
        const projected = {};
        for (const [key, value] of Object.entries(stage.$project)) {
          if (key === "_id" && value === 0) {
            continue;
          }

          if (typeof value === "string" && value.startsWith("$")) {
            projected[key] = record[value.slice(1)];
          } else if (value === 1) {
            projected[key] = record[key];
          }
        }
        return projected;
      });
    }

    if (stage.$sort) {
      const [[sortField, direction]] = Object.entries(stage.$sort);
      items.sort((left, right) => {
        if (left[sortField] === right[sortField]) return 0;
        return direction < 0 ? right[sortField] - left[sortField] : left[sortField] - right[sortField];
      });
    }
  }

  return items;
};
