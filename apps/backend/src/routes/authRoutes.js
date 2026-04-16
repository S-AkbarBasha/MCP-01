import { Router } from "express";
import { body } from "express-validator";
import { listStaff, login, me, register } from "../controllers/authController.js";
import { validateRequest } from "../middleware/validate.js";
import { authMiddleware } from "../middleware/auth.js";
import { allowRoles } from "../middleware/rbac.js";
import { ROLE_VALUES } from "../constants/roles.js";

const router = Router();

router.post(
  "/register",
  [
    body("name").trim().notEmpty(),
    body("email").isEmail(),
    body("password").isLength({ min: 6 }),
    body("role").optional().isIn(ROLE_VALUES),
    body("ward").optional().trim().isLength({ min: 2 }),
  ],
  validateRequest,
  register
);

router.post(
  "/login",
  [body("email").isEmail(), body("password").isLength({ min: 6 })],
  validateRequest,
  login
);

router.get("/me", authMiddleware, me);
router.get("/staff", authMiddleware, allowRoles("officer"), listStaff);

export default router;
