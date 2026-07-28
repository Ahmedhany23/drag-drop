import { autoBind } from "../decorators/autoBind.js";
import { authState } from "../store/AuthState.js";
import { Base } from "./Base.js";
import { toast } from "./Toast.js";

type Step = "email" | "otp" | "reset";


const RESEND_COOLDOWN_SECONDS = 30;

export class ForgotPasswordForm extends Base<HTMLDivElement> {
  private _email = "";
  private _resetToken = "";
  private _resendIntervalId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    super("forgot-password-form", "app", "afterbegin", "div");

    this._renderErrors();
    this._emailStep();
    this._otpStep();
    this._resetStep();
    this._showStep("email");
  }

  // STEP 1: enter email

  private _emailStep(): void {
    this._emailForm().addEventListener("submit", this._handleEmailSubmit);
  }

  /**
   * @desc send a reset code to the user email
   */
  @autoBind
  private async _handleEmailSubmit(event: Event): Promise<void> {
    event.preventDefault();

    const emailInput = this._emailInput();
    const email = emailInput.value.trim();

    if (!this._validateEmail(emailInput, email)) return;

    const submitBtn = this._submitBtn(this._emailForm());
    submitBtn.disabled = true;

    try {
      await authState.passwordReset(email);
      this._email = email;
      this._setOtpEmailLabel(email);
      toast.success("We sent a verification code to your email");
      this._startResendCooldown();
      this._showStep("otp");
    } catch (err) {
      toast.error("Could not send the reset code");
    } finally {
      submitBtn.disabled = false;
    }
  }

  // STEP 2: enter otp

  private _otpStep(): void {
    const form = this._otpForm();
    form.addEventListener("submit", this._handleOtpSubmit);

    const resendBtn = form.querySelector(".resend-otp") as HTMLButtonElement;
    resendBtn.addEventListener("click", this._handleResendOtp);
  }

  /**
   * @desc verify the otp code entered by the user
   */
  @autoBind
  private async _handleOtpSubmit(event: Event): Promise<void> {
    event.preventDefault();

    const otpInput = this._otpInput();
    const otp = otpInput.value.trim();

    if (!this._validateOtp(otpInput, otp)) return;

    const submitBtn = this._submitBtn(this._otpForm());
    submitBtn.disabled = true;

    try {
      const { resetToken } = await authState.verifyOtp(this._email, otp);
      this._resetToken = resetToken;
      toast.success("Code verified");
      this._showStep("reset");
    } catch (err: any) {
      toast.error(err.message || "Invalid or expired code");
    } finally {
      submitBtn.disabled = false;
    }
  }

  /**
   * @desc resend otp code, respects cooldown
   */
  @autoBind
  private async _handleResendOtp(event: Event): Promise<void> {
    event.preventDefault();
    const resendBtn = event.currentTarget as HTMLButtonElement;
    if (resendBtn.disabled) return;

    try {
      await authState.passwordReset(this._email);
      toast.success("A new code has been sent");
      this._startResendCooldown();
    } catch (err) {
      toast.error("Could not resend the code");
    }
  }

  // STEP 3: reset password
  private _resetStep(): void {
    this._resetForm().addEventListener("submit", this._handleResetSubmit);
  }

  /**
   * @desc set the new password using the verified reset token
   */
  @autoBind
  private async _handleResetSubmit(event: Event): Promise<void> {
    event.preventDefault();

    const [passwordInput, confirmInput] = this._resetInputs();
    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;

    if (
      !this._validateNewPassword(
        passwordInput,
        confirmInput,
        password,
        confirmPassword,
      )
    ) {
      return;
    }

    const submitBtn = this._submitBtn(this._resetForm());
    submitBtn.disabled = true;

    try {
      await authState.resetPassword(this._resetToken, password);
      toast.success("Password updated. Please log in");
      if (this._resendIntervalId) clearInterval(this._resendIntervalId);
      window.location.href = "/login.html";
    } catch (err) {
      toast.error("Could not reset password");
    } finally {
      submitBtn.disabled = false;
    }
  }

  // ---------- validation ----------

  private _validateEmail(input: HTMLInputElement, value: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!value) {
      this._showFieldError(input, "Email is required");
      return false;
    }
    if (!emailRegex.test(value)) {
      this._showFieldError(input, "Enter a valid email address");
      return false;
    }
    this._clearFieldError(input);
    return true;
  }

  private _validateOtp(input: HTMLInputElement, value: string): boolean {
    if (!value) {
      this._showFieldError(input, "Verification code is required");
      return false;
    }
    if (!/^\d+$/.test(value) || value.length !== 6) {
      this._showFieldError(input, `Enter the 6-digit code`);
      return false;
    }
    this._clearFieldError(input);
    return true;
  }

  private _validateNewPassword(
    passwordInput: HTMLInputElement,
    confirmInput: HTMLInputElement,
    password: string,
    confirmPassword: string,
  ): boolean {
    let valid = true;
    let pattern = "^[A-Z](?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d]{7,}$";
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

  private _showStep(step: Step): void {
    this._emailForm().classList.toggle("hidden", step !== "email");
    this._otpForm().classList.toggle("hidden", step !== "otp");
    this._resetForm().classList.toggle("hidden", step !== "reset");
  }

  private _setOtpEmailLabel(email: string): void {
    const label = this.element.querySelector(".otp-email") as HTMLElement;
    label.textContent = email;
  }

  private _startResendCooldown(): void {
    const resendBtn = this._otpForm().querySelector(
      ".resend-otp",
    ) as HTMLButtonElement;

    let secondsLeft = RESEND_COOLDOWN_SECONDS;
    resendBtn.disabled = true;
    resendBtn.textContent = `Resend code (${secondsLeft}s)`;

    if (this._resendIntervalId) clearInterval(this._resendIntervalId);

    this._resendIntervalId = setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft <= 0) {
        clearInterval(this._resendIntervalId!);
        this._resendIntervalId = null;
        resendBtn.disabled = false;
        resendBtn.textContent = "Resend code";
      } else {
        resendBtn.textContent = `Resend code (${secondsLeft}s)`;
      }
    }, 1000);
  }

  private _submitBtn(form: HTMLFormElement): HTMLButtonElement {
    return form.querySelector("button[type='submit']") as HTMLButtonElement;
  }


  private _emailForm(): HTMLFormElement {
    return this.element.querySelector("#step-email") as HTMLFormElement;
  }

  private _otpForm(): HTMLFormElement {
    return this.element.querySelector("#step-otp") as HTMLFormElement;
  }

  private _resetForm(): HTMLFormElement {
    return this.element.querySelector("#step-reset") as HTMLFormElement;
  }

  private _emailInput(): HTMLInputElement {
    return this.element.querySelector("#fp-email") as HTMLInputElement;
  }

  private _otpInput(): HTMLInputElement {
    return this.element.querySelector("#fp-otp") as HTMLInputElement;
  }

  private _resetInputs(): [HTMLInputElement, HTMLInputElement] {
    const passwordInput = this.element.querySelector(
      "#fp-new-password",
    ) as HTMLInputElement;
    const confirmInput = this.element.querySelector(
      "#fp-confirm-password",
    ) as HTMLInputElement;

    return [passwordInput, confirmInput];
  }

  private _renderErrors(): void {
    const inputs = [
      this._emailInput(),
      this._otpInput(),
      ...this._resetInputs(),
    ];

    inputs.forEach((input) => {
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
