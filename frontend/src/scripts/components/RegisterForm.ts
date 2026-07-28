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
    const [usernameInput, passwordInput] = this._targetInputs();
    const [usernameValue, passwordValue] = this._getInputValues(
      usernameInput,
      passwordInput,
    );

    if (
      this._validateInputsValues(
        usernameInput,
        passwordInput,
        usernameValue,
        passwordValue,
      )
    ) {
      await authState
        .register(usernameValue, passwordValue)
        .then(() => {
          toast.success("Register successful");
          this._clearInputsValues(usernameInput, passwordInput);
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
    const [usernameInput, passwordInput] = this._targetInputs();

    const validate = () => {
      this._validateInputsValues(
        usernameInput,
        passwordInput,
        usernameInput.value,
        passwordInput.value,
      );
    };

    usernameInput.addEventListener("input", validate);
    passwordInput.addEventListener("input", validate);
  }

  /**
   * @desc get register inputs
   * @returns inputs [usernameInput, passwordInput]: HTMLInputElement[]
   */

  private _targetInputs(): [HTMLInputElement, HTMLInputElement] {
    const usernameInput = this.element.querySelector(
      "#username",
    )! as HTMLInputElement;
    const passwordInput = this.element.querySelector(
      "#password",
    )! as HTMLInputElement;

    return [usernameInput, passwordInput];
  }

  /**
   * @desc get register inputs values
   * @param1 usernameInput: HTMLInputElement
   * @param2 passwordInput: HTMLInputElement
   * @returns [username, password]: string[]
   */

  private _getInputValues(
    usernameInput: HTMLInputElement,
    passwordInput: HTMLInputElement,
  ): string[] {
    const username = usernameInput.value;
    const password = passwordInput.value;

    return [username, password];
  }

  /**
   * @desc make validation
   * @param1 usernameInput: HTMLInputElement
   * @param2 passwordInput: HTMLInputElement
   * @param3 usernameValue :string
   * @param4 passwordValue :string
   * @returns true ? inputs is valid : inputs not valid show error message
   */

  private _validateInputsValues(
    usernameInput: HTMLInputElement,
    passwordInput: HTMLInputElement,
    usernameValue: string,
    passwordValue: string,
  ) {
    const [usernameInputRule, passwordInputRule] = assignRegisterValidateInputs(
      usernameValue,
      passwordValue,
    );

    const usernameErrorMsg = handleValidationErrors(usernameInputRule);
    const passwordErrorMsg = handleValidationErrors(passwordInputRule);

    if (usernameErrorMsg) {
      this._showFieldError(usernameInput, usernameErrorMsg);
    } else {
      this._clearFieldError(usernameInput);
    }

    if (passwordErrorMsg) {
      this._showFieldError(passwordInput, passwordErrorMsg);
    } else {
      this._clearFieldError(passwordInput);
    }

    return !usernameErrorMsg && !passwordErrorMsg;
  }

  /**
   * @desc render errors
   * */

  private _renderErrors() {
    const [usernameInput, passwordInput] = this._targetInputs();

    usernameInput.insertAdjacentElement("afterend", this._createErrorMessage());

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
   * @param1 usernameInput: HTMLInputElement
   * @param2 passwordInput: HTMLInputElement
   */

  private _clearInputsValues(
    usernameInput: HTMLInputElement,
    passwordInput: HTMLInputElement,
  ) {
    usernameInput.value = "";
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
