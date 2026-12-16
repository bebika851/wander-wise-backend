//stuff that is automatic we do not write on validator

import { body } from "express-validator";
import { validate } from "./validate.js";

export const createBaggageValidator = [
  body("name")
    .notEmpty()
    .withMessage("name cannot be empty")
    .isLength({ min: 2 })
    .withMessage("name must be  atleast 2 letters")
    .trim()
    .escape(),

  body("completed")
    .optional()
    .isBoolean()
    .withMessage("must ne boolea")
    .trim()
    .escape(),

  validate,
];

export const updateBaggageValidator = [
  body("name")
    .optional()
    .isLength({ min: 2 })
    .withMessage("name must be  atleast 2 letters")
    .trim()
    .escape(),

  body("completed")
    .optional()
    .isBoolean()
    .withMessage("must ne boolean")
    .trim()
    .escape(),

  validate,
];
