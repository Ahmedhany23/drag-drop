import { autoBind } from "../decorators/autoBind.js";
import { authState } from "../store/AuthState.js";
import { Base } from "./Base.js";

export class Logout extends Base<HTMLButtonElement> {
  constructor() {
    super("logout", "app", "beforebegin", "button");

    this._logout();
  }

  private _logout(): void {
    this.element.addEventListener("click", this._handleLogout);
  }

  @autoBind
  private async _handleLogout(): Promise<void> {
    try {
      await authState.logout();
      window.location.replace("/login.html");
    } catch (err) {
      console.error(err);
    }
  }
}
