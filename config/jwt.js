import jwt from "jsonwebtoken";

// Generate JWT token
export const generateAccessToken = async (
  data,
  expiresIn = process.env.JWT_EXPIRES_IN,
) => {
  const token = await jwt.sign(data, process.env.JWT_SECRET_KEY, {
    expiresIn,
  });

  return token;
};

// Verify normal login token
export const verifyAccessToken = async (token) => {
  const decodedToken = await jwt.verify(token, process.env.JWT_SECRET_KEY);

  return decodedToken.userId;
};

// Verify trip invitation token
export const verifyTripInviteToken = async (token) => {
  const decodedToken = await jwt.verify(token, process.env.JWT_SECRET_KEY);

  return decodedToken;
};
