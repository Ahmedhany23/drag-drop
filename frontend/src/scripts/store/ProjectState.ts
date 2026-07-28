import { listApi } from "../apis/ListApi.js";
import { projectApi } from "../apis/ProjectApi.js";
import { Ilist } from "../utils/list.types.js";
import { authState } from "./AuthState.js";
import { ListListnertype } from "./ListListnerType.js";
import { ListModel } from "./ListModel.js";

import { Listnertype } from "./ListnerType.js";
import { ProjectRules } from "./ProjectRules.js";

class ProjectState {
  private static _instance: ProjectState;
  private _projects: ProjectRules[] = [];
  private _lists: ListModel[] = [];
  private _listners: Listnertype[] = [];
  private _listListners: ListListnertype[] = [];

  constructor() {}

  /**
   * @desc  create a singleton instance
   */
  public static getInstance() {
    if (!this._instance) {
      this._instance = new ProjectState();
    }
    return this._instance;
  }

  /**
   * @desc  call once go into dashboard
   */

  public async init(): Promise<void> {
    await this.fetchLists();
    await this.fetchProjects();
  }

  /**
   * @desc create a list
   * @param title :string
   */

  public getLists(): Ilist[] {
    return this._lists;
  }

  /**
   * @desc fetch all lists for the current user from the API
   */
  public async fetchLists(): Promise<void> {
    try {
      const { lists } = await listApi.getLists();
      this._lists = lists.map((list) => new ListModel(list.id, list.title));

      this._runListListners();
    } catch (error) {
      console.error("Error fetching lists:", error);
    }
  }

  /**
   * @desc fetch all projects for the current user from the API
   */
  public async fetchProjects(): Promise<void> {
    try {
      const { projects } = await projectApi.getProjects();
      this._projects = projects.map(
        (project) =>
          new ProjectRules(
            project.id,
            project.title,
            project.desc,
            project.list_id,
          ),
      );

      this._runListners();
    } catch (error) {
      console.error("Error fetching projects:", error);
    }
  }

  /**
   * @desc create a list
   * @param title :string
   */

  public async createList(title: string): Promise<void> {
    try {
      const { list } = await listApi.createList(title);
      this._lists.push(new ListModel(list.id, list.title));

      this._runListListners();
    } catch (error) {
      console.error("Error creating list:", error);
    }
  }

  /**
   * @desc delete a list and its projects
   * @param projectId :string
   */

  public async deleteList(listId: string): Promise<void> {
    try {
      await listApi.deleteList(listId);

      this._lists = this._lists.filter((list) => list.id !== listId);
      this._projects = this._projects.filter(
        (project) => project.listId !== listId,
      );

      this._runListListners();
      this._runListners();
    } catch (error) {
      console.error("Error deleting list:", error);
    }
  }

  /**
   * @desc edit a list
   * @param listId :string
   * @param title :string
   */

  public async editList(listId: string, title: string): Promise<void> {
    try {
      await listApi.editList(listId, title);

      this._lists = this._lists.map((list) =>
        list.id === listId ? { ...list, title } : list,
      );

      this._runListListners();
    } catch (error) {
      console.error("Error editing list:", error);
    }
  }

  /**
   * @desc create a project
   * @param1 title :string
   * @param2 desc :string
   */
  public async createProject(
    title: string,
    desc: string,
    listId?: Ilist["id"],
  ): Promise<void> {
    // target poup
    const popupContainer = document.getElementById(
      "popup_container",
    )! as HTMLDivElement;
    const descPopup = document.querySelector(
      ".desc_popup",
    )! as HTMLParagraphElement;

    if (!this._lists.length) {
      popupContainer.classList.add("visible_popup");
      descPopup.textContent = "create a list first";
      return;
    }

    if (!listId) listId = this._lists[0].id;

    try {
      const { project } = await projectApi.createProject(title, desc, listId);

      this._projects.push(
        new ProjectRules(
          project.id,
          project.title,
          project.desc,
          project.list_id,
        ),
      );
      this._runListners();
    } catch (error) {
      console.error("Error creating project:", error);
    }
  }

  /**
   * @desc delete a project and update the projects array
   * @param projectId :string
   */

  public async deleteProject(projectId: number): Promise<void> {
    try {
      await projectApi.deleteProject(projectId);

      this._projects = this._projects.filter(
        (project) => project.id !== projectId,
      );
      this._runListners();
    } catch (error) {
      console.error("Error deleting project:", error);
    }
  }

  /**
   * @desc edit a project and update the projects array
   * @param projectId :string
   */

  public async editProject(
    projectId: number,
    value: { title: string; desc: string },
  ): Promise<void> {
    try {
      await projectApi.editProject(projectId, value);

      this._projects = this._projects.map((project) =>
        project.id === projectId ? { ...project, ...value } : project,
      );
      this._runListners();
    } catch (error) {
      console.error("Error editing project:", error);
    }
  }

  /**
   * @desc change the status of a project and update the projects array
   * @param projectId :string
   * @param newListId :string
   */

  public async changeProjectStatus(
    projectId: number,
    newListId: Ilist["id"],
  ): Promise<void> {
    console.log(projectId, newListId);
    const project = this._projects.find((project) => project.id === +projectId);

    if (!project || project.listId === newListId) return;

    try {
      await projectApi.changeProjectStatus(projectId, newListId);
      project.listId = newListId;
      this._runListners();
    } catch (error) {
      console.error("Error changing project status:", error);
    }
  }

  /**
   * @desc pushing listners in array
   * @param listner: Function
   */

  public pushListener(listener: Listnertype) {
    this._listners.push(listener);
  }

  /**
   * @desc pushing listners in array
   * @param listner: Function
   */
  public pushListListener(listener: ListListnertype) {
    this._listListners.push(listener);
  }

  /**
   * @desc Run all listners function and pass the projects array to them
   */

  private _runListners() {
    for (const listner of this._listners) {
      listner([...this._projects]);
    }
  }

  /**
   * @desc Run all listners function and pass the lists array to them
   */
  private _runListListners() {
    for (const listner of this._listListners) {
      listner([...this._lists]);
    }
  }
}

export const projectState = ProjectState.getInstance();
