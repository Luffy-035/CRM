import mongoose from 'mongoose';

const COMMERCIAL_DB_URI = process.env.COMMERCIAL_DB_URI;
if (!COMMERCIAL_DB_URI) {
  throw new Error('Please define the COMMERCIAL_DB_URI environment variable');
}

// Keep these outside the function so they persist across calls
let commercialConnection = null;
let CommercialProperty = null;

const CommercialPropertySchema = new mongoose.Schema({
  title: { type: String, required: true },
  location: {
    address: { type: String, required: true },
    locality: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    coordinates: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] }
    }
  },
  price: { type: Number, required: true },
  propertyType: { type: String, required: true },
  builtUpArea: { type: Number, required: true },
  projectName: { type: String, required: true },
  description: { type: String, required: true },
  images: [{ type: String, required: true }],
  postedByAdmin: { type: Boolean, default: true },
  status: { type: String, enum: ['approved', 'pending', 'rejected'], default: 'approved' }
}, { timestamps: true });

// Add geo index
CommercialPropertySchema.index({ 'location.coordinates': '2dsphere' });

// Pre-save hook
CommercialPropertySchema.pre('save', function (next) {
  if (this.location.lat && this.location.lng) {
    this.location.coordinates = {
      type: 'Point',
      coordinates: [this.location.lng, this.location.lat]
    };
  }
  next();
});

export async function connectToCommercialPropertiesDatabase() {
  try {
    if (CommercialProperty) {
      return CommercialProperty; // already connected and model exists
    }

    if (!commercialConnection) {
      commercialConnection = mongoose.createConnection(COMMERCIAL_DB_URI, {
        bufferCommands: false
      });

      // Wait until the connection is fully established
      await commercialConnection.asPromise();
    }

    // Create the model (only once)
    CommercialProperty = commercialConnection.model('CommercialProperty', CommercialPropertySchema);

    return CommercialProperty;
  } catch (error) {
    console.error('❌ Error connecting to commercial properties DB:', error);
    throw error;
  }
}

export default connectToCommercialPropertiesDatabase;
