import { autoBind } from "../decorators/autoBind.js";
import { authState } from "../store/AuthState.js";
import { Base } from "./Base.js";
import { toast } from "./Toast.js";

export class ChangePassword extends Base<HTMLFormElement> {
  constructor() {
    super("change-password", "app", "afterbegin", "form");

    this._changePassword();
    this._renderErrors();
  }

  private _changePassword(): void {
    this.element.addEventListener("submit", this._handleChangePasswordSubmit);
  }

  /**
   * @desc set the new password using the verified reset token
   */
  @autoBind
  private async _handleChangePasswordSubmit(event: Event): Promise<void> {
    event.preventDefault();

    const [currentPasswordInput, passwordInput, confirmInput] =
      this._passwordInputs();

    const currentPassword = currentPasswordInput.value;
    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;

    if (
      !this._validatePasswords(
        currentPasswordInput,
        passwordInput,
        confirmInput,
        currentPassword,
        password,
        confirmPassword,
      )
    ) {
      return;
    }

    const submitBtn = this._submitBtn(this.element);
    submitBtn.disabled = true;

    try {
      await authState.changePassword(currentPassword, password);
      toast.success("Password updated successfully.");
      
      window.location.href = "/login.html";
    } catch (err) {
      toast.error("Could not change password.");
    } finally {
      submitBtn.disabled = false;
    }
  }

  private _validatePasswords(
    currentPasswordInput: HTMLInputElement,
    passwordInput: HTMLInputElement,
    confirmInput: HTMLInputElement,
    currentPassword: string,
    password: string,
    confirmPassword: string,
  ): boolean {
    let valid = true;

    const pattern = "^[A-Z](?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d]{7,}$";

    if (!currentPassword.trim()) {
      this._showFieldError(
        currentPasswordInput,
        "Current password is required",
      );

      valid = false;
    } else {
      this._clearFieldError(currentPasswordInput);
    }

    if (!password || password.length < 8) {
      this._showFieldError(
        passwordInput,
        "Password must be at least 8 characters",
      );

      valid = false;
    } else if (!new RegExp(pattern).test(password)) {
      this._showFieldError(
        passwordInput,
        "Password must contain at least one letter and one number",
      );

      valid = false;
    } else {
      this._clearFieldError(passwordInput);
    }

    if (confirmPassword !== password) {
      this._showFieldError(confirmInput, "Passwords do not match");

      valid = false;
    } else {
      this._clearFieldError(confirmInput);
    }

    return valid;
  }

  private _passwordInputs(): [
    HTMLInputElement,
    HTMLInputElement,
    HTMLInputElement,
  ] {
    const currentPasswordInput = this.element.querySelector(
      "#current-password",
    ) as HTMLInputElement;

    const newPasswordInput = this.element.querySelector(
      "#new-password",
    ) as HTMLInputElement;

    const confirmPasswordInput = this.element.querySelector(
      "#confirm-password",
    ) as HTMLInputElement;

    return [currentPasswordInput, newPasswordInput, confirmPasswordInput];
  }

  private _submitBtn(form: HTMLFormElement): HTMLButtonElement {
    return form.querySelector("button[type='submit']") as HTMLButtonElement;
  }

  private _renderErrors(): void {
    this._passwordInputs().forEach((input) => {
      input.insertAdjacentElement("afterend", this._createErrorMessage());
    });
  }

  private _createErrorMessage(): HTMLParagraphElement {
    const errorMessage = document.createElement("p");
    errorMessage.className = "error-message";
    errorMessage.textContent = "";
    return errorMessage;
  }

  private _showFieldError(input: HTMLInputElement, message: string): void {
    const errorElement = input.nextElementSibling as HTMLElement;
    errorElement.textContent = message;
  }

  private _clearFieldError(input: HTMLInputElement): void {
    const errorElement = input.nextElementSibling as HTMLElement;
    errorElement.textContent = " ";
  }
}
