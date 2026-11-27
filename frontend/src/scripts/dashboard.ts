import { AddList } from "./components/AddList.js";
import { DropdownMenu } from "./components/DropdownMenu.js";
import { Fields } from "./components/Fields.js";

import "./components/Popup.js";
import { RenderLists } from "./components/RenderLists.js";
import { authState } from "./store/AuthState.js";
import { projectState } from "./store/ProjectState.js";

async function init() {
  const demoMode = new URLSearchParams(window.location.search).get("demo") === "1";

  if (demoMode) {
    authState.setDemoUser();
    new RenderLists();
    new Fields();
    new AddList();
    new DropdownMenu();
    projectState.loadDemoData();
  } else if (!(await authState.isAuthenticated())) {
    window.location.href = "/login.html";
  } else {
    new RenderLists();
    new Fields();
    new AddList();
    new DropdownMenu();
    await projectState.init();
  }
}

init();
