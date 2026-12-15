import { useState, useEffect } from "react";

function PhotoPreview({ photo, onRemove }) {
  const [preview, setPreview] = useState("");

  useEffect(() => {

  // Photo already stored in Supabase
  if (photo?.url) {
    setPreview(photo.url);
    return;
  }

  // Photo selected from the user's device
  if (photo instanceof Blob) {
    const url = URL.createObjectURL(photo);

    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }

  setPreview("");

}, [photo]);

  return (
    <div className="relative">

      <img
        src={preview || undefined}
        alt={photo.name}
        className="w-full h-28 object-cover rounded-lg border border-kwift-border"
      />

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${photo.name}`}
          className="absolute top-1 right-1 bg-kwift-red text-white w-7 h-7 rounded-full cursor-pointer"
        >
          ×
        </button>
      )}

      <p className="text-xs text-kwift-grey truncate mt-1">
        {photo.name}
      </p>

    </div>
  );
}

export default PhotoPreview;