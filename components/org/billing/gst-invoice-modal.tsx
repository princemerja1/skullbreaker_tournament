"use client";

import { useState } from "react";
import { Printer, Download, X, Building2, CheckCircle2, Shield, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GSTInvoiceData } from "@/lib/invoice-generator";
import { formatCurrency } from "@/lib/utils";

interface GSTInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: GSTInvoiceData | null;
}

export function GSTInvoiceModal({ isOpen, onClose, invoice }: GSTInvoiceModalProps) {
  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto font-sans print:p-0 print:bg-white print:static">
      {/* Container */}
      <div className="relative w-full max-w-4xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden print:border-none print:shadow-none print:w-full print:max-w-none print:rounded-none print:bg-white print:text-black">
        {/* Top Control Bar (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/60 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-brand" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white font-mono">
              Tax Invoice Preview ({invoice.invoiceNumber})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handlePrint}
              className="bg-brand hover:bg-brand-hover text-white text-xs font-bold gap-1.5 h-8.5 rounded-xl shadow-md shadow-brand/20"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save as PDF
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Tax Invoice Document Body */}
        <div className="p-6 sm:p-10 space-y-8 bg-zinc-950 text-zinc-200 print:bg-white print:text-black print:p-8 print:space-y-6">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6 print:border-zinc-300">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-black tracking-tight text-white print:text-black uppercase">
                  SKULL<span className="text-brand">BREAKER</span>
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-zinc-900 text-zinc-300 border border-zinc-800 print:bg-zinc-100 print:text-black print:border-zinc-300">
                  TAX INVOICE
                </span>
              </div>
              <p className="text-xs text-zinc-400 print:text-zinc-600 mt-1">
                {invoice.seller.name}
              </p>
              <p className="text-[11px] text-zinc-500 print:text-zinc-500 font-mono">
                {invoice.seller.address}, {invoice.seller.cityStateZip}
              </p>
            </div>

            <div className="text-left sm:text-right space-y-1 text-xs font-mono">
              <div className="text-sm font-bold text-white print:text-black">
                {invoice.invoiceNumber}
              </div>
              <div className="text-zinc-400 print:text-zinc-700">
                Invoice Date: <strong className="text-zinc-200 print:text-black">{invoice.invoiceDate}</strong>
              </div>
              <div className="text-zinc-400 print:text-zinc-700">
                Payment Status: <span className="text-emerald-400 print:text-emerald-700 font-bold uppercase">{invoice.status}</span>
              </div>
            </div>
          </div>

          {/* Supplier & Customer GST Info Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/80 print:bg-zinc-50 print:border-zinc-200 text-xs">
            {/* Seller */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 print:text-zinc-600 font-mono">
                Supplier Details
              </span>
              <h4 className="font-bold text-white print:text-black text-sm">
                {invoice.seller.name}
              </h4>
              <p className="text-[11px] text-zinc-400 print:text-zinc-600 font-mono">
                GSTIN: <strong className="text-zinc-200 print:text-black">{invoice.seller.gstin}</strong>
              </p>
              <p className="text-[11px] text-zinc-400 print:text-zinc-600 font-mono">
                PAN: {invoice.seller.pan} • SAC: {invoice.seller.sacCode}
              </p>
              <p className="text-[11px] text-zinc-400 print:text-zinc-600 font-mono">
                Email: {invoice.seller.email} • Website: {invoice.seller.website}
              </p>
            </div>

            {/* Buyer */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 print:text-zinc-600 font-mono">
                Billed To (Organization / Client)
              </span>
              <h4 className="font-bold text-white print:text-black text-sm">
                {invoice.buyer.orgName}
              </h4>
              <p className="text-[11px] text-zinc-400 print:text-zinc-600 font-mono text-brand print:text-black">
                Portal: https://{invoice.buyer.subdomain}
              </p>
              <p className="text-[11px] text-zinc-400 print:text-zinc-600 font-mono">
                GSTIN: {invoice.buyer.gstin}
              </p>
              <p className="text-[11px] text-zinc-400 print:text-zinc-600 font-mono">
                Email: {invoice.buyer.contactEmail} • Phone: {invoice.buyer.contactPhone}
              </p>
              <p className="text-[11px] text-zinc-400 print:text-zinc-600 font-mono">
                UTR / Reference: <strong className="text-emerald-400 print:text-emerald-700">{invoice.utrNumber}</strong>
              </p>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/60 print:bg-zinc-100 print:border-zinc-300 font-mono text-[11px] uppercase tracking-wider text-zinc-400 print:text-zinc-700">
                  <th className="p-3">#</th>
                  <th className="p-3">Description of Services</th>
                  <th className="p-3">SAC</th>
                  <th className="p-3 text-center">Qty (Passes)</th>
                  <th className="p-3 text-right">Taxable Value</th>
                  <th className="p-3 text-right">GST (18%)</th>
                  <th className="p-3 text-right">Total (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 print:divide-zinc-200 font-sans">
                {invoice.items.map((item) => (
                  <tr key={item.itemNumber} className="hover:bg-zinc-900/20">
                    <td className="p-3 font-mono text-zinc-400">{item.itemNumber}</td>
                    <td className="p-3 font-medium text-white print:text-black max-w-sm">
                      {item.description}
                    </td>
                    <td className="p-3 font-mono text-zinc-400">{item.sacCode}</td>
                    <td className="p-3 text-center font-mono font-bold text-white print:text-black">
                      {item.credits}
                    </td>
                    <td className="p-3 text-right font-mono text-zinc-300 print:text-black">
                      {formatCurrency(item.taxableAmount)}
                    </td>
                    <td className="p-3 text-right font-mono text-zinc-300 print:text-black">
                      {item.igstAmount > 0 ? (
                        <span>IGST: {formatCurrency(item.igstAmount)}</span>
                      ) : (
                        <span>CGST: {formatCurrency(item.cgstAmount)} + SGST: {formatCurrency(item.sgstAmount)}</span>
                      )}
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-white print:text-black">
                      {formatCurrency(item.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tax Calculation & Grand Total Breakdown */}
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 pt-2 border-t border-zinc-800 print:border-zinc-300">
            <div className="space-y-1.5 max-w-md">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 print:text-zinc-600 font-mono">
                Total Amount In Words
              </span>
              <p className="text-xs font-bold text-zinc-200 print:text-black leading-relaxed font-mono">
                {invoice.amountInWords}
              </p>
              <div className="pt-2 text-[11px] text-zinc-500 print:text-zinc-600 font-mono">
                • Supply of Online Tournament Software & Hosting Infrastructure.<br />
                • 100% compliant with Indian Goods & Services Tax (GST) Act.
              </div>
            </div>

            <div className="w-full sm:w-72 space-y-2 text-xs font-mono">
              <div className="flex justify-between text-zinc-400 print:text-zinc-700">
                <span>Taxable Subtotal:</span>
                <span>{formatCurrency(invoice.subtotalTaxable)}</span>
              </div>
              {invoice.totalIgst > 0 ? (
                <div className="flex justify-between text-zinc-400 print:text-zinc-700">
                  <span>Integrated GST (IGST 18%):</span>
                  <span>{formatCurrency(invoice.totalIgst)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between text-zinc-400 print:text-zinc-700">
                    <span>Central GST (CGST 9%):</span>
                    <span>{formatCurrency(invoice.totalCgst)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400 print:text-zinc-700">
                    <span>State GST (SGST 9%):</span>
                    <span>{formatCurrency(invoice.totalSgst)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-base font-bold text-white print:text-black border-t border-zinc-800 print:border-zinc-300 pt-2">
                <span>Grand Total:</span>
                <span className="text-emerald-400 print:text-black">{formatCurrency(invoice.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Authorized Signature & Verification Badge */}
          <div className="pt-6 border-t border-zinc-800 print:border-zinc-300 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-xs text-zinc-500 font-mono">
            <div className="flex items-center gap-2 text-emerald-400 print:text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>Digitally Authenticated Tax Invoice • No Physical Signature Required</span>
            </div>
            <div className="text-right">
              <span className="font-bold text-white print:text-black block">
                For SkullBreaker Esports India
              </span>
              <span className="text-[10px] text-zinc-500">Authorized Signatory</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
