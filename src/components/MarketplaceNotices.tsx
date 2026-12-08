import { AlertTriangle, Info } from 'lucide-react';

export function SoldListingNotice() {
  return (
    <div className="mt-4 flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2 text-left">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <p className="text-xs leading-relaxed text-muted-foreground">
        Sunday bears no responsibility over the shipping method, please ask for shipment proof.
      </p>
    </div>
  );
}

export function ListingDetailsNotice() {
  return (
    <div className="mt-10 flex items-start gap-2 rounded-lg border border-border bg-muted px-4 py-3">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <p className="text-xs leading-relaxed text-muted-foreground">
        Sunday bears no responsibility over the product. Please check all details before buying, and
        ask any questions when you make an offer.
      </p>
    </div>
  );
}

export function SellerShipmentNotice() {
  return (
    <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <p
        className="
          text-xs text-amber-700
          dark:text-amber-400
        "
      >
        Please add full details for shipment to ensure no refund disputes.
      </p>
    </div>
  );
}
