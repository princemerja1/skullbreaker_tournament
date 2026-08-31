"use client";

import { useState } from "react";
import { OrgWalletOverview } from "./org-wallet-overview";
import { PrepaidPlansGrid } from "./prepaid-plans-grid";
import { TopUpModal } from "./topup-modal";
import { CreditLedgerTable } from "./credit-ledger-table";
import { OrgBillingProfileForm } from "./org-billing-profile-form";
import type { OrgWallet, OrgCreditTransaction, PrepaidPlan, Organization } from "@/types/org";

interface OrgBillingClientProps {
  orgSlug: string;
  wallet: OrgWallet | null;
  plans: PrepaidPlan[];
  transactions: OrgCreditTransaction[];
  platformUpiId: string;
  org?: Organization;
}

export function OrgBillingClient({
  orgSlug,
  wallet,
  plans,
  transactions,
  platformUpiId,
  org,
}: OrgBillingClientProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PrepaidPlan | null>(null);

  const handleSelectPlan = (plan: PrepaidPlan) => {
    setSelectedPlan(plan);
    setIsModalOpen(true);
  };

  const handleOpenGeneralTopUp = () => {
    const defaultPlan = plans.find((p) => p.id === "pro_pack") || plans[0] || null;
    setSelectedPlan(defaultPlan);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-8 font-sans">
      {/* Wallet Balance Hero */}
      <OrgWalletOverview wallet={wallet} onOpenTopUp={handleOpenGeneralTopUp} />

      {/* Available Plans */}
      <PrepaidPlansGrid plans={plans} onSelectPlan={handleSelectPlan} />

      {/* Organization GST & Billing Profile */}
      <OrgBillingProfileForm orgSlug={orgSlug} org={org} />

      {/* Credit History Ledger with GST Tax Invoices */}
      <CreditLedgerTable transactions={transactions} org={org} />

      {/* Scan & Pay Modal */}
      <TopUpModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        orgSlug={orgSlug}
        selectedPlan={selectedPlan}
        platformUpiId={platformUpiId}
      />
    </div>
  );
}
