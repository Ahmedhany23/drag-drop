import { Response } from "express";
import supabase from "../config/db";
import { AuthRequest } from "../types/authRequest.types";

/**
 * @desc GET /api/projects
 * @desc get all projects belonging to the logged in user
 */
export const getProjects = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const { data: projects, error } = await supabase
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    res.status(200).json({ projects });
    return;
  } catch (error) {
    console.error("Error fetching projects:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

/**
 * @desc POST /api/projects
 * @desc create a project
 */
export const createProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { title, desc, listId } = req.body;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    if (!title || !listId) {
      res.status(400).json({ message: "Please provide a title and listId" });
      return;
    }

    const { data: newProject, error } = await supabase
      .from("projects")
      .insert({ title, desc, list_id: listId, user_id: userId })
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Error creating project:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    res.status(201).json({ message: "Project created successfully", project: newProject });
    return;
  } catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

/**
 * @desc PUT /api/projects/:projectId
 * @desc edit a project's title/description
 */
export const editProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { projectId } = req.params;
    const { title, desc } = req.body;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const { data: updatedProject, error } = await supabase
      .from("projects")
      .update({ title, desc })
      .eq("id", +projectId)
      .eq("user_id", userId)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Error editing project:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    if (!updatedProject) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    res.status(200).json({ message: "Project updated successfully", project: updatedProject });
    return;
  } catch (error) {
    console.error("Error editing project:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

/**
 * @desc DELETE /api/projects/:projectId
 * @desc delete a project
 */
export const deleteProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { projectId } = req.params;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", +projectId)
      .eq("user_id", userId);

    if (error) {
      console.error("Error deleting project:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    res.status(200).json({ message: "Project deleted successfully" });
    return;
  } catch (error) {
    console.error("Error deleting project:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

/**
 * @desc PATCH /api/projects/:projectId/status
 * @desc move a project to a different list (e.g. drag and drop between columns)
 */
export const changeProjectStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { projectId } = req.params;
    const { listId } = req.body;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    if (!listId) {
      res.status(400).json({ message: "Please provide a listId" });
      return;
    }

    const { data: updatedProject, error } = await supabase
      .from("projects")
      .update({ list_id: listId })
      .eq("id", +projectId)
      .eq("user_id", userId)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Error changing project status:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    if (!updatedProject) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    res.status(200).json({ message: "Project status updated", project: updatedProject });
    return;
  } catch (error) {
    console.error("Error changing project status:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};