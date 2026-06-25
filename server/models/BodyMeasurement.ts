import mongoose from "mongoose";

const BodyMeasurementSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  date: { type: String, required: true }, // "YYYY-MM-DD"
  weight: { type: Number, default: 0 },
  bodyFatPercent: { type: Number, default: 0 },
  chest: { type: Number, default: 0 },  // cms / inches
  arms: { type: Number, default: 0 },
  waist: { type: Number, default: 0 },
  hips: { type: Number, default: 0 },
  thighs: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

export const BodyMeasurement = mongoose.models.BodyMeasurement || mongoose.model("BodyMeasurement", BodyMeasurementSchema);
