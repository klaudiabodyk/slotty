import express, { Request, Response, NextFunction } from 'express'
import serverless from 'serverless-http'
import mongoose from 'mongoose'
import cors from 'cors'
import helmet from 'helmet'
import session from 'express-session'
import axios from 'axios'
import { RateLimiterMemory } from 'rate-limiter-flexible'
import Appointment from '../models/Appointment'
import BusinessHours from '../models/BusinessHours'
import EmployeeSchedule from '../models/EmployeeSchedule'
import User from '../models/User'
import authRoutes from '../routes/auth'
import bookingsRoutes from '../routes/bookings'
import { authenticate, requireAdmin } from '../middleware/auth'
import { appointmentSchema } from '../../src/schemas/appointment'
import { SERVICE_IDS, SERVICES, getServiceName } from '../../src/data/services'

const app = express()
app.use(helmet())
app.use(express.json())
app.use(cors())

// Konfiguracja sesji dla AdminJS
app.use(
  session({
    secret: process.env.JWT_SECRET || 'change-me-in-production',
    resave: false,
    saveUninitialized: true,
    cookie: {
      httpOnly: process.env.NODE_ENV === 'production',
      secure: process.env.NODE_ENV === 'production',
    },
  }),
)

// Rate limiter setup
const rateLimiter = new RateLimiterMemory({
  points: 10, // 10 requests
  duration: 1, // per 1 second by IP
})

const rateLimitMiddleware = (req: Request, res: Response, next: NextFunction) => {
  rateLimiter
    .consume(req.ip || 'anonymous')
    .then(() => {
      next()
    })
    .catch(() => {
      res.status(429).send('Too Many Requests')
    })
}

app.use(rateLimitMiddleware)

const router = express.Router()

const isLocalDev =
  process.env.NETLIFY_DEV === 'true' ||
  process.env.NODE_ENV === 'development' ||
  process.env.NODE_ENV === 'test'
const useMemoryStore = !process.env.MONGODB_URI && isLocalDev
let warnedMissingMongoUri = false
let warnedMissingBrevoSmsConfig = false

// Warunkowy import AdminJS tylko w trybie lokalnym (aby uniknąć błędów URL w serverless)
let AdminJS: any
let AdminJSExpress: any
let AdminJSMongoose: any

// Funkcja do ładowania AdminJS modułów
async function loadAdminJSModules() {
  if (isLocalDev && process.env.MONGODB_URI && !useMemoryStore) {
    try {
      const adminjsModule = await import('adminjs')
      const adminjsExpressModule = await import('@adminjs/express')
      const adminjsMongooseModule = await import('@adminjs/mongoose')
      AdminJS = adminjsModule.default
      AdminJSExpress = adminjsExpressModule.default
      AdminJSMongoose = adminjsMongooseModule
      return true
    } catch (error) {
      console.warn('Failed to load AdminJS modules:', error)
      return false
    }
  }
  return false
}

// Funkcja do inicjalizacji AdminJS
async function initializeAdminJS() {
  // adminJsBaseUrl jest już zdefiniowany wyżej przed handleLogout
  const shouldEnableAdminJS =
    !useMemoryStore && process.env.MONGODB_URI && adminJsBaseUrl && isLocalDev

  if (!shouldEnableAdminJS) {
    return
  }

  const modulesLoaded = await loadAdminJSModules()
  if (!modulesLoaded || !AdminJS || !AdminJSExpress || !AdminJSMongoose) {
    console.log('AdminJS modules not loaded')
    return
  }

  try {
    // Rejestrujemy adapter Mongoose dla AdminJS
    AdminJS.registerAdapter({
      Resource: AdminJSMongoose.Resource,
      Database: AdminJSMongoose.Database,
    })

    const adminJs = new AdminJS({
      resources: [
        {
          resource: Appointment,
          options: {
            listProperties: [
              'firstName',
              'lastName',
              'customerEmail',
              'phoneNumber',
              'date',
              'service',
              'status',
              'employeeId',
            ],
            showProperties: [
              'firstName',
              'lastName',
              'customerEmail',
              'phoneNumber',
              'date',
              'service',
              'duration',
              'status',
              'employeeId',
              'notes',
              'createdAt',
              'updatedAt',
            ],
            editProperties: [
              'firstName',
              'lastName',
              'customerEmail',
              'phoneNumber',
              'date',
              'service',
              'duration',
              'status',
              'employeeId',
              'notes',
            ],
            filterProperties: ['status', 'service', 'employeeId', 'date', 'customerEmail'],
            properties: {
              date: { type: 'datetime' },
              createdAt: { type: 'datetime' },
              updatedAt: { type: 'datetime' },
              status: {
                availableValues: [
                  { value: 'available', label: 'Available' },
                  { value: 'booked', label: 'Booked' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'blocked', label: 'Blocked' },
                  { value: 'pending', label: 'Pending' },
                ],
              },
            },
          },
        },
        {
          resource: User,
          options: {
            listProperties: ['email', 'role', 'isVerified', 'createdAt'],
            showProperties: ['email', 'role', 'isVerified', 'createdAt', 'updatedAt'],
            editProperties: ['email', 'isVerified'],
            filterProperties: ['role', 'isVerified'],
            properties: {
              password: { type: 'password', isVisible: false },
            },
          },
        },
        {
          resource: BusinessHours,
          options: {
            listProperties: ['key', 'updatedAt'],
          },
        },
        {
          resource: EmployeeSchedule,
          options: {
            listProperties: ['employeeId', 'date', 'status', 'startTime', 'endTime'],
          },
        },
      ],
      rootPath: '/admin',
      ...(adminJsBaseUrl ? { url: adminJsBaseUrl } : {}),
      branding: {
        companyName: 'Salon Booker Pro',
        logo: false,
      },
      locale: {
        language: 'pl',
        translations: {
          labels: {
            Appointment: 'Rezerwacje',
            User: 'Użytkownicy',
            BusinessHours: 'Godziny otwarcia',
            EmployeeSchedule: 'Harmonogram pracowników',
          },
        },
      },
    })

    // Konfiguracja routera AdminJS z autentykacją
    const adminRouter = AdminJSExpress.buildAuthenticatedRouter(
      adminJs,
      {
        authenticate: async (email: string, password: string) => {
          try {
            const user = await User.findOne({ email }).select('+password')
            if (!user || !user.isVerified) {
              return null
            }
            const isValidPassword = await user.comparePassword(password)
            if (!isValidPassword) {
              return null
            }
            return {
              email: user.email,
              role: user.role,
            }
          } catch (error) {
            console.error('AdminJS authentication error:', error)
            return null
          }
        },
        cookieName: 'adminjs',
        cookiePassword: process.env.JWT_SECRET || 'change-me-in-production',
        logoutPath: '/admin/logout', // Explicit logout path
      },
      null,
      {
        resave: false,
        saveUninitialized: true,
        secret: process.env.JWT_SECRET || 'change-me-in-production',
        cookie: {
          httpOnly: process.env.NODE_ENV === 'production',
          secure: process.env.NODE_ENV === 'production',
        },
      },
    )

    // Custom logout handler - przekierowanie na stronę główną po wylogowaniu
    // Dodajemy również do routera AdminJS jako backup (główny handler jest już w app)
    adminRouter.all('/logout', (req: Request, res: Response) => {
      req.session.destroy((err) => {
        if (err) {
          console.error('Error destroying session:', err)
        }
        res.clearCookie('adminjs')
        res.clearCookie('connect.sid')
        res.clearCookie('adminjs.sid')
        // Przekierowanie na stronę główną zamiast pustej strony
        res.redirect('/')
      })
    })

    app.use(adminJs.options.rootPath, adminRouter)
    console.log(`AdminJS panel available at ${adminJsBaseUrl}${adminJs.options.rootPath}`)
  } catch (error) {
    console.error('Failed to initialize AdminJS:', error)
  }
}
type ServiceId = (typeof SERVICE_IDS)[number]
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6
type BusinessHour = {
  dayOfWeek: Weekday
  startTime: string
  endTime: string
  isClosed?: boolean
  weekOfMonth?: number // 1-5 (tydzień miesiąca, undefined = wszystkie tygodnie)
}
type ScheduleBreak = {
  startTime: string
  endTime: string
}
type EmployeeScheduleEntry = {
  _id: string
  employeeId: string
  date: string
  startTime: string
  endTime: string
  status: 'working' | 'off'
  breaks: ScheduleBreak[]
  createdAt: Date
  updatedAt: Date
}
const DEFAULT_EMPLOYEE_ID = 'default'

