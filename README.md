# SalonBooker Pro

Fullstack aplikacja do zarządzania rezerwacjami w salonie kosmetycznym, zbudowana z Vite + React 18 + TypeScript + Tailwind CSS + Netlify Functions.

## 🚀 Funkcjonalności

- **Kalendarz rezerwacji** - interaktywny kalendarz z możliwością wyboru slotów czasowych
- **Zarządzanie rezerwacjami** - tworzenie, edycja i usuwanie rezerwacji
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
  - Przykład: `mongodb+srv://Cluster46055:<db_password>@cluster46055.hihlimr.mongodb.net/salonbooker?retryWrites=true&w=majority&appName=Cluster46055`

3. **Konfiguracja Netlify:**

- Zaloguj się do [Netlify](https://www.netlify.com/)
- Połącz repozytorium z Netlify
- W ustawieniach projektu dodaj zmienną środowiskową:
  - `MONGODB_URI` - connection string do MongoDB Atlas
  - `BREVO_API_KEY` - klucz API do Brevo (SMS)
  - `BREVO_SMS_SENDER` - nazwa/numer nadawcy SMS w Brevo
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
│   │   └── api/
│   │       └── index.ts          # API endpoints (GET/POST/PUT/DELETE)
│   └── models/
│       └── Appointment.ts        # Mongoose model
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

Wszystkie endpointy są dostępne pod `/api/appointments`:

- `GET /api/appointments` - Pobierz wszystkie rezerwacje
  - Query params: `date`, `startDate`, `endDate`
- `GET /api/appointments/:id` - Pobierz pojedynczą rezerwację
- `POST /api/appointments` - Utwórz nową rezerwację
- `PUT /api/appointments/:id` - Zaktualizuj rezerwację
- `DELETE /api/appointments/:id` - Usuń rezerwację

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

- Walidacja danych po stronie serwera
- Sprawdzanie konfliktów czasowych
- Walidacja email
- CORS skonfigurowany dla Netlify

## 📄 Licencja

MIT

## 👨‍💻 Autor

SalonBooker Pro - System rezerwacji dla salonów kosmetycznych

---

**Uwaga:** Pamiętaj o ustawieniu zmiennej środowiskowej `MONGODB_URI` w Netlify przed pierwszym deploymentem!
