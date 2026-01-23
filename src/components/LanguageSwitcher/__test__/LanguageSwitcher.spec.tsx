import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LanguageSwitcher from '../LanguageSwitcher';

describe('LanguageSwitcher', () => {
  it('calls changeLanguage on button click', async () => {
    const user = userEvent.setup();
    const changeLanguage = (globalThis as typeof globalThis & { __i18nChangeLanguage?: any })
      .__i18nChangeLanguage;

    changeLanguage.mockClear();

    render(<LanguageSwitcher />);

    await user.click(screen.getByRole('button', { name: 'PL' }));
    await user.click(screen.getByRole('button', { name: 'EN' }));

    expect(changeLanguage).toHaveBeenCalledWith('pl');
    expect(changeLanguage).toHaveBeenCalledWith('en');
  });
});
