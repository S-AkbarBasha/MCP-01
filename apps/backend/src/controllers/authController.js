import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";

export async function register(req, res) {
  const { name, email, password, role, ward, phone } = req.body;

  const exists = await User.findOne({ email });
  if (exists) {
    return res.status(409).json({ message: "Email already registered" });
  }

  const user = await User.create({ name, email, password, role, ward, phone });
  const token = signToken(user);

  return res.status(201).json({
    message: "Registration successful",
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      ward: user.ward,
    },
  });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = signToken(user);
  return res.json({
    message: "Login successful",
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      ward: user.ward,
    },
  });
}

export async function me(req, res) {
  return res.json({ user: req.user });
}

export async function listStaff(req, res) {
  const staff = await User.find({ role: "staff", isActive: true }).select("name email ward role");
  return res.json({ staff });
}
