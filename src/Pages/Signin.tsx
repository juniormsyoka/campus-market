import React, { useState } from "react";
import { usersApi } from "../Services/api";
import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import { FaEnvelope, FaLock, FaSpinner } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "../store/userStore";
import { AuthResult } from "../types/auth";
import IconWrapper from "../Components/IconWrapper";

const Signin: React.FC = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const setUser = useUserStore((state) => state.setUser);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const authResult: AuthResult = await usersApi.login(form);

      if (authResult.success && authResult.token) {
        await setUser(authResult); // ✅ store handles fetching profile
        navigate("/profile");
      } else {
        setError(authResult.message || "Login failed");
      }
    } catch (err) {
      console.error(err);
      setError("Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) return;

    try {
      const authResult = await usersApi.googleLogin(
        credentialResponse.credential
      );

      if (authResult.success && authResult.token) {
        await setUser(authResult); // ✅ same flow as email login
        navigate("/profile");
      } else {
        setError(authResult.message || "Google login failed");
      }
    } catch (error) {
      console.error("Google login error:", error);
      setError("Google login failed");
    }
  };

  return (
    <div className="signup-container">
      <div className="signup-card">
        <div className="signup-content">
          <div className="signup-header">
            <h2 className="signup-title">Sign In</h2>
            <p className="signup-subtitle">
              Welcome back! Please enter your credentials.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="signup-form">
            <div className="form-group">
              <label htmlFor="email" className="form-label">Email</label>
              <div className="input-container">
                <span className="input-icon">
                  <IconWrapper icon={FaEnvelope} size={16} />
                </span>
                <input
                  type="email"
                  name="email"
                  id="email"
                  className={`form-input ${error ? "form-input-error" : ""}`}
                  placeholder="johnDoe@example.com"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">Password</label>
              <div className="input-container">
                <span className="input-icon">
                  <IconWrapper icon={FaLock} size={18} />
                </span>
                <input
                  type="password"
                  name="password"
                  id="password"
                  className={`form-input ${error ? "form-input-error" : ""}`}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
              </div>
              {error && (
                <div className="error-message">
                  <span className="error-icon">❗</span>
                  {error}
                </div>
              )}
            </div>

            <button type="submit" className="submit-button" disabled={loading}>
              {loading && (
                <span className="spinner">
                  <IconWrapper icon={FaSpinner} size={14} />
                </span>
              )}
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="divider">
            <div className="divider-line"></div>
            <div className="divider-text">
              <span>or</span>
            </div>
          </div>

          <div className="google-login-container">
            <GoogleLogin
              onSuccess={handleGoogleLogin}
              onError={() => setError("❌ Google Sign In Failed")}
            />
          </div>

          <div className="signup-footer">
            <p className="footer-text">
              Don’t have an account?{" "}
              <a href="/signup" className="footer-link">Sign up</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signin;
