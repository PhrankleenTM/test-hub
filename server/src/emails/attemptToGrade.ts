// theory waiting to be graded email content
export function attemptToGradeTemplate(
  adminName: string,
  takerName: string,
  testTitle: string,
  link: string
) {
  return {
    subject: `An attempt is waiting to be graded: ${testTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">Hello ${adminName},</h2>
        <p style="color: #475569;">${takerName} submitted <strong>${testTitle}</strong> and it has theory answers to mark.</p>
        <p><a href="${link}" style="display: inline-block; background: #1d4ed8; color: #ffffff; padding: 10px 18px; border-radius: 8px; text-decoration: none;">Grade it</a></p>
      </div>
    `,
  };
}
