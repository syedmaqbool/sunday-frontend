import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';
import {
  ListingDetailsNotice,
  SellerShipmentNotice,
  SoldListingNotice,
} from '@/components/MarketplaceNotices';

describe('marketplace notices', () => {
  it('shows the shipping notice in the sold-listing panel', () => {
    render(<SoldListingNotice />);

    expect(
      screen.getByText(
        'Sunday bears no responsibility over the shipping method, please ask for shipment proof.',
      ),
    ).toBeInTheDocument();
  });

  it('shows the product notice with listing details', () => {
    render(<ListingDetailsNotice />);

    expect(
      screen.getByText(
        'Sunday bears no responsibility over the product. Please check all details before buying, and ask any questions when you make an offer.',
      ),
    ).toBeInTheDocument();
  });

  it('shows the shipment reminder in the seller dialog', () => {
    render(<SellerShipmentNotice />);

    expect(
      screen.getByText('Please add full details for shipment to ensure no refund disputes.'),
    ).toBeInTheDocument();
  });
});
