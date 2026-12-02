// Sent on a full refund, whatever Stripe's own receipt settings are: the buyer
// needs to know their ticket no longer gets them in, not just that money moved.
const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const money = (cents: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);

export function ticketRefundedHtml({
  name,
  jamName,
  jamUrl,
  amountCents,
  currency,
  stillLeading,
}: {
  name: string | null;
  jamName: string;
  jamUrl: string;
  amountCents: number;
  currency: string;
  stillLeading: boolean;
}) {
  const greeting = name ? `Hi ${escapeHtml(name)},` : "Hi,";
  const after = stillLeading
    ? "You're still on the guest list as a leader, so your free leader ticket gets you in."
    : "Your ticket has been cancelled, so it won't get you in at the door.";
  return `<!DOCTYPE html>
<html>
<body style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#18181b;padding:32px 16px">
  <p style="font-size:15px;color:#52525b">${greeting}</p>
  <h1 style="font-size:22px;font-weight:700;margin-bottom:8px">Your refund for ${escapeHtml(jamName)}</h1>
  <p style="font-size:15px;line-height:1.6;color:#52525b">
    We've refunded ${money(amountCents, currency)} to the card you paid with. It can take 5–10 business days to show on your statement.
  </p>
  <p style="font-size:15px;line-height:1.6;color:#52525b">${after}</p>
  <a href="${escapeHtml(jamUrl)}"
     style="display:inline-block;margin-top:24px;background-color:#f59e0b;color:#fff;font-weight:600;font-size:14px;padding:10px 20px;border-radius:8px;text-decoration:none">
    View event
  </a>
  <p style="margin-top:32px;font-size:13px;color:#a1a1aa">Questions? Reply to this email. · SingJam · Music. Community. Love.</p>
</body>
</html>`;
}
