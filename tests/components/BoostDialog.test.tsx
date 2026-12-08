import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import BoostDialog from '@/components/BoostDialog';

const {
  boostWithCampaignMock,
  boostWithPackageMock,
  getListingBoostCampaignQuoteMock,
  listBoostPackagesMock,
  startPayFastBoostCheckoutMock,
  toastErrorMock,
  toastSuccessMock,
} = vi.hoisted(() => ({
  boostWithCampaignMock: vi.fn(),
  boostWithPackageMock: vi.fn(),
  getListingBoostCampaignQuoteMock: vi.fn(),
  listBoostPackagesMock: vi.fn(),
  startPayFastBoostCheckoutMock: vi.fn(),
  toastErrorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'seller-1' } }) }));
vi.mock('@/services/clientBoost.service', () => ({
  boostWithCampaign: boostWithCampaignMock,
  boostWithPackage: boostWithPackageMock,
  getListingBoostCampaignQuote: getListingBoostCampaignQuoteMock,
  listActiveBoosts: vi.fn(),
  listBoostableListings: vi.fn(),
  listBoostPackages: listBoostPackagesMock,
  listMyBoosts: vi.fn(),
  startPayFastBoostCheckout: startPayFastBoostCheckoutMock,
}));
vi.mock('@/services/checkout.service', () => ({
  cancelOrder: vi.fn(),
  createOrder: vi.fn(),
  quoteCheckout: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: { error: toastErrorMock, success: toastSuccessMock } }));

function renderBoostDialog() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <BoostDialog listingId="listing-1" listingTitle="Leather Tote" />
    </QueryClientProvider>,
  );
}

describe('seller PayFast boost purchase dialog', () => {
  const purchasePayload = (id: string, amount: number) => ({
    data: {
      id,
      listingId: 'listing-1',
      sellerId: 'seller-1',
      amount,
      boosts: [],
      status: 'PENDING_PAYMENT',
      createdAt: '2026-10-18T08:00:00.000Z',
    },
    message: 'Listing boost purchase submitted for payment review.',
    statusCode: 201,
  });

  beforeEach(() => {
    boostWithPackageMock.mockReset().mockResolvedValue(purchasePayload('purchase-1', 1000));
    boostWithCampaignMock.mockReset().mockResolvedValue(purchasePayload('purchase-campaign', 1850));
    startPayFastBoostCheckoutMock.mockReset().mockResolvedValue({
      data: {
        accessToken: 'access-token',
        amount: 1000,
        basketId: 'BOOST-purchase-1',
        currencyCode: 'PKR',
        fields: { BASKET_ID: 'BOOST-purchase-1', TOKEN: 'access-token' },
        paymentUrl: 'https://payfast.example/checkout',
      },
      message: 'PayFast checkout created successfully.',
      statusCode: 200,
    });
    listBoostPackagesMock.mockReset().mockResolvedValue({
      data: [
        {
          id: 'package-1',
          active: true,
          credits: 100,
          description: 'One week of placement',
          durationDays: 7,
          name: 'One week',
          placement: 'FOR_YOU',
          price: 1000,
        },
      ],
      message: 'Boost packages fetched.',
      statusCode: 200,
    });
    getListingBoostCampaignQuoteMock.mockReset().mockResolvedValue({
      data: { amount: 1850, durationDays: 5 },
      message: 'Campaign quote calculated.',
      statusCode: 200,
    });
    toastErrorMock.mockReset();
    toastSuccessMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    for (const form of document.querySelectorAll('body > form')) form.remove();
  });

  async function choosePackage() {
    fireEvent.click(screen.getByRole('button', { name: 'Boost' }));
    fireEvent.mouseDown(await screen.findByRole('tab', { name: 'Quick Packages' }), { button: 0 });
    expect(await screen.findByText('Rs 1000.00')).toBeInTheDocument();
    fireEvent.click(screen.getByText('One week'));
  }

  it('creates a package purchase without proof and hands the seller to PayFast', async () => {
    const submit = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {});
    renderBoostDialog();
    await choosePackage();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to PayFast' }));

    await waitFor(() =>
      expect(boostWithPackageMock).toHaveBeenCalledWith('listing-1', { packageIds: ['package-1'] }),
    );
    await waitFor(() =>
      expect(startPayFastBoostCheckoutMock).toHaveBeenCalledWith({
        listingId: 'listing-1',
        purchaseId: 'purchase-1',
      }),
    );
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(
      screen.queryByRole('dialog', { name: 'Complete manual payment' }),
    ).not.toBeInTheDocument();
  });

  it('creates a custom campaign with only its selected dates and hands the seller to PayFast', async () => {
    const submit = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {});
    renderBoostDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Boost' }));

    expect(await screen.findByText('Rs 1,850.00')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to PayFast' }));

    await waitFor(() => expect(boostWithCampaignMock).toHaveBeenCalledOnce());
    const [listingId, body] = boostWithCampaignMock.mock.calls[0];
    expect(listingId).toBe('listing-1');
    expect(body).toEqual({
      endsAt: expect.any(String),
      placement: 'FOR_YOU',
      startsAt: expect.any(String),
    });
    await waitFor(() =>
      expect(startPayFastBoostCheckoutMock).toHaveBeenCalledWith({
        listingId: 'listing-1',
        purchaseId: 'purchase-campaign',
      }),
    );
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
  });

  it('reports a PayFast start failure without submitting to PayFast', async () => {
    startPayFastBoostCheckoutMock.mockRejectedValue(new Error('PayFast is currently unavailable.'));
    const submit = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {});
    renderBoostDialog();
    await choosePackage();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to PayFast' }));

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith(
        'Error',
        expect.objectContaining({ description: 'PayFast is currently unavailable.' }),
      ),
    );
    expect(submit).not.toHaveBeenCalled();
  });
});
