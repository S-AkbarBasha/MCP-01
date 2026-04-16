import { Router } from "express";
import { getHotspots, getPredictions } from "../controllers/mlController.js";
import { authMiddleware } from "../middleware/auth.js";
import { allowRoles } from "../middleware/rbac.js";

const router = Router();

router.get("/hotspots", authMiddleware, allowRoles("officer"), getHotspots);
router.get("/predictions", authMiddleware, allowRoles("officer"), getPredictions);

export default router;
