import { RegisterForm } from "./components/RegisterForm.js";
import { authState } from "./store/AuthState.js";

async function init() {
  if (await authState.isAuthenticated()) {
    window.location.href = "/dashboard.html";
  } else {
    new RegisterForm();
  }
}

init();
