import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Verifies the signature of a Google Pub/Sub webhook request
 * 
 * Google Cloud Pub/Sub signs push endpoints using a secret token.
 * This function verifies that the request came from Google by validating the signature.
 * 
 * @param payload - The raw request body as a string
 * @param signature - The signature from the x-goog-signature header
 * @param secret - The webhook secret configured in Pub/Sub subscription
 * @returns true if signature is valid, false otherwise
 */
export function verifyPubSubSignature(
  payload: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature) {
    return false;
  }

  try {
    // Create HMAC using SHA256
    const hmac = createHmac('sha256', secret);
    hmac.update(payload);
    const computedSignature = hmac.digest('base64');

    // Use timing-safe comparison to prevent timing attacks
    const signatureBuffer = Buffer.from(signature);
    const computedBuffer = Buffer.from(computedSignature);

    if (signatureBuffer.length !== computedBuffer.length) {
      return false;
    }

    return timingSafeEqual(signatureBuffer, computedBuffer);
  } catch (error) {
    console.error('Error verifying webhook signature:', error);
    return false;
  }
}

/**
 * Verifies timestamp to prevent replay attacks
 * 
 * @param timestamp - The timestamp from x-goog-timestamp header (in seconds)
 * @param maxAgeSeconds - Maximum age of the request in seconds (default: 300 = 5 minutes)
 * @returns true if timestamp is within acceptable range
 */
export function verifyTimestamp(
  timestamp: string | null,
  maxAgeSeconds: number = 300
): boolean {
  if (!timestamp) {
    return false;
  }

  try {
    const requestTime = parseInt(timestamp, 10);
    const currentTime = Math.floor(Date.now() / 1000);
    const age = currentTime - requestTime;

    // Reject if too old (replay attack) or in the future (clock skew)
    return age >= 0 && age <= maxAgeSeconds;
  } catch (error) {
    console.error('Error verifying timestamp:', error);
    return false;
  }
}

/**
 * Complete webhook verification combining signature and timestamp checks
 * 
 * @param payload - The raw request body
 * @param signature - The signature header
 * @param timestamp - The timestamp header
 * @param secret - The webhook secret
 * @returns Object with verification result and reason if failed
 */
export function verifyWebhook(
  payload: string,
  signature: string | null,
  timestamp: string | null,
  secret: string
): { valid: boolean; reason?: string } {
  // Check if secret is configured
  if (!secret) {
    console.warn('Webhook secret not configured - skipping verification');
    return { valid: true }; // Allow through if not configured (dev mode)
  }

  // Verify timestamp first (cheaper operation)
  if (!verifyTimestamp(timestamp)) {
    return { 
      valid: false, 
      reason: 'Invalid or expired timestamp - possible replay attack' 
    };
  }

  // Verify signature
  if (!verifyPubSubSignature(payload, signature, secret)) {
    return { 
      valid: false, 
      reason: 'Invalid signature - request not from Google Pub/Sub' 
    };
  }

  return { valid: true };
}
