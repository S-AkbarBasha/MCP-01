import { Router } from "express";
import { body, param } from "express-validator";
import {
  assignComplaint,
  getMyTasks,
  updateStatus,
} from "../controllers/assignmentController.js";
import { authMiddleware } from "../middleware/auth.js";
import { allowRoles } from "../middleware/rbac.js";
import { validateRequest } from "../middleware/validate.js";

const router = Router();

router.use(authMiddleware);

router.post(
  "/assign",
  allowRoles("officer"),
  [body("complaintId").isUUID(), body("staffId").isUUID()],
  validateRequest,
  assignComplaint
);

router.patch(
  "/:id/status",
  allowRoles("staff", "officer"),
  [param("id").isUUID(), body("status").isIn(["Assigned", "In Progress", "Resolved"]), body("note").optional().isString()],
  validateRequest,
  updateStatus
);

router.get("/my-tasks", allowRoles("staff"), getMyTasks);

export default router;
