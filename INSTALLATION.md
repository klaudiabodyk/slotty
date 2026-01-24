# Instrukcja Instalacji i Konfiguracji

Kompletny tutorial implementacji autentykacji JWT dla admina oraz systemu rezerwacji z email potwierdzenia przez Brevo.

## 📋 Wymagania

- Node.js 20+ 
- MongoDB Atlas (lub lokalny MongoDB)
- Konto Brevo (Sendinblue) dla wysyłki emaili
- npm lub yarn

## 🚀 Krok 1: Instalacja zależności

```bash
npm install
```

Zainstaluje wszystkie wymagane pakiety:
- `express`, `mongoose` - backend framework i ODM
- `bcryptjs`, `jsonwebtoken` - autentykacja i hashowanie haseł
- `express-validator` - walidacja danych
- `@getbrevo/brevo` - integracja z Brevo API
- `adminjs`, `@adminjs/express`, `@adminjs/mongoose` - panel administracyjny

## 🔧 Krok 2: Konfiguracja zmiennych środowiskowych

1. Skopiuj plik `.env.example` do `.env`:

```bash
cp .env.example .env
```

2. Edytuj plik `.env` i uzupełnij wszystkie wymagane zmienne:

### MongoDB

**Dla MongoDB Atlas:**
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority
```

**Dla lokalnego MongoDB:**
```env
MONGODB_URI=mongodb://localhost:27017/salonbooker
```

### JWT Secret

Wygeneruj silny, losowy klucz:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Wklej wygenerowany klucz do `.env`:
```env
JWT_SECRET=twoj-wygenerowany-klucz-tutaj
```

### Brevo API

1. Zarejestruj się na [Brevo](https://www.brevo.com/) (dawniej Sendinblue)
2. Przejdź do **Settings → API Keys**
3. Utwórz nowy API key
4. Skopiuj klucz do `.env`:

```env
BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

5. Zweryfikuj domenę nadawcy w Brevo:
   - Przejdź do **Settings → Senders & IP**
   - Dodaj i zweryfikuj email nadawcy
   - Ustaw w `.env`:

```env
BREVO_SENDER_EMAIL=noreply@yourdomain.com
BREVO_SENDER_NAME=Salon Booker Pro
```

## 🗄️ Krok 3: Uruchomienie aplikacji

### Tryb development (Netlify Dev)

```bash
npm run dev
```

Aplikacja będzie dostępna na `http://localhost:8888`

### Tryb production

```bash
npm run build
```

## 📝 Krok 4: Rejestracja pierwszego admina

**WAŻNE:** W systemie może istnieć tylko **jeden** admin. Pierwsza rejestracja tworzy konto admina.

### Przez Postman/curl:

```bash
curl -X POST http://localhost:8888/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "<ADMIN_EMAIL>",
    "password": "<ADMIN_PASSWORD>"
  }'
```

**Odpowiedź:**
```json
{
  "message": "Admin registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "...",
    "email": "<ADMIN_EMAIL>",
    "role": "admin",
    "isVerified": true
  }
}
```

**Zapisz token JWT** - będziesz go potrzebować do autoryzacji!

## 🔐 Krok 5: Logowanie admina

```bash
curl -X POST http://localhost:8888/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "<ADMIN_EMAIL>",
    "password": "<ADMIN_PASSWORD>"
  }'
```

**Odpowiedź:**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { ... }
}
```

## 📅 Krok 6: Testowanie rezerwacji terminów

### Utworzenie rezerwacji (publiczny endpoint)

```bash
curl -X POST http://localhost:8888/api/bookings/book \
  -H "Content-Type: application/json" \
  -d '{
    "service": "nowa-aplikacja-rzes",
    "duration": 150,
    "customerEmail": "klient@example.com",
    "phoneNumber": "+48123456789",
    "firstName": "Jan",
    "lastName": "Kowalski",
    "date": "2024-12-25T10:00:00.000Z",
    "notes": "Proszę o kontakt telefoniczny"
  }'
```

**Odpowiedź:**
```json
{
  "message": "Booking created successfully",
  "appointment": {
    "id": "...",
    "service": "nowa-aplikacja-rzes",
    "duration": 150,
    "customerEmail": "klient@example.com",
    "phoneNumber": "+48123456789",
    "firstName": "Jan",
    "lastName": "Kowalski",
    "date": "2024-12-25T10:00:00.000Z",
    "status": "booked",
    "employeeId": "default",
    "notes": "Proszę o kontakt telefoniczny",
    "createdAt": "2024-12-20T12:00:00.000Z"
  }
}
```

**Email potwierdzenia** zostanie automatycznie wysłany na adres `klient@example.com` przez Brevo.

### Pobieranie listy rezerwacji

```bash
curl http://localhost:8888/api/bookings?date=2024-12-25
```

## 🎛️ Krok 7: Panel AdminJS

Panel administracyjny dostępny jest pod adresem:

```
http://localhost:8888/admin
```

### Logowanie do panelu:

1. Otwórz `http://localhost:8888/admin` w przeglądarce
2. Zaloguj się używając danych utworzonego administratora:
   - **Email:** `<ADMIN_EMAIL>`
   - **Password:** `<ADMIN_PASSWORD>`

### Funkcjonalności panelu:

- **CRUD dla rezerwacji (bookings):**
  - Przeglądanie wszystkich rezerwacji
  - Edycja rezerwacji
  - Usuwanie rezerwacji
  - Filtrowanie po statusie, usłudze, dacie
  - Sortowanie

- **Zarządzanie użytkownikami:**
  - Przeglądanie użytkowników
  - Edycja statusu weryfikacji

