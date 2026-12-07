import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import "./LoginForm.css";
import { useNavigate, useLocation } from "react-router-dom";

export default function LoginForm() {
  const { login, register, message } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegistering) {
        await register(email, password);
      } else {
        await login(email, password);
      }

      navigate(location.state?.from || "/", { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setIsRegistering(!isRegistering);
    setError("");
    setPassword("");
  }

  return (
    <div className="auth-container">
      <h2>{isRegistering ? "Register" : "Login"}</h2>

      {message && <p>{message}</p>}
      {error && <p className="error">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={isRegistering ? 8 : undefined}
          required
        />

        <button type="submit" disabled={loading}>
          {loading
            ? "Please wait..."
            : isRegistering
              ? "Register"
              : "Login"}
        </button>
      </form>

      <button
        type="button"
        onClick={switchMode}
        disabled={loading}
      >
        {isRegistering
          ? "Already have an account? Login"
          : "Don't have an account? Register"}
      </button>
    </div>
  );
}