import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt";
import User from "../models/User";
import { TERMS_VERSION } from "../config/legal";

const CONSENT_FREE_ROUTES = new Set([
  "/api/v1/auth/profile",
  "/api/v1/auth/accept-terms",
  "/api/v1/auth/withdraw-consent",
  "/api/v1/auth/account",
  "/api/v1/auth/logout",
]);

export interface AuthRequest extends Request {
  user?: any;
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = verifyAccessToken(token);

    // Check if user still exists
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // No valid consent (withdrawn, or an older Terms version): only the
    // requests needed to give consent again or to leave are allowed.
    if (user.termsConsent?.version !== TERMS_VERSION) {
      const route = (req.originalUrl || "").split("?")[0].replace(/\/+$/, "");
      if (!CONSENT_FREE_ROUTES.has(route)) {
        return res.status(428).json({
          success: false,
          consentRequired: true,
          message: "Please accept the Terms of Service to continue.",
        });
      }
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

export const requireSubscription = (tier: "pro" | "business") => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user.subscriptionTier === "free") {
      return res.status(403).json({
        success: false,
        message: `Upgrade to ${tier} tier to access this feature`,
      });
    }

    if (tier === "business" && req.user.subscriptionTier !== "business") {
      return res.status(403).json({
        success: false,
        message: "Business tier required for this feature",
      });
    }

    next();
  };
};
