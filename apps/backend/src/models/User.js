import bcrypt from "bcryptjs";
import { createJsonRepository } from "../storage/jsonRepository.js";

export const User = createJsonRepository({
  collectionName: "users",
  defaultSelect: "-password",
  defaults(record) {
    const defaults = {
      name: record.name?.trim(),
      email: record.email?.trim().toLowerCase(),
      role: record.role || "citizen",
      ward: record.ward || "General",
      phone: record.phone || "",
      isActive: record.isActive ?? true,
    };

    if (record.password !== undefined) {
      defaults.password = record.password;
    }

    return defaults;
  },
  async beforeSave(record) {
    if (record.password && !record.password.startsWith("$2")) {
      record.password = await bcrypt.hash(record.password, 10);
    }

    return record;
  },
});
