import { Router } from "express";
import {
  createList,
  deleteList,
  editList,
  getLists,
} from "../controllers/list.controller";
import { verifyToken } from "../middleware/auth.middleware";

const router = Router();

router.get("/", verifyToken, getLists);
router.post("/", verifyToken, createList);
router.put("/:listId", verifyToken, editList);
router.delete("/:listId", verifyToken, deleteList);

export default router;
