import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import plTranslations from './locales/pl.json';

i18n
  .use(initReactI18next)
  .init({
    resources: {
      pl: {
        translation: plTranslations,
      },
    },
    lng: 'pl',
    fallbackLng: 'pl',
    debug: false,
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
