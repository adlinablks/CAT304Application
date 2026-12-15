import { useState, useRef, useEffect } from "react";

function VoiceRecorder({ onRecordingComplete, onBusyChange }) {
  const [status, setStatus] = useState("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const timeoutRef = useRef(null);
  const mountedRef = useRef(true);

  const MAX_DURATION = 60;

  // Release microphone resources
  function releaseMicrophone() {
    clearInterval(timerRef.current);
    clearTimeout(timeoutRef.current);

    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    streamRef.current = null;
  }

  // Stop recording
  function stopRecording() {
    const recorder = recorderRef.current;

    clearInterval(timerRef.current);
    clearTimeout(timeoutRef.current);

    if (recorder && recorder.state !== "inactive") {
      setStatus("processing");
      recorder.stop();
    }
  }

  // Start recording
  async function startRecording() {
    setError("");

    if (!navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined") {

      setError("Audio recording is not supported by this browser.");
      return;
    }

    setStatus("requesting");
    onBusyChange(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      // Stop microphone if user has left the page
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const supportedTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus"
      ];

      const mimeType = supportedTypes.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      chunksRef.current = [];

      // Collect recorded audio
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      // Convert recording into an audio file
      recorder.onstop = () => {
        const type =
          recorder.mimeType ||
          chunksRef.current[0]?.type ||
          "audio/webm";

        let extension = "webm";

        if (type.includes("mp4")) {
          extension = "m4a";
        } else if (type.includes("ogg")) {
          extension = "ogg";
        } else if (type.includes("wav")) {
          extension = "wav";
        }

        const audioBlob = new Blob(chunksRef.current, {
          type
        });

        const audioFile = new File(
          [audioBlob],
          `voice-recording.${extension}`,
          { type }
        );

        releaseMicrophone();

        if (!mountedRef.current) return;

        setStatus("idle");
        onBusyChange(false);

        if (audioFile.size === 0) {
          setError("Recording is empty. Please try again.");
          return;
        }

        onRecordingComplete(audioFile);
      };

      recorder.onerror = () => {
        recorder.onstop = null;
        releaseMicrophone();

        if (mountedRef.current) {
          setError("Recording failed. Please try again.");
          setStatus("idle");
          onBusyChange(false);
        }
      };

      // Start microphone recording
      recorder.start();

      setSeconds(0);
      setStatus("recording");

      const startTime = Date.now();

      timerRef.current = setInterval(() => {
        setSeconds(
          Math.min(
            MAX_DURATION,
            Math.floor((Date.now() - startTime) / 1000)
          )
        );
      }, 1000);

      // Automatically stop after 60 seconds
      timeoutRef.current = setTimeout(() => {
        stopRecording();
      }, MAX_DURATION * 1000);

    } catch {
      releaseMicrophone();

      if (mountedRef.current) {
        setError(
          "Unable to access microphone. Please check your browser permissions."
        );

        setStatus("idle");
        onBusyChange(false);
      }
    }
  }

  // Clean up when leaving the page
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      const recorder = recorderRef.current;

      if (recorder) {
        recorder.onstop = null;
        recorder.ondataavailable = null;
        recorder.onerror = null;

        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }

      releaseMicrophone();
    };
  }, []);

  // Format recording timer
  function formatTime(time) {
    const minutes = Math.floor(time / 60);
    const remainingSeconds = time % 60;

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remainingSeconds).padStart(2, "0")
    );
  }

  return (
    <div className="border border-kwift-border rounded-lg p-4 mt-3">

      <p className="font-semibold mb-2">
        Voice Recording
      </p>

      {status === "recording" ? (

        <div className="space-y-3">

          <div className="flex justify-between items-center">

            <div className="flex items-center gap-2">

              <span className="w-3 h-3 bg-kwift-red rounded-full animate-pulse" />

              <p className="text-sm font-medium text-kwift-red">
                Recording...
              </p>

            </div>

            <p className="font-semibold">
              {formatTime(seconds)} / 01:00
            </p>

          </div>

          {/* Recording Progress */}
          <div className="w-full bg-gray-200 rounded-full h-2">

            <div
              className="bg-kwift-red h-2 rounded-full transition-all"
              style={{
                width: `${(seconds / MAX_DURATION) * 100}%`
              }}
            />

          </div>

          <button
            type="button"
            onClick={stopRecording}
            className="w-full bg-kwift-red text-white font-semibold rounded-lg p-3 cursor-pointer"
          >
            ■ Stop Recording
          </button>

        </div>

      ) : (

        <div>

          <p className="text-sm text-kwift-grey mb-3">
            Record a description of the infrastructure issue.
            Maximum duration: 60 seconds.
          </p>

          <button
            type="button"
            onClick={startRecording}
            disabled={status !== "idle"}
            className="w-full bg-kwift-yellow text-kwift-black font-semibold rounded-lg p-3 cursor-pointer disabled:opacity-50"
          >
            {status === "requesting"
              ? "Requesting microphone..."
              : status === "processing"
              ? "Processing recording..."
              : "🎙️ Start Recording"}
          </button>

        </div>

      )}

      {error && (
        <p role="alert" className="text-sm text-kwift-red mt-3">
          {error}
        </p>
      )}

    </div>
  );
}

export default VoiceRecorder;