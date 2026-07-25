import { AuthListenerType } from "./AuthListenerType";

export interface IUser {
  username: string;
}

class AuthState {
  private static _instance: AuthState;

  private _user: IUser | null = null;
  private _listeners: AuthListenerType[] = [];

  private _localStorageUser: IUser | null = localStorage.getItem("user")
    ? JSON.parse(localStorage.getItem("user")!)
    : null;

  constructor() {
    // restore user after refresh
    this._user = this._localStorageUser;
  }

  /**
   * @desc create singleton instance
   */

  public static getInstance(): AuthState {
    if (!this._instance) {
      this._instance = new AuthState();
    }

    return this._instance;
  }

  /**
   * @desc login user
   */

  public login(username: string, password: string): boolean {
    if (username && password) {
      const user: IUser = {
        username,
      };

      this._user = user;

      localStorage.setItem("user", JSON.stringify(this._user));

      this._runListeners();

      return true;
    }

    return false;
  }

  /**
   * @desc logout user
   */

  public logout(): void {
    this._user = null;

    localStorage.removeItem("user");

    this._runListeners();
  }

  /**
   * @desc check user authentication
   */

  public isAuthenticated(): boolean {
    return !!this._user;
  }

  /**
   * @desc get current user
   */

  public getUser(): IUser | null {
    return this._user;
  }

  /**
   * @desc add listener
   */

  public pushListener(listener: AuthListenerType): void {
    this._listeners.push(listener);
  }

  /**
   * @desc notify listeners
   */

  private _runListeners(): void {
    for (const listener of this._listeners) {
      listener(this._user);
    }
  }

  /**
   * @desc get user storage key
   * @returns user storage key
   */

  public getUserStorageKey(key: string): string {
    const user = authState.getUser();

    if (!user) {
      throw new Error("User is not authenticated");
    }

    return `${key}_${user.username}`;
  }
}

export const authState = AuthState.getInstance();
