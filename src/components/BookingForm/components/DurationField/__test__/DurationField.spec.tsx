import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import DurationField from '../DurationField';

describe('DurationField', () => {
  it('renders value and error', () => {
    render(<DurationField label="Czas" value="30 min" error="Błąd" />);
    expect(screen.getByDisplayValue('30 min')).toBeInTheDocument();
    expect(screen.getByText('Błąd')).toBeInTheDocument();
  });
});
