import { LoginForm } from "./components/LoginForm.js";
import { authState } from "./store/AuthState.js";

async function init() {
  try {
    const authenticated = await authState.isAuthenticated();

    if (authenticated) {
      window.location.href = "/dashboard.html";
      return;
    }
  } catch {
    // not authenticated
  }

  new LoginForm();
}

init();