import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import NotesField from '../NotesField';

describe('NotesField', () => {
  it('updates value and shows error', () => {
    const onChange = vi.fn();

    render(
      <NotesField
        label="Notatki"
        value=""
        onChange={onChange}
        placeholder="Uwagi"
        error="Błąd"
      />
    );

    fireEvent.change(screen.getByPlaceholderText('Uwagi'), { target: { value: 'Test' } });
    expect(onChange).toHaveBeenCalledWith('Test');
    expect(screen.getByText('Błąd')).toBeInTheDocument();
  });
});
