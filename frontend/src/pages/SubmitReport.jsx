import { useState, useRef } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import LocationPicker from "./LocationPicker";
import PhotoPreview from "./PhotoPreview";
import VideoPreview from "./VideoPreview";
import AudioPreview from "./AudioPreview";
import VoiceRecorder from "./VoiceRecorder";

function SubmitReport({ onBack, onLogout, onSubmitReport }) {
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [location, setLocation] = useState(null);
  const [locationDetails, setLocationDetails] = useState("");

  const [photos, setPhotos] = useState([]);
  const [photoError, setPhotoError] = useState("");

  const photoInputRef = useRef(null);

  const [video, setVideo] = useState(null);
const [videoError, setVideoError] = useState("");

const videoInputRef = useRef(null);

const [audio, setAudio] = useState(null);
const [showRecorder, setShowRecorder] = useState(false);
const [isRecording, setIsRecording] = useState(false);

const [isSubmitting, setIsSubmitting] = useState(false);

const [captchaToken, setCaptchaToken] = useState(null);
const captchaRef = useRef(null);

  const categories = [
    "Landslide",
    "Burst Pipe",
    "Drainage Issues",
    "Illegal Logging",
    "Broken Culvert",
    "Damaged River Bank",
    "Silt Accumulation",
    "Poor Water Quality",
    "Other"
  ];

  function handlePhotoSelection(event) {
  const selectedFiles = Array.from(event.target.files);

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  const maxFileSize = 5 * 1024 * 1024;

  const validPhotos = [];
  const errors = [];

  selectedFiles.forEach((file) => {

    // Check file format
    if (!allowedTypes.includes(file.type)) {
      errors.push(`${file.name}: Unsupported photo format.`);
      return;
    }

    // Check file size
    if (file.size > maxFileSize) {
      errors.push(`${file.name}: Exceeds the 5 MB limit.`);
      return;
    }

    // Check maximum number of photos
    if (photos.length + validPhotos.length >= 5) {
      errors.push("Maximum 5 photos allowed.");
      return;
    }

    // Prevent duplicate attachments
    const isDuplicate = [...photos, ...validPhotos].some(
      (photo) =>
        photo.name === file.name &&
        photo.size === file.size &&
        photo.lastModified === file.lastModified
    );

    if (isDuplicate) {
      errors.push(`${file.name}: Already attached.`);
      return;
    }

    validPhotos.push(file);
  });

  setPhotos((previousPhotos) => [
    ...previousPhotos,
    ...validPhotos
  ]);

  setPhotoError([...new Set(errors)].join(" "));

  event.target.value = "";
}

function removePhoto(index) {
  setPhotos((previousPhotos) =>
    previousPhotos.filter((_, i) => i !== index)
  );

  setPhotoError("");
}

function handleVideoSelection(event) {
  const selectedVideo = event.target.files[0];

  event.target.value = "";

  if (!selectedVideo) return;

  const allowedTypes = [
    "video/mp4",
    "video/webm"
  ];

  const maxFileSize = 20 * 1024 * 1024;

  if (!allowedTypes.includes(selectedVideo.type)) {
    setVideoError("Only MP4 and WEBM videos are allowed.");
    return;
  }

  if (selectedVideo.size > maxFileSize) {
    setVideoError("Video exceeds the 20 MB limit.");
    return;
  }

  setVideo(selectedVideo);
  setVideoError("");
}

function removeVideo() {
  setVideo(null);
  setVideoError("");
}

function handleRecordingComplete(audioFile) {
  setAudio(audioFile);
  setShowRecorder(false);
  setIsRecording(false);
}

function removeAudio() {
  setAudio(null);
  setShowRecorder(false);
}

  // Validate and submit report
async function handleSubmit(event) {
  event.preventDefault();

  if (isSubmitting) return;

  if (isRecording) {
    setMessage("Please finish your voice recording first.");
    return;
  }

  if (!category || !description.trim()) {
    setMessage("Please complete all required fields.");
    return;
  }

  if (!location) {
  setMessage("Please select the incident location.");
  return;
}

if (!captchaToken) {
  setMessage("Please complete the reCAPTCHA verification.");
  return;
}

setMessage("");
setIsSubmitting(true);

  try {

    await onSubmitReport({
      category: category,
      description: description.trim(),

      latitude: location.latitude,
      longitude: location.longitude,

      locationName: location.name || "Selected Location",
      locationAddress: location.address || "",
      locationDetails: locationDetails.trim(),

      photos: photos,
      video: video,
      audio: audio,
      captchaToken: captchaToken
    });

  } catch (error) {

    setMessage(
      error.message || "Report submission failed. Please try again."
    );

} finally {

  setIsSubmitting(false);
  setCaptchaToken(null);
  captchaRef.current?.reset();

}
}

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Navigation Bar */}
<header className="bg-kwift-black text-white">
  <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">

    <div>
      <h1 className="text-2xl font-bold">
        KWIFT
      </h1>

      <p className="text-sm text-gray-300 mt-1">
        Infrastructure Report
      </p>
    </div>

    <button
  type="button"
  onClick={onBack}
  disabled={isSubmitting}
  className="bg-kwift-yellow text-kwift-black font-semibold px-5 py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
