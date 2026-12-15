
import { useState } from "react";
import { submitFeedback } from "./authoritiesApi";

function AuthoritiesFeedback() {
  const [type, setType] = useState("feedback");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    if (submitting) return;

    setError("");
    setSubmitted(false);

    if (!subject.trim() || !message.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    setSubmitting(true);

    try {
      await submitFeedback({
        type,
        subject: subject.trim(),
        message: message.trim(),
      });

      setSubmitted(true);
      setType("feedback");
      setSubject("");
      setMessage("");

    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mb-10">
      <h3 className="text-xl font-bold mb-5">
        Feedback & Information Request
      </h3>

      <div className="bg-white border border-kwift-border rounded-xl p-6">

        <p className="text-kwift-grey text-sm mb-6">
          Report incorrect location information or request
          assistance regarding water centres and local authorities.
          This form is not intended for emergency assistance.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label
              htmlFor="feedback-type"
              className="block font-semibold text-sm mb-2"
            >
              Request Type
            </label>

            <select
              id="feedback-type"
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setSubmitted(false);
              }}
              disabled={submitting}
              className="w-full border border-kwift-border rounded-lg p-3"
            >
              <option value="feedback">
                General Feedback
              </option>
              <option value="incorrect">
                Incorrect Information
              </option>
              <option value="request">
                Information Request
              </option>
              <option value="water">
                Water Availability
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="feedback-subject"
              className="block font-semibold text-sm mb-2"
            >
              Subject
            </label>

            <input
              id="feedback-subject"
              required
              maxLength={200}
              disabled={submitting}
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setSubmitted(false);
              }}
              placeholder="Enter subject"
              className="w-full border border-kwift-border rounded-lg p-3"
            />
          </div>

          <div>
            <label
              htmlFor="feedback-message"
              className="block font-semibold text-sm mb-2"
            >
              Message
            </label>

            <textarea
              id="feedback-message"
              required
              rows={5}
              maxLength={5000}
              disabled={submitting}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setSubmitted(false);
              }}
              placeholder="Describe your feedback or request..."
              className="w-full border border-kwift-border rounded-lg p-3"
            />

            <p className="text-xs text-kwift-grey mt-2 text-right">
              {message.length}/5000 characters
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="bg-kwift-yellow px-6 py-3 rounded-lg font-semibold cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Request"}
          </button>

          {submitted && (
            <div
              role="status"
              className="bg-green-50 text-green-700 rounded-lg p-4"
            >
              Your request has been submitted successfully.
              Thank you for your feedback.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="bg-red-50 text-red-700 rounded-lg p-4"
            >
              {error}
            </div>
          )}

        </form>
      </div>
    </section>
  );
}

export default AuthoritiesFeedback;
