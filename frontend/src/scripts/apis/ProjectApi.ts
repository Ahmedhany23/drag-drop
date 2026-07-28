import { authState } from "../store/AuthState.js";
import { apiFetch } from "../utils/api.js";
import { Ilist } from "../utils/list.types.js";

export interface IProject {
  id: number;
  title: string;
  desc: string;
  list_id: Ilist["id"];
  user_id: number;
  created_at: string;
}

export interface IProjectResponse {
  message: string;
  project: IProject;
}

export interface IProjectsResponse {
  projects: IProject[];
}

export interface IDeleteProjectResponse {
  message: string;
}

class ProjectApi {
  public async getProjects(): Promise<IProjectsResponse> {
    const res = await apiFetch(`/projects`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authState.getToken()}`,
      },
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Get Projects failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async createProject(
    title: string,
    desc: string,
    listId: Ilist["id"],
  ): Promise<IProjectResponse> {
    const res = await apiFetch(`/projects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authState.getToken()}`,
      },
      body: JSON.stringify({ title, desc, listId }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Create Project failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async editProject(
    projectId: number,
    value: { title: string; desc: string },
  ): Promise<IProjectResponse> {
    const res = await apiFetch(`/projects/${projectId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authState.getToken()}`,
      },
      body: JSON.stringify(value),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Edit Project failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async deleteProject(
    projectId: number,
  ): Promise<IDeleteProjectResponse> {
    const res = await apiFetch(`/projects/${projectId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authState.getToken()}`,
      },
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message || `Delete Project failed with status ${res.status}`,
      );
    }

    return data;
  }

  public async changeProjectStatus(
    projectId: number,
    listId: Ilist["id"],
  ): Promise<IProjectResponse> {
    const res = await apiFetch(`/projects/${projectId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authState.getToken()}`,
      },
      body: JSON.stringify({ listId }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.message ||
          `Change Project Status failed with status ${res.status}`,
      );
    }

    return data;
  }
}

export const projectApi = new ProjectApi();