>
  Back to Infrastructure Report
</button>

  </div>
</header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">


        <h2 className="text-3xl font-bold mb-6">
          Submit New Report
        </h2>

        {/* Report Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-kwift-border rounded-xl p-6 space-y-6"
        >

          {/* Issue Category */}
          <div>
            <label
              htmlFor="category"
              className="block font-medium mb-2"
            >
              Issue Category *
            </label>

            <select
              id="category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setMessage("");
              }}
              className="w-full border border-kwift-border rounded-lg p-3 bg-white"
            >
              <option value="">Select issue category</option>

              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}

            </select>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block font-medium mb-2"
            >
              Description *
            </label>

            <textarea
              id="description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setMessage("");
              }}
              placeholder="Describe the issue..."
              rows={4}
              className="w-full border border-kwift-border rounded-lg p-3"
            />
          </div>
         
{/* Incident Location */}
<div>
  <label className="block font-medium mb-2">
    Location *
  </label>

  <LocationPicker
    location={location}
    onLocationChange={(selectedLocation) => {
      setLocation(selectedLocation);
      setMessage("");
    }}
  />

  <div className="mt-4">
    <label
      htmlFor="locationDetails"
      className="block font-medium mb-2"
    >
      Additional Location Details (Optional)
    </label>

    <input
      id="locationDetails"
      type="text"
      value={locationDetails}
      onChange={(event) =>
        setLocationDetails(event.target.value)
      }
      placeholder="e.g. Near the bus stop, beside the main road"
      className="w-full border border-kwift-border rounded-lg p-3"
    />
  </div>
</div>

{/* Media Evidence */}
<div>

  <label className="block font-medium mb-2">
    Media Evidence (Optional)
  </label>

  <p className="text-sm text-kwift-grey mb-3">
    Attach evidence of the infrastructure issue.
  </p>

  {/* Hidden Photo Input */}
  <input
    type="file"
    ref={photoInputRef}
    accept="image/jpeg,image/png,image/webp"
    multiple
    onChange={handlePhotoSelection}
    className="hidden"
  />

  {/* Hidden Video Input */}
<input
  type="file"
  ref={videoInputRef}
  accept="video/mp4,video/webm"
  onChange={handleVideoSelection}
  className="hidden"
/>

  {/* Media Buttons */}
  <div className="grid grid-cols-3 gap-3">

    {/* Photo */}
    <button
      type="button"
      onClick={() => photoInputRef.current.click()}
      disabled={photos.length >= 5}
      className="border border-kwift-border rounded-lg p-4 text-center cursor-pointer hover:bg-kwift-cream disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <p className="text-2xl">📷</p>

      <p className="text-sm font-medium mt-2">
        Photo
      </p>

      <p className="text-xs text-kwift-grey mt-1">
        Add Photo
      </p>
    </button>

    {/* Video */}
<button
  type="button"
  onClick={() => videoInputRef.current.click()}
  disabled={video !== null}
  className="border border-kwift-border rounded-lg p-4 text-center cursor-pointer hover:bg-kwift-cream disabled:opacity-50 disabled:cursor-not-allowed"
