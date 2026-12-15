import { useState } from "react";

function FloodAlert({ data }) {
  const [dismissed, setDismissed] = useState(false);

  if (!data || data.prediction !== 1 || dismissed) return null;

  return (
    <section role="status" className="bg-amber-50 border border-amber-300 rounded-xl p-4 sm:p-5 mb-5 flex items-start gap-3">
      <span className="text-xl" aria-hidden="true">⚠️</span>
      <div className="flex-1 min-w-0">
        <h3 className="font-bold text-amber-800">Elevated Flood Risk</h3>
        <p className="text-sm text-amber-800 mt-1">
          Experimental 7-day risk estimate for {data.location}: {data.risk_score.toFixed(2)}/100. Follow official flood updates.
        </p>
        <p className="text-xs text-amber-800 mt-1">Not an official flood warning.</p>
      </div>
      <button onClick={() => setDismissed(true)} aria-label="Dismiss notification" className="text-amber-800 font-bold text-xl leading-none px-2 py-1 hover:opacity-60">×</button>
    </section>
  );
}

export default FloodAlert;
