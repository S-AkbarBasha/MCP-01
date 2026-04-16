import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../context/AuthContext";

const schema = z.object({
  name: z.string().min(2),
  email: z.email("Enter a valid email"),
  password: z.string().min(6),
  role: z.enum(["citizen", "staff", "officer"]),
  ward: z.string().min(2),
});

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: signup } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: "citizen", ward: "Ward 1" },
  });

  async function onSubmit(values: FormValues) {
    setError("");
    try {
      await signup(values);
      navigate("/");
    } catch {
      setError("Registration failed. Try another email.");
    }
  }

  return (
    <div className="auth-shell">
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)}>
        <h1>Create account</h1>
        <p>Register as citizen, staff, or ward officer.</p>

        <label>Full Name</label>
        <input {...register("name")} />
        {errors.name ? <small className="error">{errors.name.message}</small> : null}

        <label>Email</label>
        <input type="email" {...register("email")} />
        {errors.email ? <small className="error">{errors.email.message}</small> : null}

        <label>Password</label>
        <input type="password" {...register("password")} />
        {errors.password ? <small className="error">{errors.password.message}</small> : null}

        <label>Role</label>
        <select {...register("role")}>
          <option value="citizen">Citizen</option>
          <option value="staff">Municipal Staff</option>
          <option value="officer">Ward Officer</option>
        </select>

        <label>Ward</label>
        <input {...register("ward")} />
        {errors.ward ? <small className="error">{errors.ward.message}</small> : null}

        {error ? <small className="error">{error}</small> : null}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : "Create Account"}
        </button>

        <p className="muted">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
}
