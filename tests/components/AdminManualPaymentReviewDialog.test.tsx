import type { AdminOrderDetail } from '@/types/adminOrder.type';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import {
  AdminManualPaymentReviewDialog,
  maskSenderAccountNumber,
} from '@/components/admin/AdminManualPaymentReviewDialog';

const state = vi.hoisted(() => ({
  approve: vi.fn(),
  isPending: false,
  order: null as AdminOrderDetail | null,
  proofError: false,
  reject: vi.fn(),
  requestResubmission: vi.fn(),
}));

vi.mock('@/queries/adminOrders.query', () => ({
  getAdminOrderOptions: (orderId: string, isEnabled: boolean) => ({
    enabled: isEnabled,
    queryFn: async () => ({ data: state.order }),
    queryKey: ['admin-orders', 'orders', 'detail', orderId],
  }),
  getAdminPaymentProofOptions: (fileId: string | undefined) => ({
    enabled: Boolean(fileId),
    queryFn: async () => {
      if (state.proofError) throw new Error('Proof access denied');
      return new Blob(['proof'], { type: 'image/png' });
    },
    queryKey: ['admin-orders', 'payment-proof', fileId],
  }),
  useApproveAdminManualPaymentMutation: () => ({
    isPending: state.isPending,
    mutateAsync: state.approve,
  }),
  useRejectAdminManualPaymentMutation: () => ({
    isPending: state.isPending,
    mutateAsync: state.reject,
  }),
  useRequestAdminManualPaymentResubmissionMutation: () => ({
    isPending: state.isPending,
    mutateAsync: state.requestResubmission,
  }),
}));

function makeOrder(overrides: Partial<AdminOrderDetail> = {}): AdminOrderDetail {
  const submission = {
    id: 'submission-id',
    orderId: 'order-id',
    proofFileId: 'proof-id',
    reviewerId: null,
    reviewNote: null,
    senderAccountNumber: '123456789012',
    senderAccountTitle: 'Jane Buyer',
    senderBankName: 'Example Bank',
    status: 'SUBMITTED' as const,
    reviewedAt: null,
    createdAt: '2026-09-08T00:00:00.000Z',
    updatedAt: '2026-09-08T00:00:00.000Z',
  };

  return {
    id: 'order-id',
    buyerId: 'buyer-id',
    buyerFullName: 'Jane Buyer',
    cancellationReason: null,
    commissionAmount: 0,
    currency: 'PKR',
    discountAmount: 0,
    discountCode: null,
    items: [],
    manualPaymentSubmissions: [submission],
    paymentStatus: 'PENDING',
    platformFeeAmount: 0,
    refundStatus: null,
    sellerIncentives: [],
    shippingAddress: '1 Example Street',
    shippingCity: 'Lahore',
    shippingFirstName: 'Jane',
    shippingLastName: 'Buyer',
    shippingPhone: '03001234567',
    shippingPostal: '54000',
    status: 'AWAITING_PAYMENT',
    subtotal: 100,
    taxAmount: 0,
    taxRate: 0,
    total: 100,
    cancelledAt: null,
    expiresAt: '2099-01-01T00:00:00.000Z',
    paidAt: null,
    createdAt: '2026-09-08T00:00:00.000Z',
    updatedAt: '2026-09-08T00:00:00.000Z',
    ...overrides,
  };
}

function renderDialog(canReview = true, submissionId?: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminManualPaymentReviewDialog
        orderId="order-id"
        submissionId={submissionId}
        onClose={vi.fn()}
        canReview={canReview}
      />
    </QueryClientProvider>,
  );
}

describe('admin manual payment review dialog', () => {
  beforeEach(() => {
    state.isPending = false;
    state.order = makeOrder();
    state.proofError = false;
    state.approve.mockReset().mockResolvedValue({ data: state.order.manualPaymentSubmissions[0] });
    state.reject.mockReset().mockResolvedValue({ data: state.order.manualPaymentSubmissions[0] });
    state.requestResubmission
      .mockReset()
      .mockResolvedValue({ data: state.order.manualPaymentSubmissions[0] });
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:payment-proof'),
      revokeObjectURL: vi.fn(),
    });
  });

  it('shows historical submission details and proof without manual review actions', async () => {
    renderDialog();

    expect(await screen.findByText('123456789012')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByAltText('Submitted payment proof')).toHaveAttribute(
        'src',
        'blob:payment-proof',
      ),
    );
    expect(screen.getByText('Prior review information')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /approve|reject|resubmission/i }),
    ).not.toBeInTheDocument();
  });

  it('shows the exact submission selected by the notification destination', async () => {
    const order = makeOrder();
    order.manualPaymentSubmissions.push({
      ...order.manualPaymentSubmissions[0],
      id: 'newer-submission-id',
      proofFileId: 'newer-proof-id',
      senderAccountNumber: '999988887777',
      updatedAt: '2026-09-09T00:00:00.000Z',
    });
    state.order = order;

    renderDialog(true, 'submission-id');

    expect(await screen.findByText('123456789012')).toBeInTheDocument();
    expect(screen.getByText('Selected submission')).toBeInTheDocument();
    expect(screen.queryByText('999988887777')).not.toBeInTheDocument();
  });

  it('masks sender data and removes review actions without ORDERS_UPDATE', async () => {
    renderDialog(false);

    expect(await screen.findByText('••••••••9012')).toBeInTheDocument();
    expect(screen.queryByText('123456789012')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve payment' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /approve|reject|resubmission/i }),
    ).not.toBeInTheDocument();
  });

  it('handles a protected proof failure without exposing proof details', async () => {
    state.proofError = true;
    renderDialog();

    await screen.findByText('Proof is unavailable or access was denied.');
    expect(screen.queryByAltText('Submitted payment proof')).not.toBeInTheDocument();
  });

  it('shows historical payment details without manual review actions', async () => {
    renderDialog();

    await screen.findByText('123456789012');
    await waitFor(() => expect(screen.getByAltText('Submitted payment proof')).toBeInTheDocument());
    expect(
      screen.queryByRole('button', { name: /approve|reject|resubmission/i }),
    ).not.toBeInTheDocument();
  });
});

describe('maskSenderAccountNumber', () => {
  it('shows only the last four characters of a longer account number', () => {
    expect(maskSenderAccountNumber('444455556666')).toBe('••••••••6666');
  });

  it('fully masks an account number of four characters or fewer', () => {
    expect(maskSenderAccountNumber('6666')).toBe('••••');
    expect(maskSenderAccountNumber('12')).toBe('••••');
  });
});
