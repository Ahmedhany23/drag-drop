import { authState } from "./store/AuthState.js";

window.addEventListener("DOMContentLoaded", async () => {
  try {
    await authState.getUser();

    window.location.href = "/dashboard.html";
  } catch {
    // user is not authenticated
    window.location.href = "/login.html";
  }
});
