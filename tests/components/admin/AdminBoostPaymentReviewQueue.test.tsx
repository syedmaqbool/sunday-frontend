import type { GetAdminBoostPaymentSubmissionsResponse } from '@/types/generated-api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { AdminBoostPaymentReviewQueue } from '@/components/admin/AdminBoostPaymentReviewQueue';

const state = vi.hoisted(() => ({
  approve: vi.fn(),
  canReview: true,
  completeRefund: vi.fn(),
  entries: [] as any[],
  proofError: false,
  reject: vi.fn(),
  requestResubmission: vi.fn(),
}));

vi.mock('@/queries/adminBoost.query', () => ({
  getAdminBoostPaymentProofOptions: (fileId: string | undefined) => ({
    enabled: Boolean(fileId),
    queryFn: async () => {
      if (state.proofError) throw new Error('Proof access denied');
      return new Blob(['proof'], { type: 'image/png' });
    },
    queryKey: ['admin-boost', 'payment-proof', fileId],
  }),
  getAdminBoostPaymentSubmissionsOptions: () => ({
    queryFn: async () => ({ data: state.entries }),
    queryKey: ['admin-boost', 'payment-submissions', 'list'],
  }),
  useApproveAdminBoostPaymentMutation: () => ({ isPending: false, mutateAsync: state.approve }),
  useCompleteAdminBoostRefundMutation: () => ({
    isPending: false,
    mutateAsync: state.completeRefund,
  }),
  useRejectAdminBoostPaymentMutation: () => ({ isPending: false, mutateAsync: state.reject }),
  useRequestAdminBoostPaymentResubmissionMutation: () => ({
    isPending: false,
    mutateAsync: state.requestResubmission,
  }),
}));

function makeSubmission(overrides: Record<string, unknown> = {}) {
  return {
    boostPurchase: {
      id: 'purchase-id',
      listingId: 'listing-id',
      sellerId: 'seller-id',
      amount: 1200,
      status: 'REFUND_REQUIRED',
    },
    boosts: [
      {
        id: 'boost-id',
        boostPurchaseId: 'purchase-id',
        listingId: 'listing-id',
        packageId: 'package-id',
        sellerId: 'seller-id',
        durationDays: 7,
        isActive: false,
        packageName: 'Trending week',
        paymentStatus: 'PENDING',
        placement: 'TRENDING',
        pricePaid: 1200,
        endsAt: '2026-10-25T00:00:00.000Z',
        startsAt: '2026-10-18T00:00:00.000Z',
        createdAt: '2026-10-18T00:00:00.000Z',
        updatedAt: '2026-10-18T00:00:00.000Z',
      },
    ],
    listing: { id: 'listing-id', status: 'SOLD', title: 'Vintage jacket' },
    paymentSubmission: {
      id: 'submission-id',
      boostPurchaseId: 'purchase-id',
      proofFileId: 'proof-id',
      reviewerId: null,
      reviewNote: null,
      senderAccountNumber: '123456789012',
      senderAccountTitle: 'Jane Seller',
      senderBankName: 'Example Bank',
      status: 'SUBMITTED',
      reviewedAt: null,
      createdAt: '2026-10-18T00:00:00.000Z',
    },
    proof: { id: 'proof-id', filename: 'transfer.png', mimetype: 'image/png', url: '/proof' },
    seller: { id: 'seller-id', email: 'jane@example.com', firstName: 'Jane', lastName: 'Seller' },
    ...overrides,
  } satisfies GetAdminBoostPaymentSubmissionsResponse['data'][number];
}

function renderQueue() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminBoostPaymentReviewQueue canReview={state.canReview} />
    </QueryClientProvider>,
  );
}

describe('admin boost payment review queue', () => {
  beforeEach(() => {
    state.canReview = true;
    state.proofError = false;
    state.entries = [makeSubmission()];
    state.approve.mockReset().mockResolvedValue({
      data: {
        paymentSubmission: { status: 'APPROVED' },
        purchase: { status: 'REFUND_REQUIRED' },
        refundRequired: true,
      },
    });
    state.reject
      .mockReset()
      .mockResolvedValue({ data: { paymentSubmission: { status: 'REJECTED' } } });
    state.requestResubmission
      .mockReset()
      .mockResolvedValue({ data: { paymentSubmission: { status: 'RESUBMISSION_REQUESTED' } } });
    state.completeRefund.mockReset().mockResolvedValue({ data: { status: 'REFUNDED' } });
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:boost-payment-proof'),
      revokeObjectURL: vi.fn(),
    });
  });

  it('shows purchase proof and identifies an ineligible boost as requiring refund', async () => {
    renderQueue();

    expect(await screen.findByText('Vintage jacket')).toBeInTheDocument();
    expect(screen.getByText('Jane Seller')).toBeInTheDocument();
    expect(screen.getByText('Bank or wallet name: Example Bank')).toBeInTheDocument();
    expect(screen.getByText(/jane@example.com/)).toBeInTheDocument();
    expect(screen.getByText('Purchase').parentElement).toHaveTextContent(/Rs\s*1,200/);
    expect(screen.getByText('Trending week')).toBeInTheDocument();
    expect(screen.getByText('123456789012')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByAltText('Submitted boost payment proof')).toHaveAttribute(
        'src',
        'blob:boost-payment-proof',
      ),
    );
    expect(screen.getByText(/listing is no longer eligible/i)).toBeInTheDocument();
    expect(screen.getByText('REFUND REQUIRED')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /approve|reject|replacement proof/i }),
    ).not.toBeInTheDocument();
  });

  it('records the manual refund and shows the server-confirmed refunded outcome', async () => {
    renderQueue();
    await screen.findByText('Vintage jacket');

    fireEvent.click(screen.getByRole('button', { name: 'Record refund completed' }));

    await waitFor(() => expect(state.completeRefund).toHaveBeenCalledWith('purchase-id'));
    expect(await screen.findByText('REFUNDED')).toBeInTheDocument();
    expect(screen.getByText('Refund completed')).toBeInTheDocument();
  });

  it('does not expose payment decisions without BOOSTS_UPDATE permission', async () => {
    state.canReview = false;
    renderQueue();

    expect(await screen.findByText('Vintage jacket')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /approve|reject|replacement proof/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve payment' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Record refund completed' })).toBeDisabled();
  });
});
