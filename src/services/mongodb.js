import { MongoClient } from 'mongodb';
import { config } from '../config.js';

class MongoDBService {
  constructor() {
    this.client = null;
    this.db = null;
    this.collection = null;
    this.isInitialized = false;
    this.connectionStatus = 'disconnected';
    this.offlineMode = false;
  }

  async initialize() {
    if (this.isInitialized && this.client) return;

    console.log('Initializing MongoDB client...');
    const mongoUrl = config.MONGODB_URL;
    const dbName = config.DB_NAME;
    const collectionName = config.COLLECTION_NAME;

    if (!mongoUrl || !dbName || !collectionName) {
      this.connectionStatus = 'error';
      this.offlineMode = true;
      this.isInitialized = true;
      console.error('MongoDB configuration missing. Check your .env file.');
      return;
    }

    try {
      console.log('Connecting to MongoDB...');
      this.client = new MongoClient(mongoUrl, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      
      await this.client.connect();
      this.db = this.client.db(dbName);
      this.collection = this.db.collection(collectionName);
      
      this.isInitialized = true;
      this.connectionStatus = 'connected';
      this.offlineMode = false;
      console.log('MongoDB client initialized successfully');
      
      // Create indexes for better performance
      await this.createIndexes();
    } catch (error) {
      this.connectionStatus = 'error';
      this.offlineMode = true;
      console.error('Failed to initialize MongoDB client:', error);
    }
  }

  async createIndexes() {
    try {
      // Index on type for faster queries
      await this.collection.createIndex({ type: 1 });
      // Index on userId for user-specific queries
      await this.collection.createIndex({ userId: 1 });
      // Compound index for common queries
      await this.collection.createIndex({ type: 1, userId: 1 });
      // Index on email for user lookup
      await this.collection.createIndex({ email: 1 }, { unique: true, sparse: true });
      console.log('MongoDB indexes created successfully');
    } catch (error) {
      console.warn('Error creating indexes:', error.message);
    }
  }

  async getCollection() {
    if (!this.isInitialized) {
      await this.initialize();
    }
    return this.collection;
  }

  async testConnection() {
    try {
      console.log('Testing MongoDB connection...');
      if (!this.client) {
        await this.initialize();
      }
      
      if (!this.collection) {
        this.connectionStatus = 'error';
        this.offlineMode = true;
        return false;
      }
      
      // Ping the database
      await this.db.command({ ping: 1 });
      
      this.connectionStatus = 'connected';
      this.offlineMode = false;
      console.log('MongoDB connection test successful');
      return true;
    } catch (error) {
      console.error('MongoDB connection test failed:', error);
      this.connectionStatus = 'error';
      this.offlineMode = true;
      return false;
    }
  }

  getConnectionStatus() {
    return this.connectionStatus;
  }

  isOffline() {
    return this.offlineMode;
  }

  // CRUD operations with type filtering
  async findOne(type, query = {}) {
    try {
      const collection = await this.getCollection();
      if (!collection) return null;
      
      const result = await collection.findOne({ type, ...query });
      if (result && result._id) {
        result.id = result._id.toString();
      }
      return result;
    } catch (error) {
      console.error('Error in findOne:', error);
      return null;
    }
  }

  async find(type, query = {}, options = {}) {
    try {
      const collection = await this.getCollection();
      if (!collection) return [];
      
      const cursor = collection.find({ type, ...query });
      
      if (options.sort) cursor.sort(options.sort);
      if (options.limit) cursor.limit(options.limit);
      if (options.skip) cursor.skip(options.skip);
      
      const results = await cursor.toArray();
      return results.map(doc => {
        if (doc._id) doc.id = doc._id.toString();
        return doc;
      });
    } catch (error) {
      console.error('Error in find:', error);
      return [];
    }
  }

  async insertOne(type, data) {
    try {
      const collection = await this.getCollection();
      if (!collection) throw new Error('Database offline');
      
      const document = {
        type,
        ...data,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      const result = await collection.insertOne(document);
      document.id = result.insertedId.toString();
      document._id = result.insertedId;
      
      return document;
    } catch (error) {
      console.error('Error in insertOne:', error);
      throw error;
    }
  }

  async updateOne(type, query, update) {
    try {
      const collection = await this.getCollection();
      if (!collection) throw new Error('Database offline');
      
      const result = await collection.findOneAndUpdate(
        { type, ...query },
        { $set: { ...update, updatedAt: new Date() } },
        { returnDocument: 'after' }
      );
      
      if (result && result._id) {
        result.id = result._id.toString();
      }
      
      return result;
    } catch (error) {
      console.error('Error in updateOne:', error);
      throw error;
    }
  }

  async deleteOne(type, query) {
    try {
      const collection = await this.getCollection();
      if (!collection) throw new Error('Database offline');
      
      const result = await collection.deleteOne({ type, ...query });
      return result.deletedCount > 0;
    } catch (error) {
      console.error('Error in deleteOne:', error);
      throw error;
    }
  }

  async deleteMany(type, query) {
    try {
      const collection = await this.getCollection();
      if (!collection) throw new Error('Database offline');
      
      const result = await collection.deleteMany({ type, ...query });
      return result.deletedCount;
    } catch (error) {
      console.error('Error in deleteMany:', error);
      throw error;
    }
  }

  async close() {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.db = null;
      this.collection = null;
      this.isInitialized = false;
      console.log('MongoDB connection closed');
    }
  }
}

// Create singleton instance
const mongoDBService = new MongoDBService();

// Initialize immediately
mongoDBService.initialize().catch(err => {
  console.error('Failed to initialize MongoDB:', err);
});

export default mongoDBService;
