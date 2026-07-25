import { LoginForm } from "./components/LoginForm.js";
import { authState } from "./store/AuthState.js";

if (authState.isAuthenticated()) {
  window.location.href = "/";
} else {
  new LoginForm();
}