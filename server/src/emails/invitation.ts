// invitation email content
export function invitationTemplate(workspaceName: string, inviterName: string, link: string) {
  return {
    subject: `Join ${workspaceName} on TestHub`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">You have been invited</h2>
        <p style="color: #475569;">${inviterName} invited you to join <strong>${workspaceName}</strong> as an admin on TestHub.</p>
        <p><a href="${link}" style="display: inline-block; background: #1d4ed8; color: #ffffff; padding: 10px 18px; border-radius: 8px; text-decoration: none;">Accept invitation</a></p>
        <p style="color: #94a3b8; font-size: 13px; margin-top: 32px;">This invitation expires in 7 days. If you were not expecting it, ignore this email.</p>
      </div>
    `,
  };
}
