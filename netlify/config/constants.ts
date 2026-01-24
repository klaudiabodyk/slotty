/**
 * Stałe konfiguracyjne dla aplikacji
 * Można je nadpisać przez zmienne środowiskowe
 */

// Rola administratora - można zmienić przez zmienną środowiskową
export const ADMIN_ROLE = process.env.ADMIN_ROLE || 'admin';

// Inne role (można rozszerzyć w przyszłości)
export const USER_ROLES = {
  ADMIN: ADMIN_ROLE,
} as const;

export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];
