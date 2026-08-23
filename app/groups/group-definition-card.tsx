"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { GroupDefinitionForm } from "@/app/groups/group-definition-form";
import {
  createGroupValue,
  deleteGroupDefinition,
  deleteGroupValue,
  reorderGroupValues,
  updateGroupValue,
} from "@/app/groups/actions";
import { ArrowDown, ArrowUp, Trash2, Plus, Pencil, Check, X } from "lucide-react";
import type { GroupDefinition, GroupValue } from "@/app/generated/prisma/client";

type DefinitionWithValues = GroupDefinition & { values: GroupValue[] };

export function GroupDefinitionCard({ definition }: { definition: DefinitionWithValues }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [newLabel, setNewLabel] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");

  function refresh() {
    router.refresh();
  }

  function handleDeleteDefinition() {
    startTransition(async () => {
      const result = await deleteGroupDefinition(definition.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Group deleted.");
      refresh();
    });
  }

  function handleAddValue() {
    if (!newLabel.trim()) return;
    startTransition(async () => {
      await createGroupValue({ groupDefinitionId: definition.id, label: newLabel.trim() });
      setNewLabel("");
      refresh();
    });
  }

  function handleDeleteValue(id: string) {
    startTransition(async () => {
      const result = await deleteGroupValue(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      refresh();
    });
  }

  function handleSaveEdit(id: string) {
    if (!editingLabel.trim()) return;
    startTransition(async () => {
      await updateGroupValue(id, { label: editingLabel.trim() });
      setEditingId(null);
      refresh();
    });
  }

  function handleMove(index: number, direction: -1 | 1) {
    const values = [...definition.values].sort((a, b) => a.sortOrder - b.sortOrder);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= values.length) return;
    const a = values[index];
    const b = values[targetIndex];
    startTransition(async () => {
      await reorderGroupValues([
        { id: a.id, sortOrder: b.sortOrder },
        { id: b.id, sortOrder: a.sortOrder },
      ]);
      refresh();
    });
  }

  const sortedValues = [...definition.values].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            {definition.name}
            <Badge variant="secondary" className="font-normal">
              {definition.kind.replace("_", " ")}
            </Badge>
          </CardTitle>
          {definition.description && <CardDescription>{definition.description}</CardDescription>}
        </div>
        <div className="flex shrink-0 gap-2">
          <GroupDefinitionForm definition={definition} />
          <Button variant="outline" size="sm" onClick={handleDeleteDefinition} disabled={isPending}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {sortedValues.length === 0 && (
          <p className="text-sm text-muted-foreground">No values yet — add one below.</p>
        )}
        {sortedValues.map((value, index) => (
          <div key={value.id} className="flex items-center gap-2 rounded-md border px-2 py-1.5">
            <div className="flex flex-col">
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground disabled:opacity-30"
                disabled={index === 0 || isPending}
                onClick={() => handleMove(index, -1)}
              >
                <ArrowUp className="size-3" />
              </button>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground disabled:opacity-30"
                disabled={index === sortedValues.length - 1 || isPending}
                onClick={() => handleMove(index, 1)}
              >
                <ArrowDown className="size-3" />
              </button>
            </div>

            {editingId === value.id ? (
              <>
                <Input
                  value={editingLabel}
                  onChange={(e) => setEditingLabel(e.target.value)}
                  className="h-8 flex-1"
                  autoFocus
                />
                <Button size="icon" variant="ghost" className="size-8" onClick={() => handleSaveEdit(value.id)}>
                  <Check className="size-4" />
                </Button>
                <Button size="icon" variant="ghost" className="size-8" onClick={() => setEditingId(null)}>
                  <X className="size-4" />
                </Button>
              </>
            ) : (
              <>
                <span className="flex-1 text-sm">{value.label}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={() => {
                    setEditingId(value.id);
                    setEditingLabel(value.label);
                  }}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={() => handleDeleteValue(value.id)}
                  disabled={isPending}
                >
                  <Trash2 className="size-4" />
                </Button>
              </>
            )}
          </div>
        ))}

        <div className="flex gap-2 pt-1">
          <Input
            placeholder="Add a value (e.g. Adult)"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddValue()}
            className="h-8"
          />
          <Button size="sm" variant="outline" onClick={handleAddValue} disabled={isPending || !newLabel.trim()}>
            <Plus className="size-4" />
            Add
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
