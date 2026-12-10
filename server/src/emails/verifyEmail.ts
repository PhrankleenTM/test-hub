// verification email content
export function verifyEmailTemplate(fullName: string, code: string, link: string) {
  return {
    subject: 'Verify your TestHub email',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">Hello ${fullName},</h2>
        <p style="color: #475569;">Use this code to verify your email. It expires in 30 minutes.</p>
        <p style="font-size: 32px; letter-spacing: 8px; font-weight: bold; margin: 24px 0;">${code}</p>
        <p style="color: #475569;">Or click the link below:</p>
        <p><a href="${link}" style="display: inline-block; background: #1d4ed8; color: #ffffff; padding: 10px 18px; border-radius: 8px; text-decoration: none;">Verify email</a></p>
        <p style="color: #94a3b8; font-size: 13px; margin-top: 32px;">If you did not create this account, you can ignore this email.</p>
      </div>
    `,
  };
}
