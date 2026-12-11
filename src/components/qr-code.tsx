import { qrSvg } from "@/lib/qr";

export async function QrCode({
  value,
  size = 160,
  className,
  label,
}: {
  value: string;
  size?: number;
  className?: string;
  label?: string;
}) {
  const svg = await qrSvg(value, { width: size });

  return (
    <div
      className={className}
      role="img"
      aria-label={label ?? "QR code"}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
