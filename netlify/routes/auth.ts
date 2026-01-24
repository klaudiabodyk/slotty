import express, { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { ADMIN_ROLE } from '../config/constants';

const router = express.Router();

/**
 * POST /api/auth/register
 * Rejestracja admina (tylko 1 admin może istnieć)
 * Body: { email, password }
 */
router.post(
  '/register',
  [
    body('email')
      .isEmail()
      .withMessage('Please provide a valid email')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
  ],
  async (req: Request, res: Response): Promise<void> => {
    try {
      // Sprawdź błędy walidacji
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const { email, password } = req.body;

      // Sprawdź czy już istnieje admin w systemie
      const existingAdmin = await User.findOne({ role: ADMIN_ROLE });
      if (existingAdmin) {
        res.status(409).json({
          error: 'Admin already exists. Only one admin account is allowed.',
        });
        return;
      }

      // Sprawdź czy email już istnieje
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        res.status(409).json({ error: 'Email already registered' });
        return;
      }

      // Utwórz nowego użytkownika (hasło zostanie zahashowane przez pre-save hook)
      const user = await User.create({
        email,
        password,
        role: ADMIN_ROLE,
        isVerified: true, // Dla admina automatycznie zweryfikowany
      });

      // Generuj JWT token
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not set');
      }

      const token = jwt.sign(
        {
          id: user._id.toString(),
          email: user.email,
          role: user.role,
        },
        process.env.JWT_SECRET,
        { expiresIn: '7d' } // Token ważny przez 7 dni
      );

      res.status(201).json({
        message: 'Admin registered successfully',
        token,
        user: {
          id: user._id.toString(),
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
        },
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Failed to register admin' });
    }
  }
);

/**
 * POST /api/auth/login
 * Logowanie admina
 * Body: { email, password }
 */
router.post(
  '/login',
  [
    body('email')
      .isEmail()
      .withMessage('Please provide a valid email')
      .normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req: Request, res: Response): Promise<void> => {
    try {
      // Sprawdź błędy walidacji
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const { email, password } = req.body;

      // Znajdź użytkownika z hasłem (select: false w schemacie wymaga explicit select)
      const user = await User.findOne({ email }).select('+password');
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      // Sprawdź czy konto jest zweryfikowane
      if (!user.isVerified) {
        res.status(403).json({ error: 'Account not verified' });
        return;
      }

      // Sprawdź hasło
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      // Generuj JWT token
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not set');
      }

      const token = jwt.sign(
        {
          id: user._id.toString(),
          email: user.email,
          role: user.role,
        },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({
        message: 'Login successful',
        token,
        user: {
          id: user._id.toString(),
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Failed to login' });
    }
  }
);

/**
 * GET /api/auth/me
 * Pobierz informacje o zalogowanym użytkowniku (wymaga autentykacji)
 */
router.get('/me', async (req: Request, res: Response): Promise<void> => {
  try {
    // Pobierz token z headeru
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }

    const token = authHeader.substring(7);

    if (!process.env.JWT_SECRET) {
      res.status(500).json({ error: 'Server configuration error' });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET) as {
      id: string;
      email: string;
      role: string;
    };

    const user = await User.findById(decoded.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Failed to get user info' });
  }
});

export default router;
