import Link from "next/link";
import { getCurrentSession } from "@/lib/current-session";
import { getSessionBalances, listPayments } from "@/app/payments/actions";
import { listMembers } from "@/app/members/actions";
import { BalanceTable } from "@/app/payments/balance-table";
import { TransactionLog } from "@/app/payments/transaction-log";
import { PaymentForm } from "@/app/payments/payment-form";
import { Separator } from "@/components/ui/separator";

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  const session = await getCurrentSession();

  if (!session) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          Create a session first — payments are tracked per session.{" "}
          <Link href="/sessions" className="text-primary underline underline-offset-2">
            Go to Sessions
          </Link>
        </div>
      </div>
    );
  }

  const [balances, payments, members] = await Promise.all([
    getSessionBalances(session.id),
    listPayments(session.id),
    listMembers(session.id),
  ]);

  const memberOptions = members.map((m) => ({ id: m.id, fullName: m.fullName }));

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
          <p className="text-sm text-muted-foreground">
            {session.name} ({session.year}) — balances and transaction history
            {session.paymentDueDate && (
              <>
                {" "}
                — due{" "}
                {session.paymentDueDate.toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </>
            )}
          </p>
        </div>
        <PaymentForm sessionId={session.id} members={memberOptions} />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Balances</h2>
        <BalanceTable
          balances={balances}
          sessionId={session.id}
          members={memberOptions}
          initialOutstandingOnly={filter === "outstanding"}
          paymentDueDate={session.paymentDueDate}
        />
      </div>

      <Separator />

      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Transactions</h2>
        <TransactionLog payments={payments} sessionId={session.id} members={memberOptions} />
      </div>
    </div>
  );
}