- **Godziny otwarcia i harmonogramy:**
  - Przeglądanie konfiguracji

## 🧪 Testowanie z Postman

### 1. Collection Setup

Utwórz nową kolekcję w Postman z następującymi requestami:

#### Register Admin
- **Method:** POST
- **URL:** `http://localhost:8888/api/auth/register`
- **Body (JSON):**
```json
{
  "email": "<ADMIN_EMAIL>",
  "password": "<ADMIN_PASSWORD>"
}
```

#### Login Admin
- **Method:** POST
- **URL:** `http://localhost:8888/api/auth/login`
- **Body (JSON):**
```json
{
  "email": "<ADMIN_EMAIL>",
  "password": "<ADMIN_PASSWORD>"
}
```

#### Get Current User
- **Method:** GET
- **URL:** `http://localhost:8888/api/auth/me`
- **Headers:**
  - `Authorization: Bearer <token>`

#### Create Booking
- **Method:** POST
- **URL:** `http://localhost:8888/api/bookings/book`
- **Body (JSON):**
```json
{
  "service": "nowa-aplikacja-rzes",
  "duration": 150,
  "customerEmail": "klient@example.com",
  "phoneNumber": "+48123456789",
  "firstName": "Jan",
  "lastName": "Kowalski",
  "date": "2024-12-25T10:00:00.000Z"
}
```

#### Get Bookings
- **Method:** GET
- **URL:** `http://localhost:8888/api/bookings?date=2024-12-25`

### 2. Test Flow

1. **Zarejestruj admina** → Zapisz token z odpowiedzi
2. **Zaloguj się** → Zweryfikuj nowy token
3. **Utwórz rezerwację** → Sprawdź email w skrzynce klienta
4. **Otwórz panel AdminJS** → Sprawdź rezerwację w panelu
5. **Edytuj rezerwację w panelu** → Zweryfikuj zmiany

## 📁 Struktura Projektu

```
netlify/
├── functions/
│   └── api.ts              # Główny plik Express + AdminJS
├── models/
│   ├── User.ts             # Model użytkownika (admin)
│   ├── Appointment.ts      # Model rezerwacji (już istnieje)
│   ├── BusinessHours.ts    # Model godzin otwarcia
│   └── EmployeeSchedule.ts # Model harmonogramu
├── middleware/
│   └── auth.ts             # Middleware JWT + role check
└── routes/
    ├── auth.ts             # Routes: register, login, me
    └── bookings.ts         # Routes: POST /book, GET /
```

## 🔒 Bezpieczeństwo

1. **JWT Secret:** Zawsze używaj silnego, losowego klucza w produkcji
2. **MongoDB:** Używaj connection string z hasłem w produkcji
3. **Brevo API Key:** Nie commituj klucza do repozytorium
4. **HTTPS:** W produkcji zawsze używaj HTTPS
5. **Rate Limiting:** Już zaimplementowane (10 req/s)

## 🐛 Rozwiązywanie problemów

### Błąd: "MONGODB_URI is not set"
- Sprawdź czy plik `.env` istnieje i zawiera `MONGODB_URI`
- Upewnij się, że zmienne środowiskowe są załadowane

### Błąd: "JWT_SECRET is not set"
- Dodaj `JWT_SECRET` do pliku `.env`
- Wygeneruj nowy klucz: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

### Email nie jest wysyłany
- Sprawdź czy `BREVO_API_KEY` jest poprawny
- Zweryfikuj domenę nadawcy w panelu Brevo
- Sprawdź logi w konsoli (błędy są logowane, ale nie przerywają procesu)

### AdminJS nie działa
- Upewnij się, że MongoDB jest połączone (nie memory store)
- Sprawdź czy `MONGODB_URI` jest ustawione
- Sprawdź logi w konsoli

### "Admin already exists"
- W systemie może być tylko jeden admin
- Jeśli chcesz zresetować, usuń dokument z kolekcji `users` w MongoDB

## 📚 Dokumentacja API

### Auth Endpoints

- `POST /api/auth/register` - Rejestracja admina (tylko pierwszy)
- `POST /api/auth/login` - Logowanie admina
- `GET /api/auth/me` - Pobierz informacje o zalogowanym użytkowniku

### Booking Endpoints

- `POST /api/bookings/book` - Utworzenie rezerwacji (publiczny)
- `GET /api/bookings` - Lista rezerwacji (publiczny)

### Admin Panel

- `GET /admin` - Panel AdminJS (wymaga logowania)

## ✅ Checklist wdrożenia

- [ ] Zainstalowano wszystkie zależności (`npm install`)
- [ ] Skonfigurowano `.env` z wszystkimi wymaganymi zmiennymi
- [ ] MongoDB jest dostępne i połączone
- [ ] Brevo API key jest skonfigurowany i zweryfikowany
- [ ] Zarejestrowano pierwszego admina
- [ ] Przetestowano logowanie i otrzymanie tokenu JWT
- [ ] Przetestowano utworzenie rezerwacji
- [ ] Sprawdzono czy email potwierdzenia został wysłany
- [ ] Przetestowano panel AdminJS
- [ ] Zweryfikowano CRUD operacje w panelu

## 🎉 Gotowe!

Aplikacja jest gotowa do użycia. Masz teraz:
- ✅ Autentykację JWT dla admina
- ✅ Panel AdminJS z CRUD dla rezerwacji
- ✅ Publiczne API do rezerwacji terminów
- ✅ Automatyczne wysyłanie emaili potwierdzenia przez Brevo

Powodzenia! 🚀
