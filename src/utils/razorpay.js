/**
 * Razorpay Checkout (https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/).
 * The script is loaded once, on first use.
 *
 *   const result = await openRazorpayCheckout({ key, subscription_id | order_id, ... });
 *   // → { razorpay_payment_id, razorpay_subscription_id | razorpay_order_id, razorpay_signature }
 *
 * Rejects with { cancelled: true } when the person closes Checkout, or with the
 * payment's error when it fails. Always verify the result on the backend.
 */
const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
let loading = null;

export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT_URL;
    s.async = true;
    s.onload = () => resolve(window.Razorpay);
    s.onerror = () => {
      loading = null;
      reject(new Error('Could not load Razorpay. Check your connection and try again.'));
    };
    document.body.appendChild(s);
  });
  return loading;
}

export async function openRazorpayCheckout(options) {
  const Razorpay = await loadRazorpay();
  return new Promise((resolve, reject) => {
    let settled = false;
    const rzp = new Razorpay({
      theme: { color: '#00524a' },
      ...options,
      handler: (response) => {
        settled = true;
        resolve(response);
      },
      modal: {
        ondismiss: () => {
          if (!settled) reject(Object.assign(new Error('Payment cancelled'), { cancelled: true }));
        },
        ...(options.modal || {}),
      },
    });
    // A failed attempt keeps Checkout open (it shows the reason and lets the
    // person retry); only closing it rejects.
    rzp.open();
  });
}

/**
 * Pay a backend-created Razorpay order with Checkout.
 * `init` is what the backend's /initiate returned: { paymentId, checkout: { keyId, orderId, … } }.
 * `method` (upi | card | netbanking | wallet) opens Checkout on that method.
 * Resolves to the fields the backend's /complete expects.
 */
export async function checkoutPayment(init, method) {
  const c = init.checkout;
  const res = await openRazorpayCheckout({
    key: c.keyId,
    order_id: c.orderId,
    amount: c.amountInPaise,
    currency: c.currency || 'INR',
    name: c.name,
    description: c.description,
    prefill: { ...(c.prefill || {}), ...(method ? { method } : {}) },
  });
  return {
    paymentId: String(init.paymentId),
    razorpayOrderId: res.razorpay_order_id,
    razorpayPaymentId: res.razorpay_payment_id,
    razorpaySignature: res.razorpay_signature,
  };
}
