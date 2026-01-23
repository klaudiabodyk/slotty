import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import NameField from '../NameField';

describe('NameField', () => {
  it('updates value and shows error', () => {
    const onChange = vi.fn();

    render(
      <NameField
        label="Imię"
        value=""
        onChange={onChange}
        placeholder="Jan"
        error="Błąd"
      />
    );

    fireEvent.change(screen.getByPlaceholderText('Jan'), { target: { value: 'Anna' } });
    expect(onChange).toHaveBeenCalledWith('Anna');
    expect(screen.getByText('Błąd')).toBeInTheDocument();
  });
});
