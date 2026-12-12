"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";

type CameraState = "idle" | "starting" | "live" | "error";

type Shot = {
  file: File;
  preview: string;
  capturedAt: string;
};

const MAX_EDGE = 1600;
const JPEG_QUALITY = 0.82;

/** Older phone browsers lack crypto.randomUUID, which would break the
 *  capture-session check on the server. Fall back to a random hex string. */
function newCaptureSession() {
  const webCrypto = globalThis.crypto;
  if (webCrypto && typeof webCrypto.randomUUID === "function") {
    return webCrypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (webCrypto && typeof webCrypto.getRandomValues === "function") {
    webCrypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/**
 * Live-only shelf photo capture.
 *
 * There is deliberately no gallery picker, drag-and-drop or paste path: staff
 * must point the rear camera at the shelf. The snapshot is compressed in the
 * browser and submitted with provenance fields that the server re-checks.
 */
export function LiveShelfPhoto() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [captureSession, setCaptureSession] = useState("");
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    setCaptureSession(newCaptureSession());
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startCamera = useCallback(async () => {
    if (cameraState === "starting" || cameraState === "live") return;

    if (!navigator.mediaDevices?.getUserMedia || !videoRef.current) {
      setCameraState("error");
      setError(
        "This browser cannot open the camera. Use a phone with a rear camera and HTTPS.",
      );
      return;
    }

    setCameraState("starting");
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1600 },
          height: { ideal: 1200 },
        },
        audio: false,
      });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraState("live");
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      setCameraState("error");
      setError(
        name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access in your browser settings, then try again."
          : name === "NotFoundError"
            ? "No camera was found. Live shelf photos need a working rear camera."
            : name === "NotReadableError"
              ? "The camera is busy in another app. Close it and try again."
              : "The camera could not start. Check HTTPS access and camera permission.",
      );
    }
  }, [cameraState]);

  const clearShot = useCallback(() => {
    setShot((previous) => {
      if (previous) URL.revokeObjectURL(previous.preview);
      return null;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const capture = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth) {
      setError("The camera is not ready yet. Hold steady for a second.");
      return;
    }

    const scale = Math.min(
      1,
      MAX_EDGE / Math.max(video.videoWidth, video.videoHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Could not capture the frame. Try again.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setFlash(true);
    window.setTimeout(() => setFlash(false), 220);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), "image/jpeg", JPEG_QUALITY);
    });

    if (!blob) {
      setError("Could not capture the frame. Try again.");
      return;
    }

    const file = new File(
      [blob],
      `shelf-${Date.now()}.jpg`,
      { type: "image/jpeg" },
    );
    const preview = URL.createObjectURL(blob);

    // Clear the previous shot BEFORE attaching. Setting input.value = ""
    // empties the file input, so attaching first would drop the new photo
    // and the walk would be saved without evidence.
    clearShot();

    try {
      if (typeof DataTransfer === "undefined") throw new Error("no file API");
      const input = fileInputRef.current;
      if (!input) throw new Error("no file input");
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.files = transfer.files;
      if (!input.files || input.files.length === 0) {
        throw new Error("attach failed");
      }
    } catch {
      setError(
        "This browser cannot attach the capture. Use an updated browser on your phone.",
      );
      URL.revokeObjectURL(preview);
      return;
    }

    setShot({ file, preview, capturedAt: new Date().toISOString() });
    setError(null);
    stopStream();
    setCameraState("idle");
  }, [clearShot, stopStream]);

  function blockTransfer(event: React.ClipboardEvent | React.DragEvent) {
    event.preventDefault();
    if (
      ("clipboardData" in event &&
        event.clipboardData?.files?.length) ||
      ("dataTransfer" in event && event.dataTransfer?.files?.length)
    ) {
      setError(
        "Pasted or dropped images are blocked. Shelf photos must come from the live camera.",
      );
    }
  }

  return (
    <div
      onPaste={blockTransfer}
      onDrop={blockTransfer}
      onDragOver={(event) => event.preventDefault()}
    >
      <input
        ref={fileInputRef}
        type="file"
        name="photo"
        accept="image/jpeg"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
      <input
        type="hidden"
        name="photoCaptureSession"
        value={captureSession}
      />
      <input
        type="hidden"
        name="photoCaptureMethod"
        value="live_camera"
      />
      <input type="hidden" name="photoCapturedInSession" value="true" />
      {shot ? (
        <input
          type="hidden"
          name="photoCapturedAt"
          value={shot.capturedAt}
        />
      ) : null}

      <div className="relative overflow-hidden rounded-2xl border border-line bg-ink">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`aspect-[4/3] w-full object-cover ${
            cameraState === "live" ? "opacity-100" : "opacity-0"
          }`}
        />

        {cameraState !== "live" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center text-cream">
            {shot ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={shot.preview}
                  alt="Live shelf photo preview"
                  loading="eager"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-forest/90 px-2.5 py-1 text-[10px] font-semibold text-cream">
                  <CheckCircle2 className="h-3 w-3 text-lime" /> Captured live
                </span>
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="absolute bottom-2 right-2 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-cream px-3.5 py-2 text-[11px] font-bold text-forest shadow-soft"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Retake
                </button>
              </>
            ) : (
              <>
                <span className="grid h-14 w-14 place-items-center rounded-full bg-cream/10 text-lime">
                  {cameraState === "error" ? (
                    <CameraOff className="h-6 w-6" />
                  ) : cameraState === "starting" ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <Camera className="h-6 w-6" />
                  )}
                </span>
                <p className="mt-3 text-sm font-semibold">
                  {cameraState === "starting"
                    ? "Opening the rear camera…"
                    : cameraState === "error"
                      ? "Camera unavailable"
                      : "Live shelf photo"}
                </p>
                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-cream/55">
                  {error ??
                    "The camera opens here. Gallery uploads, file picks, paste and drag-and-drop are blocked."}
                </p>
                {cameraState !== "starting" ? (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-lime px-5 py-3 text-xs font-bold text-forest transition-transform active:scale-[0.98]"
                  >
                    <Camera className="h-4 w-4" /> Open camera
                  </button>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {flash ? (
          <span className="pointer-events-none absolute inset-0 bg-cream/70" />
        ) : null}

        {cameraState === "live" ? (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-ink/80 to-transparent px-3 pb-3 pt-8">
            <button
              type="button"
              onClick={() => {
                stopStream();
                setCameraState("idle");
              }}
              className="grid h-12 w-12 place-items-center rounded-full bg-cream/15 text-cream"
              aria-label="Close camera"
            >
              <X className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => void capture()}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-lime px-5 py-3 text-sm font-bold text-forest transition-transform active:scale-[0.98]"
            >
              <Camera className="h-4 w-4" /> Take photo
            </button>
          </div>
        ) : null}
      </div>

      {shot && cameraState !== "live" ? (
        <button
          type="button"
          onClick={clearShot}
          className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full border border-line px-3 py-2 text-[11px] font-semibold text-muted hover:text-forest"
        >
          <X className="h-3.5 w-3.5" /> Remove this photo
        </button>
      ) : null}

      <p className="mt-1.5 flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-leaf" />
        Live camera only. The photo is timestamped and reviewed before shoppers
        see it.
      </p>
    </div>
  );
}