const memoryAppointments: Array<{
  _id: string
  service: ServiceId
  duration: number
  customerEmail: string
  phoneNumber: string
  firstName: string
  lastName: string
  date: Date
  status: 'available' | 'booked' | 'cancelled' | 'blocked' | 'pending'
  employeeId?: string
  notes?: string
  smsConfirmationCode?: string
  smsConfirmationExpiresAt?: Date
  smsConfirmedAt?: Date
  createdAt: Date
  updatedAt: Date
}> = []
const memoryBusinessHours: {
  key: string
  weeklyHours: BusinessHour[]
  createdAt: Date
  updatedAt: Date
}[] = []
const memoryEmployeeSchedules: EmployeeScheduleEntry[] = []

const BREVO_SMS_URL = 'https://api.brevo.com/v3/transactionalSMS/sms'
const brevoApiKey = process.env.BREVO_API_KEY
const brevoSmsSender = process.env.BREVO_SMS_SENDER
const isBrevoSmsEnabled = Boolean(brevoApiKey && brevoSmsSender)
const MAX_DAILY_APPOINTMENTS_PER_PHONE = 4
const SMS_CONFIRMATION_CODE_LENGTH = 6
const SMS_CONFIRMATION_TTL_MINUTES = Number(process.env.SMS_CONFIRMATION_TTL_MINUTES ?? 10)

const formatAppointmentDate = (value: Date) =>
  new Intl.DateTimeFormat('pl-PL', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(value)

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

const resolveSmsRecipient = (phoneNumber: string) => {
  if (!isBrevoSmsEnabled) {
    if (!warnedMissingBrevoSmsConfig) {
      console.warn('Brevo SMS disabled: missing BREVO_API_KEY or BREVO_SMS_SENDER.')
      warnedMissingBrevoSmsConfig = true
    }
    return null
  }
  const recipient = normalizePhoneNumber(phoneNumber)
  if (!recipient) {
    console.warn('Brevo SMS skipped: empty recipient after normalization.')
    return null
  }
  if (!recipient.startsWith('+')) {
    console.warn('Brevo SMS recipient is missing country code (E.164).', { recipient })
  }
  return recipient
}

const sendBrevoSms = async (recipient: string, content: string, context: string) => {
  try {
    await axios.post(
      BREVO_SMS_URL,
      {
        sender: brevoSmsSender,
        recipient,
        content,
        type: 'transactional',
      },
      {
        headers: {
          'api-key': brevoApiKey,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        timeout: 10000,
      },
    )
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(`Failed to send ${context} via Brevo:`, {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
      })
      return
    }
    console.error(`Failed to send ${context} via Brevo:`, error)
  }
}

const generateSmsConfirmationCode = () =>
  Array.from({ length: SMS_CONFIRMATION_CODE_LENGTH }, () => Math.floor(Math.random() * 10)).join(
    '',
  )

const omitSmsConfirmationCode = <T extends { smsConfirmationCode?: string }>(appointment: T) => {
  const { smsConfirmationCode: _code, ...rest } = appointment as T & {
    smsConfirmationCode?: string
  }
  return rest
}

const sendBookingSms = async (payload: {
  firstName: string
  phoneNumber: string
  date: Date
  service: ServiceId
}) => {
  const recipient = resolveSmsRecipient(payload.phoneNumber)
  if (!recipient) return

  const serviceName = getServiceName(payload.service)
  const formattedDate = formatAppointmentDate(payload.date)
  const content = `Cześć ${payload.firstName}, Twoja rezerwacja (${serviceName}) na ${formattedDate} została utworzona. Do zobaczenia!`
  await sendBrevoSms(recipient, content, 'booking SMS')
}

const sendBookingConfirmationSms = async (payload: {
  firstName: string
  phoneNumber: string
  date: Date
  service: ServiceId
  code: string
  expiresAt: Date
}) => {
  const recipient = resolveSmsRecipient(payload.phoneNumber)
  if (!recipient) return

  const serviceName = getServiceName(payload.service)
  const formattedDate = formatAppointmentDate(payload.date)
  const expiresAt = formatAppointmentDate(payload.expiresAt)
  const content = `Cześć ${payload.firstName}, kod potwierdzenia rezerwacji (${serviceName}) na ${formattedDate}: ${payload.code}. Kod ważny do ${expiresAt}.`
  await sendBrevoSms(recipient, content, 'booking confirmation SMS')
}

const sendBookingUpdateSms = async (payload: {
  firstName: string
  phoneNumber: string
  date: Date
  service: ServiceId
}) => {
  const recipient = resolveSmsRecipient(payload.phoneNumber)
  if (!recipient) return

  const serviceName = getServiceName(payload.service)
  const formattedDate = formatAppointmentDate(payload.date)
  const content = `Cześć ${payload.firstName}, Twoja rezerwacja (${serviceName}) została zaktualizowana. Nowy termin: ${formattedDate}.`
  await sendBrevoSms(recipient, content, 'booking update SMS')
}

const sendBookingCancellationSms = async (payload: {
  firstName: string
  phoneNumber: string
  date: Date
  service: ServiceId
}) => {
  const recipient = resolveSmsRecipient(payload.phoneNumber)
  if (!recipient) return

  const serviceName = getServiceName(payload.service)
  const formattedDate = formatAppointmentDate(payload.date)
  const content = `Cześć ${payload.firstName}, Twoja rezerwacja (${serviceName}) na ${formattedDate} została odwołana. Jeśli to pomyłka, skontaktuj się z nami.`
  await sendBrevoSms(recipient, content, 'booking cancellation SMS')
}

// MongoDB connection
const connectDB = async () => {
  if (useMemoryStore) {
    if (!warnedMissingMongoUri) {
      console.warn('MONGODB_URI is not set; using in-memory appointments store.')
      warnedMissingMongoUri = true
    }
    return
  }
  if (mongoose.connection.readyState === 1) {
    return
  }

  const mongoUri = process.env.MONGODB_URI
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not set')
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    })
    console.log('MongoDB connected')
  } catch (error) {
    const err = error as Error & { name?: string; code?: string }
    console.error('MongoDB connection error:', {
      name: err?.name,
      message: err?.message,
      code: err?.code,
      uriLength: mongoUri.length,
    })
    throw error
  }
}

const ensureDatabaseConnection = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await connectDB()
    await expirePendingAppointments()
    next()
  } catch (error) {
    const err = error as Error & { name?: string; code?: string }
    console.error('Database connection failed:', {
      name: err?.name,
      message: err?.message,
      code: err?.code,
    })
    res.status(500).json({ error: 'Database connection failed' })
  }
}

const expirePendingAppointments = async () => {
  const now = new Date()
  if (useMemoryStore) {
    memoryAppointments.forEach((appt, index) => {
      if (
        appt.status === 'pending' &&
        appt.smsConfirmationExpiresAt &&
        appt.smsConfirmationExpiresAt.getTime() <= now.getTime()
      ) {
        memoryAppointments[index] = {
          ...appt,
          status: 'cancelled',
          smsConfirmationCode: undefined,
          smsConfirmationExpiresAt: undefined,
          smsConfirmedAt: undefined,
          updatedAt: now,
        }
      }
    })
    return
  }
  await Appointment.updateMany(
    { status: 'pending', smsConfirmationExpiresAt: { $lte: now } },
    {
      $set: { status: 'cancelled' },
      $unset: { smsConfirmationCode: '', smsConfirmationExpiresAt: '', smsConfirmedAt: '' },
    },
  )
}

