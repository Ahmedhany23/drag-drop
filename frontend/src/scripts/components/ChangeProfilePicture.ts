import { autoBind } from "../decorators/autoBind.js";
import { authState } from "../store/AuthState.js";
import { Base } from "./Base.js";
import { toast } from "./Toast.js";

const DEFAULT_AVATAR =
  "https://i.pinimg.com/736x/70/27/82/70278271b61d65caf231fe6be083805a.jpg";

export class ChangeProfilePicture extends Base<HTMLDivElement> {
  private _selectedFile: File | null = null;

  constructor() {
    super("profile-picture-form", "app", "afterbegin", "form");

    this._renderUserInfo();
    this._bindEvents();
  }

  private _profilePreview(): HTMLImageElement {
    return this.element.querySelector(".profile-preview")! as HTMLImageElement;
  }

  private _fileInput(): HTMLInputElement {
    return this.element.querySelector("#profile-image")! as HTMLInputElement;
  }

  private _form(): HTMLFormElement {
    return this.element.querySelector(
      ".profile-picture-form",
    )! as HTMLFormElement;
  }

  private _renderUserInfo(): void {
    this._profilePreview().src =
      authState.getUserInfo()?.profile_pic || DEFAULT_AVATAR;
  }

  private _bindEvents(): void {
    this._fileInput().addEventListener("change", this._handleChange);
    this._form().addEventListener("submit", this._handleSubmit);
  }

  @autoBind
  private _handleChange(): void {
    const file = this._fileInput().files?.[0];
    if (!file) return;

    this._selectedFile = file;
    this._profilePreview().src = URL.createObjectURL(file);
  }

  @autoBind
  private async _handleSubmit(e: Event): Promise<void> {
    e.preventDefault();

    if (!this._selectedFile) return;

    try {
      await authState.updateProfilePicture(this._selectedFile);

      // show a toast here, you already have a toast template
      toast.success("Profile picture updated");
    } catch (err) {
      console.error(err);
      // show a toast here, you already have a toast template
    }
  }
}
