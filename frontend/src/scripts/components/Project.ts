import { autoBind } from "../decorators/autoBind.js";
import { ProjectRules } from "../store/ProjectRules.js";
import { projectState } from "../store/ProjectState.js";
import { Base } from "./Base.js";
import { popup } from "./Popup.js";

export class Project extends Base<HTMLDivElement> {
  private _project: ProjectRules;

  constructor(projectsListId: string, project: ProjectRules) {
    super("project-item", projectsListId, "beforeend", project.id.toString());

    this._project = project;

    this._renderProject();

    this._deleteProject();

    this._editProject();

    this._runDragging();
  }

  /**
   * @desc render project
   */

  private _renderProject(): void {
    const title = this.element.querySelector(
      ".project_title",
    )! as HTMLHeadingElement;
    const desc = this.element.querySelector(
      ".project_desc",
    )! as HTMLParagraphElement;

    title.textContent = this._project.title;
    desc.textContent = this._project.desc;
  }

  /**
   * @desc delete project
   */

  private _deleteProject(): void {
    const deleteButton = this.element.querySelector(
      ".delete",
    )! as HTMLButtonElement;
    deleteButton.addEventListener("click", this._handleDeleteProject);
  }

  /**
   * @desc delete handler
   */

  @autoBind
  private async _handleDeleteProject(): Promise<void> {
    const confirmed = await popup.confirm({
      title: "Delete project",
      message: `Delete "${this._project.title}"?`,
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });

    if (confirmed) {
      projectState.deleteProject(this._project.id);
    }
  }

  /**
   * @desc edit project
   */

  private _editProject(): void {
    const editButton = this.element.querySelector(
      ".edit",
    )! as HTMLButtonElement;
    editButton.addEventListener("click", this._handleEditProject);
  }

  /**
   * @desc edit handler
   */

  @autoBind
  private async _handleEditProject(): Promise<void> {
    const values = await popup.form({
      title: "Edit project",
      fields: [
        {
          name: "title",
          label: "Project name",
          value: this._project.title,
          requiredMessage: "Project name can't be empty",
        },
        {
          name: "desc",
          label: "Description",
          value: this._project.desc,
          requiredMessage: "Project description can't be empty",
        },
      ],
      submitText: "Save",
      cancelText: "Cancel",
    });

    if (!values) return;

    const value = { title: values.title, desc: values.desc };

    projectState.editProject(this._project.id, value);
  }

  private _runDragging(): void {
    this.element.addEventListener("dragstart", this._handleDragStart);
    this.element.addEventListener("dragend", this._handleDragEnd);
  }

  @autoBind
  private _handleDragStart(event: DragEvent): void {
    event.dataTransfer!.setData("text/plain", this._project.id.toString());
    event.dataTransfer!.effectAllowed = "move";
  }

  @autoBind
  private _handleDragEnd(event: DragEvent): void {
    event.preventDefault();
  }
}
