import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { ADMIN_ROLE } from '../config/constants';

// Rozszerzamy typ Request o pole user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
      };
    }
  }
}

/**
 * Middleware do weryfikacji JWT tokenu
 * Sprawdza czy request zawiera validny Bearer token w headerze Authorization
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Pobierz token z headeru Authorization
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No token provided. Authorization header must be: Bearer <token>' });
      return;
    }

    const token = authHeader.substring(7); // Usuń "Bearer " prefix

    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not set in environment variables');
      res.status(500).json({ error: 'Server configuration error' });
      return;
    }

    // Weryfikuj token
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as {
      id: string;
      email: string;
      role: string;
    };

    // Sprawdź czy użytkownik nadal istnieje w bazie
    const user = await User.findById(decoded.id).select('+password');
    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    // Sprawdź czy użytkownik jest zweryfikowany
    if (!user.isVerified) {
      res.status(403).json({ error: 'Account not verified' });
      return;
    }

    // Dodaj informacje o użytkowniku do requestu
    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expired' });
      return;
    }
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

/**
 * Middleware do sprawdzania roli admina
 * Musi być użyty PO middleware authenticate
 */
export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  if (req.user.role !== ADMIN_ROLE) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }

  next();
};
