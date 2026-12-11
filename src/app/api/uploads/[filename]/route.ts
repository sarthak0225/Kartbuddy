import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const contentTypeByExtension: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";

  // Only files written by the shelf-walk action: <timestamp>-<uuid>.<ext>
  if (
    !/^[a-z0-9-]+\.(jpg|png|webp)$/i.test(filename) ||
    !contentTypeByExtension[extension]
  ) {
    return new NextResponse("Not found", { status: 404 });
  }

  const filePath = path.join(process.cwd(), "data", "uploads", filename);

  try {
    const file = await fs.readFile(filePath);
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": contentTypeByExtension[extension],
        "Content-Length": String(file.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
