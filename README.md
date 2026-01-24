# SalonBooker Pro

Fullstack aplikacja do zarządzania rezerwacjami w salonie kosmetycznym, zbudowana z Vite + React 18 + TypeScript + Tailwind CSS + Netlify Functions.

## 🚀 Funkcjonalności

- **Kalendarz rezerwacji** - interaktywny kalendarz z możliwością wyboru slotów czasowych
- **Zarządzanie rezerwacjami** - tworzenie, edycja i usuwanie rezerwacji
- **Autentykacja JWT dla admina** - bezpieczny system logowania z tokenami JWT
- **Panel AdminJS** - pełny panel administracyjny z CRUD dla rezerwacji
- **Email potwierdzenia** - automatyczne wysyłanie emaili potwierdzenia przez Brevo
- **Dwa typy usług**:
  - Rzęsy sztuczne
  - Zabieg estetyczny
- **Cztery warianty czasowe**: 60, 90, 120, 150 minut
- **Tryb ciemny** - przełącznik dark mode
- **Responsywny design** - działa na wszystkich urządzeniach
- **Lista wszystkich rezerwacji** - widok tabeli ze wszystkimi rezerwacjami

## 🛠️ Technologie

### Frontend
- **Vite** - build tool
- **React 18** - framework UI
- **TypeScript** - typowanie
- **Tailwind CSS** - styling
- **React Router** - routing
- **React Big Calendar** - komponent kalendarza
- **Axios** - HTTP client

### Backend
- **Netlify Functions** - serverless functions
- **Express.js** - framework HTTP
- **MongoDB Atlas** - baza danych
- **Mongoose** - ODM dla MongoDB
- **JWT (jsonwebtoken)** - autentykacja tokenowa
- **bcryptjs** - hashowanie haseł
- **AdminJS** - panel administracyjny
- **Brevo API** - wysyłka emaili transactional

## 📋 Wymagania

- Node.js 18+ 
- npm lub yarn
- Konto MongoDB Atlas (darmowe)
- Konto Netlify (darmowe)

## 🔧 Instalacja

1. **Sklonuj repozytorium i zainstaluj zależności:**

```bash
npm install
```

2. **Skonfiguruj MongoDB Atlas:**

