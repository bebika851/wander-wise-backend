import { generateAccessToken, verifyTripInviteToken } from "../config/jwt.js";

import { ConflictError } from "../errors/conflict.js";
import NotFoundError from "../errors/not-found.js";

import Trip from "../models/trip.js";
import User from "../models/user.js";

import sendMail from "../utils/sendMail.js";
import cloudinary from "../config/cloudinary.js";

// ─────────────────────────────────────────
// CREATE TRIP
// ─────────────────────────────────────────

export const create = async (data) => {
  const trip = await Trip.create(data);
  return trip;
};

// ─────────────────────────────────────────
// GET ALL TRIPS
// Owner sees their trips.
// Collaborator sees trips shared with them.
// ─────────────────────────────────────────

export const index = async (userId) => {
  const trips = await Trip.find({
    $or: [{ user: userId }, { collaborators: userId }],
  })
    .populate("user", "name")
    .sort({ createdAt: -1 });

  return trips;
};

// ─────────────────────────────────────────
// FIND TRIP OWNED BY USER
// Used for owner-only operations.
// ─────────────────────────────────────────

const findOwnedTrip = async (id, userId) => {
  const trip = await Trip.findOne({
    _id: id,
    user: userId,
  });

  if (!trip) {
    throw new NotFoundError("Trip not found");
  }

  return trip;
};

// ─────────────────────────────────────────
// UPDATE TRIP (OWNER ONLY)
// ─────────────────────────────────────────

export const update = async (id, data, userId) => {
  const trip = await Trip.findOneAndUpdate(
    {
      _id: id,
      user: userId,
    },
    data,
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!trip) {
    throw new NotFoundError("Trip not found");
  }

  return trip;
};

// ─────────────────────────────────────────
// DELETE TRIP (OWNER ONLY)
// ─────────────────────────────────────────

export const remove = async (id, userId) => {
  const trip = await Trip.findOneAndDelete({
    _id: id,
    user: userId,
  });

  if (!trip) {
    throw new NotFoundError("Trip not found");
  }

  return trip;
};

// ─────────────────────────────────────────
// FIND ONE TRIP
// Owner OR accepted collaborator can view.
// ─────────────────────────────────────────

export const findOne = async (id, userId) => {
  const trip = await Trip.findOne({
    _id: id,
    $or: [{ user: userId }, { collaborators: userId }],
  })
    .populate("user", "name email")
    .populate("collaborators", "name email");

  if (!trip) {
    throw new NotFoundError("Trip not found");
  }

  return trip;
};

// ─────────────────────────────────────────
// INVITE COLLABORATORS
// Only the trip owner can invite.
// Each invitation is tied to an email.
// ─────────────────────────────────────────

export const invite = async (id, userId, collaboratorsEmail) => {
  const trip = await findOwnedTrip(id, userId);

  // Support either one email or an array of emails.
  const emailList = Array.isArray(collaboratorsEmail)
    ? collaboratorsEmail
    : [collaboratorsEmail];

  if (!emailList.length) {
    throw new Error("Please provide at least one email address");
  }

  // Normalize and validate email addresses.
  const emails = [
    ...new Set(
      emailList
        .filter((email) => typeof email === "string")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];

  if (!emails.length) {
    throw new Error("Please provide valid email addresses");
  }

  const invalidEmail = emails.some(
    (email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  );

  if (invalidEmail) {
    throw new Error("One or more email addresses are invalid");
  }

  const owner = await User.findById(userId).select("name email");

  if (!owner) {
    throw new NotFoundError("Trip owner not found");
  }

  // Do not allow inviting the owner.
  if (emails.includes(owner.email.toLowerCase())) {
    throw new ConflictError("You cannot invite yourself");
  }

  // Check existing collaborators.
  const existingCollaboratorEmails = await User.find({
    _id: { $in: trip.collaborators || [] },
  }).distinct("email");

  const existingEmails = existingCollaboratorEmails.map((email) =>
    email.toLowerCase(),
  );

  const pendingEmails = (trip.invitedEmails || []).map((email) =>
    email.toLowerCase(),
  );

  const alreadyInvited = emails.some(
    (email) => existingEmails.includes(email) || pendingEmails.includes(email),
  );

  if (alreadyInvited) {
    throw new ConflictError(
      "One or more people are already collaborators or have pending invitations",
    );
  }

  // Send a separate invitation token to each email.
  for (const email of emails) {
    const token = await generateAccessToken(
      {
        tripId: id,
        email,
      },
      "1H",
    );
    const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, "");

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL is missing in the backend .env file");
    }

    const link = `${frontendUrl}/trips/${id}/invite/accept?token=${encodeURIComponent(token)}`;

    await sendMail(email, "Invitation to join trip", {
      link,
      title: trip.title,
      startDate: trip.startDate
        ? new Date(trip.startDate).toDateString()
        : "Not specified",
      endDate: trip.endDate
        ? new Date(trip.endDate).toDateString()
        : "Not specified",
      name: owner.name,
    });
  }

  // Store pending invitation emails.
  trip.invitedEmails = [...new Set([...(trip.invitedEmails || []), ...emails])];

  await trip.save();

  return {
    message: "Invitation sent successfully",
  };
};

