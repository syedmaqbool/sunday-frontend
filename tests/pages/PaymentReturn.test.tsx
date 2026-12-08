import { act, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import PaymentReturn from '@/pages/PaymentReturn';

const { cancelSessionMock, clearCartMock, queryMock, toastMock, authState, cartState } = vi.hoisted(
  () => ({
    cancelSessionMock: vi.fn(),
    clearCartMock: vi.fn(),
    queryMock: vi.fn(),
    toastMock: vi.fn(),
    authState: { loading: false },
    cartState: { isHydrated: true },
  }),
);

vi.mock('@tanstack/react-query', () => ({ useQuery: queryMock }));
vi.mock('@/queries/checkout.query', () => ({
  getCheckoutSessionOptions: (id: string) => ({
    queryKey: ['checkout', 'checkout-session', 'detail', id],
  }),
  useCancelCheckoutSessionMutation: () => ({ mutateAsync: cancelSessionMock }),
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => authState }));
vi.mock('@/contexts/CartContext', () => ({
  useCart: () => ({ clearCart: clearCartMock, ...cartState }),
}));
vi.mock('@/hooks/use-toast', () => ({ toast: toastMock }));
vi.mock('@/components/Navbar', () => ({ default: () => <nav /> }));
vi.mock('@/components/Footer', () => ({ default: () => <footer /> }));

function returnTree(path: string) {
  return (
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<PaymentReturn />} path="/payment/success" />
          <Route element={<PaymentReturn />} path="/payment/cancel" />
          <Route element={<div>Order status page</div>} path="/order-confirmation/:id" />
          <Route element={<div>Checkout page</div>} path="/checkout" />
          <Route element={<div>Buyer order list</div>} path="/profile" />
          <Route element={<div>Boost status page</div>} path="/boost" />
        </Routes>
      </MemoryRouter>
    </StrictMode>
  );
}

function renderReturnPath(path: string) {
  return render(returnTree(path));
}

function error404() {
  return Object.assign(new Error('missing'), {
    response: { status: 404 },
  });
}

