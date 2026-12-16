import { OTP } from "@revanta/constants";

/**
 * The email with the 6-digit login code.
 * There is a plain-text version too, for email apps that don't show HTML.
 * The code is only digits, so it is safe to put inside the HTML.
 */
export function loginCodeEmail(code: string) {
  const minutes = OTP.TTL_SECONDS / 60;

  const subject = `${code} is your Re-Vanta login code`;

  const text = [
    `Your Re-Vanta login code is: ${code}`,
    ``,
    `It works for ${minutes} minutes. Don't share it with anyone.`,
    `Re-Vanta will never ask you for this code on a call or WhatsApp.`,
    ``,
    `If you didn't try to log in, you can ignore this email.`,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#fcf8eb;font-family:Arial,Helvetica,sans-serif;color:#102c18;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border:1px solid #e4e2d4;border-radius:16px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#1f5a24;">Re-Vanta</p>
                <p style="margin:0 0 8px;font-size:16px;">Your login code is:</p>
                <p style="margin:0 0 24px;font-size:34px;font-weight:bold;letter-spacing:8px;color:#1f5a24;">${code}</p>
                <p style="margin:0 0 8px;font-size:14px;color:#56635a;">It works for ${minutes} minutes. Don't share it with anyone.</p>
                <p style="margin:0 0 8px;font-size:14px;color:#56635a;">Re-Vanta will never ask you for this code on a call or WhatsApp.</p>
                <p style="margin:24px 0 0;font-size:13px;color:#56635a;">If you didn't try to log in, you can ignore this email.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}
