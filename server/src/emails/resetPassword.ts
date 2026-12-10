// password reset email content
export function resetPasswordTemplate(fullName: string, link: string) {
  return {
    subject: 'Reset your TestHub password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">Hello ${fullName},</h2>
        <p style="color: #475569;">Someone asked to reset your password. This link expires in 30 minutes.</p>
        <p><a href="${link}" style="display: inline-block; background: #1d4ed8; color: #ffffff; padding: 10px 18px; border-radius: 8px; text-decoration: none;">Reset password</a></p>
        <p style="color: #94a3b8; font-size: 13px; margin-top: 32px;">If this was not you, ignore this email. Your password will not change.</p>
      </div>
    `,
  };
}
