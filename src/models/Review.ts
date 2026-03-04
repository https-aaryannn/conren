import mongoose, { Document, Schema } from 'mongoose';

export interface IReview extends Document {
    booking_id: mongoose.Types.ObjectId;
    rating: number;
    comment?: string;
}

const reviewSchema = new Schema<IReview>({
    booking_id: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String },
}, { timestamps: true });

reviewSchema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (doc: any, ret: any) => {
        ret.id = ret._id;
        delete ret._id;
    }
});

export const Review = mongoose.model<IReview>('Review', reviewSchema);
