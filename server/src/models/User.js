import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  businessName: { type: String, trim: true },
  city: { type: String, trim: true },
  role: {
    type: String,
    enum: ['gramsabha', 'villager', 'cfrholder', 'buyer', 'seller', 'team'],
    required: true
  },
  language: { type: String, enum: ['en', 'hi', 'mr'], default: 'en' },
  passwordHash: { type: String, required: true, select: false },
  gramSabhaId: { type: mongoose.Schema.Types.ObjectId, ref: 'GramSabha' },
  village: { type: String, trim: true },
  taluka: { type: String, trim: true },
  district: { type: String, trim: true },
  state: { type: String, trim: true },
  pincode: { type: String, trim: true },
  address: { type: String, trim: true },
  buyerType: { type: String, enum: ['Person', 'Business'] },
  isDeliveryApplicant: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  // Identity check of a seller. Absent = not verified. No Aadhaar number, image or QR data is ever stored.
  sellerVerification: {
    aadhaarVerificationStatus: { type: String, enum: ['pending', 'verified', 'failed', 'manual_review'] },
    aadhaarVerificationDate: Date,
    verificationReferenceId: String,
    verificationMethod: { type: String, enum: ['secure_qr', 'manual'] },
    verificationFailureReason: String,
    consentAt: Date,
    startedAt: Date,
    // The signed name, kept only while a person has to compare it
    reviewName: { type: String, select: false }
  }
}, {
  timestamps: true
});

UserSchema.index({ role: 1, gramSabhaId: 1 });

export const User = mongoose.models.User || mongoose.model('User', UserSchema);
