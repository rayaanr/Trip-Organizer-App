"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { saveRates } from "@/app/config/actions";
import type { CostComponentRate, CostComponentRateKey, GroupDefinition, GroupValue } from "@/app/generated/prisma/client";

type DimensionWithValues = { groupDefinitionId: string; groupDefinition: GroupDefinition & { values: GroupValue[] } };
type RateWithKeys = CostComponentRate & { keys: CostComponentRateKey[] };

function comboKey(valueIds: string[]) {
  return [...valueIds].sort().join("|");
}

function cartesianProduct(lists: GroupValue[][]): GroupValue[][] {
  return lists.reduce<GroupValue[][]>(
    (acc, list) => acc.flatMap((combo) => list.map((value) => [...combo, value])),
    [[]],
  );
}

export function RateMatrix({
  costComponentId,
  dimensions,
  existingRates,
}: {
  costComponentId: string;
  dimensions: DimensionWithValues[];
  existingRates: RateWithKeys[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const initialAmounts = useMemo(() => {
    const map = new Map<string, string>();
    for (const rate of existingRates) {
      map.set(comboKey(rate.keys.map((k) => k.groupValueId)), String(rate.amount));
    }
    return map;
  }, [existingRates]);

  const [amounts, setAmounts] = useState<Map<string, string>>(initialAmounts);

  function setAmount(key: string, value: string) {
    setAmounts((prev) => {
      const next = new Map(prev);
      next.set(key, value);
      return next;
    });
  }

  function handleSave() {
    const entries: { groupValueIds: string[]; amount: number }[] = [];

    if (dimensions.length === 0) {
      const raw = amounts.get("") ?? "";
      if (raw.trim() !== "") entries.push({ groupValueIds: [], amount: Number(raw) });
    } else {
      const combos = cartesianProduct(dimensions.map((d) => d.groupDefinition.values));
      for (const combo of combos) {
        const valueIds = combo.map((v) => v.id);
        const raw = amounts.get(comboKey(valueIds)) ?? "";
        if (raw.trim() !== "") entries.push({ groupValueIds: valueIds, amount: Number(raw) });
      }
    }

    startTransition(async () => {
      await saveRates(costComponentId, entries);
      toast.success("Rates saved.");
      router.refresh();
    });
  }

  if (dimensions.length === 0) {
    return (
      <div className="flex items-end gap-2">
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">Flat rate</label>
          <Input
            type="number"
            className="w-32"
            value={amounts.get("") ?? ""}
            onChange={(e) => setAmount("", e.target.value)}
          />
        </div>
        <Button size="sm" variant="outline" onClick={handleSave} disabled={isPending}>
          Save rate
        </Button>
      </div>
    );
  }

  if (dimensions.length === 1) {
    const values = dimensions[0].groupDefinition.values;
    return (
      <div className="space-y-2">
        <div className="space-y-1.5">
          {values.map((v) => (
            <div key={v.id} className="flex items-center gap-2">
              <span className="w-40 shrink-0 text-sm">{v.label}</span>
              <Input
                type="number"
                className="w-32"
                value={amounts.get(comboKey([v.id])) ?? ""}
                onChange={(e) => setAmount(comboKey([v.id]), e.target.value)}
              />
            </div>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={handleSave} disabled={isPending}>
          Save rates
        </Button>
      </div>
    );
  }

  if (dimensions.length === 2) {
    const rows = dimensions[0].groupDefinition.values;
    const cols = dimensions[1].groupDefinition.values;
    return (
      <div className="space-y-2">
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dimensions[0].groupDefinition.name} \ {dimensions[1].groupDefinition.name}</TableHead>
                {cols.map((c) => (
                  <TableHead key={c.id}>{c.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.label}</TableCell>
                  {cols.map((c) => {
                    const key = comboKey([r.id, c.id]);
                    return (
                      <TableCell key={c.id}>
                        <Input
                          type="number"
                          className="h-8 w-24"
                          value={amounts.get(key) ?? ""}
                          onChange={(e) => setAmount(key, e.target.value)}
                        />
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Button size="sm" variant="outline" onClick={handleSave} disabled={isPending}>
          Save rates
        </Button>
      </div>
    );
  }

  // 3+ dimensions: flat list of combinations
  const combos = cartesianProduct(dimensions.map((d) => d.groupDefinition.values));
  return (
    <div className="space-y-2">
      <div className="space-y-1.5">
        {combos.map((combo) => {
          const valueIds = combo.map((v) => v.id);
          const key = comboKey(valueIds);
          return (
            <div key={key} className="flex items-center gap-2">
              <span className="w-64 shrink-0 text-sm">{combo.map((v) => v.label).join(" / ")}</span>
              <Input
                type="number"
                className="w-32"
                value={amounts.get(key) ?? ""}
                onChange={(e) => setAmount(key, e.target.value)}
              />
            </div>
          );
        })}
      </div>
      <Button size="sm" variant="outline" onClick={handleSave} disabled={isPending}>
        Save rates
      </Button>
    </div>
  );
}
