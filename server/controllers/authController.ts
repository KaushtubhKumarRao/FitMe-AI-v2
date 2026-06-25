import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { DBService } from "../services/dbService";
import { CalculatorService } from "../services/calculatorService";

// const JWT_SECRET = process.env.JWT_SECRET as string;
// if (!JWT_SECRET) {
//   throw new Error("JWT_SECRET environment variable is required");
// }


export class AuthController {
  static async signup(req: Request, res: Response) {
    const { email, password, name, age, gender, height, weight, goal } = req.body;

    if (!email || !password || age === undefined || !gender || height === undefined || weight === undefined || !goal) {
      return res.status(400).json({ error: "Email, password, Age, Gender, Height, Weight, and Goal are all required fields." });
    }

    try {
      const existing = await DBService.users.findOne({ email });
      if (existing) {
        return res.status(400).json({ error: "An account with this email address already exists." });
      }

      // Hash password using rounded 10 salt rounds
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const targets = CalculatorService.calculateBiometricTargets({
        age: Number(age),
        height: Number(height),
        weight: Number(weight),
        gender: String(gender),
        goal: String(goal),
        activityLevel: 1.55 // Moderator Activity level as default
      });

      const newUser = await DBService.users.create({
        email: email.toLowerCase(),
        password: hashedPassword,
        name: name || "",
        age: Number(age),
        gender: String(gender),
        height: Number(height),
        weight: Number(weight),
        goal: String(goal),
        activityLevel: 1.55,
        bmr: targets.bmr,
        tdee: targets.tdee,
        targetCalories: targets.calories,
        targetProtein: targets.protein,
        targetCarbs: targets.carbs,
        targetFat: targets.fat
      });

      // const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: "7d" });

      // Create token for the newly registered user
      const token = jwt.sign(
        { id: newUser.id, email: newUser.email },
        process.env.JWT_SECRET as string,
        { expiresIn: "7d" }
      );

      // Omit password from responses
      const { password: _, ...cleanUser } = newUser;

      return res.status(201).json({
        user: cleanUser,
        token
      });
    } catch (err: any) {
      console.error("Signup procedure error", err);
      return res.status(500).json({ error: "Failed to register user. System error." });
    }
  }

  static async login(req: Request, res: Response) {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required fields." });
    }

    try {
      const user = await DBService.users.findOne({ email });
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials. Please double check email or password." });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: "Invalid credentials. Please double check email or password." });
      }

      const lastLoginTime = new Date();
      await DBService.users.findByIdAndUpdate(user.id, { lastLogin: lastLoginTime });

      // temperary file 
      // console.log("JWT_SECRET =", JWT_SECRET);
      // console.log("ENV JWT =", process.env.JWT_SECRET);
      // temperary above 
      
      // const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
      //  above replacement
      const token = jwt.sign(
        { id: user.id, email: user.email },
        process.env.JWT_SECRET as string,
        { expiresIn: "7d" }
      );
      const { password: _, ...cleanUser } = { ...user, lastLogin: lastLoginTime };

      // When the user signs in successfully, calculate or retrieve their active streak info
      let streak = await DBService.streaks.findOne({ userId: user.id });
      if (!streak) {
        streak = await DBService.streaks.updateOne({ userId: user.id }, {
          workoutStreak: 0,
          nutritionStreak: 0,
          weightTrackerStreak: 0
        });
      }

