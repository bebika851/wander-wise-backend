import { verifyAccessToken } from "../config/jwt.js";

// Public routes
const publicRoutes = ["/auth/register", "/auth/login"];

// Authentication middleware
export const authMiddleware = async (req, res, next) => {
  try {
    if (publicRoutes.includes(req.path)) {
      return next();
    }

    const authorization = req.headers.authorization;

    if (!authorization) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const [type, token] = authorization.split(" ");

    if (!token || type !== "Bearer") {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    // Verify token and wait for the actual user ID
    const userId = await verifyAccessToken(token);

    // Attach user ID to request
    req.user = userId;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};
