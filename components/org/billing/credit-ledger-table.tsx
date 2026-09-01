"use client";

import { useState } from "react";
import { Activity, CheckCircle2, Clock3, XCircle, FileText, Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GSTInvoiceModal } from "./gst-invoice-modal";
import { generateGSTInvoiceData, type GSTInvoiceData } from "@/lib/invoice-generator";
import { formatCurrency } from "@/lib/utils";
import type { OrgCreditTransaction, Organization } from "@/types/org";

interface CreditLedgerTableProps {
  transactions: OrgCreditTransaction[];
  org?: Organization;
}

export function CreditLedgerTable({ transactions, org }: CreditLedgerTableProps) {
  const [selectedInvoice, setSelectedInvoice] = useState<GSTInvoiceData | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  const fallbackOrg = org || {
    name: "Partner Organization",
    slug: "org",
  };

  const handleOpenInvoice = (tx: OrgCreditTransaction) => {
    const invoiceData = generateGSTInvoiceData(tx, fallbackOrg);
    setSelectedInvoice(invoiceData);
    setIsInvoiceOpen(true);
  };

  const handleOpenSampleInvoice = () => {
    const sampleTx: OrgCreditTransaction = {
      id: "sample-preview-001",
      org_id: org?.id || "org-preview",
      type: "topup",
      credits_delta: 5,
      amount_inr: 750,
      plan_id: "5_credits",
      payment_utr: "523498172034",
      payment_screenshot_url: null,
      status: "completed",
      notes: "Monthly Scrims Pack Top-Up (5 Credits)",
      tournament_id: null,
      performed_by: null,
      created_at: new Date().toISOString(),
    };
    const invoiceData = generateGSTInvoiceData(sampleTx, fallbackOrg);
    setSelectedInvoice(invoiceData);
    setIsInvoiceOpen(true);
  };

  if (!transactions || transactions.length === 0) {
    return (
      <div className="glass-card border border-zinc-800 rounded-xl p-8 text-center font-sans">
        <Activity className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
        <h4 className="text-sm font-bold uppercase text-white tracking-wider">No Transactions Recorded Yet</h4>
        <p className="text-xs text-zinc-500 font-sans mt-1 max-w-md mx-auto">
          Your wallet credit top-ups and tournament usage will appear here. Downloadable payment receipts are generated for every completed top-up.
        </p>
        <div className="mt-4">
          <Button
            size="sm"
            variant="outline"
            onClick={handleOpenSampleInvoice}
            className="h-8 px-3 bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white hover:border-brand text-xs font-mono rounded-xl gap-1.5 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-brand" />
            Preview Sample Payment Receipt
          </Button>
        </div>

        <GSTInvoiceModal
          isOpen={isInvoiceOpen}
          onClose={() => setIsInvoiceOpen(false)}
          invoice={selectedInvoice}
        />
      </div>
    );
  }

  return (
    <>
      <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden font-sans shadow-lg">
        <div className="p-4 bg-zinc-950/60 border-b border-zinc-800 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand" /> Credits & Top-Up History
          </h3>
          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenSampleInvoice}
              className="text-[11px] font-mono text-zinc-400 hover:text-brand transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Eye className="h-3 w-3" /> Sample Receipt
            </button>
            <span className="text-[10px] text-zinc-500 font-mono">{transactions.length} records</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-sans text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/40 text-[11px] uppercase tracking-wider text-zinc-400 font-mono">
                <th className="p-3">Type</th>
                <th className="p-3">Credits</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Reference / Notes</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 font-sans">
              {transactions.map((tx) => {
                const isPositive = tx.credits_delta > 0;
                const hasInvoice = tx.status === "completed" && tx.amount_inr > 0;

                return (
                  <tr key={tx.id} className="hover:bg-zinc-900/30 transition-colors">
                    <td className="p-3">
                      <span className="font-mono uppercase font-bold text-zinc-300">
                        {tx.type.replace("_", " ")}
                      </span>
                    </td>

                    <td className="p-3 font-mono font-bold">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          isPositive ? "text-emerald-400" : "text-brand"
                        }`}
                      >
                        {isPositive ? `+${tx.credits_delta}` : tx.credits_delta} Credits
                      </span>
                    </td>

                    <td className="p-3 font-mono text-zinc-300">
                      {tx.amount_inr > 0 ? formatCurrency(tx.amount_inr) : "—"}
                    </td>

                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] uppercase font-mono font-bold border ${
                          tx.status === "completed"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : tx.status === "pending"
                            ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                            : "bg-red-500/10 text-red-400 border-red-500/20"
                        }`}
                      >
                        {tx.status === "completed" && <CheckCircle2 className="h-3 w-3" />}
                        {tx.status === "pending" && <Clock3 className="h-3 w-3" />}
                        {tx.status === "rejected" && <XCircle className="h-3 w-3" />}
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
                      {hasInvoice ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenInvoice(tx)}
                          className="h-7 px-2.5 bg-zinc-900 border-zinc-700 text-zinc-200 hover:text-white hover:border-brand text-[11px] font-mono rounded-lg gap-1 shadow-sm cursor-pointer"
                          title="View and download Payment Receipt"
                        >
                          <FileText className="h-3 w-3 text-brand" />
                          <span>Receipt</span>
                        </Button>
                      ) : (
                        <span className="text-[11px] text-zinc-600 font-mono">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <GSTInvoiceModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        invoice={selectedInvoice}
      />
    </>
  );
}
