import type { CheckoutQuotePayload, CheckoutSessionPayload } from '@/types/checkout.type';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { marketplaceQueryKey } from '@/queries/marketplace.query';
import { myOrdersQueryKey } from '@/queries/myOrders.query';
import {
  cancelMyCheckoutSession,
  createCheckoutSession,
  getMyCheckoutSession,
  quoteCheckout,
} from '@/services/checkout.service';

export const checkoutQueryKey = {
  all: () => ['checkout'] as const,
  checkoutSessionDetail: (id: string) =>
    [...checkoutQueryKey.all(), 'checkout-session', 'detail', id] as const,
};

export function getCheckoutSessionOptions(id: string) {
  return queryOptions({
    queryFn: () => getMyCheckoutSession(id),
    queryKey: checkoutQueryKey.checkoutSessionDetail(id),
  });
}

export function useCheckoutQuoteMutation() {
  return useMutation({
    mutationFn: (payload: CheckoutQuotePayload) => quoteCheckout(payload),
  });
}

export function useCreateCheckoutSessionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CheckoutSessionPayload) => createCheckoutSession(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: marketplaceQueryKey.all() });
    },
  });
}

export function useCancelCheckoutSessionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => cancelMyCheckoutSession(id),
    onSuccess: (_response, id) => {
      void queryClient.invalidateQueries({ queryKey: checkoutQueryKey.checkoutSessionDetail(id) });
      void queryClient.invalidateQueries({ queryKey: myOrdersQueryKey.all() });
    },
  });
}
