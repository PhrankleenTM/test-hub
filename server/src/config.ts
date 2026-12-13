// reads environment variables
import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || '',
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  nodeEnv: process.env.NODE_ENV || 'development',
  emailFrom: process.env.EMAIL_FROM || 'TestHub <no-reply@example.com>',
  appUrl: (process.env.APP_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  paystackSecretKey: process.env.PAYSTACK_SECRET_KEY || '',
  paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY || '',
  platformCommissionPercent: Number(process.env.PLATFORM_COMMISSION_PERCENT) || 5,
  paymentsEnabled: process.env.PAYMENTS_ENABLED === 'true',
  snapshotRetentionDays: Number(process.env.SNAPSHOT_RETENTION_DAYS) || 90,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  aiMarkingModel: process.env.AI_MARKING_MODEL || '',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
};
