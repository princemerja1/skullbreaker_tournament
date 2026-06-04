import crypto from "crypto";

export interface PhonePeConfig {
  merchantId: string;
  saltKey: string;
  saltIndex: string;
  host: string;
}

export function getPhonePeConfig(): PhonePeConfig {
  // Use environment variables or fallback to official UAT sandbox testing credentials
  const merchantId = process.env.PHONEPE_MERCHANT_ID || "PGTESTPAYUAT";
  const saltKey = process.env.PHONEPE_SALT_KEY || "099eb0cd-02cf-4e2a-8aca-3e6c6aff0399";
  const saltIndex = process.env.PHONEPE_SALT_INDEX || "1";
  const host = process.env.PHONEPE_HOST || "https://api-preprod.phonepe.com/apis/pg-sandbox";

  return { merchantId, saltKey, saltIndex, host };
}

export function generateChecksum(payloadBase64: string, endpoint: string, saltKey: string, saltIndex: string): string {
  const data = payloadBase64 + endpoint + saltKey;
  const hash = crypto.createHash("sha256").update(data).digest("hex");
  return `${hash}###${saltIndex}`;
}

export async function createPhonePePayment(
  amountPaise: number,
  merchantTransactionId: string,
  teamName: string,
  whatsapp: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  const { merchantId, saltKey, saltIndex, host } = getPhonePeConfig();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const payload = {
    merchantId,
    merchantTransactionId,
    merchantUserId: `USR_${merchantTransactionId}`,
    amount: amountPaise,
    redirectUrl: `${appUrl}/api/phonepe/callback`,
    redirectMode: "POST",
    callbackUrl: `${appUrl}/api/phonepe/webhook`,
    mobileNumber: whatsapp.replace(/\D/g, "").slice(-10),
    paymentInstrument: {
      type: "PAY_PAGE",
    },
  };

  try {
    const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64");
    const endpoint = "/pg/v1/pay";
    const checksum = generateChecksum(payloadBase64, endpoint, saltKey, saltIndex);

    const response = await fetch(`${host}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-VERIFY": checksum,
      },
      body: JSON.stringify({ request: payloadBase64 }),
    });

    const data = await response.json();

    if (data.success && data.data?.instrumentResponse?.redirectInfo?.url) {
      return {
        success: true,
        url: data.data.instrumentResponse.redirectInfo.url,
      };
    }

    return {
      success: false,
      error: data.message || "Failed to initiate payment with PhonePe",
    };
  } catch (err) {
    console.error("createPhonePePayment error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Internal request error",
    };
  }
}

export function verifyPhonePeChecksum(
  responseBase64: string,
  xVerify: string
): boolean {
  const { saltKey, saltIndex } = getPhonePeConfig();
  const data = responseBase64 + saltKey;
  const hash = crypto.createHash("sha256").update(data).digest("hex");
  const expected = `${hash}###${saltIndex}`;
  return expected === xVerify;
}

export async function checkPhonePeStatus(
  merchantTransactionId: string
): Promise<{ success: boolean; code?: string; paymentId?: string; error?: string }> {
  const { merchantId, saltKey, saltIndex, host } = getPhonePeConfig();
  const endpoint = `/pg/v1/status/${merchantId}/${merchantTransactionId}`;

  try {
    // Checksum for status check uses the endpoint + saltKey
    const dataToHash = endpoint + saltKey;
    const hash = crypto.createHash("sha256").update(dataToHash).digest("hex");
    const checksum = `${hash}###${saltIndex}`;

    const response = await fetch(`${host}${endpoint}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-VERIFY": checksum,
        "X-MERCHANT-ID": merchantId,
      },
    });

    const data = await response.json();

    if (data.success && data.code === "PAYMENT_SUCCESS") {
      return {
        success: true,
        code: data.code,
        paymentId: data.data?.transactionId || merchantTransactionId,
      };
    }

    return {
      success: false,
      code: data.code,
      error: data.message || "Payment status not successful",
    };
  } catch (err) {
    console.error("checkPhonePeStatus error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Internal status check error",
    };
  }
}
