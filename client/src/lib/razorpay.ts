import { apiRequest } from "./queryClient";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, handler: (response: any) => void) => void;
    };
  }
}

export interface RazorpayCheckoutParams {
  planId?: string;
  amountPaise?: number;
  prefill?: {
    name?: string | null;
    email?: string | null;
  };
  onSuccess: (result: { orderId: string; paymentId: string }) => void;
  onError: (message: string) => void;
  onDismiss?: () => void;
}

async function ensureRazorpayScriptLoaded(): Promise<boolean> {
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      setTimeout(() => resolve(Boolean(window.Razorpay)), 2500);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function startRazorpayCheckout({
  planId = "lifetime_premium",
  amountPaise = 10000,
  prefill,
  onSuccess,
  onError,
  onDismiss,
}: RazorpayCheckoutParams): Promise<void> {
  const loaded = await ensureRazorpayScriptLoaded();
  if (!loaded || !window.Razorpay) {
    onError("Unable to load Razorpay Checkout script. Please check your connection.");
    return;
  }

  let orderRes: Response;
  try {
    orderRes = await apiRequest("POST", "/api/create-order", {
      planId,
      amount: amountPaise,
      currency: "INR",
    });
  } catch (err: any) {
    onError(err?.message || "Failed to initiate payment order.");
    return;
  }

  const orderData = await orderRes.json();
  if (!orderRes.ok) {
    onError(orderData?.error || "Failed to create Razorpay order.");
    return;
  }

  const key = import.meta.env.VITE_RAZORPAY_KEY_ID || orderData.key_id;
  if (!key) {
    onError("Razorpay public key is missing.");
    return;
  }

  const options = {
    key,
    amount: orderData.amount,
    currency: orderData.currency || "INR",
    name: "Ascension Protocol",
    description: "Lifetime Monarch Access",
    order_id: orderData.order_id,
    prefill: {
      name: prefill?.name || undefined,
      email: prefill?.email || undefined,
    },
    theme: {
      color: "#eab308",
    },
    modal: {
      ondismiss: () => {
        onDismiss?.();
      },
    },
    handler: async (response: {
      razorpay_payment_id: string;
      razorpay_order_id: string;
      razorpay_signature: string;
    }) => {
      try {
        const verifyRes = await apiRequest("POST", "/api/verify-payment", {
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_signature: response.razorpay_signature,
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData?.success) {
          onError(verifyData?.error || "Payment verification failed.");
          return;
        }
        onSuccess({
          orderId: response.razorpay_order_id,
          paymentId: response.razorpay_payment_id,
        });
      } catch (err: any) {
        onError(err?.message || "Failed to verify payment with server.");
      }
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.on("payment.failed", (response: any) => {
    const msg =
      response?.error?.description ||
      response?.error?.reason ||
      "Payment failed. Please try again.";
    onError(msg);
  });
  rzp.open();
}
