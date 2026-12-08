import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { submitPayFastCheckout } from '@/lib/payfast';

describe('submitPayFastCheckout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('posts the session fields to PayFast', () => {
    const submittedForms: HTMLFormElement[] = [];
    vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(function (
      this: HTMLFormElement,
    ) {
      submittedForms.push(this);
    });

    submitPayFastCheckout({
      fields: { BASKET_ID: 'session-id', TOKEN: 'access-token' },
      paymentUrl: 'https://payfast.example/checkout',
    });

    expect(submittedForms).toHaveLength(1);
    const [form] = submittedForms;
    expect(form.method.toLowerCase()).toBe('post');
    expect(form.action).toBe('https://payfast.example/checkout');
    expect(
      Object.fromEntries(
        Array.from(form.querySelectorAll('input')).map(input => [input.name, input.value]),
      ),
    ).toEqual({
      BASKET_ID: 'session-id',
      TOKEN: 'access-token',
    });
  });
});
