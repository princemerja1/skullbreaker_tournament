"use client";

import { useState, useTransition } from "react";
import { Check, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { verifyPayment } from "@/app/actions/v2-admin";

interface VerifyPaymentActionProps {
  teamId: string;
}

export function VerifyPaymentAction({ teamId }: VerifyPaymentActionProps) {
  const [isPending, startTransition] = useTransition();
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);

  const handleAction = (action: "approve" | "reject") => {
    setActionType(action);
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("teamId", teamId);
        formData.append("action", action);
        await verifyPayment(formData);
      } catch (err: any) {
        console.error("Failed to verify payment:", err);
        alert(`Failed to ${action} payment: ` + (err?.message || "Network/Server error. Please check browser extensions or connection."));
      } finally {
        setActionType(null);
      }
    });
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        disabled={isPending}
        onClick={() => handleAction("approve")}
        className="h-8 px-2 bg-green-600 hover:bg-green-500 text-white"
        title="Approve Payment"
      >
        {isPending && actionType === "approve" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Check className="h-4 w-4" />
        )}
      </Button>
      <Button
        type="button"
        size="sm"
        disabled={isPending}
        onClick={() => handleAction("reject")}
        className="h-8 px-2 bg-zinc-800 hover:bg-red-600 text-white"
        title="Reject Payment"
      >
        {isPending && actionType === "reject" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <X className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
