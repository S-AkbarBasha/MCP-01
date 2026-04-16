import { Router } from "express";
import { officerSummary } from "../controllers/dashboardController.js";
import { authMiddleware } from "../middleware/auth.js";
import { allowRoles } from "../middleware/rbac.js";

const router = Router();

router.get("/summary", authMiddleware, allowRoles("officer"), officerSummary);

export default router;
