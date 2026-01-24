import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { ADMIN_ROLE, UserRole } from '../config/constants';

export interface IUser extends Document {
  email: string;
  password: string;
  role: UserRole;
  isVerified: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false, // Nie zwracaj hasła w domyślnych zapytaniach
    },
    role: {
      type: String,
      enum: [ADMIN_ROLE],
      default: ADMIN_ROLE,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Hash hasła przed zapisem
UserSchema.pre('save', async function (next) {
  // Jeśli hasło nie zostało zmodyfikowane, przejdź dalej
  if (!this.isModified('password')) {
    return next();
  }

  try {
    // Hash hasła z salt rounds = 10
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Metoda do porównywania haseł
UserSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Export model - check if already compiled, otherwise create new
const User: mongoose.Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export { User };
export default User;
