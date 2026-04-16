import { Router } from "express";
import { body, param } from "express-validator";
import {
  addComment,
  citizenTrack,
  createComplaint,
  getComplaintById,
  getTimeline,
  listComplaints,
} from "../controllers/complaintController.js";
import { authMiddleware } from "../middleware/auth.js";
import { allowRoles } from "../middleware/rbac.js";
import { validateRequest } from "../middleware/validate.js";
import { upload } from "../utils/upload.js";

const router = Router();

router.use(authMiddleware);

router.post(
  "/",
  allowRoles("citizen"),
  upload.single("image"),
  [
    body("title").trim().notEmpty(),
    body("description").trim().notEmpty(),
    body("category").isIn(["pothole", "garbage", "streetlight", "drainage"]),
    body("lat").isFloat({ min: -90, max: 90 }),
    body("lng").isFloat({ min: -180, max: 180 }),
    body("ward").trim().notEmpty(),
  ],
  validateRequest,
  createComplaint
);

router.get("/", listComplaints);

router.get("/:id", [param("id").isUUID()], validateRequest, getComplaintById);

router.get("/:id/track", allowRoles("citizen"), [param("id").isUUID()], validateRequest, citizenTrack);

router.post(
  "/:id/comments",
  [param("id").isUUID(), body("message").trim().isLength({ min: 2 })],
  validateRequest,
  addComment
);

router.get("/:id/timeline", [param("id").isUUID()], validateRequest, getTimeline);

export default router;
