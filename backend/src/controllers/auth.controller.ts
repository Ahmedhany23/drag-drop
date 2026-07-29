import bcrypt from "bcrypt";
import crypto from "crypto";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import supabase from "../config/db";
import { AuthRequest } from "../types/authRequest.types";
import { sendOtpEmail } from "../services/mail.service";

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

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 30;
const MAX_OTP_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY = "10m";

const AVATAR_BUCKET = "avatars";

const extractStoragePathFromUrl = (url: string): string | null => {
  const marker = `/${AVATAR_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return url.slice(idx + marker.length);
};

export const registerUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: "Please provide email and password" });
      return;
    }

    if (!email.includes("@")) {
      res.status(400).json({ message: "Invalid email format" });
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
      .eq("email", email)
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
      .insert({ email, password: hashedPassword })
      .select("id, email, created_at")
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
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: "Please provide email and password" });
      return;
    }

    if (email.length < 2) {
      res.status(400).json({ message: "Email must be at least 2 chars" });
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
      .eq("email", email)
      .maybeSingle();

    if (error) {
      console.error("Error finding user:", error);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    if (!user) {
      res.status(400).json({ message: "Invalid email or password" });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      res.status(400).json({ message: "Invalid email or password" });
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
      .select("id, email, profile_pic, created_at, updated_at")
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

/**
 * @desc generate a 6-digit numeric otp
 */
const generateOtp = (): string => {
  return crypto.randomInt(100000, 1000000).toString();
};

export const requestPasswordReset = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ message: "Please provide an email" });
      return;
    }

    if (!email.includes("@")) {
      res.status(400).json({ message: "Invalid email" });
      return;
    }

    // check if user exists

    const { data: user, error: findError } = await supabase
      .from("users")
      .select("id, email")
      .eq("email", email)
      .maybeSingle();

    if (findError) {
      console.error("Error finding user by email:", findError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    // if user not found, return that message

    if (!user) {
      res.status(200).json({
        message: "If an account exists for that email, we've sent a reset code",
      });
      return;
    }

    // check if user has recently requested a password reset

    const { data: recentOtp, error: recentOtpError } = await supabase
      .from("password_reset_otps")
      .select("created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recentOtpError) {
      console.error("Error checking recent otp:", recentOtpError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    // if user has recently requested a password reset, return that message

    if (recentOtp) {
      const secondsSinceLastOtp =
        (Date.now() - new Date(recentOtp.created_at).getTime()) / 1000;

      if (secondsSinceLastOtp < OTP_RESEND_COOLDOWN_SECONDS) {
        res.status(429).json({
          message: `Please wait ${Math.ceil(
            OTP_RESEND_COOLDOWN_SECONDS - secondsSinceLastOtp,
          )}s before requesting another code`,
        });
        return;
      }
    }

    // if user has not recently requested a password reset, generate a new otp

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000,
    ).toISOString();

    // invalidate any previously issued, unused codes for this user
    await supabase
      .from("password_reset_otps")
      .delete()
      .eq("user_id", user.id)
      .eq("consumed", false);

    const { error: insertError } = await supabase
      .from("password_reset_otps")
      .insert({
        user_id: user.id,
        otp_hash: otpHash,
        expires_at: expiresAt,
        attempts: 0,
        consumed: false,
      });

    if (insertError) {
      console.error("Error storing otp:", insertError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    await sendOtpEmail(user.email, otp);

    res.status(200).json({
      message: "If an account exists for that email, we've sent a reset code",
    });
    return;
  } catch (error) {
    console.error("Error requesting password reset:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

export const verifyResetOtp = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      res.status(400).json({ message: "Please provide email and otp code" });
      return;
    }

    const { data: user, error: findError } = await supabase
      .from("users")
      .select("id, email")
      .eq("email", email)
      .maybeSingle();

    if (findError) {
      console.error("Error finding user by email:", findError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    if (!user) {
      res.status(400).json({ message: "Invalid or expired code" });
      return;
    }

    const { data: otpRecord, error: otpError } = await supabase
      .from("password_reset_otps")
      .select("*")
      .eq("user_id", user.id)
      .eq("consumed", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (otpError) {
      console.error("Error finding otp record:", otpError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    if (!otpRecord) {
      res.status(400).json({ message: "Invalid or expired code" });
      return;
    }

    if (new Date(otpRecord.expires_at).getTime() < Date.now()) {
      await supabase
        .from("password_reset_otps")
        .delete()
        .eq("id", otpRecord.id);

      res
        .status(400)
        .json({ message: "Code has expired, please request a new one" });
      return;
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await supabase
        .from("password_reset_otps")
        .delete()
        .eq("id", otpRecord.id);

      res
        .status(400)
        .json({ message: "Too many attempts, please request a new code" });
      return;
    }

    const isMatch = await bcrypt.compare(otp, otpRecord.otp_hash);

    if (!isMatch) {
      await supabase
        .from("password_reset_otps")
        .update({ attempts: otpRecord.attempts + 1 })
        .eq("id", otpRecord.id);

      res.status(400).json({ message: "Invalid or expired code" });
      return;
    }

    await supabase
      .from("password_reset_otps")
      .update({ consumed: true })
      .eq("id", otpRecord.id);

    const resetToken = jwt.sign(
      { userId: user.id, type: "password_reset" },
      process.env.JWT_SECRET!,
      { expiresIn: RESET_TOKEN_EXPIRY },
    );

    res.status(200).json({ message: "Code verified", resetToken });
    return;
  } catch (error) {
    console.error("Error verifying reset otp:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

export const resetPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      res
        .status(400)
        .json({ message: "Please provide a reset token and new password" });
      return;
    }

    if (newPassword.length < 8) {
      res
        .status(400)
        .json({ message: "Password must be at least 8 characters long" });
      return;
    }

    let decoded: any;

    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET!);
    } catch (err) {
      res.status(400).json({ message: "Invalid or expired reset token" });
      return;
    }

    if (decoded.type !== "password_reset" || !decoded.userId) {
      res.status(400).json({ message: "Invalid or expired reset token" });
      return;
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const { error: updateError } = await supabase
      .from("users")
      .update({ password: hashedPassword })
      .eq("id", decoded.userId);

    if (updateError) {
      console.error("Error updating password:", updateError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    // force re-login everywhere and clean up any leftover otp records
    await supabase
      .from("refresh_tokens")
      .delete()
      .eq("user_id", decoded.userId);

    await supabase
      .from("password_reset_otps")
      .delete()
      .eq("user_id", decoded.userId);

    res.status(200).json({ message: "Password updated successfully" });
    return;
  } catch (error) {
    console.error("Error resetting password:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

export const updateProfilePicture = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const file = req.file;

    if (!file) {
      res.status(400).json({ message: "Please provide an image file" });
      return;
    }

    const { data: existingUser, error: findError } = await supabase
      .from("users")
      .select("profile_pic")
      .eq("id", userId)
      .maybeSingle();

    if (findError) {
      console.error("Error finding user:", findError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    const fileExt = file.originalname.split(".").pop();
    const filePath = `${userId}/${crypto.randomUUID()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: true,
      });

    if (uploadError) {
      console.error("Error uploading file:", uploadError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(filePath);

    const { data: updatedUser, error: updateError } = await supabase
      .from("users")
      .update({ profile_pic: publicUrl })
      .eq("id", userId)
      .select("id, email, profile_pic, created_at, updated_at")
      .maybeSingle();

    if (updateError) {
      console.error("Error updating user:", updateError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    // best-effort cleanup of the old file
    if (existingUser?.profile_pic) {
      const oldPath = extractStoragePathFromUrl(existingUser.profile_pic);
      if (oldPath) {
        await supabase.storage.from(AVATAR_BUCKET).remove([oldPath]);
      }
    }

    res
      .status(200)
      .json({ message: "Profile picture updated", user: updatedUser });
    return;
  } catch (error) {
    console.error("Error updating profile picture:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

export const changePassword = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ message: "Please provide old and new passwords" });
      return;
    }

    const { data: user, error: findError } = await supabase
      .from("users")
      .select("password")
      .eq("id", userId)
      .maybeSingle();

    if (findError) {
      console.error("Error finding user:", findError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isPasswordValid) {
      res.status(401).json({ message: "Invalid old password" });
      return;
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const { error: updateError } = await supabase
      .from("users")
      .update({ password: hashedPassword })
      .eq("id", userId);

    if (updateError) {
      console.error("Error updating user:", updateError);
      res.status(500).json({ message: "Internal server error" });
      return;
    }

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

    // force re-login everywhere and clean up refresh tokens
    await supabase.from("refresh_tokens").delete().eq("user_id", userId);

    res.status(200).json({ message: "Password changed successfully" });
    return;
  } catch (error) {
    console.error("Error changing password:", error);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};
