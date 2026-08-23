"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CostComponentForm } from "@/app/config/cost-component-form";
import { RateMatrix } from "@/app/config/rate-matrix";
import { deleteCostComponent, setDimensions } from "@/app/config/actions";
import { ChevronDown, ChevronRight, Trash2 } from "lucide-react";
import type {
  CostComponent,
  CostComponentDimension,
  CostComponentRate,
  CostComponentRateKey,
  GroupDefinition,
  GroupValue,
} from "@/app/generated/prisma/client";

type DimensionWithValues = CostComponentDimension & {
  groupDefinition: GroupDefinition & { values: GroupValue[] };
};
type RateWithKeys = CostComponentRate & { keys: CostComponentRateKey[] };
type ComponentWithDetails = CostComponent & { dimensions: DimensionWithValues[]; rates: RateWithKeys[] };

export function CostComponentCard({
  component,
  assignableDefinitions,
}: {
  component: ComponentWithDetails;
  assignableDefinitions: (GroupDefinition & { values: GroupValue[] })[];
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedDimIds, setSelectedDimIds] = useState<string[]>(
    component.dimensions.map((d) => d.groupDefinitionId),
  );

  function refresh() {
    router.refresh();
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteCostComponent(component.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Cost component deleted.");
      refresh();
    });
  }

  function toggleDim(id: string) {
    setSelectedDimIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleSaveDimensions() {
    startTransition(async () => {
      const result = await setDimensions(component.id, selectedDimIds);
      if (result.ratesCleared) {
        toast.warning("Dimensions changed — existing rates were cleared and need to be re-entered.");
      } else {
        toast.success("Dimensions saved.");
      }
      refresh();
    });
  }

  const dimensionsChanged =
    selectedDimIds.length !== component.dimensions.length ||
    !selectedDimIds.every((id) => component.dimensions.some((d) => d.groupDefinitionId === id));

  return (
    <Card>
      <CardHeader
        className="flex cursor-pointer flex-row items-start justify-between gap-4 space-y-0"
        onClick={() => setExpanded((e) => !e)}
      >
        <div className="flex items-start gap-2">
          {expanded ? <ChevronDown className="mt-1 size-4 shrink-0" /> : <ChevronRight className="mt-1 size-4 shrink-0" />}
          <div>
            <CardTitle className="flex items-center gap-2">
              {component.name}
              {component.mandatory && (
                <Badge variant="secondary" className="font-normal">
                  Mandatory
                </Badge>
              )}
              <Badge variant="secondary" className="font-normal">
                {component.appliesPer === "PER_MEMBER" ? "Per member" : "Per room"}
              </Badge>
            </CardTitle>
            {component.notes && <CardDescription>{component.notes}</CardDescription>}
          </div>
        </div>
        <div className="flex shrink-0 gap-2" onClick={(e) => e.stopPropagation()}>
          <CostComponentForm sessionId={component.sessionId} component={component} trigger={<Button variant="outline" size="sm">Edit</Button>} />
          <Button variant="outline" size="sm" onClick={handleDelete} disabled={isPending}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Pricing dimensions (0 = flat rate)</p>
            <div className="flex flex-wrap gap-3">
              {assignableDefinitions.map((d) => (
                <label key={d.id} className="flex items-center gap-1.5 text-sm">
                  <Checkbox checked={selectedDimIds.includes(d.id)} onCheckedChange={() => toggleDim(d.id)} />
                  {d.name}
                </label>
              ))}
            </div>
            {dimensionsChanged && (
              <Button size="sm" variant="outline" onClick={handleSaveDimensions} disabled={isPending}>
                Save dimensions
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Rates</p>
            <RateMatrix
              costComponentId={component.id}
              dimensions={component.dimensions.map((d) => ({
                groupDefinitionId: d.groupDefinitionId,
                groupDefinition: d.groupDefinition,
              }))}
              existingRates={component.rates}
            />
          </div>
        </CardContent>
      )}
    </Card>
  );
}
