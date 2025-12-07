import mongoose from 'mongoose';

// Define the Lead schema
const LeadSchema = new mongoose.Schema({
  leadgen_id: { type: String, unique: true, sparse: true }, // Made sparse to allow manual leads
  form_id: String,
  form_name: String,
  ad_id: String,
  ad_name: String,
  page_id: String,
  page_name: String,
  campaign_id: String,
  campaign_name: String,
  created_time: Date,
  full_name: String,
  email: String,
  phone_number: String,
  source: { type: String, default: 'facebook' },
  status: {
    type: String,
    enum: ['new', 'contacted', 'converted', 'rejected'],
    default: 'new'
  },
  tags: [String],
  assigned_to: String,
  location: String,
  platform: String,
  raw_data: mongoose.Schema.Types.Mixed,
  note: String,
  is_archived: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date },
  convertedAt: { type: Date },
  properties: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Property' }],
  timeline: [{
    action: { type: String, required: true },
    note: String,
    timestamp: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

// Create compound index for email + phone_number to prevent duplicates
LeadSchema.index({ email: 1, phone_number: 1 }, { unique: true, sparse: true });

// Create full-text index for search functionality
LeadSchema.index(
  {
    full_name: 'text',
    email: 'text',
    phone_number: 'text',
    location: 'text',
    tags: 'text'
  }
);

// Check if the model already exists to prevent recompilation errors
const Lead = mongoose.models.Lead || mongoose.model('Lead', LeadSchema);

export default Lead;