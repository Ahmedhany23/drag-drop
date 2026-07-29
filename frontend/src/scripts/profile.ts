import { ChangePassword } from "./components/ChangePassword.js";
import { ChangeProfilePicture } from "./components/ChangeProfilePicture.js";
import { DropdownMenu } from "./components/DropdownMenu.js";
import { authState } from "./store/AuthState.js";

async function init() {
  if (!(await authState.isAuthenticated())) {
    window.location.href = "/login.html";
  } else {
    new DropdownMenu();
    new ChangeProfilePicture();
    new ChangePassword();
  }
}

init();
