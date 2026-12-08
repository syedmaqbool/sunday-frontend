import type { Order } from '@/types/order.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import OrderConfirmation from '@/pages/OrderConfirmation';

const state = vi.hoisted(() => ({ order: null as Order | null, trackEvent: vi.fn() }));
const authState = vi.hoisted(() => ({ loading: false, user: { id: 'buyer-id' } }));

vi.mock('@/components/Footer', () => ({ default: () => <footer /> }));
vi.mock('@/components/Navbar', () => ({ default: () => <nav /> }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => authState }));
vi.mock('@/hooks/use-toast', () => ({ toast: vi.fn() }));
vi.mock('@/lib/analytics', () => ({ trackEvent: state.trackEvent }));
vi.mock('@/queries/myOrders.query', () => ({
  getMyOrderOptions: () => ({
    queryFn: async () => ({ data: state.order }),
    queryKey: ['my-orders', 'detail', state.order?.id],
  }),
}));

vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => {});

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'order-id',
    buyerId: 'buyer-id',
    buyerFullName: 'Jane Buyer',
    canCancel: false,
    cancellationReason: null,
    canResubmit: false,
    commissionAmount: 0,
    currency: 'PKR',
    discountAmount: 0,
    discountCode: null,
    items: [
      {
        id: 'item-id',
        buyerId: 'buyer-id',
        commissionTierId: null,
        listingId: 'listing-id',
        offerId: null,
        orderId: 'order-id',
        reservationId: null,
        sellerId: 'seller-id',
        sellerIncentiveId: null,
        brand: 'Example',
        buyerFullName: 'Jane Buyer',
        category: 'Clothing',
        commissionAmount: 0,
        commissionRate: 0,
        commissionTierName: null,
        condition: 'NEW',
        currency: 'PKR',
        description: 'Example item',
        discountAmount: 0,
        expectedDelivery: null,
        imageUrl: '',
        platformFeeAmount: 0,
        price: 100,
        proofImageUrl: null,
        quantity: 1,
        reservedOfferPrice: null,
        sellerFullName: 'Example Seller',
        sellerIncentiveBonus: 0,
        sellerIncentivePercentage: null,
        shippingAddress: '1 Example Street',
        shippingCity: 'Lahore',
        shippingFirstName: 'Jane',
        shippingLastName: 'Buyer',
        shippingMethod: null,
        shippingPhone: '03001234567',
        shippingPostal: '54000',
        size: 'M',
        status: 'CONFIRMED',
        subcategory: 'Tops',
        taxAmount: 0,
        title: 'Example item',
        total: 100,
        trackingNumber: null,
        receivedAt: null,
        shippedAt: null,
        createdAt: '2026-09-08T00:00:00.000Z',
        updatedAt: '2026-09-08T00:00:00.000Z',
      },
    ],
    manualPaymentSubmission: null,
    paymentStatus: 'PAID',
    platformFeeAmount: 0,
    refundStatus: null,
    sellerIncentives: [],
    shippingAddress: '1 Example Street',
    shippingCity: 'Lahore',
    shippingFirstName: 'Jane',
    shippingLastName: 'Buyer',
    shippingPhone: '03001234567',
    shippingPostal: '54000',
    status: 'CONFIRMED',
    subtotal: 100,
    taxAmount: 0,
    taxRate: 0,
    total: 100,
    cancelledAt: null,
    expiresAt: null,
    paidAt: '2026-09-08T01:00:00.000Z',
    createdAt: '2026-09-08T00:00:00.000Z',
    updatedAt: '2026-09-08T00:00:00.000Z',
    ...overrides,
  } as Order;
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/order-confirmation/order-id']}>
        <Routes>
          <Route element={<OrderConfirmation />} path="/order-confirmation/:id" />
          <Route element={<div>Buyer order list</div>} path="/profile" />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('order confirmation', () => {
  beforeEach(() => {
    localStorage.clear();
    state.order = makeOrder();
    state.trackEvent.mockReset();
  });

  it('shows a paid order without payment or cancel actions and tracks the purchase once', async () => {
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Thank you for your order!' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /PayFast|Retry payment|Cancel order/ }),
    ).not.toBeInTheDocument();
    expect(state.trackEvent).toHaveBeenCalledTimes(1);
    expect(state.trackEvent).toHaveBeenCalledWith(
      'purchase',
      expect.objectContaining({ transaction_id: 'order-id' }),
    );
  });

  it('shows a cancelled order and reason without payment actions', async () => {
    state.order = makeOrder({
      cancellationReason: 'BUYER_CANCELLED',
      paymentStatus: 'CANCELLED',
      status: 'CANCELLED',
    });
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Order cancelled' })).toBeInTheDocument();
    expect(screen.getByText('Buyer Cancelled')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /PayFast|Retry payment|Cancel order/ }),
    ).not.toBeInTheDocument();
  });
});
