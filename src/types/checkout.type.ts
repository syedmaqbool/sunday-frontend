import type { ApiRequestBody, ApiResponseData } from './api.type';
import type { QuoteCheckoutData, QuoteCheckoutResponses } from '@/types/generated-api';
import type { Order } from '@/types/order.type';

export type CheckoutQuotePayload = ApiRequestBody<QuoteCheckoutData>;
export type CheckoutQuote = ApiResponseData<QuoteCheckoutResponses>;
export type CheckoutQuoteConflictResponse = {
  code: 'APP_CHECKOUT_QUOTE_CHANGED';
  data: { quote: CheckoutQuote };
};
export type CreateOrderPayload = {
  discountCode?: string;
  listingIds: string[];
  quoteRevision: string;
  shippingAddress: string;
  shippingCity: string;
  shippingFirstName: string;
  shippingLastName: string;
  shippingPhone: string;
  shippingPostal: string;
};
export type CheckoutOrderResult = { order: Order };
export type CancelOrderResult = { restorableListingIds: string[] };
export type PayFastCheckout = {
  accessToken: string;
  amount: number;
  basketId: string;
  currencyCode: 'PKR';
  fields: Record<string, string>;
  paymentUrl: string;
};
