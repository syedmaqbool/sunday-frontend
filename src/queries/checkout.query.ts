import type { CheckoutQuotePayload, CreateOrderPayload } from '@/types/checkout.type';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { marketplaceQueryKey } from '@/queries/marketplace.query';
import { myOrdersQueryKey } from '@/queries/myOrders.query';
import {
  cancelOrder,
  createOrder,
  quoteCheckout,
  startPayFastCheckout,
} from '@/services/checkout.service';

export const checkoutQueryKey = {
  all: () => ['checkout'] as const,
};

export function useCheckoutQuoteMutation() {
  return useMutation({
    mutationFn: (payload: CheckoutQuotePayload) => quoteCheckout(payload),
  });
}

export function useCreateCheckoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateOrderPayload) => createOrder(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myOrdersQueryKey.all() });
      void queryClient.invalidateQueries({ queryKey: marketplaceQueryKey.all() });
    },
  });
}

export function useStartPayFastCheckoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderId: string) => startPayFastCheckout(orderId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myOrdersQueryKey.all() });
    },
  });
}

export function useCancelOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderId: string) => cancelOrder(orderId),
    onSuccess: (_response, orderId) => {
      void queryClient.invalidateQueries({ queryKey: myOrdersQueryKey.all() });
      void queryClient.invalidateQueries({ queryKey: myOrdersQueryKey.detail(orderId) });
      void queryClient.invalidateQueries({ queryKey: marketplaceQueryKey.all() });
    },
  });
}
