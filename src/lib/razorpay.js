let loader;

export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  loader ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Razorpay checkout could not load"));
    script.onerror = () => reject(new Error("Could not load Razorpay checkout. Check your internet connection."));
    document.body.appendChild(script);
  });
  return loader;
}
