import type { ApiRequestBody, ApiResponseData } from './api.type';
import type {
  CreateCheckoutSessionData,
  CreateCheckoutSessionResponses,
  GetMyCheckoutSessionResponses,
  QuoteCheckoutData,
  QuoteCheckoutResponses,
} from '@/types/generated-api';

export type CheckoutQuotePayload = ApiRequestBody<QuoteCheckoutData>;
export type CheckoutQuote = ApiResponseData<QuoteCheckoutResponses>;
export type CheckoutQuoteConflictResponse = {
  code: 'APP_CHECKOUT_QUOTE_CHANGED';
  data: { quote: CheckoutQuote };
};
export type CheckoutSessionPayload = ApiRequestBody<CreateCheckoutSessionData>;
export type CheckoutSessionStart = ApiResponseData<CreateCheckoutSessionResponses>;
export type CheckoutSession = ApiResponseData<GetMyCheckoutSessionResponses>;
