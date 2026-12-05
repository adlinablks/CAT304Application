import { useState } from "react";

function FloodAlert({ data }) {

  const [dismissed, setDismissed] = useState(false);

  // Only display the notification for elevated risk
  if (!data || data.prediction !== 1 || dismissed) {
    return null;
  }

  return (
    <section
      role="status"
      className="bg-amber-50 border border-amber-300 rounded-xl p-6 mb-6"
    >

      <div className="flex justify-between items-start gap-4">

        <div>

          <h3 className="text-lg font-bold text-amber-800">
            ⚠️ Experimental Flood Risk Notification
          </h3>

          <p className="text-sm text-amber-800 mt-3 leading-6">
            The model indicates elevated rainfall-based risk
            in {data.location} within the upcoming seven days.
          </p>

          <p className="font-semibold text-amber-800 mt-3">
            Model Risk Score: {data.risk_score.toFixed(2)} / 100
          </p>

          <p className="text-sm text-amber-700 mt-3 leading-6">
            Monitor official weather and flood updates.
            This is an experimental estimate, not an
            official flood warning.
          </p>

        </div>

        <button
          onClick={() => setDismissed(true)}
          aria-label="Dismiss notification"
          className="text-amber-800 font-bold text-xl hover:opacity-60"
        >
          ×
        </button>

      </div>

    </section>
  );
}

export default FloodAlert;