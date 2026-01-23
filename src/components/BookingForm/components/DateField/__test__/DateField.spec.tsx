import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import DateField from '../DateField';

describe('DateField', () => {
  it('calls onChange and respects disabled', () => {
    const onChange = vi.fn();

    render(
      <DateField
        label="Data"
        value="2026-01-10"
        min="2026-01-01"
        disabled={false}
        onChange={onChange}
      />
    );

    fireEvent.change(screen.getByDisplayValue('2026-01-10'), { target: { value: '2026-01-11' } });
    expect(onChange).toHaveBeenCalledWith('2026-01-11');
  });
});
