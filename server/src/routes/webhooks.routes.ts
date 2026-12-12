// paystack webhook
import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { config } from '../config';
import { applySuccessfulPayment } from '../services/subscriptions';

// verifies the signature and handles charge.success
export async function paystackWebhook(req: Request, res: Response) {
  const signature = req.headers['x-paystack-signature'];
  const expected = crypto
    .createHmac('sha512', config.paystackSecretKey)
    .update(req.body)
    .digest('hex');

  if (typeof signature !== 'string' || signature !== expected) {
    return res.sendStatus(401);
  }

  // answer quickly, then process
  res.sendStatus(200);

  try {
    const event = JSON.parse(req.body.toString('utf8'));
    if (event.event === 'charge.success' && event.data?.reference) {
      await applySuccessfulPayment(event.data.reference, event.data.amount);
    }
  } catch (error) {
    console.error('Webhook handling failed:', error);
  }
}