// Middleware to ensure DB connection
router.use(ensureDatabaseConnection)

// Helper function to check for appointment overlaps
const checkOverlap = async (
  date: Date,
  duration: number,
  excludeId?: string,
  statuses: Array<'available' | 'booked' | 'cancelled' | 'blocked' | 'pending'> = ['booked'],
  employeeId?: string,
): Promise<boolean> => {
  const startTime = new Date(date)
  const endTime = new Date(date.getTime() + duration * 60000)

  if (useMemoryStore) {
    const overlapping = memoryAppointments.find((appt) => {
      if (excludeId && appt._id === excludeId) return false
      if (!statuses.includes(appt.status)) return false
      const appointmentEmployee = appt.employeeId ?? DEFAULT_EMPLOYEE_ID
      if (employeeId && appointmentEmployee !== employeeId) return false
      const apptStart = appt.date.getTime()
      const apptEnd = apptStart + appt.duration * 60000
      return apptStart < endTime.getTime() && apptEnd > startTime.getTime()
    })
    return !!overlapping
  }

  const query: any = {
    status: { $in: statuses },
    date: {
      $lt: endTime,
    },
    $expr: {
      $gt: [{ $add: ['$date', { $multiply: ['$duration', 60000] }] }, startTime],
    },
  }

  if (excludeId) {
    query._id = { $ne: excludeId }
  }
  if (employeeId) {
    query.$or = [{ employeeId }, { employeeId: { $exists: false } }]
  }

  const overlapping = await Appointment.findOne(query)
  return !!overlapping
}

const findAvailableSlot = async (date: Date, duration: number, employeeId?: string) => {
  if (useMemoryStore) {
    return memoryAppointments.find(
      (appt) =>
        appt.status === 'available' &&
        appt.duration === duration &&
        appt.date.getTime() === date.getTime() &&
        (appt.employeeId ?? DEFAULT_EMPLOYEE_ID) === (employeeId ?? DEFAULT_EMPLOYEE_ID),
    )
  }

  const query: any = {
    status: 'available',
    duration,
    date,
  }
  if (employeeId) {
    query.$or = [{ employeeId }, { employeeId: { $exists: false } }]
  }
  return Appointment.findOne(query)
}

const DEFAULT_BUSINESS_HOURS: BusinessHour[] = [
  { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 2, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 3, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 4, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 5, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 6, startTime: '00:00', endTime: '00:00', isClosed: true },
  { dayOfWeek: 0, startTime: '00:00', endTime: '00:00', isClosed: true },
]

const pad = (value: number) => value.toString().padStart(2, '0')
const formatDateKey = (value: Date) =>
  `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`

const isValidTimeString = (value: string) => {
  if (!/^\d{2}:\d{2}$/.test(value)) return false
  const [hh, mm] = value.split(':').map(Number)
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59
}

const timeToMinutes = (value: string) => {
  const [hh, mm] = value.split(':').map(Number)
  return hh * 60 + mm
}

const buildDateTime = (dateKey: string, time: string) => new Date(`${dateKey}T${time}:00`)

const getServiceDuration = (serviceId?: string) => {
  if (!serviceId) return null
  return SERVICES.find((service) => service.id === serviceId)?.duration ?? null
}

const normalizeBreaks = (breaks?: ScheduleBreak[]) =>
  (breaks ?? []).filter(
    (item) => isValidTimeString(item.startTime) && isValidTimeString(item.endTime),
  )

const isTimeRangeValid = (startTime: string, endTime: string) => {
  if (!isValidTimeString(startTime) || !isValidTimeString(endTime)) return false
  return timeToMinutes(endTime) > timeToMinutes(startTime)
}

const rangeOverlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
  aStart < bEnd && aEnd > bStart

const getBusinessHoursConfig = async (): Promise<BusinessHour[]> => {
  if (useMemoryStore) {
    if (memoryBusinessHours.length === 0) {
      const now = new Date()
      memoryBusinessHours.push({
        key: 'default',
        weeklyHours: DEFAULT_BUSINESS_HOURS,
        createdAt: now,
        updatedAt: now,
      })
    }
    return memoryBusinessHours[0].weeklyHours
  }
  let doc = await BusinessHours.findOne({ key: 'default' })
  if (!doc) {
    doc = await BusinessHours.create({ key: 'default', weeklyHours: DEFAULT_BUSINESS_HOURS })
  }
  return doc.weeklyHours as BusinessHour[]
}

const getBusinessHoursForWeekday = async (weekday: Weekday, dateKey?: string) => {
  const weeklyHours = await getBusinessHoursConfig()
  let weekOfMonth: number | undefined

  if (dateKey) {
    const date = new Date(`${dateKey}T00:00:00`)
    weekOfMonth = Math.ceil(date.getDate() / 7)

    // Najpierw szukamy godzin dla konkretnego tygodnia miesiąca
    const weekSpecific = weeklyHours.find(
      (item) => item.dayOfWeek === weekday && item.weekOfMonth === weekOfMonth,
    )
    if (weekSpecific && !weekSpecific.isClosed) return weekSpecific
  }

  // Jeśli nie ma, używamy domyślnych godzin (bez weekOfMonth)
  const entry = weeklyHours.find((item) => item.dayOfWeek === weekday && !item.weekOfMonth)
  if (!entry || entry.isClosed) return null
  return entry
}

const getEmployeeScheduleForDate = async (employeeId: string, dateKey: string) => {
  if (useMemoryStore) {
    return (
      memoryEmployeeSchedules.find(
        (item) => item.employeeId === employeeId && item.date === dateKey,
      ) ?? null
    )
  }
  return EmployeeSchedule.findOne({ employeeId, date: dateKey })
}

const resolveScheduleForDate = async (employeeId: string, dateKey: string, weekday: Weekday) => {
  const schedule = await getEmployeeScheduleForDate(employeeId, dateKey)
  if (schedule) {
    if (schedule.status === 'off') return null
    return {
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      breaks: normalizeBreaks(schedule.breaks),
      source: 'employee' as const,
    }
  }
  const businessHours = await getBusinessHoursForWeekday(weekday, dateKey)
  if (!businessHours) return null
  return {
    startTime: businessHours.startTime,
    endTime: businessHours.endTime,
    breaks: [],
    source: 'business' as const,
  }
}

const isWithinSchedule = (
  date: Date,
  duration: number,
  schedule: { startTime: string; endTime: string; breaks: ScheduleBreak[] } | null,
) => {
  if (!schedule) return false
  const dateKey = formatDateKey(date)
  const slotStart = date.getTime()
  const slotEnd = slotStart + duration * 60000
  const scheduleStart = buildDateTime(dateKey, schedule.startTime).getTime()
  const scheduleEnd = buildDateTime(dateKey, schedule.endTime).getTime()
  if (slotStart < scheduleStart || slotEnd > scheduleEnd) return false
  const slotStartMinutes = timeToMinutes(formatTime(date))
  const slotEndMinutes = slotStartMinutes + duration
  const overlapsBreak = schedule.breaks.some((pause) => {
    const breakStart = timeToMinutes(pause.startTime)
    const breakEnd = timeToMinutes(pause.endTime)
    return rangeOverlaps(slotStartMinutes, slotEndMinutes, breakStart, breakEnd)
  })
  return !overlapsBreak
}

const formatTime = (value: Date) => `${pad(value.getHours())}:${pad(value.getMinutes())}`

const getAppointmentsInRange = async (
  start: Date,
  end: Date,
  employeeId?: string,
  statuses: Array<'available' | 'booked' | 'cancelled' | 'blocked' | 'pending'> = ['booked'],
) => {
  if (useMemoryStore) {
    return memoryAppointments.filter((appt) => {
      const appointmentEmployee = appt.employeeId ?? DEFAULT_EMPLOYEE_ID
      if (employeeId && appointmentEmployee !== employeeId) return false
      if (!statuses.includes(appt.status)) return false
      return appt.date >= start && appt.date <= end
    })
  }
  const query: any = {
    status: { $in: statuses },
    date: { $gte: start, $lte: end },
  }
  if (employeeId) {
    query.$or = [{ employeeId }, { employeeId: { $exists: false } }]
  }
  return Appointment.find(query)
}

