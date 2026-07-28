import { authApi } from "../apis/AuthApi.js";
import { AuthListenerType } from "./AuthListenerType";

export interface IUser {
  username: string;
}

export interface IUserResponse {
  user: IUser;
  token: string;
}

class AuthState {
  private static _instance: AuthState;

  private _token: string | null = null;
  private _user: IUser | null = null;
  private _listeners: AuthListenerType[] = [];

  constructor() {}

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
   * @desc register user
   */

  public async register(username: string, password: string) {
    try {
      const response = await authApi.register(username, password);

      return response;
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  /**
   * @desc login user
   */

  public async login(username: string, password: string) {
    try {
      const response = await authApi.login(username, password);

      this._token = response.token;

      this._runListeners();

      return response;
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  /**
   * @desc logout user
   */

  public async logout(): Promise<void> {
    try {
      await authApi.logout();
    } catch (err) {
      console.error(err);
    } finally {
      this._token = null;
      this._runListeners();
    }
  }

  /**
   * @desc check user authentication
   */

  public async isAuthenticated(): Promise<boolean> {
    try {
      await this.getUser();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * @desc get token
   */

  public getToken(): string | null {
    return this._token;
  }

  /**
   * @desc set token
   */

  public setToken(token: string | null): void {
    this._token = token;
  }

  /**
   * @desc get current user
   */

  public async getUser(): Promise<IUser | null> {
    try {
      const response = await authApi.me();

      this._token = response.token;
      this._user = response.user;

      this._runListeners();

      return this._user;
    } catch (err) {
      console.error(err);
      throw err;
    }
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
}

export const authState = AuthState.getInstance();
