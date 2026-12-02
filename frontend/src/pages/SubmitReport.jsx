import { useState } from "react";

function SubmitReport({ onBack, onLogout, onSubmitReport }) {
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");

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

  // Validate and submit report
  function handleSubmit(event) {
    event.preventDefault();

    if (!category || !description.trim()) {
      setMessage("Please complete all required fields.");
      return;
    }

    onSubmitReport({
      category: category,
      description: description.trim()
    });
  }

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Navigation Bar */}
      <header className="bg-white border-b border-kwift-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">

          <h1 className="text-3xl font-bold text-kwift-black">
            KWIFT<span className="text-kwift-yellow">.</span>
          </h1>

          <button
            onClick={onLogout}
            className="bg-kwift-black text-white px-5 py-2 rounded-lg"
          >
            Logout
          </button>

        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">

        <button
          onClick={onBack}
          className="text-sm text-kwift-grey mb-6"
        >
          ← Infrastructure Report
        </button>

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

          {/* Location Placeholder */}
          <div>
            <label className="block font-medium mb-2">
              Location
            </label>

            <div className="border border-dashed border-kwift-border rounded-lg p-5 text-center bg-kwift-cream">
              <p className="text-2xl">📍</p>
              <p className="text-sm text-kwift-grey mt-2">
                Map integration coming later
              </p>
            </div>
          </div>

          {/* Media Evidence Placeholder */}
          <div>
            <label className="block font-medium mb-2">
              Media Evidence
            </label>

            <div className="grid grid-cols-3 gap-3">

              <div className="border border-kwift-border rounded-lg p-4 text-center">
                <p className="text-2xl">📷</p>
                <p className="text-sm mt-2">Photo</p>
              </div>

              <div className="border border-kwift-border rounded-lg p-4 text-center">
                <p className="text-2xl">🎥</p>
                <p className="text-sm mt-2">Video</p>
              </div>

              <div className="border border-kwift-border rounded-lg p-4 text-center">
                <p className="text-2xl">🎙️</p>
                <p className="text-sm mt-2">Voice</p>
              </div>

            </div>

            <p className="text-xs text-kwift-grey mt-2">
              Media attachments coming later
            </p>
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
            className="w-full bg-kwift-yellow text-kwift-black font-bold rounded-lg p-3"
          >
            Submit Report
          </button>

        </form>

      </main>
    </div>
  );
}

export default SubmitReport;