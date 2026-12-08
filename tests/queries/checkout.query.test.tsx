import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import * as checkoutQuery from '@/queries/checkout.query';

const {
  checkoutQueryKey,
  getCheckoutSessionOptions,
  useCancelCheckoutSessionMutation,
  useCreateCheckoutSessionMutation,
} = checkoutQuery;

const service = vi.hoisted(() => ({
  cancelMyCheckoutSession: vi.fn(),
  createCheckoutSession: vi.fn(),
  getMyCheckoutSession: vi.fn(),
}));

vi.mock('@/services/checkout.service', () => service);

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    client,
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}

describe('checkout session queries', () => {
  beforeEach(() => {
    service.cancelMyCheckoutSession.mockReset();
    service.createCheckoutSession.mockReset();
    service.getMyCheckoutSession.mockReset();
  });

  it('exposes checkout session query and mutation hooks', () => {
    expect(checkoutQuery.getCheckoutSessionOptions).toBeTypeOf('function');
    expect(checkoutQuery.useCreateCheckoutSessionMutation).toBeTypeOf('function');
    expect(checkoutQuery.useCancelCheckoutSessionMutation).toBeTypeOf('function');
  });

  it('fetches a checkout session with its detail key and returns the service response', async () => {
    const response = { data: { id: 's1', status: 'ACTIVE', orderId: null } };
    service.getMyCheckoutSession.mockResolvedValue(response);
    const options = getCheckoutSessionOptions('s1');

    expect(checkoutQueryKey.checkoutSessionDetail('s1')).toEqual([
      'checkout',
      'checkout-session',
      'detail',
      's1',
    ]);
    expect(options.queryKey).toEqual(checkoutQueryKey.checkoutSessionDetail('s1'));
    await expect(options.queryFn!({} as never)).resolves.toBe(response);
    expect(service.getMyCheckoutSession).toHaveBeenCalledWith('s1');
  });

  it('creates a checkout session and invalidates marketplace data', async () => {
    const { client, wrapper } = createWrapper();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const response = {
      data: { checkoutSession: { id: 's1' }, paymentUrl: 'https://pay.test', fields: {} },
    };
    service.createCheckoutSession.mockResolvedValue(response);
    const { result } = renderHook(() => useCreateCheckoutSessionMutation(), { wrapper });

    await expect(
      result.current.mutateAsync({
        listingIds: [],
        quoteRevision: 'q1',
        shippingAddress: '1 Example Street',
        shippingCity: 'Lahore',
        shippingFirstName: 'Jane',
        shippingLastName: 'Buyer',
        shippingPhone: '03001234567',
        shippingPostal: '54000',
      }),
    ).resolves.toBe(response);
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['marketplace'] }));
  });

  it('cancels a checkout session and invalidates session and order data', async () => {
    const { client, wrapper } = createWrapper();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const response = { data: { id: 's1', status: 'CANCELLED', orderId: null } };
    service.cancelMyCheckoutSession.mockResolvedValue(response);
    const { result } = renderHook(() => useCancelCheckoutSessionMutation(), { wrapper });

    await expect(result.current.mutateAsync('s1')).resolves.toBe(response);
    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: checkoutQueryKey.checkoutSessionDetail('s1'),
      }),
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['my-orders'] });
  });
});
