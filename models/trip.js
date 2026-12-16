import { model, Schema } from "mongoose";

const expensesSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 20,
    maxlength: 500,
  },
  amount: {
    type: Number,
    required: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

const budgetSchema = new Schema({
  total: {
    type: Number,
    required: true,
  },
  spent: {
    type: Number,
    default: 0,
  },
  expenses: [expensesSchema],
});

// Embedded photo schema
const photoSchema = new Schema({
  imageUrl: {
    type: String,
    required: true,
  },
  publicId: {
    type: String,
    required: true,
  },
  caption: {
    type: String,
    trim: true,
    default: "",
  },
  location: {
    type: String,
    trim: true,
    default: "",
  },
  takenAt: {
    type: Date,
    default: Date.now,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

const tripSchema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 20,
    maxlength: 500,
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  destinations: [
    {
      type: String,
      required: true,
      trim: true,
    },
  ],

  budget: budgetSchema,

  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  // Users who have accepted the invitation
  collaborators: [
    {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  // Email addresses that have been invited but haven't accepted yet
  invitedEmails: {
    type: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    default: [],
  },

  // Trip photo album
  photos: [photoSchema],

  // Selected album cover photo
  coverPhoto: {
    type: Schema.Types.ObjectId,
    default: null,
  },

  coverPhotoPinned: {
    type: Boolean,
    default: false,
  },
});

const Trip = model("Trip", tripSchema);

export default Trip;
