"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Papa from "papaparse";
import ExcelJS from "exceljs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  IMPORT_FIELDS,
  applyMapping,
  suggestColumnMapping,
  type ImportFieldKey,
  type MappedMember,
  type ParsedRow,
} from "@/lib/import-fields";
import { commitImport, saveImportTemplate, validateImportRows, type RowValidation } from "@/app/members/import/actions";
import type { GroupDefinition, GroupValue, ImportTemplate } from "@/app/generated/prisma/client";

type Step = "upload" | "map" | "review" | "done";

async function parseFile(file: File): Promise<{ headers: string[]; rows: ParsedRow[] }> {
  const ext = file.name.toLowerCase().split(".").pop();

  if (ext === "csv") {
    return new Promise((resolve, reject) => {
      Papa.parse<ParsedRow>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => resolve({ headers: results.meta.fields ?? [], rows: results.data }),
        error: reject,
      });
    });
  }

  if (ext === "xlsx") {
    const buffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const worksheet = workbook.worksheets[0];
    const headerRow = worksheet.getRow(1);
    const headers: string[] = [];
    headerRow.eachCell((cell, colNumber) => {
      headers[colNumber - 1] = String(cell.value ?? "").trim();
    });

    const rows: ParsedRow[] = [];
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const obj: ParsedRow = {};
      headers.forEach((header, i) => {
        const cell = row.getCell(i + 1);
        obj[header] = cell.value == null ? "" : String(cell.value).trim();
      });
      rows.push(obj);
    });
    return { headers, rows };
  }

  if (ext === "xls") {
    // Loaded lazily — only the legacy binary Excel format needs this parser.
    const XLSX = await import("xlsx");
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const raw: unknown[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: "" });
    const headers = (raw[0] ?? []).map((h) => String(h ?? "").trim());
    const rows: ParsedRow[] = raw.slice(1).map((row) => {
      const obj: ParsedRow = {};
      headers.forEach((header, i) => {
        obj[header] = String(row[i] ?? "").trim();
      });
      return obj;
    });
    return { headers, rows };
  }

  throw new Error("Unsupported file type — please upload a .csv, .xlsx, or .xls file.");
}

