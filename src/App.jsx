
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import AuthPage from "./pages/AuthPage";
import Configuration from "./pages/Configuration";
import { auth } from "./firebase/config";

function App() {
  const [user, setUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    return onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setIsCheckingAuth(false);
        setAuthError("");
      },
      (error) => {
        console.error("Couldn't verify the signed-in user:", error);
        setAuthError("We couldn't verify your session. Check your connection and reload the page.");
        setIsCheckingAuth(false);
      }
    );
  }, []);

  if (isCheckingAuth) {
    return (
      <main className="app-loading" aria-live="polite">
        <span className="loading-spinner" aria-hidden="true" />
        <p>Checking your account...</p>
      </main>
    );
  }

  if (authError) {
    return (
      <main className="app-loading">
        <p className="form-message form-error" role="alert">
          {authError}
        </p>
        <button className="submit-button reload-button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </main>
    );
  }

  return (
    user ? <Configuration user={user} /> : <AuthPage />
  );
}

export default App;
