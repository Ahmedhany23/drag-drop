import { Request, Response, NextFunction, RequestHandler } from "express";
import jwt from "jsonwebtoken";

interface AuthRequest extends Request {
  user?: any;
}

export const verifyToken: RequestHandler = (req, res, next: NextFunction) => {
  const accessToken = req.cookies.accessToken;

  if (!accessToken) {
    res.status(401).json({
      message: "Unauthorized",
    });
    return;
  }

  try {
    const decoded = jwt.verify(accessToken, process.env.JWT_SECRET as string);

    (req as AuthRequest).user = decoded;

    next();
  } catch (error) {
    console.error("Token verification error:", error);

    res.status(403).json({
      message: "Forbidden",
    });
  }
};
