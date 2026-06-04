declare module "razorpay" {
  interface RazorpayInstance {
    orders: {
      create(params: {
        amount: number;
        currency: string;
        receipt?: string;
        notes?: Record<string, string>;
      }): Promise<{ id: string; amount: number; currency: string }>;
    };
  }

  export default class Razorpay {
    constructor(config: { key_id: string; key_secret: string });
    orders: RazorpayInstance["orders"];
  }
}
