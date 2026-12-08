import type {
  CancelOrderResult,
  CheckoutOrderResult,
  CheckoutQuote,
  CheckoutQuotePayload,
  CreateOrderPayload,
  PayFastCheckout,
} from '@/types/checkout.type';
import type { Response } from '@/types/response.type';
import { authInstance } from '@/services/ky.instance';

export function quoteCheckout(payload: CheckoutQuotePayload) {
  return authInstance
    .post('/api/v1/checkout/quote', { json: payload })
    .json<Response<CheckoutQuote>>();
}

export function createOrder(payload: CreateOrderPayload) {
  return authInstance
    .post('/api/v1/checkout/orders', { json: payload })
    .json<Response<CheckoutOrderResult>>();
}

export function cancelOrder(orderId: string) {
  return authInstance
    .post(`/api/v1/checkout/orders/${orderId}/cancel`)
    .json<Response<CancelOrderResult>>();
}

export function startPayFastCheckout(orderId: string) {
  return authInstance
    .post(`/api/v1/checkout/orders/${orderId}/payfast`)
    .json<Response<PayFastCheckout>>();
}
