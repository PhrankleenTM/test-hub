// result released email content
export function resultReleasedTemplate(takerName: string, testTitle: string, link: string) {
  return {
    subject: `Your result for ${testTitle} is ready`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">Hello ${takerName},</h2>
        <p style="color: #475569;">Your result for <strong>${testTitle}</strong> has been released.</p>
        <p><a href="${link}" style="display: inline-block; background: #1d4ed8; color: #ffffff; padding: 10px 18px; border-radius: 8px; text-decoration: none;">View result</a></p>
      </div>
    `,
  };
}
