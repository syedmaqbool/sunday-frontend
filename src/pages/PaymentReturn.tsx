import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { toast } from '@/hooks/use-toast';
import {
  getCheckoutSessionOptions,
  useCancelCheckoutSessionMutation,
} from '@/queries/checkout.query';

const CONFIRMATION_WAIT_MS = 30_000;
const SESSION_POLL_INTERVAL_MS = 2_000;

function isNotFoundError(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof error.response === 'object' &&
    error.response !== null &&
    'status' in error.response &&
    error.response.status === 404
  );
}

function PaymentNotCompleted() {
  const toastShown = useRef(false);

  useEffect(() => {
    if (toastShown.current) return;
    toastShown.current = true;
    toast({
      description: 'Your items are still in your cart.',
      title: 'Payment was not completed',
      variant: 'destructive',
    });
  }, []);

  return <Navigate replace to="/checkout" />;
}

function ClearCartThenShowOrder({ orderId }: { orderId: string }) {
  const { loading } = useAuth();
  const { clearCart, isHydrated } = useCart();
  const [authSettled, setAuthSettled] = useState(false);
  const [cleared, setCleared] = useState(false);
  const clearStarted = useRef(false);

  useEffect(() => {
    if (!loading) setAuthSettled(true);
  }, [loading]);

  useEffect(() => {
    if (!authSettled || !isHydrated || clearStarted.current) return;
    clearStarted.current = true;
    clearCart();
    setCleared(true);
  }, [authSettled, clearCart, isHydrated]);

  if (!cleared) return null;
  return <Navigate replace to={`/order-confirmation/${encodeURIComponent(orderId)}`} />;
}

function PaymentReceived() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="container flex flex-1 flex-col items-center justify-center py-20 text-center">
        <h1 className="font-heading text-2xl font-bold text-foreground">Payment received</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          We're confirming your order. This can take a few minutes. You'll get an email as soon as
          it's confirmed.
        </p>
        <Link
          className="
            mt-5 text-primary
            hover:underline
          "
          to="/profile"
        >
          View my orders
        </Link>
      </main>
      <Footer />
    </div>
  );
}

function ConfirmingPayment() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="container flex flex-1 items-center justify-center gap-3 py-20 text-muted-foreground">
        <Loader2 aria-label="Loading" className="h-6 w-6 animate-spin" />
        <span>Confirming your payment…</span>
      </main>
      <Footer />
    </div>
  );
}

function PaymentReturn() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const checkoutSessionId = searchParams.get('checkoutSessionId');
  const boostPurchaseId = searchParams.get('boostPurchaseId');
  const isCancelReturn = location.pathname === '/payment/cancel';
  const [mountedAt] = useState(() => Date.now());
  const [now, setNow] = useState(mountedAt);
  const [cancelResult, setCancelResult] = useState<
    { orderId: string | null; status: string } | 'error' | null
  >(null);
  const cancelStarted = useRef(false);
  const { mutateAsync: cancelSession } = useCancelCheckoutSessionMutation();
  const sessionQuery = useQuery({
    ...getCheckoutSessionOptions(checkoutSessionId ?? ''),
    enabled: Boolean(checkoutSessionId) && !isCancelReturn,
    refetchInterval: query =>
      query.state.data?.data.status === 'ACTIVE' && now - mountedAt < CONFIRMATION_WAIT_MS
        ? SESSION_POLL_INTERVAL_MS
        : false,
    retry: false,
  });

  useEffect(() => {
    if (!checkoutSessionId || !isCancelReturn || cancelStarted.current) return;
    cancelStarted.current = true;
    void cancelSession(checkoutSessionId)
      .then(response => setCancelResult(response.data))
      .catch(() => setCancelResult('error'));
  }, [cancelSession, checkoutSessionId, isCancelReturn]);

  useEffect(() => {
    if (!checkoutSessionId || isCancelReturn || now - mountedAt >= CONFIRMATION_WAIT_MS) return;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      CONFIRMATION_WAIT_MS - (now - mountedAt),
    );
    return () => window.clearTimeout(timer);
  }, [checkoutSessionId, isCancelReturn, mountedAt, now]);

  if (boostPurchaseId) {
    return (
      <Navigate replace to={`/boost?boostPurchaseId=${encodeURIComponent(boostPurchaseId)}`} />
    );
  }

  if (!checkoutSessionId) return <Navigate replace to="/profile" />;

  if (isCancelReturn) {
    if (cancelResult === null) return <ConfirmingPayment />;
    if (cancelResult !== 'error' && cancelResult.status === 'COMPLETED' && cancelResult.orderId) {
      return <ClearCartThenShowOrder orderId={cancelResult.orderId} />;
    }
    return <PaymentNotCompleted />;
  }

  if (sessionQuery.data?.data.status === 'COMPLETED' && sessionQuery.data.data.orderId) {
    return <ClearCartThenShowOrder orderId={sessionQuery.data.data.orderId} />;
  }

  if (sessionQuery.error) {
    if (isNotFoundError(sessionQuery.error)) return <PaymentNotCompleted />;
    return <PaymentReceived />;
  }

  const status = sessionQuery.data?.data.status;
  if (status && status !== 'ACTIVE') return <PaymentNotCompleted />;
  if (now - mountedAt >= CONFIRMATION_WAIT_MS) return <PaymentReceived />;

  return <ConfirmingPayment />;
}

export default PaymentReturn;