const getScheduleConflicts = async (
  employeeId: string,
  dateKey: string,
  schedule: { startTime: string; endTime: string; breaks: ScheduleBreak[] } | null,
) => {
  const dayStart = buildDateTime(dateKey, '00:00')
  const dayEnd = buildDateTime(dateKey, '23:59')
  const appointments = await getAppointmentsInRange(dayStart, dayEnd, employeeId, [
    'booked',
    'pending',
  ])
  return appointments.filter((appt) => !isWithinSchedule(appt.date, appt.duration, schedule))
}

const listDateKeysBetween = (startKey: string, endKey: string) => {
  const startDate = new Date(`${startKey}T00:00:00`)
  const endDate = new Date(`${endKey}T00:00:00`)
  const days: string[] = []
  const cursor = new Date(startDate)
  while (cursor <= endDate) {
    days.push(formatDateKey(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return days
}

const addDaysToKey = (dateKey: string, days: number) => {
  const date = new Date(`${dateKey}T00:00:00`)
  date.setDate(date.getDate() + days)
  return formatDateKey(date)
}

const listWeekKeys = (startKey: string) =>
  Array.from({ length: 7 }, (_, idx) => addDaysToKey(startKey, idx))

const computeAvailabilitySlots = async (
  employeeId: string,
  serviceId: string,
  startKey: string,
  endKey: string,
  stepMinutes = 15,
) => {
  const duration = getServiceDuration(serviceId)
  if (!duration) {
    return []
  }
  const dateKeys = listDateKeysBetween(startKey, endKey)
  const rangeStart = new Date(`${startKey}T00:00:00`)
  const rangeEnd = new Date(`${endKey}T23:59:59`)
  const appointments = await getAppointmentsInRange(rangeStart, rangeEnd, employeeId, [
    'booked',
    'blocked',
    'pending',
  ])
  const slots: Array<{ start: Date; end: Date }> = []
  for (const dateKey of dateKeys) {
    const date = new Date(`${dateKey}T00:00:00`)
    const schedule = await resolveScheduleForDate(employeeId, dateKey, date.getDay() as Weekday)
    if (!schedule) continue
    const scheduleStartMinutes = timeToMinutes(schedule.startTime)
    const scheduleEndMinutes = timeToMinutes(schedule.endTime)
    for (
      let cursor = scheduleStartMinutes;
      cursor + duration <= scheduleEndMinutes;
      cursor += stepMinutes
    ) {
      const slotStart = buildDateTime(
        dateKey,
        `${pad(Math.floor(cursor / 60))}:${pad(cursor % 60)}`,
      )
      const slotEnd = new Date(slotStart.getTime() + duration * 60000)
      if (!isWithinSchedule(slotStart, duration, schedule)) continue
      const overlapsAppointment = appointments.some((appt) => {
        const apptStart = appt.date.getTime()
        const apptEnd = apptStart + appt.duration * 60000
        return rangeOverlaps(slotStart.getTime(), slotEnd.getTime(), apptStart, apptEnd)
      })
      if (!overlapsAppointment) {
        slots.push({ start: slotStart, end: slotEnd })
      }
    }
  }
  return slots
}

// Business hours & schedules
router.get('/business-hours', async (req: Request, res: Response) => {
  try {
    const weeklyHours = await getBusinessHoursConfig()
    res.json({ weeklyHours })
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch business hours' })
  }
})

router.put('/business-hours', async (req: Request, res: Response) => {
  try {
    const weeklyHours = Array.isArray(req.body?.weeklyHours)
      ? (req.body.weeklyHours as BusinessHour[])
      : null
    if (!weeklyHours) {
      return res.status(400).json({ error: 'weeklyHours is required' })
    }
    for (const entry of weeklyHours) {
      if (typeof entry.dayOfWeek !== 'number' || entry.dayOfWeek < 0 || entry.dayOfWeek > 6) {
        return res.status(400).json({ error: 'Invalid dayOfWeek' })
      }
      if (!entry.isClosed && !isTimeRangeValid(entry.startTime, entry.endTime)) {
        return res.status(400).json({ error: 'Invalid business hours range' })
      }
    }
    const now = new Date()
    if (useMemoryStore) {
      if (memoryBusinessHours.length === 0) {
        memoryBusinessHours.push({
          key: 'default',
          weeklyHours,
          createdAt: now,
          updatedAt: now,
        })
      } else {
        memoryBusinessHours[0] = {
          ...memoryBusinessHours[0],
          weeklyHours,
          updatedAt: now,
        }
      }
      return res.json({ weeklyHours })
    }
    const updated = await BusinessHours.findOneAndUpdate(
      { key: 'default' },
      { weeklyHours },
      { upsert: true, new: true },
    )
    res.json({ weeklyHours: updated?.weeklyHours ?? weeklyHours })
  } catch (error) {
    res.status(500).json({ error: 'Failed to update business hours' })
  }
})

router.get('/employees/:employeeId/schedule', async (req: Request, res: Response) => {
  try {
    const employeeId = req.params.employeeId || DEFAULT_EMPLOYEE_ID
    const startKey =
      typeof req.query.startDate === 'string' ? req.query.startDate : formatDateKey(new Date())
    const endKey = typeof req.query.endDate === 'string' ? req.query.endDate : startKey
    const dateKeys = listDateKeysBetween(startKey, endKey)
    const responses = await Promise.all(
      dateKeys.map(async (dateKey) => {
        const date = new Date(`${dateKey}T00:00:00`)
        const schedule = await resolveScheduleForDate(employeeId, dateKey, date.getDay() as Weekday)
        if (!schedule) {
          return {
            date: dateKey,
            employeeId,
            status: 'off' as const,
            startTime: null,
            endTime: null,
            breaks: [],
            source: 'business' as const,
          }
        }
        return {
          date: dateKey,
          employeeId,
          status: 'working' as const,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          breaks: schedule.breaks,
          source: schedule.source,
        }
      }),
    )
    res.json(responses)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch schedule' })
  }
})

router.put('/employees/:employeeId/schedule', async (req: Request, res: Response) => {
  try {
    const employeeId = req.params.employeeId || DEFAULT_EMPLOYEE_ID
    const { date, startTime, endTime, breaks = [], status = 'working' } = req.body ?? {}
    if (!date || typeof date !== 'string') {
      return res.status(400).json({ error: 'date is required' })
    }
    const dateKey = date.length === 10 ? date : formatDateKey(new Date(date))
    const weekday = new Date(`${dateKey}T00:00:00`).getDay() as Weekday
    const businessHours = await getBusinessHoursForWeekday(weekday, dateKey)
    if (status === 'working') {
      if (!isTimeRangeValid(startTime, endTime)) {
        return res.status(400).json({ error: 'Invalid schedule time range' })
      }
      if (!businessHours) {
        return res.status(400).json({ error: 'Business is closed for this day' })
      }
      if (
        timeToMinutes(startTime) < timeToMinutes(businessHours.startTime) ||
        timeToMinutes(endTime) > timeToMinutes(businessHours.endTime)
      ) {
        return res.status(400).json({ error: 'Schedule must be within business hours' })
      }
      const normalizedBreaks = normalizeBreaks(breaks)
      for (const pause of normalizedBreaks) {
        if (!isTimeRangeValid(pause.startTime, pause.endTime)) {
          return res.status(400).json({ error: 'Invalid break range' })
        }
        if (
          timeToMinutes(pause.startTime) < timeToMinutes(startTime) ||
          timeToMinutes(pause.endTime) > timeToMinutes(endTime)
        ) {
          return res.status(400).json({ error: 'Breaks must be within schedule hours' })
        }
      }
      const conflicts = await getScheduleConflicts(employeeId, dateKey, {
        startTime,
        endTime,
        breaks: normalizedBreaks,
      })
      if (conflicts.length > 0) {
        return res.status(409).json({
          error: 'Schedule conflicts with booked appointments',
          conflicts,
        })
      }
    }
    const now = new Date()
    if (useMemoryStore) {
      const index = memoryEmployeeSchedules.findIndex(
        (entry) => entry.employeeId === employeeId && entry.date === dateKey,
      )
      const payload: EmployeeScheduleEntry = {
        _id:
          index >= 0
            ? memoryEmployeeSchedules[index]._id
            : new mongoose.Types.ObjectId().toString(),
        employeeId,
        date: dateKey,
        startTime: startTime ?? '00:00',
        endTime: endTime ?? '00:00',
        status,
        breaks: normalizeBreaks(breaks),
        createdAt: index >= 0 ? memoryEmployeeSchedules[index].createdAt : now,
        updatedAt: now,
      }
      if (index >= 0) {
        memoryEmployeeSchedules[index] = payload
      } else {
        memoryEmployeeSchedules.push(payload)
      }
      return res.json(payload)
    }
    const updated = await EmployeeSchedule.findOneAndUpdate(
      { employeeId, date: dateKey },
      {
        employeeId,
        date: dateKey,
        startTime: startTime ?? '00:00',
        endTime: endTime ?? '00:00',
        status,
        breaks: normalizeBreaks(breaks),
      },
      { upsert: true, new: true },
    )
    res.json(updated)
  } catch (error) {
    res.status(500).json({ error: 'Failed to update schedule' })
  }
})

router.post('/employees/:employeeId/schedule/copy-week', async (req: Request, res: Response) => {
  try {
    const employeeId = req.params.employeeId || DEFAULT_EMPLOYEE_ID
    const { sourceWeekStart, targetWeekStart } = req.body ?? {}
    if (!sourceWeekStart || !targetWeekStart) {
      return res.status(400).json({ error: 'sourceWeekStart and targetWeekStart are required' })
    }
    const sourceKeys = listWeekKeys(sourceWeekStart)
    const targetKeys = listWeekKeys(targetWeekStart)
    const plannedEntries: Array<{
      date: string
      startTime: string
      endTime: string
      status: 'working' | 'off'
      breaks: ScheduleBreak[]
    }> = []
    for (let i = 0; i < sourceKeys.length; i += 1) {
      const sourceKey = sourceKeys[i]
      const targetKey = targetKeys[i]
      const date = new Date(`${sourceKey}T00:00:00`)
      const resolved = await resolveScheduleForDate(employeeId, sourceKey, date.getDay() as Weekday)
      if (!resolved) {
        plannedEntries.push({
          date: targetKey,
          startTime: '00:00',
          endTime: '00:00',
          status: 'off',
          breaks: [],
        })
      } else {
        plannedEntries.push({
          date: targetKey,
          startTime: resolved.startTime,
          endTime: resolved.endTime,
          status: 'working',
          breaks: resolved.breaks,
        })
      }
    }
    const conflicts: Array<{ date: string; appointments: any[] }> = []
    for (const entry of plannedEntries) {
      const schedule =
        entry.status === 'working'
          ? { startTime: entry.startTime, endTime: entry.endTime, breaks: entry.breaks }
          : null
      const conflicting = await getScheduleConflicts(employeeId, entry.date, schedule)
      if (conflicting.length > 0) {
        conflicts.push({ date: entry.date, appointments: conflicting })
      }
    }
    if (conflicts.length > 0) {
      return res.status(409).json({
        error: 'Schedule conflicts with booked appointments',
        conflicts,
      })
    }
    const now = new Date()
    if (useMemoryStore) {
      plannedEntries.forEach((entry) => {
        const index = memoryEmployeeSchedules.findIndex(
          (item) => item.employeeId === employeeId && item.date === entry.date,
        )
        const payload: EmployeeScheduleEntry = {
          _id:
            index >= 0
              ? memoryEmployeeSchedules[index]._id
              : new mongoose.Types.ObjectId().toString(),
          employeeId,
          date: entry.date,
          startTime: entry.startTime,
          endTime: entry.endTime,
          status: entry.status,
          breaks: entry.breaks,
          createdAt: index >= 0 ? memoryEmployeeSchedules[index].createdAt : now,
          updatedAt: now,
        }
        if (index >= 0) {
          memoryEmployeeSchedules[index] = payload
        } else {
          memoryEmployeeSchedules.push(payload)
        }
      })
      return res.json({ applied: plannedEntries.length })
    }
    await Promise.all(
      plannedEntries.map((entry) =>
        EmployeeSchedule.findOneAndUpdate(
          { employeeId, date: entry.date },
          {
            employeeId,
            date: entry.date,
            startTime: entry.startTime,
            endTime: entry.endTime,
            status: entry.status,
            breaks: entry.breaks,
          },
          { upsert: true, new: true },
        ),
      ),
    )
    res.json({ applied: plannedEntries.length })
  } catch (error) {
    res.status(500).json({ error: 'Failed to copy schedule' })
  }
})

router.get('/availability', async (req: Request, res: Response) => {
  try {
    const employeeId = (req.query.employeeId as string) || DEFAULT_EMPLOYEE_ID
    const serviceId = req.query.serviceId as string | undefined
    const dateKey = typeof req.query.date === 'string' ? req.query.date : null
    const startKey = typeof req.query.startDate === 'string' ? req.query.startDate : dateKey
    const endKey = typeof req.query.endDate === 'string' ? req.query.endDate : dateKey
    if (!serviceId || !startKey || !endKey) {
      return res.status(400).json({ error: 'serviceId and date range are required' })
    }
    const stepMinutes = req.query.stepMinutes ? Number(req.query.stepMinutes) : 15
    const slots = await computeAvailabilitySlots(
      employeeId,
      serviceId,
      startKey,
      endKey,
      stepMinutes,
    )
    res.json(
      slots.map((slot) => ({
        employeeId,
        serviceId,
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
      })),
    )
  } catch (error) {
    const err = error as Error & { name?: string; code?: string }
    console.error('Failed to compute availability:', {
      name: err?.name,
      message: err?.message,
      code: err?.code,
    })
    res.status(500).json({ error: 'Failed to compute availability' })
  }
})

// Admin Routes (Protected)
router.get('/admin/stats', async (req: Request, res: Response) => {
  try {
    if (useMemoryStore) {
      const buckets = new Map<string, number>()
      memoryAppointments
        .filter((appt) => appt.status === 'booked')
        .forEach((appt) => {
          const year = appt.date.getFullYear()
          const month = String(appt.date.getMonth() + 1).padStart(2, '0')
          const key = `${year}-${month}`
          buckets.set(key, (buckets.get(key) || 0) + 1)
        })
      const formattedStats = Array.from(buckets.entries())
        .sort((a, b) => (a[0] < b[0] ? 1 : -1))
        .map(([month, count]) => ({ month, count }))
      return res.json(formattedStats)
    }

    const stats = await Appointment.aggregate([
      { $match: { status: 'booked' } },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
    ])

    const formattedStats = stats.map((s) => ({
      month: `${s._id.year}-${String(s._id.month).padStart(2, '0')}`,
      count: s.count,
    }))

    res.json(formattedStats)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' })
  }
})

router.put('/admin/slots', async (req: Request, res: Response) => {
  try {
    const { date, status, duration = 60, employeeId = DEFAULT_EMPLOYEE_ID } = req.body
    if (!date || !status) {
      return res.status(400).json({ error: 'Date and status are required' })
    }
    if (!['available', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status for availability slot' })
    }
    const slotStatus = status as 'available' | 'cancelled'

    const appointmentDate = new Date(date)
    const dateKey = formatDateKey(appointmentDate)
    if (slotStatus === 'available') {
      const schedule = await resolveScheduleForDate(
        employeeId,
        dateKey,
        appointmentDate.getDay() as Weekday,
      )
      if (!isWithinSchedule(appointmentDate, duration, schedule)) {
        return res
          .status(409)
          .json({ error: 'Slot is outside employee schedule or business hours' })
      }
    }
    if (useMemoryStore) {
      const existingIndex = memoryAppointments.findIndex(
        (appt) =>
          appt.date.getTime() === appointmentDate.getTime() &&
          (appt.employeeId ?? DEFAULT_EMPLOYEE_ID) === employeeId,
      )
      const now = new Date()
      if (slotStatus === 'available') {
        const excludeId = existingIndex >= 0 ? memoryAppointments[existingIndex]._id : undefined
        const hasOverlap = await checkOverlap(
          appointmentDate,
          duration,
          excludeId,
          ['available', 'booked'],
          employeeId,
        )
        if (hasOverlap) {
          return res.status(409).json({ error: 'Time slot overlaps with booked appointment' })
        }
      }
      if (existingIndex >= 0) {
        if (memoryAppointments[existingIndex].status === 'booked') {
          return res.status(409).json({ error: 'Slot already booked' })
        }
        const updated = {
          ...memoryAppointments[existingIndex],
          status: slotStatus,
          duration,
          updatedAt: now,
        }
        memoryAppointments[existingIndex] = updated
        return res.json(updated)
      }
      const created = {
        _id: new mongoose.Types.ObjectId().toString(),
        date: appointmentDate,
        status: slotStatus,
        service: SERVICE_IDS[0],
        duration,
        customerEmail: 'admin@salon.pl',
        phoneNumber: '+48123456789',
        firstName: 'Admin',
        lastName: 'Salon',
        employeeId,
        createdAt: now,
        updatedAt: now,
      }
      memoryAppointments.push(created)
      return res.json(created)
    }

    let appointment = await Appointment.findOne({ date: appointmentDate, employeeId })
    if (slotStatus === 'available') {
      const excludeId = appointment?._id?.toString()
      const hasOverlap = await checkOverlap(
        appointmentDate,
        duration,
        excludeId,
        ['available', 'booked'],
        employeeId,
      )
      if (hasOverlap) {
        return res.status(409).json({ error: 'Time slot overlaps with booked appointment' })
      }
    }

    if (appointment) {
      if (appointment.status === 'booked') {
        return res.status(409).json({ error: 'Slot already booked' })
      }
      appointment.status = slotStatus
      appointment.duration = duration
      await appointment.save()
    } else {
      appointment = new Appointment({
        date: appointmentDate,
        status: slotStatus,
        service: SERVICE_IDS[0],
        duration,
        customerEmail: 'admin@salon.pl',
        phoneNumber: '+48123456789',
        firstName: 'Admin',
        lastName: 'Salon',
        employeeId,
      })
      await appointment.save()
    }
    res.json(appointment)
  } catch (error) {
    res.status(500).json({ error: 'Failed to update slot' })
  }
})

// Public Routes
router.get('/appointments', async (req: Request, res: Response) => {
  try {
    const { date, startDate, endDate, service, all, employeeId } = req.query
    const query: any = {}
    if (all !== 'true') query.status = { $in: ['booked', 'available'] }

    if (date) {
      const startOfDay = new Date(date as string)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(date as string)
      endOfDay.setHours(23, 59, 59, 999)
      query.date = { $gte: startOfDay, $lte: endOfDay }
    } else if (startDate && endDate) {
      const start = new Date(startDate as string)
      const end = new Date(endDate as string)
      query.date = { $gte: start, $lte: end }
    }

    if (service) query.service = service
    if (employeeId) {
      query.$or = [{ employeeId }, { employeeId: { $exists: false } }]
    }

    if (useMemoryStore) {
      const filtered = memoryAppointments.filter((appt) => {
        const appointmentEmployee = appt.employeeId ?? DEFAULT_EMPLOYEE_ID
        if (query.status) {
          if (query.status.$in && !query.status.$in.includes(appt.status)) return false
          if (!query.status.$in && appt.status !== query.status) return false
        }
        if (query.service && appt.service !== query.service) return false
        if (employeeId && appointmentEmployee !== employeeId) return false
        if (query.date) {
          const { $gte, $lte } = query.date
          const time = appt.date.getTime()
          if (time < $gte.getTime() || time > $lte.getTime()) return false
        }
        return true
      })
      const sorted = filtered.sort((a, b) => a.date.getTime() - b.date.getTime())
      return res.json(sorted.map((appt) => omitSmsConfirmationCode(appt)))
    }

    const appointments = await Appointment.find(query)
      .sort({ date: 1 })
      .select('-__v -smsConfirmationCode')
    res.json(appointments)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch appointments' })
  }
})

router.post('/appointments', async (req: Request, res: Response) => {
  try {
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
      requireSmsConfirmation,
    } = validatedData
    const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber)
    if (!normalizedPhoneNumber) {
      return res.status(400).json({ error: 'Phone number is required' })
    }
    const { start: dayStart, end: dayEnd } = getDayRange(date)
    const resolvedEmployeeId = employeeId ?? DEFAULT_EMPLOYEE_ID
    const shouldRequireSmsConfirmation = Boolean(requireSmsConfirmation && isBrevoSmsEnabled)
    const confirmationCode = shouldRequireSmsConfirmation ? generateSmsConfirmationCode() : null
    const confirmationExpiresAt = shouldRequireSmsConfirmation
      ? new Date(Date.now() + SMS_CONFIRMATION_TTL_MINUTES * 60000)
      : null
    const appointmentStatus: 'pending' | 'booked' = shouldRequireSmsConfirmation
      ? 'pending'
      : 'booked'
    const dateKey = formatDateKey(date)
    const schedule = await resolveScheduleForDate(
      resolvedEmployeeId,
      dateKey,
      date.getDay() as Weekday,
    )
    if (!isWithinSchedule(date, duration, schedule)) {
      return res.status(409).json({ error: 'Requested time is outside availability' })
    }

    const availableSlot = await findAvailableSlot(date, duration, resolvedEmployeeId)
    const hasOverlap = await checkOverlap(
      date,
      duration,
      (availableSlot as any)?._id,
      ['booked', 'blocked', 'pending'],
      resolvedEmployeeId,
    )
    if (hasOverlap) {
      return res.status(409).json({ error: 'Time slot overlaps with existing appointment' })
    }

    if (useMemoryStore) {
      const dailyCount = memoryAppointments.filter((appt) => {
        if (appt.status !== 'booked' && appt.status !== 'pending') return false
        const apptPhone = normalizePhoneNumber(appt.phoneNumber ?? '')
        if (apptPhone !== normalizedPhoneNumber) return false
        return appt.date >= dayStart && appt.date <= dayEnd
      }).length
      if (dailyCount >= MAX_DAILY_APPOINTMENTS_PER_PHONE) {
        return res.status(429).json({ error: 'Daily phone limit reached' })
      }
      const now = new Date()
      const index = memoryAppointments.findIndex((appt) => appt._id === (availableSlot as any)?._id)
      if (index >= 0) {
        const updated = {
          ...memoryAppointments[index],
          service,
          duration,
          customerEmail,
          phoneNumber: normalizedPhoneNumber,
          firstName,
          lastName,
          employeeId: resolvedEmployeeId,
          status: appointmentStatus,
          date,
          notes: notes || undefined,
          smsConfirmationCode: confirmationCode || undefined,
          smsConfirmationExpiresAt: confirmationExpiresAt || undefined,
          smsConfirmedAt: undefined,
          updatedAt: now,
        }
        memoryAppointments[index] = updated
        if (shouldRequireSmsConfirmation && confirmationCode && confirmationExpiresAt) {
          await sendBookingConfirmationSms({
            firstName,
            phoneNumber: normalizedPhoneNumber,
            date,
            service,
            code: confirmationCode,
            expiresAt: confirmationExpiresAt,
          })
          return res.status(201).json({
            confirmationRequired: true,
            appointmentId: updated._id,
            expiresAt: confirmationExpiresAt.toISOString(),
          })
        }
        await sendBookingSms({
          firstName,
          phoneNumber: normalizedPhoneNumber,
          date,
          service,
        })
        return res.status(201).json(omitSmsConfirmationCode(updated))
      }
      const created = {
        _id: new mongoose.Types.ObjectId().toString(),
        service,
        duration,
        customerEmail,
        phoneNumber: normalizedPhoneNumber,
        firstName,
        lastName,
        employeeId: resolvedEmployeeId,
        status: appointmentStatus,
        date,
        notes: notes || undefined,
        smsConfirmationCode: confirmationCode || undefined,
        smsConfirmationExpiresAt: confirmationExpiresAt || undefined,
        smsConfirmedAt: undefined,
        createdAt: now,
        updatedAt: now,
      }
      memoryAppointments.push(created)
      if (shouldRequireSmsConfirmation && confirmationCode && confirmationExpiresAt) {
        await sendBookingConfirmationSms({
          firstName,
          phoneNumber: normalizedPhoneNumber,
          date,
          service,
          code: confirmationCode,
          expiresAt: confirmationExpiresAt,
        })
        return res.status(201).json({
          confirmationRequired: true,
          appointmentId: created._id,
          expiresAt: confirmationExpiresAt.toISOString(),
        })
      }
      await sendBookingSms({
        firstName,
        phoneNumber: normalizedPhoneNumber,
        date,
        service,
      })
      return res.status(201).json(omitSmsConfirmationCode(created))
    }

    const dailyCount = await Appointment.countDocuments({
      phoneNumber: normalizedPhoneNumber,
      date: { $gte: dayStart, $lte: dayEnd },
      status: { $in: ['booked', 'pending'] },
    })
    if (dailyCount >= MAX_DAILY_APPOINTMENTS_PER_PHONE) {
      return res.status(429).json({ error: 'Daily phone limit reached' })
    }

    if (availableSlot) {
      const appointment = availableSlot as any
      appointment.service = service
      appointment.duration = duration
      appointment.customerEmail = customerEmail
      appointment.phoneNumber = normalizedPhoneNumber
      appointment.firstName = firstName
      appointment.lastName = lastName
      appointment.date = date
      appointment.status = appointmentStatus
      appointment.employeeId = resolvedEmployeeId
      appointment.smsConfirmationCode = confirmationCode || undefined
      appointment.smsConfirmationExpiresAt = confirmationExpiresAt || undefined
      appointment.smsConfirmedAt = undefined

      await appointment.save()
      if (shouldRequireSmsConfirmation && confirmationCode && confirmationExpiresAt) {
        await sendBookingConfirmationSms({
          firstName,
          phoneNumber: normalizedPhoneNumber,
          date,
          service,
          code: confirmationCode,
          expiresAt: confirmationExpiresAt,
        })
        return res.status(201).json({
          confirmationRequired: true,
          appointmentId: appointment._id?.toString(),
          expiresAt: confirmationExpiresAt.toISOString(),
        })
      }
      await sendBookingSms({
        firstName,
        phoneNumber: normalizedPhoneNumber,
        date,
        service,
      })
      return res.status(201).json(omitSmsConfirmationCode(appointment.toObject()))
    }

    const appointment = await Appointment.create({
      service,
      duration,
      customerEmail,
      phoneNumber: normalizedPhoneNumber,
      firstName,
      lastName,
      employeeId: resolvedEmployeeId,
      status: appointmentStatus,
      date,
      notes: notes || undefined,
      smsConfirmationCode: confirmationCode || undefined,
      smsConfirmationExpiresAt: confirmationExpiresAt || undefined,
      smsConfirmedAt: undefined,
    })
    if (shouldRequireSmsConfirmation && confirmationCode && confirmationExpiresAt) {
      await sendBookingConfirmationSms({
        firstName,
        phoneNumber: normalizedPhoneNumber,
        date,
        service,
        code: confirmationCode,
        expiresAt: confirmationExpiresAt,
      })
      return res.status(201).json({
        confirmationRequired: true,
        appointmentId: appointment._id?.toString(),
        expiresAt: confirmationExpiresAt.toISOString(),
      })
    }
    await sendBookingSms({
      firstName,
      phoneNumber: normalizedPhoneNumber,
      date,
      service,
    })
    res.status(201).json(omitSmsConfirmationCode(appointment.toObject()))
  } catch (error) {
    if (error instanceof Error && 'name' in error && error.name === 'ZodError') {
      return res.status(400).json({ error: (error as any).errors })
    }
    res.status(500).json({ error: 'Failed to create appointment' })
  }
})

router.post('/appointments/:id/confirm-sms', async (req: Request, res: Response) => {
  try {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : ''
    if (!code) {
      return res.status(400).json({ error: 'Confirmation code is required' })
    }

    if (useMemoryStore) {
      const index = memoryAppointments.findIndex((appt) => appt._id === req.params.id)
      if (index === -1) return res.status(404).json({ error: 'Appointment not found' })
      const appointment = memoryAppointments[index]
      if (appointment.status !== 'pending') {
        return res.status(409).json({ error: 'Appointment is not awaiting confirmation' })
      }
      if (!appointment.smsConfirmationCode || !appointment.smsConfirmationExpiresAt) {
        return res.status(409).json({ error: 'Confirmation is not available for this appointment' })
      }
      if (appointment.smsConfirmationExpiresAt.getTime() <= Date.now()) {
        const cancelled = {
          ...appointment,
          status: 'cancelled' as const,
          smsConfirmationCode: undefined,
          smsConfirmationExpiresAt: undefined,
          smsConfirmedAt: undefined,
          updatedAt: new Date(),
        }
        memoryAppointments[index] = cancelled
        return res.status(410).json({ error: 'Confirmation code expired' })
      }
      if (appointment.smsConfirmationCode !== code) {
        return res.status(400).json({ error: 'Invalid confirmation code' })
      }
      const now = new Date()
      const confirmed = {
        ...appointment,
        status: 'booked' as const,
        smsConfirmationCode: undefined,
        smsConfirmationExpiresAt: undefined,
        smsConfirmedAt: now,
        updatedAt: now,
      }
      memoryAppointments[index] = confirmed

      // Wysłanie SMS z potwierdzeniem wizyty po pomyślnej weryfikacji
      await sendBookingSms({
        firstName: confirmed.firstName,
        phoneNumber: confirmed.phoneNumber,
        date: confirmed.date,
        service: confirmed.service,
      })

      return res.json(omitSmsConfirmationCode(confirmed))
    }

    const appointment = await Appointment.findById(req.params.id).select('+smsConfirmationCode')
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' })
    if (appointment.status !== 'pending') {
      return res.status(409).json({ error: 'Appointment is not awaiting confirmation' })
    }
    if (!appointment.smsConfirmationCode || !appointment.smsConfirmationExpiresAt) {
      return res.status(409).json({ error: 'Confirmation is not available for this appointment' })
    }
    if (appointment.smsConfirmationExpiresAt.getTime() <= Date.now()) {
      appointment.status = 'cancelled'
      appointment.smsConfirmationCode = undefined
      appointment.smsConfirmationExpiresAt = undefined
      appointment.smsConfirmedAt = undefined
      await appointment.save()
      return res.status(410).json({ error: 'Confirmation code expired' })
    }
    if (appointment.smsConfirmationCode !== code) {
      return res.status(400).json({ error: 'Invalid confirmation code' })
    }
    appointment.status = 'booked'
    appointment.smsConfirmationCode = undefined
    appointment.smsConfirmationExpiresAt = undefined
    appointment.smsConfirmedAt = new Date()
    await appointment.save()

    // Wysłanie SMS z potwierdzeniem wizyty po pomyślnej weryfikacji
    await sendBookingSms({
      firstName: appointment.firstName,
      phoneNumber: appointment.phoneNumber,
      date: appointment.date,
      service: appointment.service as ServiceId,
    })

    return res.json(omitSmsConfirmationCode(appointment.toObject()))
  } catch (error) {
    res.status(500).json({ error: 'Failed to confirm appointment' })
  }
})

router.put('/appointments/:id', authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const shouldNotifyCustomer = req.body?.notifyCustomer === true
    const validatedData = appointmentSchema.parse(req.body)
    const normalizedPhoneNumber = normalizePhoneNumber(validatedData.phoneNumber)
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
    const resolvedEmployeeId = employeeId ?? DEFAULT_EMPLOYEE_ID
    const dateKey = formatDateKey(date)
    const schedule = await resolveScheduleForDate(
      resolvedEmployeeId,
      dateKey,
      date.getDay() as Weekday,
    )
    if (!isWithinSchedule(date, duration, schedule)) {
      return res.status(409).json({ error: 'Requested time is outside availability' })
    }

    const hasOverlap = await checkOverlap(
      date,
      duration,
      req.params.id,
      ['booked', 'blocked', 'pending'],
      resolvedEmployeeId,
    )
    if (hasOverlap) {
      return res.status(409).json({ error: 'Time slot overlaps with existing appointment' })
    }

    if (useMemoryStore) {
      const index = memoryAppointments.findIndex((appt) => appt._id === req.params.id)
      if (index === -1) return res.status(404).json({ error: 'Appointment not found' })
      const now = new Date()
      const updated = {
        ...memoryAppointments[index],
        service,
        duration,
        customerEmail,
        phoneNumber: normalizedPhoneNumber || phoneNumber,
        firstName,
        lastName,
        employeeId: resolvedEmployeeId,
        date,
        notes: notes || undefined,
        updatedAt: now,
      }
      memoryAppointments[index] = updated
      if (shouldNotifyCustomer) {
        await sendBookingUpdateSms({
          firstName: updated.firstName,
          phoneNumber: updated.phoneNumber,
          date: updated.date,
          service: updated.service,
        })
      }
      return res.json(omitSmsConfirmationCode(updated))
    }

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      {
        service,
        duration,
        customerEmail,
        phoneNumber: normalizedPhoneNumber || phoneNumber,
        firstName,
        lastName,
        employeeId: resolvedEmployeeId,
        date,
        notes: notes || undefined,
      },
      { new: true },
    )
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' })
    if (shouldNotifyCustomer) {
      await sendBookingUpdateSms({
        firstName: appointment.firstName,
        phoneNumber: appointment.phoneNumber,
        date: appointment.date,
        service: appointment.service as ServiceId,
      })
    }
    res.json(appointment)
  } catch (error) {
    if (error instanceof Error && 'name' in error && error.name === 'ZodError') {
      return res.status(400).json({ error: (error as any).errors })
    }
    res.status(500).json({ error: 'Failed to update appointment' })
  }
})

