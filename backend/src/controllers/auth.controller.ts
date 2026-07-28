import bcrypt from "bcrypt";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import supabase from "../config/db";
import { AuthRequest } from "../types/authRequest.types";

const isProduction = process.env.NODE_ENV === "production";

const ACCESS_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? ("none" as const) : ("lax" as const),
  maxAge: 15 * 60 * 1000, // 15 mins
};

const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? ("none" as const) : ("lax" as const),
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const registerUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ message: "Please provide username and password" });
      return;
    }

    if (username.length < 2) {
      res.status(400).json({ message: "Username must be at least 2 chars" });
      return;
    }

    if (password.length < 8) {
      res
        .status(400)
        .json({ message: "Password must be at least 8 characters long" });
      return;
    }

    const { data: existingUser, error: findError } = await supabase
      .from("users")
      .select()
      .eq("username", username)
      .maybeSingle();

    if (findError) {
      console.error("Error finding user:", findError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    if (existingUser) {
      res.status(400).json({ message: "User already exists" });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data: newUser, error: insertError } = await supabase
      .from("users")
      .insert({ username, password: hashedPassword })
      .select("id, username, created_at")
      .maybeSingle();

    if (insertError) {
      console.error("Error inserting user:", insertError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    res
      .status(201)
      .json({ message: "User created successfully", user: newUser });
    return;
  } catch (error) {
    console.error("Error registering user:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ message: "Please provide username and password" });
      return;
    }

    if (username.length < 2) {
      res.status(400).json({ message: "Username must be at least 2 chars" });
      return;
    }

    if (password.length < 8) {
      res
        .status(400)
        .json({ message: "Password must be at least 8 characters long" });
      return;
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("username", username)
      .maybeSingle();

    if (error) {
      console.error("Error finding user:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    if (!user) {
      res.status(400).json({ message: "Invalid username or password" });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      res.status(400).json({ message: "Invalid username or password" });
      return;
    }

    const accessToken = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
      expiresIn: "15m",
    });

    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET!,
      {
        expiresIn: "7d",
      },
    );

    const { error: tokenError } = await supabase.from("refresh_tokens").insert({
      user_id: user.id,
      token: refreshToken,
    });

    if (tokenError) {
      console.error("Error inserting token:", tokenError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    res.cookie("accessToken", accessToken, ACCESS_TOKEN_COOKIE_OPTIONS);
    res.cookie("refreshToken", refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS);

    const { password: _, ...userWithoutPassword } = user;
    res.status(200).json({
      message: "Login successful",
      user: userWithoutPassword,
      token: accessToken,
    });
    return;
  } catch (error) {
    console.error("Error logging in user:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

export const refreshToken = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    jwt.verify(
      refreshToken,
      process.env.JWT_SECRET!,
      async (err: any, decoded: any) => {
        if (err) {
          console.error("Token verification error:", err);
          res.clearCookie("refreshToken", REFRESH_TOKEN_COOKIE_OPTIONS);
          res.status(403).json({ message: "Forbidden" });
          return;
        }

        const { data: storedRefreshToken, error: tokenError } = await supabase
          .from("refresh_tokens")
          .select("id")
          .eq("token", refreshToken)
          .eq("user_id", (decoded as any).userId)
          .maybeSingle();

        if (tokenError) {
          console.error("Error finding token:", tokenError);
          res.status(500).json({ message: "Internal server error" });
          return;
        }

        if (!storedRefreshToken) {
          console.error(
            "Refresh token reuse or not found for user:",
            (decoded as any).userId,
          );
          res.clearCookie("refreshToken", REFRESH_TOKEN_COOKIE_OPTIONS);

          await supabase
            .from("refresh_tokens")
            .delete()
            .eq("user_id", (decoded as any).userId);

          res.status(403).json({ message: "Forbidden" });
          return;
        }

        await supabase
          .from("refresh_tokens")
          .delete()
          .eq("id", storedRefreshToken.id);

        const newAccessToken = jwt.sign(
          { userId: (decoded as any).userId },
          process.env.JWT_SECRET!,
          { expiresIn: "15m" },
        );

        const newRefreshToken = jwt.sign(
          { userId: (decoded as any).userId },
          process.env.JWT_SECRET!,
          { expiresIn: "7d" },
        );

        await supabase
          .from("refresh_tokens")
          .insert({ user_id: (decoded as any).userId, token: newRefreshToken });

        res.cookie("accessToken", newAccessToken, ACCESS_TOKEN_COOKIE_OPTIONS);

        res.cookie(
          "refreshToken",
          newRefreshToken,
          REFRESH_TOKEN_COOKIE_OPTIONS,
        );

        res.status(200).json({
          message: "Token refreshed",
        });
        return;
      },
    );
  } catch (error) {
    console.error("Error refreshing token:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

export const logout = (req: AuthRequest, res: Response): void => {
  try {
    res.clearCookie("refreshToken", {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
    });
    res.clearCookie("accessToken", {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
    });
    res.status(200).json({ message: "Logout successful" });
    return;
  } catch (error) {
    console.error("Error logging out user:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

export const getUser = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const token = req.cookies.accessToken;

    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const { data: user } = await supabase
      .from("users")
      .select("id, username, created_at, updated_at")
      .eq("id", userId)
      .maybeSingle();

    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    res.status(200).json({ user, token });
    return;
  } catch (error) {
    console.error("Error getting user:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};
