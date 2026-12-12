"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  CreditCard,
  Keyboard,
  Loader2,
  MapPin,
  Package,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  ShoppingBasket,
  XCircle,
} from "lucide-react";
import {
  confirmPaymentAction,
  confirmPickupAction,
  lookupScanAction,
  type ScanActionState,
  type ScanOrder,
  type ScanResult,
} from "@/app/(staff)/staff/scan/actions";
import { formatINR, timeAgo } from "@/lib/utils";

const initialActionState: ScanActionState = {
  error: null,
  success: null,
  order: null,
};

type CameraState = "idle" | "starting" | "scanning" | "paused" | "error";

type DetectedCode = { rawValue?: string };
type DetectorLike = {
  detect: (source: CanvasImageSource) => Promise<DetectedCode[]>;
};

export function ScanConsole({
  sampleBarcode,
  samplePickup,
  sampleAisle,
  canOperateOrders,
}: {
  sampleBarcode: string | null;
  samplePickup: string;
  sampleAisle: string;
  canOperateOrders: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<{
    stop: () => void;
    pause: () => void;
    resume: () => void;
  } | null>(null);
  const busyRef = useRef(false);
  const lastScanRef = useRef<{ text: string; at: number } | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [looking, setLooking] = useState(false);

  useEffect(() => {
    // Warm the decoder in the background so "Start camera" feels instant.
    const warm = window.setTimeout(() => {
      void import("@zxing/browser").catch(() => undefined);
    }, 800);
    return () => {
      window.clearTimeout(warm);
      controlsRef.current?.stop();
    };
  }, []);

  async function processCode(raw: string) {
    const text = raw.trim();
    if (!text || busyRef.current) return;

    const last = lastScanRef.current;
    if (last && last.text === text && Date.now() - last.at < 3000) return;

    busyRef.current = true;
    lastScanRef.current = { text, at: Date.now() };
    setLooking(true);
    setResult(null);
    // Keep the stream open and only pause decoding, so the next scan is quick.
    controlsRef.current?.pause();
    setCameraState("paused");
    if (typeof navigator.vibrate === "function") navigator.vibrate(60);

    try {
      const response = await lookupScanAction(text);
      setResult(response);
    } catch {
      setResult({
        ok: false,
        error: "The lookup failed. Check your connection and try again.",
      });
    } finally {
      setLooking(false);
      busyRef.current = false;
    }
  }

  async function startCamera() {
    if (cameraState === "starting" || cameraState === "scanning") return;
    if (controlsRef.current) {
      controlsRef.current.resume();
      setCameraError(null);
      setCameraState("scanning");
      return;
    }
    const video = videoRef.current;
    if (!navigator.mediaDevices?.getUserMedia || !video) {
      setCameraState("error");
      setCameraError(
        "This browser can't access a camera. Use the manual code field below.",
      );
      return;
    }

    setCameraState("starting");
    setCameraError(null);
    setResult(null);

    let stream: MediaStream | null = null;

    try {
      const [{ BrowserMultiFormatReader }, zxing] = await Promise.all([
        import("@zxing/browser"),
        import("@zxing/library"),
      ]);

      // Restricting the formats is the biggest speed win: the reader stops
      // probing every barcode type on every frame.
      const hints = new Map();
      hints.set(zxing.DecodeHintType.POSSIBLE_FORMATS, [
        zxing.BarcodeFormat.QR_CODE,
        zxing.BarcodeFormat.CODE_128,
        zxing.BarcodeFormat.EAN_13,
        zxing.BarcodeFormat.EAN_8,
        zxing.BarcodeFormat.UPC_A,
        zxing.BarcodeFormat.CODE_39,
      ]);
      const reader = new BrowserMultiFormatReader(hints, {
        delayBetweenScanAttempts: 80,
      });

      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();

      // Best effort: keep the lens hunting for focus while the phone moves.
      const track = stream.getVideoTracks()[0];
      if (track?.applyConstraints) {
        void track
          .applyConstraints({
            advanced: [
              { focusMode: "continuous" } as unknown as MediaTrackConstraintSet,
            ],
          })
          .catch(() => undefined);
      }

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });

      // Most Android browsers have the native BarcodeDetector, which decodes
      // much faster than ZXing. Use it first and keep ZXing as the fallback.
      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (options?: {
            formats?: string[];
          }) => DetectorLike;
        }
      ).BarcodeDetector;
      let nativeDetector: DetectorLike | null = null;
      if (DetectorCtor) {
        try {
          nativeDetector = new DetectorCtor({
            formats: [
              "qr_code",
              "code_128",
              "ean_13",
              "ean_8",
              "upc_a",
              "code_39",
            ],
          });
        } catch {
          nativeDetector = null;
        }
      }

      let stopped = false;
      let paused = false;
      let decoding = false;
      let attempt = 0;
      let interval: ReturnType<typeof setInterval> | undefined;

      const stop = () => {
        if (stopped) return;
        stopped = true;
        if (interval) clearInterval(interval);
        stream?.getTracks().forEach((track) => track.stop());
        if (videoRef.current) videoRef.current.srcObject = null;
      };

      const pause = () => {
        paused = true;
      };

      const resume = () => {
        paused = false;
        lastScanRef.current = null;
      };

      const readFrame = async (): Promise<string | null> => {
        if (!context) return null;
        const width = video.videoWidth;
        const height = video.videoHeight;
        if (!width || !height) return null;

        // A 720px-wide frame is sharp enough for CODE128 and fast on a phone.
        const scale = Math.min(1, 720 / width);
        const frameWidth = Math.round(width * scale);
        const frameHeight = Math.round(height * scale);
        if (canvas.width !== frameWidth || canvas.height !== frameHeight) {
          canvas.width = frameWidth;
          canvas.height = frameHeight;
        }
        context.drawImage(video, 0, 0, frameWidth, frameHeight);

        if (nativeDetector) {
          try {
            const found = await nativeDetector.detect(canvas);
            const value = found[0]?.rawValue?.trim();
            if (value) return value;
          } catch {
            // Fall through to ZXing.
          }
        }

        try {
          return reader.decodeFromCanvas(canvas).getText().trim() || null;
        } catch {
          return null;
        }
      };

      const tick = async () => {
        if (stopped || paused || decoding || video.readyState < 2) return;

        decoding = true;
        attempt += 1;
        try {
          let text = await readFrame();

          // Light-on-dark shelf barcodes need an inverted frame. That costs an
          // extra decode, so only every fourth attempt tries it.
          if (!text && context && attempt % 4 === 0) {
            const frame = context.getImageData(
              0,
              0,
              canvas.width,
              canvas.height,
            );
            for (let index = 0; index < frame.data.length; index += 4) {
              frame.data[index] = 255 - frame.data[index];
              frame.data[index + 1] = 255 - frame.data[index + 1];
              frame.data[index + 2] = 255 - frame.data[index + 2];
            }
            context.putImageData(frame, 0, 0);
            try {
              text = reader.decodeFromCanvas(canvas).getText().trim() || null;
            } catch {
              text = null;
            }
          }

          if (text) {
            pause();
            void processCode(text);
          }
        } finally {
          decoding = false;
        }
      };

      interval = setInterval(() => {
        void tick().catch(() => undefined);
      }, 120);
      controlsRef.current = { stop, pause, resume };
      setCameraState("scanning");
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
      const name =
        error instanceof DOMException || error instanceof Error
          ? error.name
          : "";
      const message =
        name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access in your browser, then try again."
          : name === "NotFoundError"
            ? "No camera was found on this device. Use manual entry."
            : name === "NotReadableError"
              ? "The camera is already in use by another app. Close it and retry."
              : "The camera couldn't start. Use manual entry or check HTTPS access.";
      setCameraState("error");
      setCameraError(message);
    }
  }

  async function resetScanner() {
    setResult(null);
    setManual("");
    lastScanRef.current = null;
    if (controlsRef.current) {
      controlsRef.current.resume();
      setCameraError(null);
      setCameraState("scanning");
      return;
    }
    setCameraState("idle");
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr] lg:items-start">
      <div className="space-y-4">
        <div className="overflow-hidden rounded-3xl border border-line bg-ink text-cream shadow-soft">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime">
                Universal scanner
              </p>
              <h2 className="mt-0.5 font-display text-xl font-semibold">
                Point at any store code
              </h2>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide ${
                cameraState === "scanning"
                  ? "bg-emerald-400/15 text-emerald-300"
                  : "bg-cream/10 text-cream/50"
              }`}
            >
              {cameraState === "scanning"
                ? "Live"
                : cameraState === "starting"
                  ? "Starting"
                  : "Camera off"}
            </span>
          </div>

          <div className="relative mx-4 aspect-[4/3] overflow-hidden rounded-2xl bg-black/50">
            <video
              ref={videoRef}
              className="h-full w-full object-cover"
              muted
              playsInline
            />
            {cameraState !== "scanning" ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-cream/10 text-lime">
                  {cameraState === "error" ? (
                    <CameraOff className="h-6 w-6" />
                  ) : (
                    <Camera className="h-6 w-6" />
                  )}
                </span>
                <p className="mt-3 text-sm font-semibold">
                  {cameraState === "starting"
                    ? "Requesting camera…"
                    : cameraState === "error"
                      ? "Camera unavailable"
                      : cameraState === "paused"
                        ? "Scan paused"
                        : "Camera is off"}
                </p>
                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-cream/50">
                  {cameraError ??
                    "Scan pickup barcodes, aisle labels, or product barcodes. Nothing leaves this device until a code is found."}
                </p>
                {cameraState !== "starting" ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-lime px-4 py-2.5 text-xs font-bold text-forest transition-transform hover:-translate-y-0.5"
                  >
                    <ScanLine className="h-4 w-4" />{" "}
                    {cameraState === "paused" && controlsRef.current
                      ? "Resume camera"
                      : "Start camera"}
                  </button>
                ) : (
                  <Loader2 className="mt-4 h-5 w-5 animate-spin text-lime" />
                )}
              </div>
            ) : (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <div className="h-40 w-40 rounded-2xl border-2 border-lime/80 shadow-[0_0_0_999px_rgba(0,0,0,0.28)]" />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3 text-[10px] text-cream/45">
            <span className="inline-flex items-center gap-1.5">
              <ScanLine className="h-3 w-3 text-lime" /> QR
            </span>
            <span>CODE128</span>
            <span>EAN-13</span>
            <span>EAN-8</span>
            <span>UPC-A</span>
            <span className="ml-auto">Multi-format via ZXing</span>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void processCode(manual);
          }}
          className="rounded-3xl border border-line bg-cream p-4"
        >
          <label
            htmlFor="manual-code"
            className="flex items-center gap-2 text-xs font-semibold"
          >
            <Keyboard className="h-4 w-4 text-leaf" /> Manual code entry
          </label>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Always available if the camera is blocked. Pickup codes also work
            without the prefix.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              id="manual-code"
              value={manual}
              onChange={(event) => setManual(event.target.value)}
              placeholder="KB-PICKUP:… / KB-AISLE:produce / 890…"
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 rounded-xl border border-line bg-paper/70 px-3 py-2.5 font-mono text-xs outline-none transition-colors focus:border-forest/40"
            />
            <button
              type="submit"
              disabled={looking || !manual.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold text-cream transition-colors hover:bg-leaf disabled:opacity-50"
            >
              {looking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" />
              )}
              Look up
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => void processCode(`KB-PICKUP:${samplePickup}`)}
              className="rounded-full border border-line bg-paper/60 px-2.5 py-1.5 text-[10px] font-medium text-muted hover:border-forest/30 hover:text-forest"
            >
              Demo pickup
            </button>
            <button
              type="button"
              onClick={() => void processCode(`KB-AISLE:${sampleAisle}`)}
              className="rounded-full border border-line bg-paper/60 px-2.5 py-1.5 text-[10px] font-medium text-muted hover:border-forest/30 hover:text-forest"
            >
              Demo aisle
            </button>
            {sampleBarcode ? (
              <button
                type="button"
                onClick={() => void processCode(sampleBarcode)}
                className="rounded-full border border-line bg-paper/60 px-2.5 py-1.5 text-[10px] font-medium text-muted hover:border-forest/30 hover:text-forest"
              >
                Demo barcode
              </button>
            ) : null}
          </div>
        </form>
      </div>

      <div className="space-y-4">
        {!result && !looking ? (
          <div className="rounded-3xl border border-dashed border-line bg-cream/60 px-6 py-14 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lime/50 text-forest">
              <ScanLine className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-2xl font-semibold">
              The scan result lands here.
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Pickup barcodes open the order with separate payment and handover
              confirmation. Aisle labels jump to the shelf walk. Product
              barcodes open stock controls.
            </p>
            <div className="mx-auto mt-5 grid max-w-sm gap-1.5 text-left text-[11px] text-muted">
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-leaf" /> Store-scoped
                server lookup — no cross-store access.
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-leaf" /> Duplicate
                collection blocked at the database layer.
              </p>
              <p className="flex items-center gap-2">
                <CreditCard className="h-3.5 w-3.5 text-leaf" /> Payment and
                pickup stay separate actions.
              </p>
            </div>
          </div>
        ) : null}

        {looking ? (
          <div className="rounded-3xl border border-line bg-cream px-6 py-20 text-center">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-leaf" />
            <p className="mt-3 text-sm font-semibold">Checking the store…</p>
          </div>
        ) : null}

        {result && !looking ? (
          result.ok ? (
            result.kind === "pickup" ? (
              <PickupResult
                key={`${result.order.id}-${result.order.paymentStatus}-${result.order.pickedUpAt ?? "open"}`}
                order={result.order}
                onReset={resetScanner}
                canOperateOrders={canOperateOrders}
              />
            ) : result.kind === "aisle" ? (
              <AisleResult result={result} onReset={resetScanner} />
            ) : (
              <ProductResult result={result} onReset={resetScanner} />
            )
          ) : (
            <div className="rounded-3xl border border-rose-200 bg-rose-50/70 p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-600">
                  <XCircle className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-rose-900">
                    Code not recognised
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-rose-800/80">
                    {result.error}
                  </p>
                  <button
                    type="button"
                    onClick={resetScanner}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-rose-900 px-3.5 py-2 text-[11px] font-semibold text-rose-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Try another code
                  </button>
                </div>
              </div>
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}

function PickupResult({
  order: initialOrder,
  onReset,
  canOperateOrders,
}: {
  order: ScanOrder;
  onReset: () => void;
  canOperateOrders: boolean;
}) {
  const [paymentState, paymentAction, paymentPending] = useActionState(
    confirmPaymentAction,
    initialActionState,
  );
  const [pickupState, pickupAction, pickupPending] = useActionState(
    confirmPickupAction,
    initialActionState,
  );
  const order = pickupState.order ?? paymentState.order ?? initialOrder;
  const error = pickupState.error ?? paymentState.error;
  const success = pickupState.success ?? paymentState.success;
  const completed = order.status === "completed" || Boolean(order.pickedUpAt);
  const paid = order.paymentStatus === "paid";

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-cream shadow-soft">
      <div
        className={`px-5 py-4 ${
          completed
            ? "bg-stone-100"
            : paid
              ? "bg-emerald-50"
              : "bg-amber-50"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
              Pickup order · {order.publicId}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold">
              {order.customerName}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {order.customerPhone} · {order.pickupSlot ?? "Pickup today"}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide ${
              completed
                ? "bg-stone-200 text-stone-600"
                : paid
                  ? "bg-emerald-600 text-cream"
                  : "bg-amber-500 text-amber-950"
            }`}
          >
            {completed ? "Collected" : paid ? "Paid" : "Payment due"}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-3">
          <span className="text-xs text-muted">
            {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
          </span>
          <span className="font-display text-xl font-semibold">
            {formatINR(order.totalPaise)}
          </span>
        </div>
      </div>

      <div className="px-5 py-4">
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-2 text-[11px]">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-paper text-xs">
                {item.emoji}
              </span>
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <span className="font-semibold">×{item.quantity}</span>
            </li>
          ))}
        </ul>

        {error ? (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] leading-relaxed text-rose-700"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </p>
        ) : null}
        {success ? (
          <p
            role="status"
            className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] leading-relaxed text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {success}
          </p>
        ) : null}

        {completed ? (
          <div className="mt-4 rounded-2xl bg-stone-50 px-4 py-3 text-[11px] leading-relaxed text-stone-600">
            <span className="font-semibold text-ink">Pickup closed.</span>{" "}
            Collected {order.pickedUpAt ? timeAgo(new Date(order.pickedUpAt)) : ""}{" "}
            by {order.pickedUpBy ?? "store staff"}. Duplicate collection is
            blocked.
          </div>
        ) : order.status !== "ready" ? (
          <div className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-[11px] leading-relaxed text-amber-900">
            <span className="font-semibold">Not ready yet.</span> This order is
            still <span className="font-semibold">{order.status}</span>. Finish
            picking first in the order queue. Payment and handover unlock only
            when the order is ready.
          </div>
        ) : !canOperateOrders ? (
          <div className="mt-4 rounded-2xl bg-paper px-4 py-3 text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">Read-only access.</span>{" "}
            Payment and handover require an owner, manager or picker account.
            This order is safe to identify here.
          </div>
        ) : !paid ? (
          <form action={paymentAction} className="mt-4">
            <input type="hidden" name="orderId" value={order.id} />
            <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
              Payment method
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {["cash", "upi", "card"].map((method) => (
                <label
                  key={method}
                  className="flex cursor-pointer items-center justify-center rounded-xl border border-line bg-paper/60 px-2 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted has-[:checked]:border-forest has-[:checked]:bg-lime/40 has-[:checked]:text-forest"
                >
                  <input
                    type="radio"
                    name="method"
                    value={method}
                    defaultChecked={method === "cash"}
                    className="sr-only"
                  />
                  {method}
                </label>
              ))}
            </div>
            <button
              type="submit"
              disabled={paymentPending}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-4 py-3 text-xs font-semibold text-cream transition-colors hover:bg-leaf disabled:cursor-wait disabled:opacity-60"
            >
              {paymentPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              Confirm payment received
            </button>
            <p className="mt-2 text-center text-[10px] leading-relaxed text-muted">
              Payment is recorded separately. Pickup stays blocked until it is
              saved.
            </p>
          </form>
        ) : (
          <form action={pickupAction} className="mt-4">
            <input type="hidden" name="orderId" value={order.id} />
            <label className="flex items-start gap-2.5 rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
              <input
                type="checkbox"
                name="verified"
                required
                className="mt-0.5 h-4 w-4 accent-forest"
              />
              <span>
                I checked the customer&apos;s name or phone number before
                handing over this basket.
              </span>
            </label>
            <button
              type="submit"
              disabled={pickupPending}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-semibold text-cream transition-colors hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
            >
              {pickupPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Confirm pickup handover
            </button>
            <p className="mt-2 text-center text-[10px] text-muted">
              Paid at counter · recorded by {order.paymentConfirmedBy ?? "staff"}
            </p>
          </form>
        )}

        <div className="mt-4 flex gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-line px-3 py-2.5 text-[11px] font-semibold text-forest hover:bg-paper"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Scan another
          </button>
          <Link
            href="/staff/orders"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-line px-3 py-2.5 text-[11px] font-semibold text-muted hover:text-forest"
          >
            <ShoppingBasket className="h-3.5 w-3.5" /> Order queue
          </Link>
        </div>
      </div>
    </div>
  );
}

function AisleResult({
  result,
  onReset,
}: {
  result: Extract<ScanResult, { kind: "aisle" }>;
  onReset: () => void;
}) {
  return (
    <div className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lime/50 text-2xl">
        {result.category.emoji}
      </span>
      <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-leaf">
        Shelf label recognised
      </p>
      <h2 className="mt-1 font-display text-2xl font-semibold">
        {result.category.name}
      </h2>
      <p className="mt-1 text-xs text-muted">
        {result.category.itemCount} items in this aisle. Open the walk to log
        stock exceptions and a shelf photo.
      </p>
      <Link
        href={result.href}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-4 py-3 text-xs font-semibold text-cream hover:bg-leaf"
      >
        <MapPin className="h-4 w-4" /> Open {result.category.name} walk
      </Link>
      <button
        type="button"
        onClick={onReset}
        className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-line px-4 py-2.5 text-[11px] font-semibold text-muted hover:text-forest"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Scan another label
      </button>
    </div>
  );
}

function ProductResult({
  result,
  onReset,
}: {
  result: Extract<ScanResult, { kind: "product" }>;
  onReset: () => void;
}) {
  const product = result.product;

  return (
    <div className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-paper text-2xl">
          {product.emoji}
        </span>
        <span
          className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide ring-1 ring-inset ${
            product.stockState === "out"
              ? "bg-rose-50 text-rose-700 ring-rose-200"
              : product.stockState === "low"
                ? "bg-amber-50 text-amber-700 ring-amber-200"
                : "bg-emerald-50 text-emerald-700 ring-emerald-200"
          }`}
        >
          {product.stockState === "out"
            ? "Out"
            : product.stockState === "low"
              ? "Few left"
              : "In stock"}
        </span>
      </div>
      <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-leaf">
        Product barcode matched
      </p>
      <h2 className="mt-1 font-display text-2xl font-semibold">
        {product.name}
      </h2>
      <p className="mt-0.5 text-xs text-muted">
        {product.unitLabel} · {product.categoryName} · Aisle {product.aisle},
        shelf {product.shelf}
      </p>
      <div className="mt-3 flex items-center justify-between rounded-2xl bg-paper/70 px-3.5 py-3">
        <span className="text-[11px] text-muted">Shelf estimate</span>
        <span className="text-sm font-semibold">
          {product.qtyEstimate} left · {formatINR(product.pricePaise)}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-1.5">
        {[
          { state: "in", label: "In stock", tone: "emerald" },
          { state: "low", label: "Few left", tone: "amber" },
          { state: "out", label: "Out", tone: "rose" },
        ].map((option) => (
          <span
            key={option.state}
            className={`inline-flex w-full items-center justify-center rounded-xl border px-2 py-2 text-[10px] font-semibold ${
              product.stockState === option.state
                ? option.tone === "emerald"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : option.tone === "amber"
                    ? "border-amber-300 bg-amber-50 text-amber-700"
                    : "border-rose-300 bg-rose-50 text-rose-700"
                : "border-line bg-paper/60 text-muted"
            }`}
          >
            {option.label}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-muted">
        Product scans are read-only in this pilot. Use the shelf walk to change
        stock so the change carries a photo and a timestamp.
      </p>
      <div className="mt-4 flex gap-2">
        <Link
          href={`/shop/${product.slug}`}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-forest px-3 py-2.5 text-[11px] font-semibold text-cream hover:bg-leaf"
        >
          <Package className="h-3.5 w-3.5" /> Product page
        </Link>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-line px-3 py-2.5 text-[11px] font-semibold text-muted hover:text-forest"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Scan another
        </button>
      </div>
    </div>
  );
}