router.delete(
  '/appointments/:id',
  authenticate,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const shouldNotifyCustomer =
        req.query.notifyCustomer === 'true' || req.body?.notifyCustomer === true
      if (useMemoryStore) {
        const index = memoryAppointments.findIndex((appt) => appt._id === req.params.id)
        if (index === -1) return res.status(404).json({ error: 'Appointment not found' })
        const appointment = memoryAppointments[index]
        if (shouldNotifyCustomer) {
          await sendBookingCancellationSms({
            firstName: appointment.firstName,
            phoneNumber: appointment.phoneNumber,
            date: appointment.date,
            service: appointment.service,
          })
        }
        memoryAppointments.splice(index, 1)
        return res.json({ message: 'Appointment deleted successfully' })
      }

      const appointment = await Appointment.findByIdAndDelete(req.params.id)
      if (!appointment) return res.status(404).json({ error: 'Appointment not found' })
      if (shouldNotifyCustomer) {
        await sendBookingCancellationSms({
          firstName: appointment.firstName,
          phoneNumber: appointment.phoneNumber,
          date: appointment.date,
          service: appointment.service as ServiceId,
        })
      }
      res.json({ message: 'Appointment deleted successfully' })
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete appointment' })
    }
  },
)

router.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' })
})

// Auth routes (public)
app.use('/api/auth', ensureDatabaseConnection, authRoutes)

