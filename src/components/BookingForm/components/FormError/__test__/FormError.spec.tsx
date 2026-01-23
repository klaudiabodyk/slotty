import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import FormError from '../FormError';

describe('FormError', () => {
  it('renders nothing without message', () => {
    const { container } = render(<FormError message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders message', () => {
    render(<FormError message="Błąd" />);
    expect(screen.getByText('Błąd')).toBeInTheDocument();
  });
});
