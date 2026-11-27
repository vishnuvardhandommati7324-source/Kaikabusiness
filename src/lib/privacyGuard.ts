export function detectOffPlatformContact(text: string): string | null {
  const phoneRegex = /(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/;
  const upiRegex = /\b[\w.-]+@(okhdfcbank|okaxis|okicici|oksbi|ybl|upi|paytm|ibl)\b/i;
  const emailRegex = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

  if (phoneRegex.test(text)) {
    return "Privacy Guard: Phone number sharing is blocked to keep your collaboration covered by Kaika Escrow.";
  }
  if (upiRegex.test(text)) {
    return "Privacy Guard: Direct UPI ID sharing is blocked. All payouts settle through Kaika Escrow.";
  }
  if (emailRegex.test(text)) {
    return "Privacy Guard: Off-platform email sharing is blocked during active negotiation.";
  }
  return null;
}
