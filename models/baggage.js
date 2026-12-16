import { Schema, model } from "mongoose";

const BaggageSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    trip: {
      //connecting to model of trip using ref
      type: Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },
    user: {
      //connecting to user too to know which  user added using primary key of the other model
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

const Baggage = model("Baggage", BaggageSchema);

export default Baggage;

//we need to connect trip to baggage to know that which trip baggage is this we use foreign key to connect.
