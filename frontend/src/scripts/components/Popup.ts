import { Base } from "./Base.js";

type ConfirmOptions = {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
};

type FormField = {
  name: string;
  label: string;
  value?: string;
  requiredMessage?: string;
};

type FormOptions = {
  title: string;
  fields: FormField[];
  submitText?: string;
  cancelText?: string;
};

export class Popup extends Base<HTMLDivElement> {
  private _title!: HTMLHeadingElement;
  private _content!: HTMLDivElement;
  private _actions!: HTMLDivElement;
  private _closeButton!: HTMLButtonElement;
  private _resolver: ((value: boolean | Record<string, string> | null) => void) | null = null;

  constructor() {
    super("popup_template", "app", "afterbegin", "popup_container");
    this._targetPopupElements();
    this._closePopup();
  }

  private _closePopup() {
    this._closeButton.addEventListener("click", () => this._resolve(null));
    this.element.addEventListener("click", (event) => {
      if (event.target === this.element) this._resolve(null);
    });
  }

  public alert(
    message: string,
    title = "Alert",
  ): Promise<boolean | Record<string, string> | null> {
    this._title.textContent = title;
    this._content.innerHTML = `<p class="desc_popup"></p>`;
    this._content.querySelector(".desc_popup")!.textContent = message;
    this._actions.innerHTML = "";
    this._actions.append(this._createButton("Ok", "popup_primary"));

    this._actions
      .querySelector("button")!
      .addEventListener("click", () => this._resolve(true), { once: true });

    return this._show();
  }

  public confirm(options: ConfirmOptions): Promise<boolean> {
    this._title.textContent = options.title;
    this._content.innerHTML = `<p class="desc_popup"></p>`;
    this._content.querySelector(".desc_popup")!.textContent = options.message;
    this._actions.innerHTML = "";

    const cancelButton = this._createButton(
      options.cancelText || "Cancel",
      "popup_secondary",
    );
    const confirmButton = this._createButton(
      options.confirmText || "Confirm",
      options.danger ? "popup_danger" : "popup_primary",
    );

    cancelButton.addEventListener("click", () => this._resolve(false), {
      once: true,
    });
    confirmButton.addEventListener("click", () => this._resolve(true), {
      once: true,
    });

    this._actions.append(cancelButton, confirmButton);

    return this._show().then((value) => value === true);
  }

  public form(options: FormOptions): Promise<Record<string, string> | null> {
    this._title.textContent = options.title;
    this._content.innerHTML = "";
    this._actions.innerHTML = "";

    const form = document.createElement("form");
    form.className = "popup_form";

    for (const field of options.fields) {
      const control = document.createElement("label");
      control.className = "popup_field";

      const labelText = document.createElement("span");
      labelText.textContent = field.label;

      const input = document.createElement("input");
      input.name = field.name;
      input.value = field.value || "";
      input.type = "text";

      const error = document.createElement("small");
      error.className = "popup_error";

      control.append(labelText, input, error);
      form.append(control);
    }

    const cancelButton = this._createButton(
      options.cancelText || "Cancel",
      "popup_secondary",
      "button",
    );
    const submitButton = this._createButton(
      options.submitText || "Save",
      "popup_primary",
      "button",
    );

    cancelButton.addEventListener("click", () => this._resolve(null), {
      once: true,
    });
    submitButton.addEventListener("click", () => form.requestSubmit());

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const values: Record<string, string> = {};
      let isValid = true;

      for (const field of options.fields) {
        const input = form.elements.namedItem(field.name) as HTMLInputElement;
        const error = input.nextElementSibling! as HTMLElement;
        const value = input.value.trim();

        if (!value && field.requiredMessage) {
          error.textContent = field.requiredMessage;
          isValid = false;
        } else {
          error.textContent = "";
          values[field.name] = value;
        }
      }

      if (isValid) this._resolve(values);
    });

    this._content.append(form);
    this._actions.append(cancelButton, submitButton);

    return this._show().then((value) =>
      value && typeof value !== "boolean" ? value : null,
    );
  }

  private _targetPopupElements(): void {
    this._title = this.element.querySelector(".popup_title")! as HTMLHeadingElement;
    this._content = this.element.querySelector(".content")! as HTMLDivElement;
    this._actions = this.element.querySelector(".popup_actions")! as HTMLDivElement;
    this._closeButton = this.element.querySelector(".close")! as HTMLButtonElement;
  }

  private _show(): Promise<boolean | Record<string, string> | null> {
    this.element.classList.add("visible_popup");

    return new Promise((resolve) => {
      this._resolver = resolve;
    });
  }

  private _resolve(value: boolean | Record<string, string> | null): void {
    if (!this._resolver) return;

    const resolve = this._resolver;
    this._resolver = null;
    this.element.classList.remove("visible_popup");
    resolve(value);
  }

  private _createButton(
    text: string,
    className: string,
    type: "button" | "submit" = "button",
  ): HTMLButtonElement {
    const button = document.createElement("button");

    button.className = `popup_button ${className}`;
    button.type = type;
    button.textContent = text;

    return button;
  }
}

export const popup = new Popup();