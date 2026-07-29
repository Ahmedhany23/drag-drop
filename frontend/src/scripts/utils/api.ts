import { authApi } from "../apis/AuthApi.js";
import { authState } from "../store/AuthState.js";

const BASE_URL = "http://localhost:5000/api";

/**
 * @desc reusable function for fetching data from the API and handling expired tokens
 */
export async function apiFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const isFormData = options.body instanceof FormData;

  const makeRequest = (token: string | null) =>
    fetch(`${BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });

  let res = await makeRequest(authState.getToken());

  if (res.status === 401 || res.status === 403) {
    const newToken = await authApi.refreshAccessToken();

    if (!newToken) {
      throw new Error("Session expired, please log in again");
    }

    res = await makeRequest(newToken);
  }

  return res;
}
