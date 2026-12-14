import { useState, useEffect } from "react";

function AudioPreview({ audio, onRemove }) {
  const [preview, setPreview] = useState("");

  useEffect(() => {

  // Recording already stored in Supabase
  if (audio?.url) {
    setPreview(audio.url);
    return;
  }

  // Recording created using the microphone
  if (audio instanceof Blob) {
    const url = URL.createObjectURL(audio);

    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }

  setPreview("");

}, [audio]);

  return (
    <div className="border border-kwift-border rounded-lg p-3">

      <div className="flex justify-between items-center mb-3">

        <p className="text-sm font-medium">
          🎙️ Voice Recording
        </p>

        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove voice recording"
            className="bg-kwift-red text-white w-7 h-7 rounded-full cursor-pointer"
          >
            ×
          </button>
        )}

      </div>

      <audio
        src={preview || undefined}
        controls
        preload="metadata"
        className="w-full"
      />

      <p className="text-xs text-kwift-grey mt-2">
        {audio.name} · {(audio.size / (1024 * 1024)).toFixed(2)} MB
      </p>

    </div>
  );
}

export default AudioPreview;