describe('payment return', () => {
  beforeEach(() => {
    vi.useRealTimers();
    queryMock.mockReset().mockReturnValue({ isLoading: false });
    cancelSessionMock.mockReset();
    clearCartMock.mockReset();
    toastMock.mockReset();
    authState.loading = false;
    cartState.isHydrated = true;
  });

  afterEach(() => vi.useRealTimers());

  it('clears the cart and opens the order when the success session completes', async () => {
    queryMock.mockReturnValue({ data: { data: { status: 'COMPLETED', orderId: 'o1' } } });
    renderReturnPath('/payment/success?checkoutSessionId=s1');

    expect(await screen.findByText('Order status page')).toBeInTheDocument();
    expect(clearCartMock).toHaveBeenCalledTimes(1);
  });

  it('continues polling an active session until the order is available', async () => {
    queryMock.mockReturnValue({ data: { data: { status: 'ACTIVE', orderId: null } } });
    const view = renderReturnPath('/payment/success?checkoutSessionId=s1');
    expect(screen.getByText('Confirming your payment…')).toBeInTheDocument();
    expect(queryMock).toHaveBeenCalledWith(
      expect.objectContaining({ refetchInterval: expect.any(Function) }),
    );

    queryMock.mockReturnValue({ data: { data: { status: 'COMPLETED', orderId: 'o1' } } });
    view.rerender(returnTree('/payment/success?checkoutSessionId=s1'));
    expect(await screen.findByText('Order status page')).toBeInTheDocument();
    expect(clearCartMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the cart and shows the confirmation message after 30 seconds of active status', async () => {
    vi.useFakeTimers();
    queryMock.mockReturnValue({ data: { data: { status: 'ACTIVE', orderId: null } } });
    renderReturnPath('/payment/success?checkoutSessionId=s1');
    let pollingOptions = queryMock.mock.lastCall?.[0] as {
      refetchInterval: (query: { state: { data: { data: { status: string } } } }) => number | false;
    };
    expect(
      pollingOptions.refetchInterval({ state: { data: { data: { status: 'ACTIVE' } } } }),
    ).toBe(2000);

    await act(async () => vi.advanceTimersByTimeAsync(30_000));
    expect(screen.getByRole('heading', { name: 'Payment received' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View my orders' })).toHaveAttribute(
      'href',
      '/profile',
    );
    expect(clearCartMock).not.toHaveBeenCalled();
    pollingOptions = queryMock.mock.lastCall?.[0] as typeof pollingOptions;
    expect(
      pollingOptions.refetchInterval({ state: { data: { data: { status: 'ACTIVE' } } } }),
    ).toBe(false);
  });

  it.each([
    ['FAILED session', { data: { data: { status: 'FAILED', orderId: null } } }],
    ['missing session', { error: error404() }],
  ])('returns a %s to checkout without clearing the cart', async (_label, result) => {
    queryMock.mockReturnValue(result);
    renderReturnPath('/payment/success?checkoutSessionId=s1');

    expect(await screen.findByText('Checkout page')).toBeInTheDocument();
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Payment was not completed' }),
    );
    expect(clearCartMock).not.toHaveBeenCalled();
  });

  it('keeps the buyer on the confirmation page when the session lookup has another error', async () => {
    queryMock.mockReturnValue({ error: { response: { status: 503 } } });
    renderReturnPath('/payment/success?checkoutSessionId=s1');

    expect(await screen.findByRole('heading', { name: 'Payment received' })).toBeInTheDocument();
    expect(clearCartMock).not.toHaveBeenCalled();
    expect(toastMock).not.toHaveBeenCalled();
  });

  it('cancels a session once and returns a cancelled payment to checkout', async () => {
    cancelSessionMock.mockResolvedValue({ data: { status: 'CANCELLED', orderId: null } });
    renderReturnPath('/payment/cancel?checkoutSessionId=s1');

    expect(await screen.findByText('Checkout page')).toBeInTheDocument();
    expect(cancelSessionMock).toHaveBeenCalledTimes(1);
    expect(cancelSessionMock).toHaveBeenCalledWith('s1');
    expect(clearCartMock).not.toHaveBeenCalled();
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Payment was not completed' }),
    );
  });

  it('clears the cart and opens the order if the cancel return is already completed', async () => {
    cancelSessionMock.mockResolvedValue({ data: { status: 'COMPLETED', orderId: 'o1' } });
    renderReturnPath('/payment/cancel?checkoutSessionId=s1');

    expect(await screen.findByText('Order status page')).toBeInTheDocument();
    expect(cancelSessionMock).toHaveBeenCalledTimes(1);
    expect(clearCartMock).toHaveBeenCalledTimes(1);
  });

  it('returns to checkout and keeps the cart when cancelling the session fails', async () => {
    cancelSessionMock.mockRejectedValue(new Error('cancel failed'));
    renderReturnPath('/payment/cancel?checkoutSessionId=s1');

    expect(await screen.findByText('Checkout page')).toBeInTheDocument();
    expect(cancelSessionMock).toHaveBeenCalledTimes(1);
    expect(clearCartMock).not.toHaveBeenCalled();
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Payment was not completed' }),
    );
  });

  it('waits until auth and cart hydration settle before clearing the cart', async () => {
    queryMock.mockReturnValue({ data: { data: { status: 'COMPLETED', orderId: 'o1' } } });
    authState.loading = true;
    cartState.isHydrated = false;
    const view = renderReturnPath('/payment/success?checkoutSessionId=s1');
    expect(clearCartMock).not.toHaveBeenCalled();

    authState.loading = false;
    cartState.isHydrated = true;
    view.rerender(returnTree('/payment/success?checkoutSessionId=s1'));
    expect(await screen.findByText('Order status page')).toBeInTheDocument();
    expect(clearCartMock).toHaveBeenCalledTimes(1);
  });

  it('ignores the removed orderId parameter and keeps boost returns unchanged', async () => {
    renderReturnPath('/payment/success?orderId=o2');
    expect(await screen.findByText('Buyer order list')).toBeInTheDocument();
    expect(clearCartMock).not.toHaveBeenCalled();

    renderReturnPath('/payment/success?boostPurchaseId=b1');
    expect(await screen.findByText('Boost status page')).toBeInTheDocument();
  });
});
