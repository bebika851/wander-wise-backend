import { Router } from "express";

import {
  createTripValidator,
  updateTripValidator,
} from "../validators/trip.js";

import {
  create,
  findOne,
  index,
  invite,
  accept,
  remove,
  update,
  uploadPhotos,
  deletePhoto,
  setCoverPhoto,
} from "../services/trip.js";

import upload from "../middlewares/upload.js";

const router = Router();

// Create a trip
router.post("/", createTripValidator, async (req, res, next) => {
  try {
    const trip = await create({ ...req.body, user: req.user });
    res.status(201).json(trip);
  } catch (error) {
    next(error);
  }
});

// Get all trips belonging to the user or shared with them
router.get("/", async (req, res, next) => {
  try {
    const trip = await index(req.user);
    res.status(200).json(trip);
  } catch (error) {
    next(error);
  }
});

// Get one trip
router.get("/:id", async (req, res, next) => {
  try {
    const trip = await findOne(req.params.id, req.user);
    res.status(200).json(trip);
  } catch (error) {
    next(error);
  }
});

// Update a trip
router.patch("/:id", updateTripValidator, async (req, res, next) => {
  try {
    const trip = await update(req.params.id, req.body, req.user);
    res.status(200).json(trip);
  } catch (error) {
    next(error);
  }
});

// Delete a trip
router.delete("/:id", async (req, res, next) => {
  try {
    const trip = await remove(req.params.id, req.user);
    res.status(200).json(trip);
  } catch (error) {
    next(error);
  }
});

// Send trip invitation
router.post("/:id/invite", async (req, res, next) => {
  try {
    const result = await invite(
      req.params.id,
      req.user,
      req.body.collaboratorsEmail,
    );

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

// Accept trip invitation
router.get("/:id/invite/accept", async (req, res, next) => {
  try {
    const result = await accept(req.params.id, req.query.token, req.user);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

// Upload trip photos
router.post(
  "/:id/photos",
  upload.array("photos", 10),
  async (req, res, next) => {
    try {
      const trip = await uploadPhotos(
        req.params.id,
        req.user,
        req.files,
        req.body,
      );

      res.status(201).json({
        message: "Photos uploaded successfully",
        trip,
      });
    } catch (error) {
      next(error);
    }
  },
);

// Delete a trip photo
router.delete("/:id/photos/:photoId", async (req, res, next) => {
  try {
    const trip = await deletePhoto(req.params.id, req.user, req.params.photoId);

    res.status(200).json({
      message: "Photo deleted successfully",
      trip,
    });
  } catch (error) {
    next(error);
  }
});

// Set a photo as the album cover
router.patch("/:id/photos/:photoId/cover", async (req, res, next) => {
  try {
    const trip = await setCoverPhoto(
      req.params.id,
      req.user,
      req.params.photoId,
    );

    res.status(200).json({
      message: "Cover photo updated successfully",
      trip,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
