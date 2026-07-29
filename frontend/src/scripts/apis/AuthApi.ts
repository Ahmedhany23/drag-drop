import { authState, IUser, IUserResponse } from "../store/AuthState.js";
import { apiFetch } from "../utils/api.js";

export interface ILoginResponse {
  user: IUser;
  token: string;
}

export interface IRegisterResponse {
  user: IUser;
  message: string;
}

const BASE_URL = "http://localhost:5000/api";

class AuthApi {
  private _refreshPromise: Promise<string | null> | null = null;

  public async register(
    email: string,
    password: string,
  ): Promise<IRegisterResponse> {
    const res = await apiFetch(`/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Register failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async login(email: string, password: string): Promise<ILoginResponse> {
    const res = await apiFetch(`/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || `Login failed with status ${res.status}`);
    }

    return data;
  }

  public async refreshAccessToken(): Promise<string | null> {
    if (!this._refreshPromise) {
      this._refreshPromise = (async () => {
        try {
          const res = await fetch(`${BASE_URL}/auth/refresh`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
          });

          if (!res.ok) return null;

          const data = await res.json();
          authState.setToken(data.token);
          return data.token as string;
        } catch (error) {
          console.error("Error refreshing token:", error);
          return null;
        } finally {
          this._refreshPromise = null;
        }
      })();
    }

    return this._refreshPromise;
  }

  public async logout(): Promise<void> {
    const res = await fetch(`${BASE_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });

    if (!res.ok) {
      throw new Error(`Logout failed with status ${res.status}`);
    }
  }

  public async me(): Promise<IUserResponse> {
    const res = await apiFetch(`/auth/me`, {
      method: "GET",
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Get User failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async requestPasswordReset(email: string): Promise<void> {
    const res = await apiFetch("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
  }

  public async verifyResetOtp(
    email: string,
    otp: string,
  ): Promise<{ resetToken: string }> {
    const res = await apiFetch("/auth/verify-reset-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    return { resetToken: data.resetToken };
  }

  public async resetPassword(
    resetToken: string,
    newPassword: string,
  ): Promise<void> {
    const res = await apiFetch("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ resetToken, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
  }

  public async updateProfilePicture(file: File): Promise<{ user: IUser }> {
    const formData = new FormData();
    formData.append("profilePicture", file);

    const res = await apiFetch("/auth/profile-picture", {
      method: "PUT",
      body: formData,
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Upload failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async changePassword(currentPassword: string, newPassword: string): Promise<void> {

    const res = await apiFetch("/auth/change-password", {
      method: "PUT",
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Upload failed with status ${res.status}`,
      );
    }

    return data;
  }
}

export const authApi = new AuthApi();
