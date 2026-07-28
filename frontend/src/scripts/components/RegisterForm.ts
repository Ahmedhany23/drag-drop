import { autoBind } from "../decorators/autoBind.js";
import { authState } from "../store/AuthState.js";
import {
  assignRegisterValidateInputs,
  handleValidationErrors,
} from "../utils/validation/validation_helpers.js";
import { Base } from "./Base.js";
import { toast } from "./Toast.js";

export class RegisterForm extends Base<HTMLFormElement> {
  constructor() {
    super("register-form", "app", "afterbegin", "form");

    this._register();
    this._renderErrors();
    this._realtimeValidation();

    this._authListener();
  }

  private _register(): void {
    this.element.addEventListener("submit", this._handleRegister);
  }

  /**
   * @desc handle add register
   */

  @autoBind
  private async _handleRegister(event: Event): Promise<void> {
    event.preventDefault();
    const [emailInput, passwordInput] = this._targetInputs();
    const [emailValue, passwordValue] = this._getInputValues(
      emailInput,
      passwordInput,
    );

    if (
      this._validateInputsValues(
        emailInput,
        passwordInput,
        emailValue,
        passwordValue,
      )
    ) {
      await authState
        .register(emailValue, passwordValue)
        .then(() => {
          toast.success("Register successful");
          this._clearInputsValues(emailInput, passwordInput);
          window.location.href = "/login.html";
        })
        .catch((err) => {
          toast.error(err.message || "Register failed");
        });
    }
  }

  /**
   * @desc add realtime validation
   */

  private _realtimeValidation(): void {
    const [emailInput, passwordInput] = this._targetInputs();

    const validate = () => {
      this._validateInputsValues(
        emailInput,
        passwordInput,
        emailInput.value,
        passwordInput.value,
      );
    };

    emailInput.addEventListener("input", validate);
    passwordInput.addEventListener("input", validate);
  }

  /**
   * @desc get register inputs
   * @returns inputs [emailInput, passwordInput]: HTMLInputElement[]
   */

  private _targetInputs(): [HTMLInputElement, HTMLInputElement] {
    const emailInput = this.element.querySelector(
      "#email",
    )! as HTMLInputElement;
    const passwordInput = this.element.querySelector(
      "#password",
    )! as HTMLInputElement;

    return [emailInput, passwordInput];
  }

  /**
   * @desc get register inputs values
   * @param1 emailInput: HTMLInputElement
   * @param2 passwordInput: HTMLInputElement
   * @returns [email, password]: string[]
   */

  private _getInputValues(
    emailInput: HTMLInputElement,
    passwordInput: HTMLInputElement,
  ): string[] {
    const email = emailInput.value;
    const password = passwordInput.value;

    return [email, password];
  }

  /**
   * @desc make validation
   * @param1 emailInput: HTMLInputElement
   * @param2 passwordInput: HTMLInputElement
   * @param3 emailValue :string
   * @param4 passwordValue :string
   * @returns true ? inputs is valid : inputs not valid show error message
   */

  private _validateInputsValues(
    emailInput: HTMLInputElement,
    passwordInput: HTMLInputElement,
    emailValue: string,
    passwordValue: string,
  ) {
    const [emailInputRule, passwordInputRule] = assignRegisterValidateInputs(
      emailValue,
      passwordValue,
    );

    const emailErrorMsg = handleValidationErrors(emailInputRule);
    const passwordErrorMsg = handleValidationErrors(passwordInputRule);

    if (emailErrorMsg) {
      this._showFieldError(emailInput, emailErrorMsg);
    } else {
      this._clearFieldError(emailInput);
    }

    if (passwordErrorMsg) {
      this._showFieldError(passwordInput, passwordErrorMsg);
    } else {
      this._clearFieldError(passwordInput);
    }

    return !emailErrorMsg && !passwordErrorMsg;
  }

  /**
   * @desc render errors
   * */

  private _renderErrors() {
    const [emailInput, passwordInput] = this._targetInputs();

    emailInput.insertAdjacentElement("afterend", this._createErrorMessage());

    passwordInput.insertAdjacentElement("afterend", this._createErrorMessage());
  }

  /**
   * @desc create error message
   */

  private _createErrorMessage(): HTMLParagraphElement {
    const errorMessage = document.createElement("p");

    errorMessage.className = "error-message";
    errorMessage.textContent = "";

    return errorMessage;
  }

  /**
   * @desc show error message
   * @param1 inputElement: HTMLInputElement
   * @param2 message: string
   */

  private _showFieldError(inputElement: HTMLInputElement, message: string) {
    const errorElement = inputElement.nextElementSibling as HTMLElement;

    errorElement.textContent = message;
  }

  /**
   * @desc clear error message
   * @param1 inputElement: HTMLInputElement
   */

  private _clearFieldError(inputElement: HTMLInputElement): void {
    const errorElement = inputElement.nextElementSibling as HTMLElement;

    errorElement.textContent = " ";
  }

  /**
   * @desc clear inputs values
   * @param1 emailInput: HTMLInputElement
   * @param2 passwordInput: HTMLInputElement
   */

  private _clearInputsValues(
    emailInput: HTMLInputElement,
    passwordInput: HTMLInputElement,
  ) {
    emailInput.value = "";
    passwordInput.value = "";
  }

  /**
   * @desc auth listener
   */

  private _authListener(): void {
    authState.pushListener((user) => {
      if (user) {
        window.location.href = "/";
      }
    });
  }
}
