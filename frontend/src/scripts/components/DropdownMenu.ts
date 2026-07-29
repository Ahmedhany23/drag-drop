import { autoBind } from "../decorators/autoBind.js";
import { authState } from "../store/AuthState.js";
import { Base } from "./Base.js";

const DEFAULT_AVATAR =
  "https://i.pinimg.com/736x/70/27/82/70278271b61d65caf231fe6be083805a.jpg";

export class DropdownMenu extends Base<HTMLDivElement> {
  private _isOpen = false;

  constructor() {
    super("dropdown-menu", "app", "afterbegin", "div");

    this._renderUserInfo();
    this._configure();
  }

  private _configure(): void {
    this._avatarBtn().addEventListener("click", this._handleToggle);

    this._logoutBtn().addEventListener("click", this._handleLogout);

    this._profileBtn().addEventListener("click", this._handleProfile);

    document.addEventListener("click", this._handleOutsideClick);
  }

  private _avatarBtn(): HTMLButtonElement {
    return this.element.querySelector(
      ".avatar-btn",
    ) as HTMLButtonElement;
  }

  private _avatar(): HTMLImageElement {
    return this.element.querySelector(".avatar") as HTMLImageElement;
  }

  private _avatarPreview(): HTMLImageElement {
    return this.element.querySelector(
      ".avatar-preview",
    ) as HTMLImageElement;
  }

  private _dropdownContent(): HTMLDivElement {
    return this.element.querySelector(
      ".dropdown-content",
    ) as HTMLDivElement;
  }

  private _email(): HTMLParagraphElement {
    return this.element.querySelector(".email") as HTMLParagraphElement;
  }

  private _logoutBtn(): HTMLButtonElement {
    return this.element.querySelector(
      ".logout-btn",
    ) as HTMLButtonElement;
  }

  private _profileBtn(): HTMLButtonElement {
    return this.element.querySelector(
      ".profile-btn",
    ) as HTMLButtonElement;
  }

  private async _renderUserInfo(): Promise<void> {
    const user = await authState.getUser();

    this._email().textContent = user?.email ?? "";

    const avatar = user?.profile_pic || DEFAULT_AVATAR;

    this._avatar().src = avatar;
    this._avatarPreview().src = avatar;
  }

  @autoBind
  private _handleToggle(event: MouseEvent): void {
    event.stopPropagation();

    this._isOpen = !this._isOpen;

    this._dropdownContent().classList.toggle("hidden");
  }

  @autoBind
  private _handleOutsideClick(): void {
    if (!this._isOpen) return;

    this._isOpen = false;
    this._dropdownContent().classList.add("hidden");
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

  @autoBind
  private _handleProfile(): void {
    window.location.href = "/profile.html";
  }
}