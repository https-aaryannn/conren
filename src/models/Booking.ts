import mongoose, { Document, Schema } from 'mongoose';

export interface IBooking extends Document {
    machine_id: mongoose.Types.ObjectId;
    renter_id: mongoose.Types.ObjectId;
    start_date: string;
    end_date: string;
    status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
    total_cost?: number;
}

const bookingSchema = new Schema<IBooking>({
    machine_id: { type: Schema.Types.ObjectId, ref: 'Machine', required: true },
    renter_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    start_date: { type: String, required: true },
    end_date: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'], default: 'PENDING' },
    total_cost: { type: Number },
}, { timestamps: true });

bookingSchema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (doc: any, ret: any) => {
        ret.id = ret._id;
        delete ret._id;
    }
});

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
