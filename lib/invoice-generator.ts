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
    pan: string;
    sacCode: string;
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
    gstin?: string;
    billingAddress?: string;
    state?: string;
    stateCode?: string;
  };

  // Itemized Line Items
  items: {
    itemNumber: number;
    description: string;
    sacCode: string;
    credits: number;
    unitPrice: number;
    taxableAmount: number;
    cgstRate: number;
    cgstAmount: number;
    sgstRate: number;
    sgstAmount: number;
    igstRate: number;
    igstAmount: number;
    totalAmount: number;
  }[];

  // Totals
  subtotalTaxable: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalTax: number;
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
    buyer_gstin?: string;
    buyer_state?: string;
  }
): GSTInvoiceData {
  const txDate = new Date(transaction.created_at);
  const year = txDate.getFullYear();
  const shortId = transaction.id.slice(0, 8).toUpperCase();
  const invoiceNumber = `SKB-INV-${year}-${shortId}`;

  const totalAmount = transaction.amount_inr || 0;
  
  // 18% GST (9% CGST + 9% SGST for intra-state Gujarat, or 18% IGST for other states)
  // Taxable Value calculation: Amount / 1.18
  const taxableAmount = Math.round((totalAmount / 1.18) * 100) / 100;
  const totalGst = Math.round((totalAmount - taxableAmount) * 100) / 100;

  const billingInfo = ((org.features as any)?.billing_info) || {};
  const buyerLegalName = org.legal_name || billingInfo.legal_name || org.name;
  const buyerGstin = org.buyer_gstin || billingInfo.buyer_gstin || "Unregistered / Consumer";
  const buyerBillingAddress = org.billing_address || billingInfo.billing_address || "Campus / Clan Esports Headquarters";
  const buyerState = org.buyer_state || billingInfo.buyer_state || "Gujarat";
  const isGujaratState = buyerState.toLowerCase().includes("gujarat") || (org.buyer_state || "").toLowerCase().includes("gujarat");

  const cgstAmount = isGujaratState ? Math.round((totalGst / 2) * 100) / 100 : 0;
  const sgstAmount = isGujaratState ? Math.round((totalGst / 2) * 100) / 100 : 0;
  const igstAmount = isGujaratState ? 0 : totalGst;

  const credits = Math.max(transaction.credits_delta, 1);
  const unitPrice = Math.round((taxableAmount / credits) * 100) / 100;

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
    paymentMethod: (transaction as any).payment_method || "UPI / Direct Bank Transfer",
    utrNumber: transaction.payment_utr || "N/A",
    status: transaction.status === "completed" ? "PAID" : transaction.status.toUpperCase(),

    seller: {
      name: "SkullBreaker Esports India",
      brand: "SkullBreaker Tournament Platform",
      address: "Plot 14, High-Tech Gaming Hub, SG Highway",
      cityStateZip: "Ahmedabad, Gujarat - 380054",
      country: "India",
      gstin: "24AABCS1429B1Z8",
      pan: "AABCS1429B",
      sacCode: "998439", // Other online game / software services
      email: "billing@skullbreaker.in",
      phone: "+91 97247 68500",
      website: "https://org.skullbreaker.in",
    },

    buyer: {
      orgName: org.name,
      legalName: buyerLegalName,
      subdomain: `${org.slug}.skullbreaker.in`,
      contactEmail: org.contact_email || "N/A",
      contactPhone: org.contact_phone || "N/A",
      gstin: buyerGstin,
      billingAddress: buyerBillingAddress,
      state: buyerState,
      stateCode: isGujaratState ? "24" : "99",
    },

    items: [
      {
        itemNumber: 1,
        description: itemDescription,
        sacCode: "998439",
        credits,
        unitPrice,
        taxableAmount,
        cgstRate: isGujaratState ? 9 : 0,
        cgstAmount,
        sgstRate: isGujaratState ? 9 : 0,
        sgstAmount,
        igstRate: isGujaratState ? 0 : 18,
        igstAmount,
        totalAmount,
      },
    ],

    subtotalTaxable: taxableAmount,
    totalCgst: cgstAmount,
    totalSgst: sgstAmount,
    totalIgst: igstAmount,
    totalTax: totalGst,
    grandTotal: totalAmount,
    amountInWords: numberToIndianWords(totalAmount),
  };
}