>
  <p className="text-2xl">🎥</p>

  <p className="text-sm font-medium mt-2">
    Video
  </p>

  <p className="text-xs text-kwift-grey mt-1">
    Add Video
  </p>
</button>

    {/* Voice */}
<button
  type="button"
  onClick={() => setShowRecorder(true)}
  disabled={audio !== null || showRecorder}
  className="border border-kwift-border rounded-lg p-4 text-center cursor-pointer hover:bg-kwift-cream disabled:opacity-50 disabled:cursor-not-allowed"
>
  <p className="text-2xl">🎙️</p>

  <p className="text-sm font-medium mt-2">
    Voice
  </p>

  <p className="text-xs text-kwift-grey mt-1">
    Record Audio
  </p>
</button>

  </div>

  {/* Upload Requirements */}
  <div className="text-xs text-kwift-grey mt-2 space-y-1">
  <p>Photos: Maximum 5 photos, 5 MB each. JPG, PNG or WEBP.</p>

  <p>Video: Maximum 1 video, 20 MB. MP4 or WEBM.</p>

  <p>Voice: Maximum 1 recording, 60 seconds.</p>
</div>

  {/* Attachment Error */}
  {photoError && (
    <p
      role="alert"
      className="text-sm text-kwift-red mt-2"
    >
      {photoError}
    </p>
  )}

  {/* Photo Preview */}
  {photos.length > 0 && (
    <div className="mt-4">

      <p className="text-sm font-semibold mb-3">
        Attached Photos ({photos.length}/5)
      </p>

      <div className="grid grid-cols-3 gap-3">

        {photos.map((photo, index) => (
          <PhotoPreview
            key={`${photo.name}-${photo.lastModified}-${photo.size}`}
            photo={photo}
            onRemove={() => removePhoto(index)}
          />
        ))}

      </div>

    </div>
  )}

  {/* Video Error */}
{videoError && (
  <p role="alert" className="text-sm text-kwift-red mt-2">
    {videoError}
  </p>
)}

{/* Video Preview */}
{video && (
  <div className="mt-4">

    <p className="text-sm font-semibold mb-3">
      Attached Video (1/1)
    </p>

    <VideoPreview
      video={video}
      onRemove={removeVideo}
    />

  </div>
)}

{/* Voice Recorder */}
{showRecorder && (
  <div className="mt-4">

    <VoiceRecorder
      onRecordingComplete={handleRecordingComplete}
      onBusyChange={setIsRecording}
    />

    {!isRecording && (
      <button
        type="button"
        onClick={() => setShowRecorder(false)}
        className="text-sm text-kwift-grey mt-2 cursor-pointer"
      >
        Cancel
      </button>
    )}

  </div>
)}

{/* Audio Preview */}
{audio && (
  <div className="mt-4">

    <p className="text-sm font-semibold mb-3">
      Attached Voice Recording (1/1)
    </p>

    <AudioPreview
      audio={audio}
      onRemove={removeAudio}
    />

  </div>
)}

</div>

{/* reCAPTCHA Verification */}
<div className="border-t border-kwift-border pt-5">

  <label className="block font-medium mb-2">
    Security Verification *
  </label>

  <p className="text-sm text-kwift-grey mb-4">
    Please verify that you are not a robot before submitting
    your report.
  </p>

  <ReCAPTCHA
    ref={captchaRef}
    sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
    onChange={(token) => {
      setCaptchaToken(token);
      setMessage("");
    }}
    onExpired={() => {
      setCaptchaToken(null);
      setMessage("Verification expired. Please verify again.");
    }}
    onErrored={() => {
      setCaptchaToken(null);
      setMessage("Unable to load reCAPTCHA. Please try again.");
    }}
  />

</div>

          {/* Error Message */}
          {message && (
            <p role="alert" className="text-kwift-red text-sm">
              {message}
            </p>
          )}

          {/* Submit Button */}
          <button
  type="submit"
  disabled={isRecording || isSubmitting || !captchaToken}
  className="w-full bg-kwift-yellow text-kwift-black font-semibold rounded-lg p-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
>
  {isSubmitting
    ? "Submitting Report..."
    : isRecording
      ? "Finish Recording First"
      : "Submit Report"}
</button>

        </form>

      </main>
    </div>
  );
}

export default SubmitReport;