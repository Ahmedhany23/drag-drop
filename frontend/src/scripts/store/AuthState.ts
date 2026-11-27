import { authApi } from "../apis/AuthApi.js";
import { AuthListenerType } from "./AuthListenerType";

export interface IUser {
  email: string;
  profile_pic: string;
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
  private _demoMode = false;

  constructor() {
    console.log(this._user);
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
   * @desc register user
   */

  public async register(email: string, password: string) {
    try {
      const response = await authApi.register(email, password);

      return response;
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  /**
   * @desc login user
   */

  public async login(email: string, password: string) {
    try {
      const response = await authApi.login(email, password);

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
      if (!this._demoMode) await authApi.logout();
    } catch (err) {
      console.error(err);
    } finally {
      this._token = null;
      this._user = null;
      this._runListeners();
    }
  }

  public setDemoUser(): void {
    this._demoMode = true;
    this._token = "demo-token";
    this._user = {
      email: "alex.morgan@example.com",
      profile_pic:
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Crect width='96' height='96' rx='48' fill='%23eadfff'/%3E%3Ctext x='48' y='56' text-anchor='middle' font-family='sans-serif' font-size='32' font-weight='700' fill='%235447a6'%3EAM%3C/text%3E%3C/svg%3E",
    };
    this._runListeners();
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
   * @desc get current user
   */

  public getUserInfo(): IUser | null {
    return this._user;
  }

  /**
   * @desc reset password
   * @param email : string
   */

  public async passwordReset(email: string): Promise<void> {
    try {
      const response = await authApi.requestPasswordReset(email as string);

      return response;
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  public async verifyOtp(
    email: string,
    otp: string,
  ): Promise<{ resetToken: string }> {
    try {
      const response = await authApi.verifyResetOtp(email, otp);

      return response;
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  public async resetPassword(
    resetToken: string,
    newPassword: string,
  ): Promise<void> {
    try {
      await authApi.resetPassword(resetToken, newPassword);
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  /**
   * @desc update profile picture
   * @param file : File
   */

  public async updateProfilePicture(file: File): Promise<IUser> {
    try {
      const response = await authApi.updateProfilePicture(file);

      this._user = response.user;
      this._runListeners();

      return this._user;
    } catch (err) {
      console.error(err);
      throw err;
    }
  }
  /**
   * @desc change password
   * @param currentPassword : string
   * @param newPassword : string
   */

  public async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    try {
      await authApi.changePassword(currentPassword, newPassword);
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  public getCurrentUser(): IUser | null {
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
}

export const authState = AuthState.getInstance();
