import { AddList } from "./components/AddList.js";
import { Fields } from "./components/Fields.js";
import { Logout } from "./components/Logout.js";
import { Popup } from "./components/Popup.js";
import { RenderLists } from "./components/RenderLists.js";
import { authState } from "./store/AuthState.js";
import { projectState } from "./store/ProjectState.js";

async function init() {
  if (!await authState.isAuthenticated()) {
    window.location.href = "/login.html";
  } else {
    projectState.init();
    new RenderLists();
    new Fields();
    new AddList();
    new Popup();
    new Logout();
  }
}

init();
