import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DarkModeProvider } from '../../../contexts/DarkModeContext';
import DarkModeToggle from '../DarkModeToggle';

describe('DarkModeToggle', () => {
  it('toggles dark mode class', async () => {
    const user = userEvent.setup();

    render(
      <DarkModeProvider>
        <DarkModeToggle />
      </DarkModeProvider>
    );

    expect(document.documentElement.classList.contains('dark')).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Toggle dark mode' }));

    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
