import mongoose, { Document, Schema } from 'mongoose';

export interface IMachine extends Document {
    owner_id: mongoose.Types.ObjectId;
    name: string;
    category: string;
    location: string;
    price_per_hour: number;
    image_url?: string;
    description?: string;
}

const machineSchema = new Schema<IMachine>({
    owner_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    location: { type: String, required: true },
    price_per_hour: { type: Number, required: true },
    image_url: { type: String },
    description: { type: String },
}, { timestamps: true });

machineSchema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (doc: any, ret: any) => {
        ret.id = ret._id;
        delete ret._id;
    }
});

export const Machine = mongoose.model<IMachine>('Machine', machineSchema);
