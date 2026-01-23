import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import TimeField from '../TimeField';

describe('TimeField', () => {
  it('renders select when useSelect is true', () => {
    const onChange = vi.fn();
    render(
      <TimeField
        label="Godzina"
        value="09:00"
        onChange={onChange}
        disabled={false}
        availableTimes={['09:00', '10:00']}
        availabilityError={null}
        useSelect
      />
    );

    fireEvent.change(screen.getByRole('combobox'), { target: { value: '10:00' } });
    expect(onChange).toHaveBeenCalledWith('10:00');
  });

  it('renders input when useSelect is false', () => {
    const onChange = vi.fn();
    render(
      <TimeField
        label="Godzina"
        value="09:00"
        onChange={onChange}
        disabled={false}
        availableTimes={[]}
        availabilityError="Błąd"
        useSelect={false}
      />
    );

    fireEvent.change(screen.getByDisplayValue('09:00'), { target: { value: '11:00' } });
    expect(onChange).toHaveBeenCalledWith('11:00');
    expect(screen.getByText('Błąd')).toBeInTheDocument();
  });
});
