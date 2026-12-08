import type { ApiRequestBody, ApiResponseItem } from './api.type';
import type {
  GetMyOrdersResponses,
  GetMySalesResponses,
  UpdateOrderItemStatusData,
  UploadOrderItemShippingProofData,
} from '@/types/generated-api';

type GeneratedOrder = ApiResponseItem<GetMyOrdersResponses>;
type GeneratedOrderItem = GeneratedOrder['items'][number];

// The backend's checkout API transition has not shipped to this frontend yet. Keep
// the existing order-first pages typed while ticket 02 replaces this compatibility.
export type OrderItem = Omit<GeneratedOrderItem, 'status'> & {
  status: GeneratedOrderItem['status'] | 'AWAITING_PAYMENT';
};
export type Order = Omit<GeneratedOrder, 'items' | 'status'> & {
  canCancel?: boolean;
  canResubmit?: boolean;
  items: OrderItem[];
  status: GeneratedOrder['status'] | 'AWAITING_PAYMENT';
};
export type OrderShipmentInfo = Pick<OrderItem, 'expectedDelivery' | 'shippedAt'>;
export type Sale = ApiResponseItem<GetMySalesResponses>;
export type UpdateOrderItemStatusPayload = ApiRequestBody<UpdateOrderItemStatusData>;
export type UploadShippingProofPayload = ApiRequestBody<UploadOrderItemShippingProofData>;
