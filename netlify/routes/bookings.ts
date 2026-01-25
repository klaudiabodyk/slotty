import express, { Request, Response } from 'express'
import { body, validationResult } from 'express-validator'
import * as brevo from '@getbrevo/brevo'
import Appointment from '../models/Appointment'
import { appointmentSchema } from '../../src/schemas/appointment'
import { getServiceName } from '../../src/data/services'

const router = express.Router()
const MAX_DAILY_APPOINTMENTS_PER_PHONE = 4

const normalizePhoneNumber = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const sanitized = trimmed.replace(/[^\d+]/g, '')
  if (sanitized.startsWith('00')) {
    return `+${sanitized.slice(2)}`
  }
  return sanitized
}

const getDayRange = (value: Date) => {
  const start = new Date(value)
  start.setHours(0, 0, 0, 0)
  const end = new Date(value)
  end.setHours(23, 59, 59, 999)
  return { start, end }
}

/**
 * Funkcja pomocnicza do wysyłania emaila potwierdzenia przez Brevo
 */
const sendBookingConfirmationEmail = async (payload: {
  email: string
  firstName: string
  lastName: string
  date: Date
  service: string
  duration: number
}): Promise<void> => {
  const brevoApiKey = process.env.BREVO_API_KEY
  if (!brevoApiKey) {
    console.warn('BREVO_API_KEY is not set. Email confirmation will not be sent.')
    return
  }

  try {
    const apiInstance = new brevo.TransactionalEmailsApi()
    apiInstance.setApiKey(brevo.TransactionalEmailsApiApiKeys.apiKey, brevoApiKey)

    const serviceName = getServiceName(payload.service)
    const formattedDate = new Intl.DateTimeFormat('pl-PL', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(payload.date)

    const sendSmtpEmail = new brevo.SendSmtpEmail()
    sendSmtpEmail.to = [{ email: payload.email, name: `${payload.firstName} ${payload.lastName}` }]
    sendSmtpEmail.subject = `Potwierdzenie rezerwacji: ${formattedDate}`
    sendSmtpEmail.htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #4a5568; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background-color: #f7fafc; }
            .details { background-color: white; padding: 15px; margin: 15px 0; border-radius: 5px; }
            .detail-row { margin: 10px 0; }
            .label { font-weight: bold; color: #4a5568; }
            .footer { text-align: center; padding: 20px; color: #718096; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Potwierdzenie Rezerwacji</h1>
            </div>
            <div class="content">
              <p>Witaj ${payload.firstName}!</p>
              <p>Twoja rezerwacja została pomyślnie utworzona.</p>
              
              <div class="details">
                <div class="detail-row">
                  <span class="label">Usługa:</span> ${serviceName}
                </div>
                <div class="detail-row">
                  <span class="label">Data i godzina:</span> ${formattedDate}
                </div>
                <div class="detail-row">
                  <span class="label">Czas trwania:</span> ${payload.duration} minut
                </div>
              </div>
              
              <p>Do zobaczenia!</p>
            </div>
            <div class="footer">
              <p>Salon Booker Pro</p>
            </div>
          </div>
        </body>
      </html>
    `
    sendSmtpEmail.textContent = `
Potwierdzenie rezerwacji

Witaj ${payload.firstName}!

Twoja rezerwacja została pomyślnie utworzona.

Usługa: ${serviceName}
Data i godzina: ${formattedDate}
Czas trwania: ${payload.duration} minut

Do zobaczenia!

Salon Booker Pro
    `

    // Ustaw nadawcę (musi być zweryfikowany w Brevo)
    const brevoSenderEmail = process.env.BREVO_SENDER_EMAIL || 'noreply@salonbooker.pro'
    const brevoSenderName = process.env.BREVO_SENDER_NAME || 'Salon Booker Pro'
    sendSmtpEmail.sender = { email: brevoSenderEmail, name: brevoSenderName }

    await apiInstance.sendTransacEmail(sendSmtpEmail)
    console.log(`Booking confirmation email sent to ${payload.email}`)
  } catch (error) {
    console.error('Failed to send booking confirmation email via Brevo:', error)
    // Nie rzucamy błędu - rezerwacja powinna się zapisać nawet jeśli email się nie wyśle
  }
}

/**
 * POST /api/bookings/book
 * Publiczny endpoint do rezerwacji terminów (bez autentykacji)
 * Body: { service, duration, customerEmail, phoneNumber, firstName, lastName, date, employeeId?, notes? }
 */
router.post(
  '/book',
  [
    body('customerEmail').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
    body('phoneNumber').notEmpty().withMessage('Phone number is required').trim(),
    body('firstName').notEmpty().withMessage('First name is required').trim(),
    body('lastName').notEmpty().withMessage('Last name is required').trim(),
    body('date').isISO8601().withMessage('Date must be a valid ISO 8601 date'),
    body('service').notEmpty().withMessage('Service is required'),
    body('duration').isInt({ min: 1 }).withMessage('Duration must be a positive integer'),
  ],
  async (req: Request, res: Response): Promise<void> => {
    try {
      // Sprawdź błędy walidacji express-validator
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() })
        return
      }

      // Walidacja przez Zod schema (dla spójności z istniejącym kodem)
      const validatedData = appointmentSchema.parse(req.body)
      const {
        service,
        duration,
        customerEmail,
        phoneNumber,
        firstName,
        lastName,
        date,
        employeeId,
        notes,
      } = validatedData

      // Sprawdź czy termin nie koliduje z istniejącymi rezerwacjami
      const appointmentDate = new Date(date)
      const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber)
      if (!normalizedPhoneNumber) {
        res.status(400).json({ error: 'Phone number is required' })
        return
      }
      const { start: dayStart, end: dayEnd } = getDayRange(appointmentDate)
      const dailyCount = await Appointment.countDocuments({
        phoneNumber: normalizedPhoneNumber,
        date: { $gte: dayStart, $lte: dayEnd },
        status: { $in: ['booked', 'pending'] },
      })
      if (dailyCount >= MAX_DAILY_APPOINTMENTS_PER_PHONE) {
        res.status(429).json({ error: 'Daily phone limit reached' })
        return
      }
      const existingAppointment = await Appointment.findOne({
        date: appointmentDate,
        status: { $in: ['booked', 'pending'] },
        ...(employeeId ? { employeeId } : {}),
      })

      if (existingAppointment) {
        res.status(409).json({
          error: 'Time slot is already booked',
          conflictingAppointment: {
            id: existingAppointment._id,
            date: existingAppointment.date,
          },
        })
        return
      }

      // Utwórz rezerwację
      const appointment = await Appointment.create({
        service,
        duration,
        customerEmail,
        phoneNumber: normalizedPhoneNumber,
        firstName,
        lastName,
        date: appointmentDate,
        status: 'booked',
        employeeId: employeeId || 'default',
        notes: notes || undefined,
      })

      // Wyślij email potwierdzenia (asynchronicznie, nie blokuje odpowiedzi)
      sendBookingConfirmationEmail({
        email: customerEmail,
        firstName,
        lastName,
        date: appointmentDate,
        service,
        duration,
      }).catch((error) => {
        console.error('Error sending confirmation email:', error)
        // Logujemy błąd, ale nie przerywamy procesu
      })

      res.status(201).json({
        message: 'Booking created successfully',
        appointment: {
          id: appointment._id,
          service,
          duration,
          customerEmail,
          phoneNumber,
          firstName,
          lastName,
          date: appointment.date,
          status: appointment.status,
          employeeId: appointment.employeeId,
          notes: appointment.notes,
          createdAt: appointment.createdAt,
        },
      })
    } catch (error) {
      console.error('Booking creation error:', error)

      // Obsługa błędów Zod
      if (error && typeof error === 'object' && 'name' in error && error.name === 'ZodError') {
        res.status(400).json({
          error: 'Validation error',
          details: (error as any).errors,
        })
        return
      }

      // Obsługa błędów MongoDB (duplikaty, etc.)
      if (error && typeof error === 'object' && 'code' in error) {
        if ((error as any).code === 11000) {
          res.status(409).json({ error: 'Booking already exists' })
          return
        }
      }

      res.status(500).json({ error: 'Failed to create booking' })
    }
  },
)

/**
 * GET /api/bookings
 * Publiczny endpoint do pobierania dostępnych rezerwacji
 * Query params: date?, startDate?, endDate?, status?
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { date, startDate, endDate, status } = req.query

    const query: any = {}

    // Filtrowanie po dacie
    if (date) {
      const startOfDay = new Date(date as string)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(date as string)
      endOfDay.setHours(23, 59, 59, 999)
      query.date = { $gte: startOfDay, $lte: endOfDay }
    } else if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate as string),
        $lte: new Date(endDate as string),
      }
    }

    // Filtrowanie po statusie
    if (status) {
      query.status = status
    } else {
      // Domyślnie pokazuj tylko zarezerwowane i dostępne
      query.status = { $in: ['booked', 'available'] }
    }

    const appointments = await Appointment.find(query)
      .sort({ date: 1 })
      .select('-smsConfirmationCode -__v')
      .limit(100) // Limit dla bezpieczeństwa

    res.json({
      count: appointments.length,
      appointments,
    })
  } catch (error) {
    console.error('Get bookings error:', error)
    res.status(500).json({ error: 'Failed to fetch bookings' })
  }
})

export default router
