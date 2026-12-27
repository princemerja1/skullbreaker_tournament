import { branding } from "@/config/branding";
import type { OrgCreditTransaction, Organization } from "@/types/org";

export interface GSTInvoiceData {
  invoiceNumber: string;
  invoiceDate: string;
  paymentDate: string;
  paymentMethod: string;
  utrNumber?: string | null;
  status: string;

  // Seller Details
  seller: {
    name: string;
    brand: string;
    address: string;
    cityStateZip: string;
    country: string;
    gstin: string;
    pan?: string;
    email: string;
    phone: string;
    website: string;
  };

  // Buyer Details
  buyer: {
    orgName: string;
    legalName?: string;
    subdomain: string;
    contactEmail: string;
    contactPhone?: string;
    billingAddress?: string;
    state?: string;
  };

  // Itemized Line Items
  items: {
    itemNumber: number;
    description: string;
    credits: number;
    unitPrice: number;
    totalAmount: number;
  }[];

  // Totals
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  amountInWords: string;
}

// Convert number to Indian Currency Words
export function numberToIndianWords(num: number): string {
  const rounded = Math.round(num);
  if (rounded === 0) return "Zero Rupees Only";

  const a = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function inWords(n: number): string {
    if (n === 0) return "";
    if (n < 20) return a[n] + " ";
    if (n < 100) return b[Math.floor(n / 10)] + " " + a[n % 10] + " ";
    if (n < 1000) return a[Math.floor(n / 100)] + " Hundred " + inWords(n % 100);
    if (n < 100000) return inWords(Math.floor(n / 1000)) + "Thousand " + inWords(n % 1000);
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + "Lakh " + inWords(n % 100000);
    return inWords(Math.floor(n / 10000000)) + "Crore " + inWords(n % 10000000);
  }

  const result = inWords(rounded).replace(/\s+/g, " ").trim();
  return `INR ${result} Rupees Only`;
}

export function generateGSTInvoiceData(
  transaction: OrgCreditTransaction,
  org: Partial<Organization> & {
    name: string;
    slug: string;
    billing_address?: string;
    legal_name?: string;
    buyer_state?: string;
  }
): GSTInvoiceData {
  const txDate = new Date(transaction.created_at);
  const year = txDate.getFullYear();
  const shortId = transaction.id.slice(0, 8).toUpperCase();
  const invoiceNumber = `SPR-REC-${year}-${shortId}`;

  const totalAmount = transaction.amount_inr || 0;

  const billingInfo = ((org.features as any)?.billing_info) || {};
  const buyerLegalName = org.legal_name || billingInfo.legal_name || org.name;
  const buyerBillingAddress = org.billing_address || billingInfo.billing_address || "Campus / Clan Esports Headquarters";
  const buyerState = org.buyer_state || billingInfo.buyer_state || "India";

  const credits = Math.max(transaction.credits_delta, 1);
  const unitPrice = Math.round((totalAmount / credits) * 100) / 100;

  let passTitle = `Prepaid Tournament Hosting Passes (${credits} Credits)`;
  if (credits === 1 || transaction.plan_id === "1_credit") {
    passTitle = "Single Tournament Pass (1 Credit)";
  } else if (credits === 3 || transaction.plan_id === "3_credits") {
    passTitle = "Weekend Cup Series Pack (3 Credits)";
  } else if (credits === 5 || transaction.plan_id === "5_credits") {
    passTitle = "Monthly Scrims Pack (5 Credits - Save 25%)";
  } else if (credits === 10 || transaction.plan_id === "10_credits") {
    passTitle = "Full League Season Pack (10 Credits - Save 25%)";
  }
  const itemDescription = `${passTitle} — White-Label Subdomain, Live OBS Overlays & Automated Points Engine`;

  return {
    invoiceNumber,
    invoiceDate: txDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    paymentDate: txDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    paymentMethod: (transaction as any).payment_method || "UPI Direct Transfer",
    utrNumber: transaction.payment_utr || "N/A",
    status: transaction.status === "completed" ? "PAID" : transaction.status.toUpperCase(),

    seller: {
      name: branding.appName,
      brand: branding.organization.name,
      address: branding.organization.address || "CHARUSAT Campus, Changa",
      cityStateZip: "Anand, Gujarat 388421",
      country: "India",
      gstin: branding.organization.gstin || "Not Applicable (University Event Committee)",
      email: branding.organization.supportEmail,
      phone: branding.organization.supportPhone || "+91 2697 265011",
      website: `${branding.urls.appUrl.replace(/\/$/, "")}/org`,
    },

    buyer: {
      orgName: org.name,
      legalName: buyerLegalName,
      subdomain: `${org.slug}.${branding.urls.hubDomain}`,
      contactEmail: org.contact_email || "N/A",
      contactPhone: org.contact_phone || "N/A",
      billingAddress: buyerBillingAddress,
      state: buyerState,
    },

    items: [
      {
        itemNumber: 1,
        description: itemDescription,
        credits,
        unitPrice,
        totalAmount,
      },
    ],

    subtotal: totalAmount,
    taxAmount: 0, // No GST charged (0%)
    grandTotal: totalAmount,
    amountInWords: numberToIndianWords(totalAmount),
  };
}
