import { Response } from "express";
import supabase from "../config/db";
import { AuthRequest } from "../types/authRequest.types";

/**
 * @desc GET /api/lists
 * @desc get all lists belonging to the logged in user
 */

export const getLists = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const { data: lists, error } = await supabase
      .from("lists")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error finding lists:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    res.status(200).json({ lists });
    return;
  } catch (error) {
    console.error("Error getting lists:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

/**
 * @desc POST /api/lists
 * @desc create a list
 */

export const createList = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { title } = req.body;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    if (!title) {
      res.status(400).json({ message: "Please provide a title" });
      return;
    }

    const { data: newList, error } = await supabase
      .from("lists")
      .insert({ title, user_id: userId })
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Error creating list:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    res
      .status(201)
      .json({ message: "List created successfully", list: newList });
    return;
  } catch (error) {
    console.error("Error creating list:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

/**
 * @desc PUT /api/lists/:listId
 * @desc edit a list's title
 */
export const editList = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { listId } = req.params;
    const { title } = req.body;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    if (!title) {
      res.status(400).json({ message: "Please provide a title" });
      return;
    }

    const { data: updatedList, error } = await supabase
      .from("lists")
      .update({ title })
      .eq("id", +listId)
      .eq("user_id", userId)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Error editing list:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    if (!updatedList) {
      res.status(404).json({ message: "List not found" });
      return;
    }

    res
      .status(200)
      .json({ message: "List updated successfully", list: updatedList });
    return;
  } catch (error) {
    console.error("Error editing list:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

/**
 * @desc DELETE /api/lists/:listId
 * @desc delete a list and any projects that belong to it
 */
export const deleteList = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { listId } = req.params;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const { error: projectsError } = await supabase
      .from("projects")
      .delete()
      .eq("list_id", +listId)
      .eq("user_id", userId);

    if (projectsError) {
      console.error("Error deleting projects for list:", projectsError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    const { error: listError } = await supabase
      .from("lists")
      .delete()
      .eq("id", +listId)
      .eq("user_id", userId);

    if (listError) {
      console.error("Error deleting list:", listError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    res.status(200).json({ message: "List deleted successfully" });
    return;
  } catch (error) {
    console.error("Error deleting list:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};
