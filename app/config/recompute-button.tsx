"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { recomputeCharges } from "@/app/config/actions";
import { RefreshCw } from "lucide-react";
import type { UnresolvedCharge } from "@/lib/pricing-engine";

export function RecomputeButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ created: number; unresolved: UnresolvedCharge[] } | null>(null);

  function handleRecompute() {
    startTransition(async () => {
      const res = await recomputeCharges(sessionId);
      setResult(res);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <Button onClick={handleRecompute} disabled={isPending}>
        <RefreshCw className="size-4" />
        Recalculate Charges
      </Button>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              {result.created} charge{result.created === 1 ? "" : "s"} computed
              {result.unresolved.length > 0 && ` — ${result.unresolved.length} unresolved`}
            </CardTitle>
          </CardHeader>
          {result.unresolved.length > 0 && (
            <CardContent className="space-y-1.5">
              {result.unresolved.map((u, i) => (
                <p key={i} className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{u.memberName}</span> — {u.componentName}:{" "}
                  {u.reason}
                </p>
              ))}
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}
