import mongoose, { Schema, models } from 'mongoose';

// One entry per file sent to Uploadthing (src/app/api/upload/route.ts), so deleting an
// account erases exactly the files that person uploaded. Never work that out from the
// URLs stored on requests or profiles: anyone can put another person's photo URL there.
const UploadSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        key: { type: String, required: true },
    },
    { timestamps: true }
);

const Upload = models.Upload || mongoose.model('Upload', UploadSchema);
export default Upload;
