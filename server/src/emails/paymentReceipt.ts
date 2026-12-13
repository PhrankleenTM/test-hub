// payment receipt email content
export function paymentReceiptTemplate(
  fullName: string,
  description: string,
  amountKobo: number,
  reference: string
) {
  const amount = (amountKobo / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 });
  return {
    subject: 'Your TestHub payment receipt',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">Thank you, ${fullName}</h2>
        <p style="color: #475569;">We received your payment.</p>
        <table style="margin-top: 16px; font-size: 14px;">
          <tr><td style="padding: 4px 16px 4px 0; color: #64748b;">For</td><td>${description}</td></tr>
          <tr><td style="padding: 4px 16px 4px 0; color: #64748b;">Amount</td><td>NGN ${amount}</td></tr>
          <tr><td style="padding: 4px 16px 4px 0; color: #64748b;">Reference</td><td>${reference}</td></tr>
        </table>
      </div>
    `,
  };
}
