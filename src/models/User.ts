import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: 'OWNER' | 'RENTER' | 'ADMIN';
  is_approved: number;
  id_proof?: string;
  shop_credentials?: string;
}

const userSchema = new Schema<IUser>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['OWNER', 'RENTER', 'ADMIN'], required: true },
  is_approved: { type: Number, default: 0 },
  id_proof: { type: String },
  shop_credentials: { type: String },
}, { timestamps: true });

// Transform output to include id instead of _id for frontend compatibility
userSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (doc: any, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  }
});

export const User = mongoose.model<IUser>('User', userSchema);
