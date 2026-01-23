import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PhoneField from '../PhoneField';

describe('PhoneField', () => {
  it('updates value and shows error', () => {
    const onChange = vi.fn();

    render(
      <PhoneField
        label="Telefon"
        value=""
        onChange={onChange}
        placeholder="123"
        error="Błąd"
      />
    );

    fireEvent.change(screen.getByPlaceholderText('123'), { target: { value: '555' } });
    expect(onChange).toHaveBeenCalledWith('555');
    expect(screen.getByText('Błąd')).toBeInTheDocument();
  });
});
