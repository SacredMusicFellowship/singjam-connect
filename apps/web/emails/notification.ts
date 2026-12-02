// The email twin of an in-app notification. Titles carry member names, which
// members type, so everything is escaped.
const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function notificationEmailHtml({ title, body, url }: { title: string; body?: string | null; url: string }) {
  return `<!DOCTYPE html>
<html>
<body style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#18181b;padding:32px 16px">
  <h1 style="font-size:20px;font-weight:700;margin-bottom:8px">${escapeHtml(title)}</h1>
  ${body ? `<p style="font-size:15px;line-height:1.6;color:#52525b">${escapeHtml(body)}</p>` : ""}
  <a href="${escapeHtml(url)}"
     style="display:inline-block;margin-top:24px;background-color:#f59e0b;color:#fff;font-weight:600;font-size:14px;padding:10px 20px;border-radius:8px;text-decoration:none">
    Open in SingJam
  </a>
  <p style="margin-top:32px;font-size:13px;color:#a1a1aa">SingJam · Music. Community. Love.</p>
</body>
</html>`;
}