export function ImportWizard({
  rootDefinitions,
  templates,
  sessionId,
}: {
  rootDefinitions: (GroupDefinition & { values: GroupValue[] })[];
  templates: ImportTemplate[];
  sessionId: string | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("upload");
  const [parsed, setParsed] = useState<{ headers: string[]; rows: ParsedRow[] } | null>(null);
  const [mapping, setMapping] = useState<Partial<Record<ImportFieldKey, string>>>({});
  const [rootDefId, setRootDefId] = useState<string>("");
  const [templateName, setTemplateName] = useState("");
  const [validations, setValidations] = useState<RowValidation[]>([]);
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ created: number } | null>(null);

  const mappedRows: MappedMember[] = useMemo(
    () => (parsed ? applyMapping(parsed.rows, mapping) : []),
    [parsed, mapping],
  );

  async function handleFile(file: File) {
    try {
      const result = await parseFile(file);
      setParsed(result);
      setMapping(suggestColumnMapping(result.headers));
      setStep("map");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not parse file.");
    }
  }

  function applyTemplate(templateId: string) {
    const t = templates.find((t) => t.id === templateId);
    if (!t) return;
    setMapping(JSON.parse(t.columnMapping));
  }

  async function handleSaveTemplate() {
    if (!templateName.trim()) return;
    await saveImportTemplate(templateName.trim(), mapping);
    toast.success("Template saved.");
    setTemplateName("");
    router.refresh();
  }

  async function handleReview() {
    const missingName = mappedRows.filter((r) => !r.fullName).length;
    if (missingName === mappedRows.length) {
      toast.error("Map at least the Full name column.");
      return;
    }
    setBusy(true);
    const results = await validateImportRows(mappedRows);
    setValidations(results);
    setSkipped(new Set(results.filter((r) => r.errors.length > 0).map((r) => r.rowIndex)));
    setBusy(false);
    setStep("review");
  }

  async function handleCommit() {
    setBusy(true);
    const toImport = mappedRows.filter((r) => !skipped.has(r.rowIndex));
    const res = await commitImport(toImport, mapping.rootGroupLabel ? rootDefId || null : null, sessionId);
    setResult(res);
    setBusy(false);
    setStep("done");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {step === "upload" && (
        <Card>
          <CardHeader>
            <CardTitle>Upload spreadsheet</CardTitle>
            <CardDescription>.csv, .xlsx, or .xls — first row must be column headers.</CardDescription>
          </CardHeader>
          <CardContent>
            <Input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </CardContent>
        </Card>
      )}

      {step === "map" && parsed && (
        <Card>
          <CardHeader>
            <CardTitle>Map columns</CardTitle>
            <CardDescription>
              Match your spreadsheet&apos;s columns to member fields. {parsed.rows.length} rows detected.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {templates.length > 0 && (
              <div className="space-y-2">
                <Label>Load a saved template</Label>
                <Select onValueChange={(v) => v && applyTemplate(v as string)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a template..." />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {IMPORT_FIELDS.map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <Label>
                    {field.label}
                    {field.required && <span className="text-destructive"> *</span>}
                  </Label>
                  <Select
                    value={mapping[field.key] ?? "__none__"}
                    onValueChange={(v) =>
                      setMapping((prev) => ({ ...prev, [field.key]: v === "__none__" ? undefined : (v ?? undefined) }))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Not mapped">
                        {(v: string) => (v === "__none__" ? "Not mapped" : v)}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Not mapped</SelectItem>
                      {parsed.headers.map((h) => (
                        <SelectItem key={h} value={h}>
                          {h}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            {mapping.rootGroupLabel && (
              <div className="space-y-1.5">
                <Label>Assign root group values under which definition?</Label>
                <Select value={rootDefId} onValueChange={(v) => setRootDefId(v ?? "")}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a root group definition..." />
                  </SelectTrigger>
                  <SelectContent>
                    {rootDefinitions.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!sessionId && (
                  <p className="text-xs text-muted-foreground">
                    No current session selected — root group assignment will be skipped.
                  </p>
                )}
              </div>
            )}

            <div className="flex items-end gap-2 border-t pt-4">
              <div className="flex-1 space-y-1.5">
                <Label>Save this mapping as a template</Label>
                <Input
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="e.g. Annual Trip Roster Format"
                />
              </div>
              <Button variant="outline" onClick={handleSaveTemplate} disabled={!templateName.trim()}>
                Save template
              </Button>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setStep("upload")}>
                Back
              </Button>
              <Button onClick={handleReview} disabled={busy}>
                Review
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "review" && (
        <Card>
          <CardHeader>
            <CardTitle>Review</CardTitle>
            <CardDescription>
              {mappedRows.length} rows — {validations.filter((v) => v.errors.length === 0).length} clean,{" "}
              {validations.filter((v) => v.errors.length > 0).length} flagged (unchecked rows are skipped on
              commit).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-h-[420px] overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">Include</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>NIC</TableHead>
                    <TableHead>DOB</TableHead>
                    <TableHead>Root group</TableHead>
                    <TableHead>Issues</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mappedRows.map((row) => {
                    const v = validations.find((v) => v.rowIndex === row.rowIndex);
                    const isSkipped = skipped.has(row.rowIndex);
                    return (
                      <TableRow key={row.rowIndex}>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={!isSkipped}
                            onChange={(e) =>
                              setSkipped((prev) => {
                                const next = new Set(prev);
                                if (e.target.checked) next.delete(row.rowIndex);
                                else next.add(row.rowIndex);
                                return next;
                              })
                            }
                          />
                        </TableCell>
                        <TableCell className="font-medium">{row.fullName || "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{row.nicNo ?? "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{row.dob ?? "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{row.rootGroupLabel ?? "—"}</TableCell>
                        <TableCell>
                          {v?.errors.map((e) => (
                            <Badge key={e} variant="secondary" className="mr-1 text-destructive">
                              {e}
                            </Badge>
                          ))}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setStep("map")}>
                Back
              </Button>
              <Button onClick={handleCommit} disabled={busy}>
                Commit import
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "done" && result && (
        <Card>
          <CardHeader>
            <CardTitle>Import complete</CardTitle>
            <CardDescription>{result.created} member(s) created.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button nativeButton={false} render={<Link href="/members" />}>
              Go to Members
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
