"use client";

import { useState, useTransition } from "react";
import {
  CreditCard,
  Plus,
  Minus,
  CheckCircle2,
  XCircle,
  Clock3,
  Loader2,
  ExternalLink,
  Shield,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  adminManualCreditAdjustment,
  verifyCreditTopUpRequest,
} from "@/app/actions/org-billing";
import { formatCurrency } from "@/lib/utils";
import { GSTInvoiceModal } from "@/components/org/billing/gst-invoice-modal";
import { generateGSTInvoiceData, type GSTInvoiceData } from "@/lib/invoice-generator";
import type { OrgWallet, OrgCreditTransaction, Organization } from "@/types/org";
import { FileText } from "lucide-react";

interface OrgWalletAdminCardProps {
  orgId: string;
  wallet: OrgWallet | null;
  transactions: OrgCreditTransaction[];
  org?: Organization;
}

export function OrgWalletAdminCard({
  orgId,
  wallet,
  transactions,
  org,
}: OrgWalletAdminCardProps) {
  const [isPending, startTransition] = useTransition();
  const [deltaCredits, setDeltaCredits] = useState<number>(5);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<GSTInvoiceData | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  const handleOpenInvoice = (tx: OrgCreditTransaction) => {
    const fallbackOrg = org || {
      name: "Partner Organization",
      slug: "org",
    };
    const invoiceData = generateGSTInvoiceData(tx, fallbackOrg);
    setSelectedInvoice(invoiceData);
    setIsInvoiceOpen(true);
  };

  const pendingTransactions = transactions.filter((t) => t.status === "pending");

  const handleManualAdjustment = (isGrant: boolean) => {
    const finalDelta = isGrant ? Math.abs(deltaCredits) : -Math.abs(deltaCredits);
    startTransition(async () => {
      try {
        await adminManualCreditAdjustment(orgId, finalDelta, reason || "Manual SuperAdmin adjustment");
        setMsg(`✅ Wallet updated: ${finalDelta > 0 ? `+${finalDelta}` : finalDelta} credits!`);
        setTimeout(() => setMsg(""), 3000);
      } catch (err: any) {
        alert("Failed to adjust credits: " + (err?.message || "Error"));
      }
    });
  };

  const handleVerifyTopUp = (txId: string, approved: boolean) => {
    startTransition(async () => {
      try {
        await verifyCreditTopUpRequest(txId, approved);
        setMsg(approved ? "✅ Top-up approved and credits added to wallet!" : "❌ Top-up request rejected.");
        setTimeout(() => setMsg(""), 3000);
      } catch (err: any) {
        alert("Action failed: " + (err?.message || "Error"));
      }
    });
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Wallet Balance Hero */}
      <Card className="glass-card border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white text-base uppercase tracking-wider flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-brand" /> Prepaid Wallet & Tournament Credits
          </CardTitle>
          <CardDescription className="text-zinc-400 text-xs">
            Manage available tournament credits and manual quota adjustments for this tenant.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {msg && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono rounded-lg">
              {msg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800">
              <p className="text-[10px] uppercase font-bold text-zinc-500 font-mono">Available Credits</p>
              <h3 className="text-3xl font-black text-white font-mono mt-1">
                {wallet?.tournament_credits ?? 0}
              </h3>
              <p className="text-[10px] text-zinc-500 font-mono mt-0.5">Tournaments org can launch</p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800">
              <p className="text-[10px] uppercase font-bold text-zinc-500 font-mono">Total Credits Bought</p>
              <h3 className="text-3xl font-black text-emerald-400 font-mono mt-1">
                {wallet?.total_credits_purchased ?? 0}
              </h3>
              <p className="text-[10px] text-zinc-500 font-mono mt-0.5">Lifetime passes allocated</p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800">
              <p className="text-[10px] uppercase font-bold text-zinc-500 font-mono">Credits Consumed</p>
              <h3 className="text-3xl font-black text-brand font-mono mt-1">
                {wallet?.total_credits_used ?? 0}
              </h3>
              <p className="text-[10px] text-zinc-500 font-mono mt-0.5">Total tournaments created</p>
            </div>
          </div>

          {/* Quick Manual Adjuster */}
          <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Manual Credit Adjustment
            </h4>
            <div className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="space-y-1 sm:w-32">
                <Label htmlFor="deltaCredits" className="text-[11px] text-zinc-400">
                  Credits Amount
                </Label>
                <Input
                  id="deltaCredits"
                  type="number"
                  min="1"
                  max="100"
                  value={deltaCredits}
                  onChange={(e) => setDeltaCredits(parseInt(e.target.value) || 1)}
                  className="bg-zinc-900 border-zinc-700 text-white font-mono text-xs"
                />
              </div>

              <div className="space-y-1 flex-1">
                <Label htmlFor="reason" className="text-[11px] text-zinc-400">
                  Adjustment Reason / Reference
                </Label>
                <Input
                  id="reason"
                  placeholder="e.g. Bank transfer verified offline, promotional grant"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="bg-zinc-900 border-zinc-700 text-white text-xs"
                />
              </div>

              <div className="flex gap-2 shrink-0">
                <Button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleManualAdjustment(true)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider text-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Grant (+{deltaCredits})
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => handleManualAdjustment(false)}
                  className="border-red-900/50 text-red-400 hover:bg-red-950/40 font-bold uppercase tracking-wider text-xs gap-1"
                >
                  <Minus className="h-3.5 w-3.5" /> Deduct (-{deltaCredits})
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pending Top-Up Approvals */}
      {pendingTransactions.length > 0 && (
        <Card className="glass-card border-yellow-500/40 bg-yellow-500/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-yellow-400 text-sm uppercase tracking-wider flex items-center gap-2">
              <Clock3 className="h-4 w-4" /> Pending Top-Up Payment Submissions ({pendingTransactions.length})
            </CardTitle>
            <CardDescription className="text-zinc-400 text-xs">
              Review and approve prepaid pack top-up requests from this organization.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg overflow-hidden">
              {pendingTransactions.map((tx) => (
                <div key={tx.id} className="p-4 bg-zinc-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">+{tx.credits_delta} Credits</span>
                      <span className="text-xs text-emerald-400 font-mono font-bold">
                        {formatCurrency(tx.amount_inr)}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono">Plan: {tx.plan_id}</span>
                    </div>
                    <p className="text-xs text-zinc-300 font-mono">
                      UTR / Ref: <span className="text-brand font-bold">{tx.payment_utr}</span>
                    </p>
                    {tx.payment_screenshot_url && (
                      <a
                        href={tx.payment_screenshot_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-brand hover:underline font-mono"
                      >
                        View Payment Screenshot <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleVerifyTopUp(tx.id, true)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider text-xs gap-1"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve (+{tx.credits_delta})
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => handleVerifyTopUp(tx.id, false)}
                      className="border-red-900 text-red-400 hover:bg-red-950 font-bold uppercase tracking-wider text-xs gap-1"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Credit Transactions Ledger */}
      <Card className="glass-card border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white text-sm uppercase tracking-wider">
            Organization Credit Ledger History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto border border-zinc-800 rounded-lg">
            <table className="w-full text-left border-collapse text-xs font-sans">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/80 text-[10px] uppercase font-mono text-zinc-400">
                  <th className="p-3">Type</th>
                  <th className="p-3">Credits</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Notes / Ref</th>
                  <th className="p-3">Date</th>
                  <th className="p-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 font-sans">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-4 text-center text-zinc-500 font-mono text-xs">
                      No credit history recorded yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-zinc-900/30">
                      <td className="p-3 font-mono font-bold uppercase text-zinc-300">
                        {tx.type.replace("_", " ")}
                      </td>
                      <td className="p-3 font-mono font-bold">
                        <span className={tx.credits_delta > 0 ? "text-emerald-400" : "text-brand"}>
                          {tx.credits_delta > 0 ? `+${tx.credits_delta}` : tx.credits_delta}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-zinc-300">
                        {tx.amount_inr > 0 ? formatCurrency(tx.amount_inr) : "—"}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                            tx.status === "completed"
                              ? "bg-emerald-500/10 text-emerald-400"
                              : tx.status === "pending"
                              ? "bg-yellow-500/10 text-yellow-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-[11px] text-zinc-400 max-w-xs truncate">
                        {tx.payment_utr ? `UTR: ${tx.payment_utr} • ` : ""}
                        {tx.notes || "—"}
                      </td>
                      <td className="p-3 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                        {new Date(tx.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-right">
                        {tx.status === "completed" && tx.amount_inr > 0 ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenInvoice(tx)}
                            className="h-6.5 px-2 bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white hover:border-brand text-[10px] font-mono rounded"
                          >
                            <FileText className="h-3 w-3 text-brand mr-1" /> GST Receipt
                          </Button>
                        ) : (
                          <span className="text-zinc-600 text-[10px] font-mono">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <GSTInvoiceModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        invoice={selectedInvoice}
      />
    </div>
  );
}
