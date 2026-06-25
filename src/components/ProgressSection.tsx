import React, { useState, useRef } from "react";
import { ProgressPhoto, UserProfile } from "../types";
import { api } from "../services/api";
import { UploadCloud, Camera, Trash2, Calendar, Scale, Image as ImageIcon, Edit2, Loader2 } from "lucide-react";
import { ConfirmModal } from "./ConfirmModal";

interface ProgressSectionProps {
  user: UserProfile;
  photos: ProgressPhoto[];
  onRefresh: () => void;
}

export const ProgressSection: React.FC<ProgressSectionProps> = ({ user, photos, onRefresh }) => {
  const [caption, setCaption] = useState("");
  const [weight, setWeight] = useState(user.weight || 70);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [base64, setBase64] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Confirmation modal state
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [photoToDelete, setPhotoToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Edit Progress Photo modal states
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<ProgressPhoto | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [editWeight, setEditWeight] = useState(70);
  const [editDate, setEditDate] = useState("");
  const [editBase64, setEditBase64] = useState("");
  const [editDragActive, setEditDragActive] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState("");

  const handleEditDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setEditDragActive(true);
    } else if (e.type === "dragleave") {
      setEditDragActive(false);
    }
  };

  const handleEditDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => {
          setEditBase64(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => {
          setEditBase64(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleStartEdit = (photo: ProgressPhoto) => {
    setEditingPhoto(photo);
    setEditCaption(photo.caption || "");
    setEditWeight(photo.weight || 70);
    setEditDate(photo.date);
    setEditBase64(""); 
    setEditError("");
    setIsEditOpen(true);
  };

  const handleUpdatePhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhoto) return;
    const photoId = editingPhoto.id || editingPhoto._id;
    if (!photoId) {
      setEditError("Missing photo ID.");
      return;
    }

    setUpdating(true);
    setEditError("");
    setSuccess("");
    setError("");

    try {
      const updatePayload: any = {
        caption: editCaption,
        weight: editWeight,
        date: editDate
      };
      if (editBase64) {
        updatePayload.imageBase64 = editBase64;
      }

      await api.progressPhotos.update(photoId, updatePayload);
      setSuccess("Progress photo log updated successfully!");
      setIsEditOpen(false);
      setEditingPhoto(null);
      onRefresh();
    } catch (err: any) {
      setEditError(err.message || "Failed to edit progress photo.");
    } finally {
      setUpdating(false);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleUploadPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!base64) {
      setError("Please select or drop an image file first.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.progressPhotos.upload({
        imageBase64: base64,
        caption,
        weight,
        date
      });
      setSuccess("Progress photo successfully recorded to gallery!");
      setCaption("");
      setBase64("");
      onRefresh();
    } catch (err: any) {
      setError(err.message || "Failed to commit image upload.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDeletePhoto = async () => {
    if (!photoToDelete) return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await api.progressPhotos.delete(photoToDelete);
      setSuccess("Progress photo deleted successfully!");
      onRefresh();
      setIsConfirmOpen(false);
      setPhotoToDelete(null);
    } catch (err: any) {
      setError(err.message || "Failed to delete photo.");
      setIsConfirmOpen(false);
      setPhotoToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div id="progress-section" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* PHOTO UPLOAD BLOCK */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm h-fit">
        <h2 className="text-xl font-sans font-medium tracking-tight text-white mb-1 flex items-center gap-2">
          <Camera className="w-5 h-5 text-teal-400" />
          Add Progress Capture
        </h2>
        <p className="text-xs text-slate-400 mb-6 font-sans">Upload progress snapshots to track muscle building visual journeys</p>

        {success && <div className="bg-emerald-950/40 border border-emerald-900 text-emerald-200 text-xs p-3 rounded-lg mb-4">{success}</div>}
        {error && <div className="bg-red-950/40 border border-red-900 text-red-200 text-xs p-3 rounded-lg mb-4">{error}</div>}

        <form onSubmit={handleUploadPhoto} className="space-y-4">
          {/* DRAG AND DROP ZONE */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={triggerFileSelect}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center min-h-[160px] ${
              dragActive ? "border-teal-500 bg-teal-500/5" : "border-slate-800 hover:border-slate-700 bg-slate-950/40"
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleChange}
              accept="image/*"
              className="hidden"
            />
            {base64 ? (
              <div className="space-y-3">
                <img src={base64} alt="Preview" className="max-h-28 mx-auto rounded-lg object-cover border border-slate-800 shadow-lg" referrerPolicy="no-referrer" />
                <span className="text-xs text-teal-400 block font-medium">Image Loaded - Click or Drop to Replace</span>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="p-3 bg-slate-900 rounded-lg inline-block border border-slate-800">
                  <UploadCloud className="w-6 h-6 text-slate-400" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-slate-300">Drag & drop your progress photo</p>
                  <p className="text-[10px] text-slate-500">or click to browse local files</p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Logging Date</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={e => setWeight(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Caption / Visual Log</label>
            <input
              type="text"
              placeholder="e.g. 4 weeks cutting results, morning shape chest define"
              value={caption}
              onChange={e => setCaption(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-semibold rounded-lg py-2 px-4 text-xs hover:opacity-95 focus:outline-none disabled:opacity-50 flex items-center justify-center gap-1.5 transition-colors"
          >
            <Camera className="w-4 h-4" /> {loading ? "Uploading snapshot..." : "Record visual progress"}
          </button>
        </form>
      </div>

      {/* GALLERY PHOTOS GRID */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-sans font-medium tracking-tight text-white mb-1 flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-teal-400" />
          Chronological Body Gallery
        </h2>
        <p className="text-xs text-slate-400 mb-6 font-sans">Compare visual changes along the logs</p>

        {photos.length === 0 ? (
          <div className="text-center py-16 bg-slate-950/40 border border-slate-900 rounded-xl">
            <ImageIcon className="w-10 h-10 text-slate-600 mx-auto mb-2" />
            <p className="text-xs text-slate-500">Your visual transformation gallery is empty. Drag or select progress snapshots!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {photos.map(photo => (
              <div key={photo.id || photo._id} className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden group hover:border-slate-700 transition flex flex-col">
                <div className="relative overflow-hidden aspect-square flex items-center justify-center bg-slate-900">
                  <img
                    src={photo.imageUrl}
                    alt={photo.caption || "Progress Photo"}
                    className="object-cover w-full h-full transition duration-500 group-hover:scale-103"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-60"></div>
                  <div className="absolute top-2 right-2 flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition">
                    <button
                      onClick={() => handleStartEdit(photo)}
                      className="text-teal-400 hover:text-teal-300 bg-slate-950/80 p-1.5 rounded-lg border border-slate-900/40 focus:outline-none shadow-lg transition-colors"
                      title="Edit progress photo"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setPhotoToDelete(photo.id || photo._id || "");
                        setIsConfirmOpen(true);
                      }}
                      className="text-red-400 hover:text-red-300 bg-slate-950/80 p-1.5 rounded-lg border border-slate-900/40 focus:outline-none shadow-lg transition-colors"
                      title="Delete Progress photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="p-3 bg-slate-950/80 border-t border-slate-850 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-slate-300 font-medium italic">"{photo.caption || "Logged progress visual"}"</p>
                  <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mt-2">
                    <span className="flex items-center gap-1"><Calendar className="w-3 s-3 text-teal-500" /> {photo.date}</span>
                    <span className="flex items-center gap-1"><Scale className="w-3 s-3 text-teal-400" /> {photo.weight} kg</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={isConfirmOpen}
        title="Delete Progress Photo"
        message="Are you sure you want to delete this progress photo?"
        isLoading={deleting}
        onConfirm={handleConfirmDeletePhoto}
        onCancel={() => {
          setIsConfirmOpen(false);
          setPhotoToDelete(null);
        }}
        confirmColor="red"
      />

      {/* CUSTOM EDIT PROGRESS PHOTO MODAL */}
      {isEditOpen && (
        <div id="edit-progress-photo-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div 
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm transition-opacity duration-350" 
            onClick={updating ? undefined : () => setIsEditOpen(false)}
          />

          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl shadow-xl z-10 overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-800/80 flex items-center justify-between">
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2 select-none">
                <Camera className="w-5 h-5 text-teal-400" />
                Edit Progress Capture
              </h3>
              <button 
                type="button" 
                onClick={() => setIsEditOpen(false)}
                disabled={updating}
                className="text-slate-400 hover:text-white p-1 text-sm focus:outline-none"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdatePhotoSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {editError && (
                <div className="bg-red-950/40 border border-red-900 text-red-200 text-xs p-3 rounded-lg">
                  {editError}
                </div>
              )}

              {/* IMAGE CHANGE DROPZONE */}
              <div
                onDragEnter={handleEditDrag}
                onDragOver={handleEditDrag}
                onDragLeave={handleEditDrag}
                onDrop={handleEditDrop}
                className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center min-h-[140px] relative ${
                  editDragActive ? "border-teal-500 bg-teal-500/5" : "border-slate-800 hover:border-slate-700 bg-slate-950/40"
                }`}
              >
                <input
                  type="file"
                  onChange={handleEditFileChange}
                  accept="image/*"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                {editBase64 ? (
                  <div className="space-y-2">
                    <img src={editBase64} alt="New Preview" className="max-h-24 mx-auto rounded-md object-cover border border-slate-800" referrerPolicy="no-referrer" />
                    <span className="text-[10px] text-teal-400 block font-medium">New Snapshot Loaded - Drag or Click to change</span>
                  </div>
                ) : editingPhoto?.imageUrl ? (
                  <div className="space-y-2">
                    <img src={editingPhoto.imageUrl} alt="Current" className="max-h-24 mx-auto rounded-md object-cover border border-slate-800" referrerPolicy="no-referrer" />
                    <span className="text-[10px] text-slate-400 block font-medium">Current Image - Drag or Click to upload different image</span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <UploadCloud className="w-5 h-5 text-slate-400 mx-auto" />
                    <p className="text-xs font-semibold text-slate-300">Drag or Click to change image</p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Logging Date</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={e => setEditDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={editWeight}
                    onChange={e => setEditWeight(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Caption / Visual Log</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 4 weeks cutting results"
                  value={editCaption}
                  onChange={e => setEditCaption(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-100 focus:outline-none"
                />
              </div>
            </form>

            <div className="bg-slate-950/60 border-t border-slate-800/80 px-6 py-4 flex items-center justify-end gap-3 flex-shrink-0">
              <button
                type="button"
                disabled={updating}
                onClick={() => setIsEditOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors focus:outline-none disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={handleUpdatePhotoSubmit}
                className="px-4 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition duration-200 focus:outline-none disabled:opacity-55"
              >
                {updating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
