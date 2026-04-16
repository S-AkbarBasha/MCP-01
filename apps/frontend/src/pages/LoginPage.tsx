import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../context/AuthContext";

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setError("");
    try {
      await login(values.email, values.password);
      navigate("/");
    } catch {
      setError("Login failed. Check your email and password.");
    }
  }

  return (
    <div className="auth-shell">
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)}>
        <h1>Municipal Grievance Portal</h1>
        <p>Secure login for citizens, staff, and ward officers.</p>

        <label>Email</label>
        <input type="email" {...register("email")} />
        {errors.email ? <small className="error">{errors.email.message}</small> : null}

        <label>Password</label>
        <input type="password" {...register("password")} />
        {errors.password ? <small className="error">{errors.password.message}</small> : null}

        {error ? <small className="error">{error}</small> : null}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Login"}
        </button>

        <p className="muted">
          New user? <Link to="/register">Create account</Link>
        </p>
      </form>
    </div>
  );
}
