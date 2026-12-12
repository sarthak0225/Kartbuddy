"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

export function Barcode({
  value,
  width = 2,
  height = 64,
  displayValue = true,
  className,
  lineColor = "#14532d",
  background = "transparent",
}: {
  value: string;
  width?: number;
  height?: number;
  displayValue?: boolean;
  className?: string;
  lineColor?: string;
  background?: string;
}) {
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    try {
      JsBarcode(ref.current, value, {
        format: "CODE128",
        width,
        height,
        displayValue,
        fontSize: 13,
        font: "ui-monospace, SFMono-Regular, Menlo, monospace",
        textMargin: 4,
        margin: 12,
        background,
        lineColor,
      });
    } catch {
      ref.current.replaceChildren();
    }
  }, [value, width, height, displayValue, lineColor, background]);

  return (
    <svg
      ref={ref}
      role="img"
      aria-label={`Pickup barcode ${value}`}
      className={className}
    />
  );
}
