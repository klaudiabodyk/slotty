# Security Guide - Przewodnik Bezpieczeństwa

## ⚠️ WAŻNE: Sekrety i Zmienne Środowiskowe

### 🔒 Co NIGDY nie commituj do Git:

- ✅ Pliki `.env` i `.env.local` (już w `.gitignore`)
- ✅ Prawdziwe connection stringi MongoDB z hasłami
- ✅ Prawdziwe API keys (Brevo, JWT secrets, etc.)
- ✅ Prawdziwe credentials do jakichkolwiek serwisów

### ✅ Co MOŻNA commitować:

- ✅ `env.template` - szablon bez prawdziwych wartości
- ✅ Przykładowe connection stringi (bez prawdziwych credentials)
- ✅ Dokumentacja z placeholderami

## 🛡️ Jak naprawić wyciek sekretów:

### 1. Jeśli commitowałeś sekrety do Git:

```bash
# 1. Zmień wszystkie sekrety w MongoDB Atlas / innych serwisach
# 2. Usuń sekrety z historii Git (jeśli to możliwe)
# 3. Upewnij się, że .env jest w .gitignore
```

### 2. Rotacja sekretów:

**MongoDB Atlas:**
1. Zaloguj się do MongoDB Atlas
2. Przejdź do Database Access
3. Zmień hasło użytkownika bazy danych
4. Zaktualizuj `MONGODB_URI` w Netlify Environment Variables
5. Zaktualizuj lokalny plik `.env`

**JWT Secret:**
1. Wygeneruj nowy secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
2. Zaktualizuj w Netlify Environment Variables
3. Zaktualizuj lokalny plik `.env`

**Brevo API Key:**
1. Zaloguj się do Brevo
2. Wygeneruj nowy API key
3. Usuń stary API key
4. Zaktualizuj w Netlify Environment Variables

### 3. Konfiguracja Netlify:

1. Przejdź do Netlify Dashboard → Your Site → Site settings → Environment variables
2. Dodaj wszystkie wymagane zmienne:
   - `MONGODB_URI` - connection string MongoDB
   - `JWT_SECRET` - secret dla JWT/sesji
   - `BREVO_API_KEY` - API key Brevo (opcjonalne)
   - `BREVO_SENDER_EMAIL` - email nadawcy (opcjonalne)
   - `BREVO_SENDER_NAME` - nazwa nadawcy (opcjonalne)

### 4. Lokalna konfiguracja:

1. Skopiuj `env.template` do `.env`:
   ```bash
   cp env.template .env
   ```

2. Wypełnij `.env` prawdziwymi wartościami (NIE commituj tego pliku!)

## 📋 Checklist bezpieczeństwa:

- [ ] `.env` jest w `.gitignore`
- [ ] `env.template` zawiera tylko placeholdery
- [ ] README.md nie zawiera prawdziwych credentials
- [ ] Wszystkie sekrety są w zmiennych środowiskowych Netlify
- [ ] Lokalny `.env` nie jest commitowany
- [ ] Wszystkie sekrety zostały zrotowane po wycieku

## 🔍 Jak sprawdzić czy sekrety są bezpieczne:

```bash
# Sprawdź czy .env jest w .gitignore
grep -E "^\.env$" .gitignore

# Sprawdź czy przypadkiem nie commitowałeś .env
git ls-files | grep -E "\.env$"

# Sprawdź historię commitów pod kątem sekretów (użyj ostrożnie)
git log --all --full-history --source -- "*env*"
```

## 📚 Dodatkowe zasoby:

- [GitHub Security Best Practices](https://docs.github.com/en/code-security/security-advisories)
- [OWASP Secrets Management](https://owasp.org/www-community/vulnerabilities/Use_of_hard-coded_cryptographic_key)
- [Netlify Environment Variables](https://docs.netlify.com/environment-variables/overview/)
