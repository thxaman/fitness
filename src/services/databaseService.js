import { config } from '../config.js';

const API_URL = config.BACKEND_URL;

/**
 * Service for database management operations
 */
class DatabaseService {
  async initializeDatabase() {
    try {
      console.log('Checking database connection...');
      
      const health = await this.checkDatabaseHealth();
      if (health.status === 'error') {
        console.error('Database connection failed:', health.message);
        return false;
      }
      
      console.log('Database initialized successfully');
      return true;
    } catch (error) {
      console.error('Error in database initialization:', error);
      return false;
    }
  }

  async createSchema() {
    console.log('Schema creation handled by backend');
    return true;
  }
  
  async createSampleData() {
    console.log('Sample data not needed');
    return true;
  }

  async checkDatabaseHealth() {
    try {
      const startTime = Date.now();
      
      const response = await fetch(`${API_URL}/api/health`);
      const data = await response.json();
      
      const responseTime = Date.now() - startTime;
      
      if (!response.ok || data.status !== 'healthy') {
        return {
          status: 'error',
          message: data.error || 'Backend server unavailable',
          responseTime
        };
      }
      
      return {
        status: 'healthy',
        message: 'Database connection successful',
        responseTime
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message || 'Cannot connect to backend server',
        responseTime: 0
      };
    }
  }
  
  async isConnected() {
    const health = await this.checkDatabaseHealth();
    return health.status === 'healthy';
  }
  
  getFallbackData(type) {
    switch(type) {
      case 'meals':
        return [];
      case 'water_intake':
        return [];
      case 'nutrition_goals':
        return {
          calories: 2000,
          protein: 150,
          carbs: 250,
          fats: 65,
          water_ml: 2500
        };
      default:
        return null;
    }
  }
}

const databaseService = new DatabaseService();
export default databaseService;