// Booking routes (public)
app.use('/api/bookings', ensureDatabaseConnection, bookingsRoutes)

// Existing API routes
app.use('/api', router)
app.use('/', router)

const isValidUrl = (value: string) => {
  try {
    new URL(value)
    return true
  } catch {
    return false
  }
}

const resolveAdminJsBaseUrl = () => {
  const fallbackLocalUrl = 'http://localhost:8888'
  const candidate =
    process.env.ADMINJS_URL || (isLocalDev ? fallbackLocalUrl : process.env.URL || undefined)

  if (!candidate) {
    return undefined
  }

  if (isValidUrl(candidate)) {
    return candidate
  }

  return isLocalDev ? fallbackLocalUrl : undefined
}

// AdminJS base URL - potrzebny dla logout redirect
const adminJsBaseUrl = resolveAdminJsBaseUrl()

if (adminJsBaseUrl && (!process.env.URL || !isValidUrl(process.env.URL))) {
  process.env.URL = adminJsBaseUrl
}

// Custom logout handler dla AdminJS - musi być przed routerem AdminJS
// Przekierowanie na stronę główną po wylogowaniu zamiast pustej strony
// Obsługujemy wszystkie metody HTTP i wszystkie możliwe ścieżki logout
const handleLogout = (req: Request, res: Response) => {
  console.log('Logout handler called:', req.method, req.path, req.url)

  // Niszczymy sesję
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Error destroying session:', err)
      }

      // Czyścimy wszystkie ciasteczka związane z sesją
      const cookieOptions: any = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        path: '/',
      }

      res.clearCookie('adminjs', cookieOptions)
      res.clearCookie('connect.sid', cookieOptions)
      res.clearCookie('adminjs.sid', cookieOptions)

      // Przekierowanie na stronę główną zamiast pustej strony
      // Używamy pełnego URL jeśli jest dostępny, w przeciwnym razie '/'
      const redirectUrl = adminJsBaseUrl ? `${adminJsBaseUrl}/` : '/'
      console.log('Redirecting to:', redirectUrl)

      // Używamy HTML redirect jako fallback jeśli res.redirect nie działa
      // Kombinacja HTTP redirect + meta refresh + JavaScript redirect dla maksymalnej kompatybilności
      res.status(302)
      res.setHeader('Location', redirectUrl)
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.send(`<!DOCTYPE html>
<html>
<head>
  <meta http-equiv="refresh" content="0;url=${redirectUrl}">
  <script>window.location.href = '${redirectUrl}';</script>
</head>
<body>
  <p>Wylogowywanie... Przekierowywanie na stronę główną...</p>
  <p><a href="${redirectUrl}">Kliknij tutaj jeśli przekierowanie nie działa automatycznie</a></p>
</body>
</html>`)
    })
  } else {
    // Jeśli nie ma sesji, po prostu przekieruj
    const redirectUrl = adminJsBaseUrl ? `${adminJsBaseUrl}/` : '/'
    res.status(302)
    res.setHeader('Location', redirectUrl)
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.send(`<!DOCTYPE html>
<html>
<head>
  <meta http-equiv="refresh" content="0;url=${redirectUrl}">
  <script>window.location.href = '${redirectUrl}';</script>
</head>
<body>
  <p>Wylogowywanie... Przekierowywanie na stronę główną...</p>
  <p><a href="${redirectUrl}">Kliknij tutaj jeśli przekierowanie nie działa automatycznie</a></p>
</body>
</html>`)
  }
}

// Obsługujemy wszystkie możliwe ścieżki logout - MUSI być przed routerem AdminJS
// AdminJS używa zarówno /admin/logout jak i /admin/api/logout
// Używamy app.all() aby przechwycić wszystkie metody HTTP
app.all('/admin/logout', handleLogout)
app.all('/admin/logout/', handleLogout)
app.all('/admin/logout*', handleLogout) // Catch all variants
app.all('/admin/api/logout', handleLogout) // AdminJS używa tego endpointu
app.all('/admin/api/logout/', handleLogout)
app.all('/admin/api/logout*', handleLogout) // Catch all variants

// AdminJS Configuration
// AdminJS jest inicjalizowany asynchronicznie przez funkcję initializeAdminJS()
// która jest wywoływana przed eksportem handlera

// Inicjalizuj AdminJS przed eksportem handlera
initializeAdminJS().catch((error) => {
  console.error('Failed to initialize AdminJS:', error)
})

export const handler = serverless(app)
