import { describe, it, expect } from "vitest";
import crypto from "crypto";

// Security verification function mimicking /api/register/verify-payment HMAC validation
function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(body.toString())
    .digest("hex");
  return expectedSignature === signature;
}

describe("Security & Webhook Signature Verification", () => {
  const secret = "test_webhook_secret_key_12345";
  const orderId = "order_EKfLvu9SfHZZ12";
  const paymentId = "pay_29PSczqpVJgX1e";

  it("should validate legitimate HMAC-SHA256 signatures", () => {
    const validSignature = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const isValid = verifyRazorpaySignature(
      orderId,
      paymentId,
      validSignature,
      secret
    );
    expect(isValid).toBe(true);
  });

  it("should reject tampered or forged signatures", () => {
    const forgedSignature = "0123456789abcdef0123456789abcdef0123456789abcdef";
    const isValid = verifyRazorpaySignature(
      orderId,
      paymentId,
      forgedSignature,
      secret
    );
    expect(isValid).toBe(false);
  });

  it("should reject signatures generated with incorrect secret keys", () => {
    const badSecretSignature = crypto
      .createHmac("sha256", "wrong_secret_key")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const isValid = verifyRazorpaySignature(
      orderId,
      paymentId,
      badSecretSignature,
      secret
    );
    expect(isValid).toBe(false);
  });

  it("should reject signatures if orderId or paymentId is modified", () => {
    const validSignature = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const isValid = verifyRazorpaySignature(
      "order_TAMPERED",
      paymentId,
      validSignature,
      secret
    );
    expect(isValid).toBe(false);
  });
});

