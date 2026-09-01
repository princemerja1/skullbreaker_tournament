"use client";

import { Printer, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { GSTInvoiceData } from "@/lib/invoice-generator";

interface Props {
  invoice: GSTInvoiceData;
}

export function GSTInvoicePrintView({ invoice }: Props) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <Button
      onClick={handlePrint}
      className="bg-brand hover:bg-brand-hover text-white text-xs font-bold gap-2 h-9 rounded-xl shadow-md shadow-brand/20 font-mono"
    >
      <Printer className="h-4 w-4" /> Print / Save as PDF
    </Button>
  );
}
