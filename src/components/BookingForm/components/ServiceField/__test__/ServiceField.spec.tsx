import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ServiceField from '../ServiceField';

const services = [
  { id: 's1', name: 'Usługa 1', duration: 30 },
  { id: 's2', name: 'Usługa 2', duration: 60 },
];

describe('ServiceField', () => {
  it('renders services and handles change', () => {
    const onChange = vi.fn();

    render(
      <ServiceField
        label="Usługa"
        serviceId="s1"
        services={services}
        onChange={onChange}
        minutesLabel="min"
        isDurationLocked={false}
      />
    );

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 's2' } });
    expect(onChange).toHaveBeenCalledWith('s2');
  });

  it('shows error and no services message', () => {
    render(
      <ServiceField
        label="Usługa"
        serviceId="s1"
        services={[]}
        onChange={vi.fn()}
        minutesLabel="min"
        isDurationLocked
        error="Błąd"
        noServicesMessage="Brak usług"
      />
    );

    expect(screen.getByText('Błąd')).toBeInTheDocument();
    expect(screen.getByText('Brak usług')).toBeInTheDocument();
  });
});
