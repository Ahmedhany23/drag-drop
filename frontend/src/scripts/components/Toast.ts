import { Base } from "./Base.js";

export type ToastType = "success" | "error" | "warning" | "info";

interface IToastOptions {
  duration?: number;
}

export class Toast extends Base<HTMLDivElement> {
  private static _instance: Toast;

  private constructor() {
    super("toast-container", "app", "beforeend", "toast-container");
  }

  /**
   * @desc create singleton instance
   */

  public static getInstance(): Toast {
    if (!this._instance) {
      this._instance = new Toast();
    }

    return this._instance;
  }

  /**
   * @desc show a toast message
   * @param1 message: string
   * @param2 type: ToastType
   * @param3 options: IToastOptions
   */

  public show(
    message: string,
    type: ToastType = "info",
    options: IToastOptions = {},
  ): void {
    const { duration = 3000 } = options;

    const toastElement = this._createToastElement(message, type);

    this.element.append(toastElement);

    requestAnimationFrame(() => {
      toastElement.classList.add("toast-visible");
    });

    const timeoutId = window.setTimeout(() => {
      this._removeToast(toastElement);
    }, duration);

    const closeButton = toastElement.querySelector(
      ".toast-close",
    ) as HTMLButtonElement;

    closeButton.addEventListener("click", () => {
      window.clearTimeout(timeoutId);
      this._removeToast(toastElement);
    });
  }

  public success(message: string, options?: IToastOptions): void {
    this.show(message, "success", options);
  }

  public error(message: string, options?: IToastOptions): void {
    this.show(message, "error", options);
  }

  public warning(message: string, options?: IToastOptions): void {
    this.show(message, "warning", options);
  }

  public info(message: string, options?: IToastOptions): void {
    this.show(message, "info", options);
  }

  /**
   * @desc create toast element from template
   * @param1 message: string
   * @param2 type: ToastType
   */

  private _createToastElement(
    message: string,
    type: ToastType,
  ): HTMLDivElement {
    const template = document.getElementById("toast") as HTMLTemplateElement;

    const toastElement = document.importNode(template.content, true)
      .firstElementChild as HTMLDivElement;

    toastElement.classList.add(`toast-${type}`);

    const messageElement = toastElement.querySelector(
      ".toast-message",
    ) as HTMLParagraphElement;

    messageElement.textContent = message;

    return toastElement;
  }

  /**
   * @desc remove toast with fade out transition
   * @param1 toastElement: HTMLDivElement
   */

  private _removeToast(toastElement: HTMLDivElement): void {
    toastElement.classList.remove("toast-visible");

    toastElement.addEventListener(
      "transitionend",
      () => {
        toastElement.remove();
      },
      { once: true },
    );
  }
}

export const toast = Toast.getInstance();