import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import FormHeader from '../FormHeader';

describe('FormHeader', () => {
  it('renders title', () => {
    render(<FormHeader title="Tytuł" />);
    expect(screen.getByText('Tytuł')).toBeInTheDocument();
  });
});