      return res.status(200).json({
        user: cleanUser,
        streak,
        token
      });
    } catch (err: any) {
      console.error("Login process error", err);
      return res.status(500).json({ error: "Login failed due to an unexpected system error." });
    }
  }

  static async getProfile(req: any, res: Response) {
    try {
      const user = await DBService.users.findOne({ id: req.user.id });
      if (!user) {
        return res.status(404).json({ error: "Profile not found." });
      }

      const { password: _, ...cleanUser } = user;
      const streak = await DBService.streaks.findOne({ userId: user.id }) || {
        workoutStreak: 0,
        nutritionStreak: 0,
        weightTrackerStreak: 0
      };

      return res.status(200).json({
        user: cleanUser,
        streak
      });
    } catch (err) {
      return res.status(500).json({ error: "Failed to query profile." });
    }
  }

  static async updateProfile(req: any, res: Response) {
    const updates = req.body;

    // Filter out forbidden keys
    delete updates.id;
    delete updates._id;
    delete updates.password;
    delete updates.email;

    try {
      const existingUser = await DBService.users.findOne({ id: req.user.id });
      if (!existingUser) {
        return res.status(404).json({ error: "User account does not exist." });
      }
      const oldWeight = existingUser.weight;

      // Merge current values with incoming updates to perform accurate calculations
      const merged = {
        age: updates.age !== undefined ? Number(updates.age) : (existingUser.age || 28),
        height: updates.height !== undefined ? Number(updates.height) : (existingUser.height || 175),
        weight: updates.weight !== undefined ? Number(updates.weight) : (existingUser.weight || 70),
        gender: updates.gender !== undefined ? String(updates.gender) : (existingUser.gender || "Male"),
        goal: updates.goal !== undefined ? String(updates.goal) : (existingUser.goal || "Maintenance"),
        activityLevel: updates.activityLevel !== undefined ? Number(updates.activityLevel) : (existingUser.activityLevel || 1.55)
      };

      // Recalculate biometrics
      const targets = CalculatorService.calculateBiometricTargets(merged);

      // Merge recalculations back to updates
      updates.age = merged.age;
      updates.height = merged.height;
      updates.weight = merged.weight;
      updates.gender = merged.gender;
      updates.goal = merged.goal;
      updates.activityLevel = merged.activityLevel;
      updates.bmr = targets.bmr;
      updates.tdee = targets.tdee;
      updates.targetCalories = targets.calories;
      updates.targetProtein = targets.protein;
      updates.targetCarbs = targets.carbs;
      updates.targetFat = targets.fat;

      const updatedUser = await DBService.users.findByIdAndUpdate(req.user.id, updates);
      if (!updatedUser) {
        return res.status(404).json({ error: "User account does not exist." });
      }

      console.log("[PROFILE UPDATE]", {
        oldWeight,
        newWeight: updatedUser.weight,
        userId: req.user.id
      });

      const { password: _, ...cleanUser } = updatedUser;
      return res.status(200).json({ user: cleanUser });
    } catch (err) {
      console.error("Profile update error", err);
      return res.status(500).json({ error: "Failed to update profile changes." });
    }
  }

  static async changePassword(req: any, res: Response) {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      return res.status(400).json({ error: "All password fields are required." });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: "New password must be at least 8 characters long." });
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ error: "Confirm password does not match the new password." });
    }

    try {
      const user = await DBService.users.findOne({ id: req.user.id });
      if (!user) {
        return res.status(404).json({ error: "User profile not found." });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: "The current password provided is incorrect." });
      }

      const isSameAsCurrent = await bcrypt.compare(newPassword, user.password);
      if (isSameAsCurrent) {
        return res.status(400).json({ error: "New password cannot be the same as your current password." });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      await DBService.users.findByIdAndUpdate(req.user.id, { password: hashedPassword });

      return res.status(200).json({ message: "Password updated successfully." });
    } catch (err: any) {
      console.error("Change password error", err);
      return res.status(500).json({ error: "An unexpected system error occurred while updating the password." });
    }
  }

  static async forgotPassword(req: Request, res: Response) {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email address is required." });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address style (e.g. name@domain.com)." });
    }

    try {
      const user = await DBService.users.findOne({ email });
      if (!user) {
        return res.status(404).json({ error: "We could not find a FitTrack account registered with that email address." });
      }

      const crypto = await import("crypto");
      const token = crypto.randomBytes(20).toString("hex");
      const expires = new Date(Date.now() + 3600000); // 1 hour expiration

      await DBService.users.findByIdAndUpdate(user.id, {
        resetPasswordToken: token,
        resetPasswordExpires: expires
      });

      return res.status(200).json({
        message: "Password reset token successfully generated.",
        token, // Development Fallback Mode: allows client preview to execute password sets automatically without a real SMTP server.
        email,
        mode: "development"
      });
    } catch (err: any) {
      console.error("Forgot password API error", err);
      return res.status(500).json({ error: "Could not create password reset token. System error." });
    }
  }

  static async resetPassword(req: Request, res: Response) {
    const { token, newPassword, confirmNewPassword } = req.body;

    if (!token) {
      return res.status(400).json({ error: "A valid secure reset token is required." });
    }

    if (!newPassword || !confirmNewPassword) {
      return res.status(400).json({ error: "New password and confirm password fields are required." });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: "New password must be at least 8 characters long." });
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ error: "Confirm password does not match the new password." });
    }

    try {
      const user = await (DBService.users as any).findOneByResetToken(token);
      if (!user) {
        return res.status(400).json({ error: "The password reset token is invalid or has expired." });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      await DBService.users.findByIdAndUpdate(user.id, {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null
      });

      return res.status(200).json({ message: "Password updated successfully." });
    } catch (err: any) {
      console.error("Reset password error", err);
      return res.status(500).json({ error: "An unexpected error occurred while resetting your password." });
    }
  }

  static async deleteAccount(req: any, res: Response) {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: "Password confirmation is required to delete your account." });
    }

    try {
      const user = await DBService.users.findOne({ id: req.user.id });
      if (!user) {
        return res.status(404).json({ error: "User profile not found." });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: "Incorrect password. Failed to delete account." });
      }

      await DBService.wipeUserDataAndAccount(req.user.id);

      return res.status(200).json({ success: true, message: "Account successfully deleted." });
    } catch (err: any) {
      console.error("Delete account error", err);
      return res.status(500).json({ error: "Failed to delete account. System error." });
    }
  }
}
