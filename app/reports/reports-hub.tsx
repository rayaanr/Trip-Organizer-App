"use client";

import { useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download } from "lucide-react";
import type { GroupDefinition, GroupValue, Member } from "@/app/generated/prisma/client";

type ReportType = "member" | "group";
type Format = "png" | "pdf";

export function ReportsHub({
  sessionId,
  members,
  groupDefinitions,
}: {
  sessionId: string;
  members: Pick<Member, "id" | "fullName">[];
  groupDefinitions: (GroupDefinition & { values: GroupValue[] })[];
}) {
  const [reportType, setReportType] = useState<ReportType>("member");
  const [targetId, setTargetId] = useState("");
  const [format, setFormat] = useState<Format>("png");

  const targets = useMemo(() => {
    if (reportType === "member") {
      return members.map((m) => ({ id: m.id, label: m.fullName }));
    }
    return groupDefinitions.flatMap((d) =>
      d.values.map((v) => ({ id: v.id, label: `${d.name}: ${v.label}` })),
    );
  }, [reportType, members, groupDefinitions]);

  const targetLabel = targets.find((t) => t.id === targetId)?.label;

  const reportUrl = targetId
    ? `/api/reports/${reportType === "member" ? "member-summary" : "group-broadcast"}/${targetId}?session_id=${sessionId}&format=${format}`
    : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select report</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Report type</Label>
            <Select
              value={reportType}
              onValueChange={(v) => {
                setReportType((v as ReportType) ?? "member");
                setTargetId("");
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{(v: ReportType) => (v === "member" ? "Member summary" : "Group broadcast")}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Member summary</SelectItem>
                <SelectItem value="group">Group broadcast</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{reportType === "member" ? "Member" : "Group"}</Label>
            <Select value={targetId} onValueChange={(v) => setTargetId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose...">{() => targetLabel ?? "Choose..."}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {targets.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Format</Label>
            <Select value={format} onValueChange={(v) => setFormat((v as Format) ?? "png")}>
              <SelectTrigger className="w-full">
                <SelectValue>{(v: Format) => (v === "png" ? "Image (PNG)" : "PDF")}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="png">Image (PNG)</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {reportUrl && (
            <Button render={<a href={reportUrl} download />} nativeButton={false} className="w-full">
              <Download className="size-4" />
              Download
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preview</CardTitle>
        </CardHeader>
        <CardContent>
          {!reportUrl ? (
            <p className="text-sm text-muted-foreground">Choose a member or group to preview its report.</p>
          ) : format === "png" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={reportUrl} alt="Report preview" className="w-full rounded-md border" />
          ) : (
            <iframe src={reportUrl} className="h-[700px] w-full rounded-md border" title="Report preview" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
