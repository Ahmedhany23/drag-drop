import { authState } from "../store/AuthState.js";
import { apiFetch } from "../utils/api.js";
import { Ilist } from "../utils/list.types.js";

export interface IListResponse {
  message: string;
  list: Ilist;
}

export interface IListsResponse {
  lists: Ilist[];
}

export interface IDeleteListResponse {
  message: string;
}

class ListApi {
  public async getLists(): Promise<IListsResponse> {
    const res = await apiFetch(`/lists`, {
      method: "GET",
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Get Lists failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async createList(title: string): Promise<IListResponse> {
    const res = await apiFetch(`/lists`, {
      method: "POST",
      body: JSON.stringify({ title }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Create List failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async editList(listId: string, title: string): Promise<IListResponse> {
    const res = await apiFetch(`/lists/${listId}`, {
      method: "PUT",
      body: JSON.stringify({ title }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Edit List failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async deleteList(listId: string): Promise<IDeleteListResponse> {
    const res = await apiFetch(`/lists/${listId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authState.getToken()}`,
      },
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Delete List failed with status ${res.status}`,
      );
    }

    return data;
  }
}

export const listApi = new ListApi();
