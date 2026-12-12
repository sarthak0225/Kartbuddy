import { NextResponse } from "next/server";
import { storagePublicUrl } from "@/lib/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;

  // Only files written by the shelf-walk flow: <timestamp>-<uuid>.<ext>
  if (!/^[a-z0-9-]+\.(jpg|png|webp)$/i.test(filename)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const url = storagePublicUrl(filename);
  if (!url) return new NextResponse("Not found", { status: 404 });

  return NextResponse.redirect(url, 307);
}
