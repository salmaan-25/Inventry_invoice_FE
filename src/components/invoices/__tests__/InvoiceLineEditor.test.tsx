import React, { useState } from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Provider } from 'react-redux';
import { ThemeProvider } from '@mui/material';
import { store } from '../../../store';
import { getTheme } from '../../../theme';
import { InvoiceLineEditor } from '../InvoiceLineEditor';
import type { InvoiceLineInput } from '../../../types/api/invoice';

afterEach(() => {
  cleanup();
});

const ControlledEditor: React.FC = () => {
  const [lines, setLines] = useState<InvoiceLineInput[]>([
    {
      product: null,
      product_name: 'Teak Wood',
      description: 'Teak Wood',
      hsn_sac: '',
      unit_name: 'PCS',
      gst_rate: '18',
      quantity: '1.000',
      rate: '100.00',
    },
  ]);

  return <InvoiceLineEditor lines={lines} invoiceType="GST" onChange={setLines} />;
};

describe('InvoiceLineEditor numeric validation', () => {
  it('shows inline red validation error without crashing when alphabets are entered in quantity and rate', () => {
    render(
      <Provider store={store}>
        <ThemeProvider theme={getTheme('light')}>
          <ControlledEditor />
        </ThemeProvider>
      </Provider>
    );

    const qtyInput = screen.getByLabelText('Line 1 quantity') as HTMLInputElement;
    const rateInput = screen.getByLabelText('Line 1 rate') as HTMLInputElement;

    fireEvent.change(qtyInput, { target: { value: 'abc' } });
    fireEvent.blur(qtyInput);
    expect(qtyInput.value).toBe('abc');
    expect(qtyInput.getAttribute('aria-invalid')).toBe('true');

    fireEvent.change(rateInput, { target: { value: 'xyz' } });
    fireEvent.blur(rateInput);
    expect(rateInput.value).toBe('xyz');
    expect(rateInput.getAttribute('aria-invalid')).toBe('true');

    const errorMessages = screen.getAllByText('Enter numbers only (e.g. 10 or 10.50).');
    expect(errorMessages.length).toBe(2);

    // Restoring valid numbers clears errors and formats on blur
    fireEvent.change(qtyInput, { target: { value: '2' } });
    fireEvent.blur(qtyInput);
    expect(qtyInput.value).toBe('2.000');
    expect(qtyInput.getAttribute('aria-invalid')).toBe('false');

    fireEvent.change(rateInput, { target: { value: '250' } });
    fireEvent.blur(rateInput);
    expect(rateInput.value).toBe('250.00');
    expect(rateInput.getAttribute('aria-invalid')).toBe('false');
  });
});
