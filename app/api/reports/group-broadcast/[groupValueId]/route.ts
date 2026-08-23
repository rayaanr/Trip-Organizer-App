import type { NextRequest } from "next/server";
import { buildGroupBroadcastData } from "@/lib/reports/group-broadcast";
import { renderGroupBroadcastHtml } from "@/lib/reports/templates";
import { htmlToPdf, htmlToPng } from "@/lib/reports/render";
import { slugify } from "@/lib/reports/filename";

export async function GET(request: NextRequest, { params }: { params: Promise<{ groupValueId: string }> }) {
  const { groupValueId } = await params;
  const sessionId = request.nextUrl.searchParams.get("session_id");
  const format = request.nextUrl.searchParams.get("format") === "pdf" ? "pdf" : "png";

  if (!sessionId) {
    return new Response("Missing session_id", { status: 400 });
  }

  const data = await buildGroupBroadcastData(groupValueId, sessionId);
  const html = renderGroupBroadcastHtml(data);
  const buffer = format === "pdf" ? await htmlToPdf(html) : await htmlToPng(html);
  const filename = `group-broadcast_${slugify(data.groupValueLabel)}_${slugify(data.session.name)}.${format}`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": format === "pdf" ? "application/pdf" : "image/png",
      "Content-Disposition": `inline; filename="${filename}"`,
    },
  });
}