// ─────────────────────────────────────────
// ACCEPT INVITATION
// Only the invited email can accept.
// ─────────────────────────────────────────

export const accept = async (id, token, userId) => {
  if (!token) {
    throw new Error("Invitation token is missing");
  }

  const invitation = await verifyTripInviteToken(token);

  if (!invitation || !invitation.tripId || !invitation.email) {
    throw new Error("Invalid invitation");
  }

  // Ensure URL trip ID matches the signed token.
  if (invitation.tripId.toString() !== id.toString()) {
    throw new Error("This invitation does not match the trip");
  }

  const invitedEmail = invitation.email.toLowerCase();

  // Find the currently logged-in user.
  const user = await User.findById(userId).select("email");

  if (!user) {
    throw new NotFoundError("User not found");
  }

  // Only the invited email address can accept.
  if (user.email.toLowerCase() !== invitedEmail) {
    throw new Error(
      "This invitation was sent to a different email address. Please log in with the invited account.",
    );
  }

  const trip = await Trip.findById(id);

  if (!trip) {
    throw new NotFoundError("Trip not found");
  }

  // Check whether the invitation is still pending.
  const pendingEmails = (trip.invitedEmails || []).map((email) =>
    email.toLowerCase(),
  );

  if (!pendingEmails.includes(invitedEmail)) {
    throw new ConflictError(
      "This invitation is no longer pending or has already been accepted",
    );
  }

  // Prevent duplicate collaborators.
  const alreadyCollaborator = (trip.collaborators || []).some(
    (collaboratorId) => collaboratorId.toString() === userId.toString(),
  );

  if (alreadyCollaborator) {
    throw new ConflictError("You are already a collaborator");
  }

  // Add collaborator and remove pending invitation.
  trip.collaborators.push(userId);

  trip.invitedEmails = (trip.invitedEmails || []).filter(
    (email) => email.toLowerCase() !== invitedEmail,
  );

  await trip.save();

  return {
    message: "Invitation accepted successfully",
  };
};

// ─────────────────────────────────────────
// CLOUDINARY PHOTO UPLOAD
// ─────────────────────────────────────────

const uploadToCloudinary = (file, tripId) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `wander-lust/trips/${tripId}`,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          console.error("FULL CLOUDINARY ERROR:");
          console.dir(error, { depth: 10 });

          console.log(
            "X-Cld-Error:",
            error.response?.headers?.get?.("x-cld-error") ||
              error.response?.headers?.["x-cld-error"] ||
              error.response?.headers?.["X-Cld-Error"],
          );

          reject(error);
        } else {
          resolve(result);
        }
      },
    );

    stream.end(file.buffer);
  });
};

// ─────────────────────────────────────────
// UPLOAD PHOTOS (OWNER ONLY)
// ─────────────────────────────────────────

export const uploadPhotos = async (id, userId, files, metadata = {}) => {
  const trip = await findOwnedTrip(id, userId);

  if (!files || files.length === 0) {
    throw new Error("Please select at least one photo");
  }

  const uploadedPhotos = [];

  try {
    for (const file of files) {
      const result = await uploadToCloudinary(file, id);

      const photo = {
        imageUrl: result.secure_url,
        publicId: result.public_id,
        caption: metadata.caption || "",
        location: metadata.location || "",
        takenAt: metadata.takenAt ? new Date(metadata.takenAt) : new Date(),
        uploadedAt: new Date(),
      };

      uploadedPhotos.push(photo);
    }

    trip.photos.push(...uploadedPhotos);

    // Automatically update cover unless the user pinned a favourite.
    if (!trip.coverPhotoPinned) {
      const newestPhoto = trip.photos[trip.photos.length - 1];
      trip.coverPhoto = newestPhoto._id;
    }

    await trip.save();

    return trip;
  } catch (error) {
    // Clean up images if saving the trip fails.
    await Promise.all(
      uploadedPhotos.map((photo) =>
        cloudinary.uploader.destroy(photo.publicId).catch(() => null),
      ),
    );

    throw error;
  }
};

// ─────────────────────────────────────────
// DELETE PHOTO (OWNER ONLY)
// ─────────────────────────────────────────

export const deletePhoto = async (id, userId, photoId) => {
  const trip = await findOwnedTrip(id, userId);

  const photo = trip.photos.id(photoId);

  if (!photo) {
    throw new NotFoundError("Photo not found");
  }

  const deletedPublicId = photo.publicId;
  const wasCover = trip.coverPhoto?.toString() === photoId;

  photo.deleteOne();

  if (wasCover) {
    const newestPhoto = [...trip.photos].sort(
      (a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt),
    )[0];

    trip.coverPhoto = newestPhoto?._id || null;
    trip.coverPhotoPinned = false;
  }

  await trip.save();

  await cloudinary.uploader.destroy(deletedPublicId);

  return trip;
};

// ─────────────────────────────────────────
// SET COVER PHOTO (OWNER ONLY)
// ─────────────────────────────────────────

export const setCoverPhoto = async (id, userId, photoId) => {
  const trip = await findOwnedTrip(id, userId);

  const photo = trip.photos.id(photoId);

  if (!photo) {
    throw new NotFoundError("Photo not found");
  }

  trip.coverPhoto = photo._id;
  trip.coverPhotoPinned = true;

  await trip.save();

  return trip;
};
