import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// if (!process.env.JWT_SECRET) {
//   throw new Error("JWT_SECRET environment variable is required");
// }
// const JWT_SECRET = process.env.JWT_SECRET;

// Above replacement 
// const JWT_SECRET = process.env.JWT_SECRET as string;

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    weight?: number;
  };
  userId?: string;
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  let token = "";
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  } else if (req.query.token) {
    token = String(req.query.token);
  }

  if (!token) {
    return res.status(401).json({ error: "Access denied. No authentication token provided." });
  }

  // try {
  //   console.log("VERIFY JWT =", JWT_SECRET);
  //   console.log("TOKEN =", token);
  //   const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string; weight?: number };
  //   req.user = decoded;
  //   req.userId = decoded.id;
  //   next();
  // } catch (err) {
  //   return res.status(401).json({ error: "Invalid token or session expired." });
  // }
  // above replacement 
  try {
  const jwtSecret = process.env.JWT_SECRET;
  
    // temperary file below 
  // console.log("VERIFY JWT =", jwtSecret);
  // console.log("TOKEN =", token);

  const decoded = jwt.verify(token, jwtSecret as string) as {
    id: string;
    email: string;
    weight?: number;
  };

  req.user = decoded;
  req.userId = decoded.id;
  next();
} catch (err) {
  console.error("JWT VERIFY ERROR =", err);
  return res.status(401).json({
    error: "Invalid token or session expired."
  });
}
}

export const authenticateToken = authMiddleware;

export async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "Access denied. Authentication required." });
  }
  try {
    const { DBService } = await import("../services/dbService.js");
    const user = await DBService.users.findOne({ id: req.user.id });
    if (!user || !user.isAdmin) {
      return res.status(443).json({ error: "Forbidden. Admin access required." });
    }
    next();
  } catch (err) {
    return res.status(500).json({ error: "Internal server error during authorization check." });
  }
}
