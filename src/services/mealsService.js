import mongoDBService from './mongodb.js';
import authService from './authService.js';

class MealsService {
  async getMeals() {
    try {
      // Get current user from localStorage
      const { user } = await authService.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const meals = await mongoDBService.find('meal', { userId: user.id }, {
        sort: { createdAt: -1 }
      });
      
      return meals;
    } catch (error) {
      console.error('Error fetching meals:', error);
      throw error;
    }
  }

  async addMeal(mealData) {
    try {
      // Get current user
      const { user } = await authService.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Add user_id to meal data
      const mealWithUser = {
        ...mealData,
        userId: user.id,
        consumed_at: mealData.consumed_at || new Date().toISOString()
      };

      const meal = await mongoDBService.insertOne('meal', mealWithUser);
      return meal;
    } catch (error) {
      console.error('Error adding meal:', error);
      throw error;
    }
  }

  async updateMeal(id, mealData) {
    try {
      // Get current user
      const { user } = await authService.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const updatedMeal = await mongoDBService.updateOne(
        'meal',
        { id, userId: user.id },
        mealData
      );
      
      return updatedMeal;
    } catch (error) {
      console.error('Error updating meal:', error);
      throw error;
    }
  }

  async deleteMeal(id) {
    try {
      // Get current user
      const { user } = await authService.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const deleted = await mongoDBService.deleteOne('meal', {
        id,
        userId: user.id
      });
      
      return deleted;
    } catch (error) {
      console.error('Error deleting meal:', error);
      throw error;
    }
  }

  // Test database connection
  async testConnection() {
    return await mongoDBService.testConnection();
  }
}

const mealsService = new MealsService();
export default mealsService;
