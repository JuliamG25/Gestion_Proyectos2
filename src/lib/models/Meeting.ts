import mongoose, { Schema, Document } from 'mongoose';

export type MeetingType = 'virtual' | 'presencial';
export type MeetingStatus = 'programada' | 'en-curso' | 'finalizada' | 'cancelada';

export interface IMeeting extends Document {
  title: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  type: MeetingType;
  meetLink?: string;
  location?: string;
  projectId?: mongoose.Types.ObjectId;
  participants: mongoose.Types.ObjectId[];
  createdBy: mongoose.Types.ObjectId;
  status: MeetingStatus;
  createdAt: Date;
  updatedAt: Date;
}

const MeetingSchema = new Schema<IMeeting>(
  {
    title: {
      type: String,
      required: [true, 'El título de la reunión es requerido'],
      trim: true,
    },
    description: {
      type: String,
      required: false,
      trim: true,
    },
    startDate: {
      type: Date,
      required: [true, 'La fecha de inicio es requerida'],
    },
    endDate: {
      type: Date,
      required: [true, 'La fecha de fin es requerida'],
    },
    type: {
      type: String,
      enum: ['virtual', 'presencial'],
      default: 'presencial',
      required: true,
    },
    meetLink: {
      type: String,
      required: false,
      trim: true,
    },
    location: {
      type: String,
      required: false,
      trim: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: false,
    },
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El creador es requerido'],
    },
    status: {
      type: String,
      enum: ['programada', 'en-curso', 'finalizada', 'cancelada'],
      default: 'programada',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Índices
MeetingSchema.index({ startDate: 1 });
MeetingSchema.index({ projectId: 1 });
MeetingSchema.index({ createdBy: 1 });
MeetingSchema.index({ participants: 1 });
MeetingSchema.index({ status: 1 });

// Validación: endDate debe ser después de startDate
MeetingSchema.pre('save', function (next) {
  if (this.endDate <= this.startDate) {
    next(new Error('La fecha de fin debe ser posterior a la fecha de inicio'));
  } else {
    next();
  }
});

// Validación: si es virtual, debe tener meetLink
MeetingSchema.pre('save', function (next) {
  if (this.type === 'virtual' && !this.meetLink) {
    next(new Error('Las reuniones virtuales deben tener un enlace de reunión'));
  } else {
    next();
  }
});

// Evitar redefinir modelos en hot-reload
export const Meeting = mongoose.models.Meeting || mongoose.model<IMeeting>('Meeting', MeetingSchema);