- Utwórz konto na [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- Utwórz nowy cluster (darmowy tier)
- Pobierz connection string
- Dodaj zmienną środowiskową `MONGODB_URI` w Netlify lub lokalnie w pliku `.env` (nie commituj)
  - Przykład: `mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority`
  - **UWAGA:** Zastąp `username`, `password`, `cluster` i `database` własnymi wartościami

3. **Konfiguracja Netlify:**

- Zaloguj się do [Netlify](https://www.netlify.com/)
- Połącz repozytorium z Netlify
- W ustawieniach projektu dodaj zmienne środowiskowe:
  - `MONGODB_URI` - connection string do MongoDB Atlas
  - `JWT_SECRET` - sekretny klucz do JWT (wygeneruj: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
  - `BREVO_API_KEY` - klucz API do Brevo (Email + SMS)
  - `BREVO_SENDER_EMAIL` - zweryfikowany email nadawcy w Brevo
  - `BREVO_SENDER_NAME` - nazwa nadawcy (opcjonalne)
  - `BREVO_SMS_SENDER` - nazwa/numer nadawcy SMS w Brevo (opcjonalne)
  - `SMS_CONFIRMATION_TTL_MINUTES` - ważność kodu potwierdzenia SMS (minuty, domyślnie 10)

4. **Lokalne uruchomienie:**

```bash
# Frontend
npm run dev

# Backend (wymaga Netlify CLI)
npm install -g netlify-cli
netlify dev
```

Aplikacja będzie dostępna pod adresem `http://localhost:5173` (frontend) i `http://localhost:8888` (backend proxy).

## 📁 Struktura projektu

```
salonbooker-pro/
├── netlify/
│   ├── functions/
│   │   └── api.ts                # Główny Express app + AdminJS
│   ├── models/
│   │   ├── User.ts               # Model użytkownika (admin)
│   │   ├── Appointment.ts        # Model rezerwacji
│   │   ├── BusinessHours.ts      # Model godzin otwarcia
│   │   └── EmployeeSchedule.ts   # Model harmonogramu
│   ├── middleware/
│   │   └── auth.ts               # Middleware JWT + role check
│   └── routes/
│       ├── auth.ts               # Routes: register, login, me
│       └── bookings.ts           # Routes: POST /book, GET /
├── src/
│   ├── components/
│   │   ├── Calendar.tsx          # Komponent kalendarza
│   │   ├── BookingForm.tsx       # Formularz rezerwacji
│   │   └── DarkModeToggle.tsx    # Przełącznik dark mode
│   ├── types/
│   │   └── index.ts              # TypeScript types
│   ├── App.tsx                   # Główny komponent z routingiem
│   ├── main.tsx                  # Entry point
│   └── index.css                 # Globalne style (Tailwind)
├── netlify.toml                  # Konfiguracja Netlify
├── vite.config.ts                # Konfiguracja Vite
├── tailwind.config.js            # Konfiguracja Tailwind
└── package.json                  # Zależności
```

## 🔌 API Endpoints

### Auth Endpoints (Autentykacja)
- `POST /api/auth/register` - Rejestracja admina (tylko pierwszy admin)
- `POST /api/auth/login` - Logowanie admina
- `GET /api/auth/me` - Pobierz informacje o zalogowanym użytkowniku (wymaga Bearer token)

### Booking Endpoints (Publiczne)
- `POST /api/bookings/book` - Utworzenie rezerwacji (wysyła email potwierdzenia)
- `GET /api/bookings` - Lista rezerwacji
  - Query params: `date`, `startDate`, `endDate`, `status`

### Existing Appointment Endpoints
- `GET /api/appointments` - Pobierz wszystkie rezerwacje
  - Query params: `date`, `startDate`, `endDate`
- `GET /api/appointments/:id` - Pobierz pojedynczą rezerwację
- `POST /api/appointments` - Utwórz nową rezerwację
- `PUT /api/appointments/:id` - Zaktualizuj rezerwację
- `DELETE /api/appointments/:id` - Usuń rezerwację

### Admin Panel
- `GET /admin` - Panel AdminJS (wymaga logowania)

### Przykład request body:

```json
{
  "service": "Rzęsy sztuczne",
  "variant": 90,
  "time": "14:30",
  "customerEmail": "klient@example.com",
  "date": "2024-01-15T00:00:00.000Z"
}
```

## 🎨 Usługi i warianty

### Usługi:
- **Rzęsy sztuczne**
- **Zabieg estetyczny**

### Warianty czasowe (minuty):
- 60
- 90
- 120
- 150

## 🌙 Dark Mode

Aplikacja obsługuje tryb ciemny z automatycznym wykrywaniem preferencji systemowych. Przełącznik znajduje się w prawym górnym rogu.

## 📱 Responsywny Design

Aplikacja jest w pełni responsywna i działa na:
- Desktop
- Tablet
- Mobile

## 🚀 Deployment

1. **Push do repozytorium Git** (GitHub, GitLab, Bitbucket)

2. **Połącz z Netlify:**
   - Zaloguj się do Netlify
   - Kliknij "New site from Git"
   - Wybierz repozytorium
   - Ustaw build settings:
     - Build command: `npm run build`
     - Publish directory: `dist`

3. **Dodaj zmienne środowiskowe:**
   - `MONGODB_URI` - connection string do MongoDB
   - `BREVO_API_KEY` - klucz API do Brevo (SMS)
   - `BREVO_SMS_SENDER` - nazwa/numer nadawcy SMS w Brevo
   - `SMS_CONFIRMATION_TTL_MINUTES` - ważność kodu potwierdzenia SMS (minuty, domyślnie 10)

4. **Deploy!**

Netlify automatycznie zbuduje i wdroży aplikację.

## 🧪 Development

```bash
# Uruchom w trybie development
npm run dev

# Build dla produkcji
npm run build

# Preview build
npm run preview

# Linting
npm run lint
```

## 📝 Model danych

```typescript
interface Appointment {
  _id: string;
  service: 'Rzęsy sztuczne' | 'Zabieg estetyczny';
  variant: 60 | 90 | 120 | 150;
  time: string; // Format: "HH:mm"
  customerEmail: string;
  date: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
```

## 🔒 Bezpieczeństwo

- **JWT Autentykacja** - bezpieczne tokeny dla admina
- **Hashowanie haseł** - bcrypt z salt rounds = 10
- **Role-based access** - tylko admin może zarządzać rezerwacjami
- **Walidacja danych** - express-validator + Zod schemas
- **Sprawdzanie konfliktów czasowych** - zapobieganie podwójnym rezerwacjom
- **Rate limiting** - 10 requestów na sekundę
- **CORS** - skonfigurowany dla Netlify
- **Helmet** - zabezpieczenia HTTP headers

## 📚 Dokumentacja

Szczegółowa instrukcja instalacji i konfiguracji znajduje się w pliku [INSTALLATION.md](./INSTALLATION.md).

### Szybki start:

1. **Zainstaluj zależności:**
```bash
npm install
```

2. **Skonfiguruj `.env`:**
```env
MONGODB_URI=mongodb://localhost:27017/salonbooker
JWT_SECRET=twoj-sekretny-klucz
BREVO_API_KEY=twoj-brevo-api-key
BREVO_SENDER_EMAIL=noreply@yourdomain.com
```

3. **Zarejestruj pierwszego admina:**
```bash
curl -X POST http://localhost:8888/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "<ADMIN_EMAIL>", "password": "<ADMIN_PASSWORD>"}'
```

4. **Otwórz panel AdminJS:**
```
http://localhost:8888/admin
```

## 📄 Licencja

MIT

## 👨‍💻 Autor

SalonBooker Pro - System rezerwacji dla salonów kosmetycznych

---

**Uwaga:** Pamiętaj o ustawieniu zmiennej środowiskowej `MONGODB_URI` w Netlify przed pierwszym deploymentem!
