import { Router } from "express";
import {
  changeProjectStatus,
  createProject,
  deleteProject,
  editProject,
  getProjects,
} from "../controllers/project.controller";
import { verifyToken } from "../middleware/auth.middleware";

const router = Router();

router.get("/", verifyToken, getProjects);
router.post("/", verifyToken, createProject);
router.put("/:projectId", verifyToken, editProject);
router.delete("/:projectId", verifyToken, deleteProject);
router.patch("/:projectId/status", verifyToken, changeProjectStatus);

export default router;
