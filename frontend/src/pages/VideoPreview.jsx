import { useState, useEffect } from "react";

function VideoPreview({ video, onRemove }) {
  const [preview, setPreview] = useState("");

  useEffect(() => {

  // Video already stored in Supabase
  if (video?.url) {
    setPreview(video.url);
    return;
  }

  // Video selected from the user's device
  if (video instanceof Blob) {
    const url = URL.createObjectURL(video);

    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }

  setPreview("");

}, [video]);

  return (
    <div className="relative">

      <video
        src={preview || undefined}
        controls
        playsInline
        preload="metadata"
        className="w-full max-h-64 bg-black rounded-lg"
      />

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove video"
          className="absolute top-2 right-2 bg-kwift-red text-white w-7 h-7 rounded-full cursor-pointer"
        >
          ×
        </button>
      )}

      <p className="text-xs text-kwift-grey mt-2 break-all">
        {video.name} · {(video.size / (1024 * 1024)).toFixed(2)} MB
      </p>

    </div>
  );
}

export default VideoPreview;