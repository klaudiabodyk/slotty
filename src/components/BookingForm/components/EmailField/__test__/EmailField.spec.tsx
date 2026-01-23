import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import EmailField from '../EmailField';

describe('EmailField', () => {
  it('updates value and shows error', () => {
    const onChange = vi.fn();

    render(
      <EmailField
        label="Email"
        value=""
        onChange={onChange}
        placeholder="email@example.com"
        error="Błąd"
      />
    );

    fireEvent.change(screen.getByPlaceholderText('email@example.com'), { target: { value: 'a@b.com' } });
    expect(onChange).toHaveBeenCalledWith('a@b.com');
    expect(screen.getByText('Błąd')).toBeInTheDocument();
  });
});
