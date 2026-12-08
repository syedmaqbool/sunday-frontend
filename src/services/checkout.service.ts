import type {
  CheckoutQuote,
  CheckoutQuotePayload,
  CheckoutSession,
  CheckoutSessionPayload,
  CheckoutSessionStart,
} from '@/types/checkout.type';
import type { Response } from '@/types/response.type';
import { authInstance } from '@/services/ky.instance';

export function quoteCheckout(payload: CheckoutQuotePayload) {
  return authInstance
    .post('/api/v1/checkout/quote', { json: payload })
    .json<Response<CheckoutQuote>>();
}

export function createCheckoutSession(payload: CheckoutSessionPayload) {
  return authInstance
    .post('/api/v1/checkout/sessions', { json: payload })
    .json<Response<CheckoutSessionStart>>();
}

export function getMyCheckoutSession(checkoutSessionId: string) {
  return authInstance
    .get(`/api/v1/me/checkout-sessions/${checkoutSessionId}`)
    .json<Response<CheckoutSession>>();
}

export function cancelMyCheckoutSession(checkoutSessionId: string) {
  return authInstance
    .post(`/api/v1/me/checkout-sessions/${checkoutSessionId}/cancel`)
    .json<Response<CheckoutSession>>();
}
