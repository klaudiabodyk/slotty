# SalonBooker Pro (Slotty)

Appointment booking system for beauty salons. Fullstack application built with **React 18 + TypeScript + Tailwind CSS + Netlify Functions + MongoDB**.

## 🚀 Quick Start

### Requirements

- Node.js 18+
- npm
- MongoDB (local or MongoDB Atlas)
- Netlify CLI

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd salonbooker-pro

# Install dependencies
npm install

# Install Netlify CLI globally (if not installed)
npm install -g netlify-cli
```

### Environment Configuration

Copy `env.template` to `.env` and fill in the values:

```bash
cp env.template .env
```

Minimal configuration:

```env
MONGODB_URI=mongodb://localhost:27017/salonbooker
JWT_SECRET=generate-strong-secret-key
```

Optional (for email/SMS notifications):

```env
BREVO_API_KEY=your-api-key
BREVO_SENDER_EMAIL=noreply@yourdomain.com
```

### Running Locally

```bash
# Run the application (frontend + backend)
npm run dev

# Or separately:
npm run dev:vite    # frontend only (port 5173)
netlify dev         # frontend + backend (port 8888)
```

The application will be available at: `http://localhost:8888`

### First Admin

After starting, register the first admin:

```bash
curl -X POST http://localhost:8888/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "strong-password-123"}'
```

## 📋 Available Commands

| Command            | Description                         |
| ------------------ | ----------------------------------- |
| `npm run dev`      | Run application in development mode |
| `npm run build`    | Build application for production    |
| `npm run test`     | Run tests (Vitest)                  |
| `npm run lint`     | Check code with linter              |
| `npm run lint:fix` | Auto-fix linter errors              |
| `npm run format`   | Format code (Prettier)              |

## 🛠️ Tech Stack

| Layer             | Technologies                                                         |
| ----------------- | -------------------------------------------------------------------- |
| **Frontend**      | React 18, TypeScript, Tailwind CSS, React Router, React Big Calendar |
| **Backend**       | Netlify Functions, Express.js, MongoDB + Mongoose                    |
| **Auth**          | JWT, bcryptjs                                                        |
| **Notifications** | Brevo API (email + SMS)                                              |
| **Testing**       | Vitest, Testing Library                                              |

## 📚 Documentation

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Technical documentation, architecture, best practices
- **[USER_GUIDE.md](./USER_GUIDE.md)** - User manual for administrators and clients (Polish)

## 🔒 Security

- JWT authentication with Bearer tokens
- Password hashing (bcrypt)
- Rate limiting (10 req/s)
- Helmet (HTTP security headers)
- Data validation (Zod + express-validator)

## 📄 License

MIT

---

**Slotty** - powered by FrontRear
