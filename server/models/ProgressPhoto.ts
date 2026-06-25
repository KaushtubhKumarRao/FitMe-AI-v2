import mongoose from "mongoose";

const ProgressPhotoSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  imageUrl: { type: String, required: true },
  caption: { type: String, default: "" },
  weight: { type: Number, default: 0 },
  date: { type: String, required: true }, // "YYYY-MM-DD"
  createdAt: { type: Date, default: Date.now }
});

export const ProgressPhoto = mongoose.models.ProgressPhoto || mongoose.model("ProgressPhoto", ProgressPhotoSchema);
