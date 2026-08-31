"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, Download, X, Building2, CheckCircle2, ShieldCheck, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { GSTInvoiceData } from "@/lib/invoice-generator";
import { formatCurrency } from "@/lib/utils";

interface GSTInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: GSTInvoiceData | null;
}

export function GSTInvoiceModal({ isOpen, onClose, invoice }: GSTInvoiceModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll, manage printing class, and listen for Escape key
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("printing-invoice-active");

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.classList.remove("printing-invoice-active");
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!mounted || !isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const modalContent = (
    <div
      id="gst-invoice-portal-root"
      className="fixed inset-0 z-[9999] overflow-y-auto bg-black/90 flex items-start justify-center p-3 sm:p-6 font-sans print:p-0 print:bg-white print:static print:overflow-visible"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {/* Modal Wrapper */}
      <div
        id="gst-invoice-printable-card"
        className="relative w-full max-w-4xl my-6 sm:my-10 bg-white text-zinc-900 border border-zinc-300 rounded-2xl shadow-2xl overflow-hidden print:border-none print:shadow-none print:w-full print:max-w-none print:rounded-none print:my-0"
      >
        {/* Top Control Bar (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 bg-zinc-900 text-white print:hidden no-print sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-brand" />
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-white font-mono">
                GST Tax Invoice Preview
              </h3>
              <p className="text-[11px] text-zinc-400 font-mono">
                {invoice.invoiceNumber}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handlePrint}
              className="bg-brand hover:bg-brand-hover text-white text-xs font-bold gap-1.5 h-8.5 rounded-xl shadow-md shadow-brand/20 font-mono cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save as PDF
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              aria-label="Close invoice modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Paper Invoice Canvas (Clean High-Contrast White Background for Crisp Accuracy) */}
        <div className="p-6 sm:p-10 space-y-7 bg-white text-zinc-900 print:p-4 print:space-y-4">
          
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-zinc-900 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl sm:text-3xl font-black tracking-tight text-black uppercase font-mono">
                  SKULL<span className="text-red-600">BREAKER</span>
                </span>
                <span className="px-2.5 py-0.5 rounded text-[10px] font-black font-mono bg-zinc-900 text-white tracking-widest uppercase">
                  TAX INVOICE
                </span>
              </div>
              <p className="text-xs text-zinc-700 mt-1 font-semibold">
                {invoice.seller.name}
              </p>
              <p className="text-[11px] text-zinc-500 font-mono">
                {invoice.seller.address}, {invoice.seller.cityStateZip}
              </p>
            </div>

            <div className="text-left sm:text-right space-y-1 text-xs font-mono">
              <div className="text-sm font-black text-black">
                {invoice.invoiceNumber}
              </div>
              <div className="text-zinc-600">
                Invoice Date: <strong className="text-black font-bold">{invoice.invoiceDate}</strong>
              </div>
              <div className="text-zinc-600">
                Payment Status: <span className="inline-block px-2 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold uppercase text-[10px]">{invoice.status}</span>
              </div>
            </div>
          </div>

          {/* Supplier & Customer GST Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-4 rounded-xl bg-zinc-50 border border-zinc-200 text-xs">
            {/* Supplier */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono block">
                Supplier (Seller)
              </span>
              <h4 className="font-bold text-zinc-900 text-sm">
                {invoice.seller.name}
              </h4>
              <p className="text-[11px] text-zinc-600 font-mono">
                GSTIN: <strong className="text-zinc-900">{invoice.seller.gstin}</strong>
              </p>
              <p className="text-[11px] text-zinc-600 font-mono">
                PAN: {invoice.seller.pan} • SAC: {invoice.seller.sacCode}
              </p>
              <p className="text-[11px] text-zinc-600 font-mono">
                Email: {invoice.seller.email} • State: Gujarat (Code: 24)
              </p>
            </div>

            {/* Buyer */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono block">
                Billed To (Client Organization)
              </span>
              <h4 className="font-bold text-zinc-900 text-sm">
                {invoice.buyer.legalName || invoice.buyer.orgName}
              </h4>
              <p className="text-[11px] text-red-600 font-mono font-medium">
                Portal: https://{invoice.buyer.subdomain}
              </p>
              <p className="text-[11px] text-zinc-600 font-mono">
                GSTIN: <strong className="text-zinc-900">{invoice.buyer.gstin}</strong>
              </p>
              <p className="text-[11px] text-zinc-600 font-mono">
                Address: {invoice.buyer.billingAddress}
              </p>
              <p className="text-[11px] text-zinc-600 font-mono">
                Payment Ref (UTR): <strong className="text-emerald-700">{invoice.utrNumber}</strong>
              </p>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto border border-zinc-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-100 font-mono text-[10px] uppercase tracking-wider text-zinc-600">
                  <th className="p-3">#</th>
                  <th className="p-3">Description of Services</th>
                  <th className="p-3">SAC</th>
                  <th className="p-3 text-center">Qty (Passes)</th>
                  <th className="p-3 text-right">Taxable Value</th>
                  <th className="p-3 text-right">GST (18%)</th>
                  <th className="p-3 text-right">Total (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 font-sans">
                {invoice.items.map((item) => (
                  <tr key={item.itemNumber} className="hover:bg-zinc-50/50">
                    <td className="p-3 font-mono text-zinc-500">{item.itemNumber}</td>
                    <td className="p-3 font-medium text-zinc-900 max-w-sm">
                      {item.description}
                    </td>
                    <td className="p-3 font-mono text-zinc-600">{item.sacCode}</td>
                    <td className="p-3 text-center font-mono font-bold text-zinc-900">
                      {item.credits}
                    </td>
                    <td className="p-3 text-right font-mono text-zinc-700">
                      {formatCurrency(item.taxableAmount)}
                    </td>
                    <td className="p-3 text-right font-mono text-zinc-700">
                      {item.igstAmount > 0 ? (
                        <span>IGST: {formatCurrency(item.igstAmount)}</span>
                      ) : (
                        <span>CGST: {formatCurrency(item.cgstAmount)} + SGST: {formatCurrency(item.sgstAmount)}</span>
                      )}
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-zinc-900">
                      {formatCurrency(item.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tax Calculation & Grand Total Breakdown */}
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 pt-2 border-t border-zinc-200">
            <div className="space-y-1.5 max-w-md">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono block">
                Total Amount In Words
              </span>
              <p className="text-xs font-bold text-zinc-900 leading-relaxed font-mono">
                {invoice.amountInWords}
              </p>
              <div className="pt-2 text-[10px] text-zinc-500 font-mono leading-normal">
                • Electronic Commerce Operator / SaaS tournament infrastructure.<br />
                • Valid Tax Invoice under Rule 46 of Central Goods & Services Tax (CGST) Rules.
              </div>
            </div>

            <div className="w-full sm:w-72 space-y-2 text-xs font-mono bg-zinc-50 p-4 rounded-xl border border-zinc-200">
              <div className="flex justify-between text-zinc-600">
                <span>Taxable Subtotal:</span>
                <span className="font-semibold text-zinc-900">{formatCurrency(invoice.subtotalTaxable)}</span>
              </div>
              {invoice.totalIgst > 0 ? (
                <div className="flex justify-between text-zinc-600">
                  <span>Integrated GST (IGST 18%):</span>
                  <span className="font-semibold text-zinc-900">{formatCurrency(invoice.totalIgst)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between text-zinc-600">
                    <span>Central GST (CGST 9%):</span>
                    <span className="font-semibold text-zinc-900">{formatCurrency(invoice.totalCgst)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-600">
                    <span>State GST (SGST 9%):</span>
                    <span className="font-semibold text-zinc-900">{formatCurrency(invoice.totalSgst)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-base font-black text-black border-t border-zinc-300 pt-2">
                <span>Grand Total:</span>
                <span className="text-emerald-700 font-black">{formatCurrency(invoice.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Digital Signatory Footer */}
          <div className="pt-5 border-t border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-xs text-zinc-500 font-mono">
            <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <ShieldCheck className="h-4 w-4" />
              <span>Digitally Authenticated Tax Invoice • System Generated</span>
            </div>
            <div className="text-right">
              <span className="font-bold text-zinc-900 block">
                For SkullBreaker Esports India
              </span>
              <span className="text-[10px] text-zinc-500">Authorized Signatory</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
