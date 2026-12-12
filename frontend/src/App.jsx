import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

// const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";


const API_URL = import.meta.env.VITE_API_URL || "https://google-gemini-backend.onrender.com";

function App() {
  const [authMode, setAuthMode] = useState("login"); // login | register
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);

  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [authSuccess, setAuthSuccess] = useState("");

  const client = useMemo(
    () =>
      axios.create({
        baseURL: API_URL,
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : {},
      }),
    [token]
  );

  useEffect(() => {
    const checkSession = async () => {
      if (!token) return;
      try {
        const res = await client.get("/auth/me");
        setUser(res.data.user);
        await fetchHistory();
      } catch (err) {
        localStorage.removeItem("token");
        setToken("");
        setUser(null);
      }
    };
    checkSession();
  }, [token, client]);

  const fetchHistory = async () => {
    if (!token) return;
    try {
      const res = await client.get("/api/history");
      setChat(
        res.data.history.map((h) => ({
          sender: h.role === "user" ? "user" : "bot",
          text: h.text,
        }))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleAuth = async (mode) => {
    if (mode === "register" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setAuthLoading(true);
    setError("");
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };

      const res = await axios.post(`${API_URL}${endpoint}`, payload);
      const { token: newToken, user: profile } = res.data;
      localStorage.setItem("token", newToken);
      setToken(newToken);
      setUser(profile);
      setName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      await fetchHistory();
    } catch (err) {
      const msg =
        err.response?.data?.error || err.message || "Authentication failed";
      setError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
    setChat([]);
  };

  const sendMessage = async () => {
    if (!message.trim()) return;
    if (!token) {
      setError("Please login to chat.");
      return;
    }

    const newChat = [...chat, { sender: "user", text: message }];
    setChat(newChat);
    setLoading(true);
    setError("");

    try {
      const res = await client.post("/api/chat", { message });
      setChat([...newChat, { sender: "bot", text: res.data.answer }]);
    } catch (error) {
      setChat([
        ...newChat,
        { sender: "bot", text: "✖ Error connecting to NEXA AI" },
      ]);
      console.error(error);
    } finally {
      setMessage("");
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError("Please enter your email address.");
      setAuthSuccess("");
      return;
    }

    setAuthLoading(true);
    setError("");
    setAuthSuccess("");
    try {
      await axios.post(`${API_URL}/auth/forgot-password`, { email });
      setAuthSuccess("Password reset instructions have been sent to your email.");
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to request a password reset right now. Please try again."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const isAuthenticated = Boolean(user && token);

  return (
    <div className="app">
      <div className="chat-container">
        {/* Header */}
        <div className="header">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" role="img">
                <path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2zm6 12l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9L18 14z" />
              </svg>
            </div>
            <div className="brand-copy">
              <h2>NEXA AI</h2>
              <p>Your Smart AI Assistant</p>
            </div>
          </div>
          <span className="online-status"><span></span>Online</span>
        </div>

        {!isAuthenticated ? (
          <main className="auth-screen">
            <div className="auth-heading">
              <div className="auth-spark" aria-hidden="true">✦</div>
              <h1>
                {forgotMode
                  ? "Reset your password"
                  : authMode === "register"
                    ? "Create Your Account"
                    : "Welcome Back!"}
              </h1>
              <p>
                {forgotMode
                  ? "Enter your email and we'll help you regain access"
                  : authMode === "register"
                    ? "Join NEXA AI and start your AI journey today."
                    : "Sign in to continue to your AI workspace"}
              </p>
            </div>

            <div className="auth-card">
              {!forgotMode && (
                <div className="auth-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === "login"}
                    className={authMode === "login" ? "tab active" : "tab"}
                    onClick={() => {
                      setAuthMode("login");
                      setForgotMode(false);
                      setConfirmPassword("");
                      setError("");
                      setAuthSuccess("");
                    }}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === "register"}
                    className={authMode === "register" ? "tab active" : "tab"}
                    onClick={() => {
                      setAuthMode("register");
                      setForgotMode(false);
                      setError("");
                      setAuthSuccess("");
                    }}
                  >
                    Register
                  </button>
                </div>
              )}

              {forgotMode ? (
                <form
                  className="auth-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleForgotPassword();
                  }}
                >
                  <label className="field-label" htmlFor="reset-email">Email address</label>
                  <div className="input-wrap">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3V5zm2 2v.5l7 5.25 7-5.25V7H5zm14 10V10l-7 5.25L5 10v7h14z" /></svg>
                    <input
                      id="reset-email"
                      className="auth-input"
                      type="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  {error && <div className="error">{error}</div>}
                  {authSuccess && <div className="success">{authSuccess}</div>}
                  <button className="auth-btn" type="submit" disabled={authLoading}>
                    {authLoading ? "Sending..." : "Send reset link"}
                  </button>
                  <button
                    className="back-link"
                    type="button"
                    onClick={() => {
                      setForgotMode(false);
                      setAuthMode("login");
                      setError("");
                      setAuthSuccess("");
                    }}
                  >
                    ← Back to login
                  </button>
                </form>
              ) : (
                <form
                  className="auth-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAuth(authMode);
                  }}
                >
                  {authMode === "register" && (
                    <>
                      <label className="field-label" htmlFor="full-name">Full name</label>
                      <div className="input-wrap">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0-8c1.65 0 3 1.35 3 3s-1.35 3-3 3-3-1.35-3-3 1.35-3 3-3zm0 10c-4.42 0-8 2.24-8 5v3h16v-3c0-2.76-3.58-5-8-5zm-6 5.5c.35-1.32 2.9-2.5 6-2.5s5.65 1.18 6 2.5H6z" /></svg>
                        <input
                          id="full-name"
                          className="auth-input"
                          type="text"
                          placeholder="Enter your full name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </div>
                    </>
                  )}

                  <label className="field-label" htmlFor="email">Email address</label>
                  <div className="input-wrap">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3V5zm2 2v.5l7 5.25 7-5.25V7H5zm14 10V10l-7 5.25L5 10v7h14z" /></svg>
                    <input
                      id="email"
                      className="auth-input"
                      type="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <label className="field-label" htmlFor="password">Password</label>
                  <div className="input-wrap">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 9V7a5 5 0 0 0-10 0v2H5v12h14V9h-2zm-8-2a3 3 0 0 1 6 0v2H9V7zm8 12H7v-8h10v8zm-6-6h2v4h-2v-4z" /></svg>
                    <input
                      id="password"
                      className="auth-input"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((current) => !current)}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  {authMode === "register" && (
                    <>
                      <label className="field-label" htmlFor="confirm-password">Confirm password</label>
                      <div className="input-wrap">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 9V7a5 5 0 0 0-10 0v2H5v12h14V9h-2zm-8-2a3 3 0 0 1 6 0v2H9V7zm8 12H7v-8h10v8zm-6-6h2v4h-2v-4z" /></svg>
                        <input
                          id="confirm-password"
                          className="auth-input"
                          type={showPassword ? "text" : "password"}
                          placeholder="Confirm your password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                      </div>
                    </>
                  )}

                  {authMode === "login" && (
                    <button
                      type="button"
                      className="forgot-link"
                      onClick={() => {
                        setForgotMode(true);
                        setError("");
                        setAuthSuccess("");
                      }}
                    >
                      Forgot password?
                    </button>
                  )}

                  {error && <div className="error">{error}</div>}
                  {authSuccess && <div className="success">{authSuccess}</div>}
                  <button className="auth-btn" type="submit" disabled={authLoading}>
                    {authLoading
                      ? "Please wait..."
                      : authMode === "login"
                        ? "Login to Chat"
                        : "Create Account"}
                  </button>
                </form>
              )}
            </div>

            <div className="powered-by auth-powered">Powered by <strong>Google Gemini</strong></div>
          </main>
        ) : (
          <>
            <div className="top-row">
              <span className="user-chip">
                {user.name} · {user.email}
              </span>
              <button className="logout" onClick={handleLogout}>
                Logout
              </button>
            </div>
            <div className="history-row">
              <span className="history-label">Your saved chat</span>
              <div className="history-actions">
                <button className="ghost" onClick={fetchHistory}>
                  Refresh
                </button>
                <button
                  className="ghost danger"
                  onClick={async () => {
                    try {
                      await client.delete("/api/history");
                      setChat([]);
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Chat Box */}
            <div className="chat-box">
              {chat.length === 0 && (
                <div className="welcome">
                  <div className="welcome-greeting">Hello! <span>👋</span></div>
                  <p>
                    I'm Nexa, your personal AI assistant. Ask me anything and let's explore ideas together.
                  </p>
                </div>
              )}

              {chat.map((c, i) => (
                <div key={i} className={`message ${c.sender}`}>
                  <span>{c.text}</span>
                </div>
              ))}

              {loading && (
                <div className="message bot typing">Nexa is typing...</div>
              )}
            </div>

            {/* Input */}
            <div className="input-area">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask Nexa anything..."
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              />
              <button onClick={sendMessage} disabled={loading} aria-label="Send message">
                ➤
              </button>
            </div>
            <div className="powered-by">Powered by <strong>Google Gemini</strong></div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
