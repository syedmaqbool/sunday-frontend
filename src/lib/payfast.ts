type PayFastSubmission = { fields: Record<string, string>; paymentUrl: string };

export function submitPayFastCheckout({ fields, paymentUrl }: PayFastSubmission) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = paymentUrl;
  form.style.display = 'none';

  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.append(input);
  }

  document.body.append(form);
  form.submit();
}
