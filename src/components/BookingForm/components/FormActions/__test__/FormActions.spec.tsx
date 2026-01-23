import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FormActions from '../FormActions';

describe('FormActions', () => {
  it('renders submit and cancel actions', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(
      <FormActions
        isSubmitting={false}
        isSubmitDisabled={false}
        submitLabel="Zapisz"
        savingLabel="Zapisywanie"
        cancelLabel="Anuluj"
        onCancel={onCancel}
      />
    );

    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Anuluj' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('shows saving label when submitting', () => {
    render(
      <FormActions
        isSubmitting
        isSubmitDisabled={false}
        submitLabel="Zapisz"
        savingLabel="Zapisywanie"
        cancelLabel="Anuluj"
      />
    );

    expect(screen.getByRole('button', { name: 'Zapisywanie' })).toBeInTheDocument();
  });
});
