import { validation } from "./validation_types";

/**
 * @desc assign pattern validation in inputs
 * @param1 titleValue :string
 * @param2 descValue :string
 * @returns [titleInputRule, descInputRule]: validation[]
 */

export const assignListValidateInputs = (titleValue: string) => {
  const titleInputRule: validation = {
    type: "Title",
    value: titleValue,
    required: true,
    minLength: 2,
    maxLength: 50,
  };
  return [titleInputRule];
};

/**
 * @desc assign pattern validation in inputs
 * @param1 titleValue :string
 * @param2 descValue :string
 * @returns [titleInputRule, descInputRule]: validation[]
 */

export const assignProjectValidateInputs = (
  titleValue: string,
  descValue: string,
) => {
  const titleInputRule: validation = {
    type: "Title",
    value: titleValue,
    required: true,
    minLength: 2,
    maxLength: 50,
  };
  const descInputRule: validation = {
    type: "Description",
    value: descValue,
    required: true,
    minLength: 2,
    maxLength: 200,
  };
  return [titleInputRule, descInputRule];
};

/**
 * @desc assign pattern validation in inputs
 * @param1 usernameValue :string
 * @param2 passwordValue :string
 * @returns [usernameInputRule, passwordInputRule]: validation[]
 */

export const assignLoginValidateInputs = (
  usernameValue: string,
  passwordValue: string,
) => {
  const usernameInputRule: validation = {
    type: "Username",
    value: usernameValue,
    required: true,
    minLength: 2,
    maxLength: 50,
  };
  const passwordInputRule: validation = {
    type: "Password",
    value: passwordValue,
    required: true,
    minLength: 8,
    maxLength: 50,
    pattern: "^[A-Z](?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d]{7,}$", //  at least one letter and one number , and first letter must be a capital
  };
  return [usernameInputRule, passwordInputRule];
};
/**
 * @desc assign pattern validation in inputs
 * @param1 usernameValue :string
 * @param2 passwordValue :string
 * @returns [usernameInputRule, passwordInputRule]: validation[]
 */

export const assignRegisterValidateInputs = (
  usernameValue: string,
  passwordValue: string,
) => {
  const usernameInputRule: validation = {
    type: "Username",
    value: usernameValue,
    required: true,
    minLength: 2,
    maxLength: 50,
  };
  const passwordInputRule: validation = {
    type: "Password",
    value: passwordValue,
    required: true,
    minLength: 8,
    maxLength: 50,
    pattern: "^[A-Z](?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d]{7,}$", //  at least one letter and one number , and first letter must be a capital
  };
  return [usernameInputRule, passwordInputRule];
};

/**
 * @desc handle validation errors
 * @param inputRule : input pattern validation
 * @returns  error message
 *  */

export const handleValidationErrors = (inputRule: validation): string => {
  const trimmedValue = inputRule.value.trim();

  // Validations
  if (inputRule.required && trimmedValue.length === 0) {
    return `${inputRule.type} is required.`;
  }
  if (inputRule.minLength && trimmedValue.length < inputRule.minLength) {
    return `${inputRule.type} must be at least ${inputRule.minLength} characters.`;
  }
  if (inputRule.maxLength && trimmedValue.length > inputRule.maxLength) {
    return `${inputRule.type} must be no more than ${inputRule.maxLength} characters.`;
  }

  if (inputRule.pattern) {
    const regex = new RegExp(inputRule.pattern);
    if (!regex.test(trimmedValue)) {
      return `${inputRule.type} is not valid.`;
    }
  }

  return "";
};
