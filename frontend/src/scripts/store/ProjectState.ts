import { listApi } from "../apis/ListApi.js";
import { projectApi } from "../apis/ProjectApi.js";
import { popup } from "../components/Popup.js";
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
  private _demoMode = false;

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

  public loadDemoData(): void {
    this._demoMode = true;
    this._lists = [
      new ListModel("todo", "To do"),
      new ListModel("in-progress", "In progress"),
      new ListModel("done", "Done"),
    ];
    this._projects = [
      new ProjectRules(1, "Refresh landing page", "Explore a clearer visual direction for the homepage.", "todo"),
      new ProjectRules(2, "Review customer interviews", "Summarize the main themes from this week's conversations.", "todo"),
      new ProjectRules(3, "Build the new dashboard", "Implement the approved project dashboard layout.", "in-progress"),
      new ProjectRules(4, "Design onboarding flow", "Make the first-run experience simple and welcoming.", "in-progress"),
      new ProjectRules(5, "Map competitor features", "Compare the core features across similar products.", "in-progress"),
      new ProjectRules(6, "Set up project workspace", "Create the shared project structure and access.", "done"),
      new ProjectRules(7, "Collect brand references", "Gather examples to guide the visual direction.", "done"),
    ];
    this._runListListners();
    this._runListners();
  }

  /**
   * @desc create a list
   * @param title :string
   */

  public getLists(): Ilist[] {
    return this._lists;
  }

  public getProjects(): ProjectRules[] {
    return [...this._projects];
  }

  /**
   * @desc fetch all lists for the current user from the API
   */
  public async fetchLists(): Promise<void> {
    if (this._demoMode) {
      this._runListListners();
      return;
    }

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
    if (this._demoMode) {
      this._runListners();
      return;
    }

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
    if (this._demoMode) {
      this._lists.push(new ListModel(`demo-list-${Date.now()}`, title));
      this._runListListners();
      this._runListners();
      return;
    }

    try {
      const { list } = await listApi.createList(title);
      this._lists.push(new ListModel(list.id, list.title));

      this._runListListners();
      this._runListners();
    } catch (error) {
      console.error("Error creating list:", error);
    }
  }

  /**
   * @desc delete a list and its projects
   * @param projectId :string
   */

  public async deleteList(listId: string): Promise<void> {
    if (this._demoMode) {
      this._lists = this._lists.filter((list) => list.id !== listId);
      this._projects = this._projects.filter((project) => project.listId !== listId);
      this._runListListners();
      this._runListners();
      return;
    }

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
    if (this._demoMode) {
      this._lists = this._lists.map((list) =>
        list.id === listId ? { ...list, title } : list,
      );
      this._runListListners();
      this._runListners();
      return;
    }

    try {
      await listApi.editList(listId, title);

      this._lists = this._lists.map((list) =>
        list.id === listId ? { ...list, title } : list,
      );

      this._runListListners();
      this._runListners();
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
    if (!this._lists.length) {
      popup.alert("Please create a list first");
      return;
    }

    if (!listId) listId = this._lists[0].id;

    if (this._demoMode) {
      const nextId = Math.max(0, ...this._projects.map((project) => project.id)) + 1;
      this._projects.push(new ProjectRules(nextId, title, desc, listId));
      this._runListners();
      return;
    }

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
    if (this._demoMode) {
      this._projects = this._projects.filter((project) => project.id !== projectId);
      this._runListners();
      return;
    }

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
    if (this._demoMode) {
      this._projects = this._projects.map((project) =>
        project.id === projectId ? { ...project, ...value } : project,
      );
      this._runListners();
      return;
    }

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
    const project = this._projects.find((project) => project.id === +projectId);

    if (!project || project.listId === newListId) return;

    if (this._demoMode) {
      project.listId = newListId;
      this._runListners();
      return;
    }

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
