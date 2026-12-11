import QRCode from "qrcode";

export async function qrSvg(
  value: string,
  options: { width?: number; dark?: string; light?: string } = {},
): Promise<string> {
  return QRCode.toString(value, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    width: options.width ?? 220,
    color: {
      dark: options.dark ?? "#14532d",
      light: options.light ?? "#fdfbf5",
    },
  });
}

export const pickupPayload = (publicId: string) => `KB-PICKUP:${publicId}`;
export const aislePayload = (slug: string) => `KB-AISLE:${slug}`;
export const productPayload = (barcode: string) => `KB-PRODUCT:${barcode}`;
