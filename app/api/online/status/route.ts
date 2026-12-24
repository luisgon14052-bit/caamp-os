import { hasPayments, hasVideos, isLive, isOpen } from "@/lib/online/server";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ open: isOpen, payments: hasPayments, videos: hasVideos, testing: !isLive });
}
