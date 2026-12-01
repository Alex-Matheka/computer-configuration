import { useState } from "react";
import {
  loginUser,
  registerUser,
  resetUserPassword
} from "../firebase/auth";

const authErrorMessages = {
  "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/user-not-found": "The email or password is incorrect.",
  "auth/wrong-password": "The email or password is incorrect.",
  "auth/user-disabled": "This account has been disabled. Contact support for help.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed": "Couldn't connect. Check your internet connection and try again.",
  "auth/operation-not-allowed": "Email and password sign-in isn't enabled for this project.",
  "auth/weak-password": "Choose a stronger password with at least 6 characters."
};

function AuthPage({ authError }) {
  const [mode, setMode] = useState("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (mode === "register" && password !== confirmPassword) {
      setError("Your passwords don't match.");
      return;
    }

    if (mode === "register" && !displayName.trim()) {
      setError("Enter your name to create an account.");
      return;
    }

    if (mode === "register" && password.length < 6) {
      setError("Choose a password with at least 6 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      const normalizedEmail = email.trim();

      if (mode === "register") {
        await registerUser(displayName, normalizedEmail, password);
      } else if (mode === "login") {
        await loginUser(normalizedEmail, password);
      } else {
        await resetUserPassword(normalizedEmail);
        setNotice("If an account exists for that email, a password reset link is on its way.");
      }
    } catch (authRequestError) {
      console.error("Authentication request failed:", authRequestError);

      if (
        mode === "reset" &&
        authRequestError.code === "auth/user-not-found"
      ) {
        setNotice("If an account exists for that email, a password reset link is on its way.");
      } else {
        setError(
          authErrorMessages[authRequestError.code] ??
            "We couldn't complete that request. Please try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isResetMode = mode === "reset";
  const isRegisterMode = mode === "register";

  return (
    <main className="auth-page">
      <section className="auth-showcase" aria-label="Computer Configuration">
        <div className="showcase-orbit showcase-orbit-large" />
        <div className="showcase-orbit showcase-orbit-small" />
        <a className="brand brand-light" href="/" aria-label="Computer Configuration home">
          <span className="brand-mark" aria-hidden="true">
            C
          </span>
          <span>Computer Configuration</span>
        </a>
        <div className="showcase-copy">
          <span className="eyebrow">YOUR NEXT BUILD STARTS HERE</span>
          <h1>Every great build starts with a plan.</h1>
          <p>
            Sign in to explore components and bring your ideal computer
            configuration together.
          </p>
        </div>
        <div className="showcase-note">
          <span className="showcase-note-dot" />
          Your builds, all in one place
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <a className="brand brand-dark" href="/" aria-label="Computer Configuration home">
            <span className="brand-mark" aria-hidden="true">
              C
            </span>
            <span>Computer Configuration</span>
          </a>

          <div className="auth-heading">
            <span className="eyebrow">
              {isResetMode ? "ACCOUNT RECOVERY" : "COMPUTER CONFIGURATION"}
            </span>
            <h2>
              {isResetMode
                ? "Reset your password"
                : isRegisterMode
                  ? "Create your account"
                  : "Welcome back"}
            </h2>
            <p>
              {isResetMode
                ? "Enter the email address linked to your account."
                : isRegisterMode
                  ? "Create an account to start planning your next build."
                  : "Sign in to pick up where you left off."}
            </p>
          </div>

          {!isResetMode && (
            <div className="auth-tabs" role="tablist" aria-label="Account action">
              <button
                type="button"
                role="tab"
                aria-selected={!isRegisterMode}
                className={!isRegisterMode ? "auth-tab active" : "auth-tab"}
                onClick={() => changeMode("login")}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isRegisterMode}
                className={isRegisterMode ? "auth-tab active" : "auth-tab"}
                onClick={() => changeMode("register")}
              >
                Create account
              </button>
            </div>
          )}

          {authError && (
            <p className="form-message form-error" role="alert">
              {authError}
            </p>
          )}
          {error && (
            <p className="form-message form-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="form-message form-success" role="status">
              {notice}
            </p>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegisterMode && (
              <label className="form-field">
                <span>Full name</span>
                <input
                  autoComplete="name"
                  name="name"
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Your name"
                  required
                  type="text"
                  value={displayName}
                />
              </label>
            )}

            <label className="form-field">
              <span>Email address</span>
              <input
                autoComplete="email"
                name="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </label>

            {!isResetMode && (
              <label className="form-field">
                <span>Password</span>
                <span className="password-input">
                  <input
                    autoComplete={isRegisterMode ? "new-password" : "current-password"}
                    minLength={isRegisterMode ? 6 : undefined}
                    name="password"
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isRegisterMode ? "At least 6 characters" : "Enter your password"}
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                  />
                  <button
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="password-toggle"
                    onClick={() => setShowPassword((isVisible) => !isVisible)}
                    type="button"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </span>
              </label>
            )}

            {isRegisterMode && (
              <label className="form-field">
                <span>Confirm password</span>
                <input
                  autoComplete="new-password"
                  name="confirmPassword"
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  required
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                />
              </label>
            )}

            {!isResetMode && !isRegisterMode && (
              <button
                className="text-button forgot-password"
                onClick={() => changeMode("reset")}
                type="button"
              >
                Forgot password?
              </button>
            )}

            <button className="submit-button" disabled={isSubmitting} type="submit">
              {isSubmitting
                ? "Please wait..."
                : isResetMode
                  ? "Send reset link"
                  : isRegisterMode
                    ? "Create account"
                    : "Sign in"}
            </button>
          </form>

          {isResetMode && (
            <button
              className="text-button back-to-login"
              onClick={() => changeMode("login")}
              type="button"
            >
              Back to sign in
            </button>
          )}

          <p className="auth-legal">
            Keep your account details secure to protect your configurations.
          </p>
        </div>
      </section>
    </main>
  );
}

export default AuthPage;
