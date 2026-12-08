import type { ApiRequestQuery, ApiResponseData, ApiResponseItem } from './api.type';
import type {
  GetAdminOrderResponses,
  GetAdminOrdersData,
  GetAdminOrdersResponses,
  GetAdminReservedListingsData,
  GetAdminReservedListingsResponses,
} from '@/types/generated-api';

type GeneratedAdminOrder = ApiResponseItem<GetAdminOrdersResponses>;
type GeneratedAdminOrderDetail = ApiResponseData<GetAdminOrderResponses>;

// Keep legacy order statuses readable until the frontend checkout migration lands.
export type AdminOrder = Omit<GeneratedAdminOrder, 'status'> & {
  status: GeneratedAdminOrder['status'] | 'AWAITING_PAYMENT';
};
export type AdminOrderDetail = Omit<GeneratedAdminOrderDetail, 'status'> & {
  status: GeneratedAdminOrderDetail['status'] | 'AWAITING_PAYMENT';
};
export type AdminOrderItem = AdminOrder['items'][number];
export type AdminManualPaymentSubmission = AdminOrderDetail['manualPaymentSubmissions'][number];
export type AdminOrderListParameters = ApiRequestQuery<GetAdminOrdersData>;
export type ReservedListingParameters = Partial<ApiRequestQuery<GetAdminReservedListingsData>>;
export type ReservedListing = ApiResponseItem<GetAdminReservedListingsResponses>;
