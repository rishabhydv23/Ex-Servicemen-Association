import mongoose from 'mongoose';

const EmailOtpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, index: true },
    codeHash: { type: String, required: true },
    triesLeft: { type: Number, default: 5 },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

const EmailOtp = mongoose.model('EmailOtp', EmailOtpSchema);
export default EmailOtp;
