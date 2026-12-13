// welcome email content
export function welcomeTemplate(fullName: string, link: string) {
  return {
    subject: 'Welcome to TestHub',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">Welcome, ${fullName}</h2>
        <p style="color: #475569;">Your email is verified and your account is ready.</p>
        <p><a href="${link}" style="display: inline-block; background: #1d4ed8; color: #ffffff; padding: 10px 18px; border-radius: 8px; text-decoration: none;">Open TestHub</a></p>
      </div>
    `,
  };
}
