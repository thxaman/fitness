import mongoDBService from './mongodb.js';

/**
 * Service for handling nutrition operations with MongoDB
 */
class NutritionService {
  /**
   * Get all meals for a user
   * @param {string} userId - User ID
   * @param {Object} options - Options for filtering and sorting
   * @returns {Promise<Object>} List of meals or error
   */
  async getMeals(userId, options = {}) {
    try {
      const {
        limit = 50,
        offset = 0,
        sortBy = 'createdAt',
        sortDesc = true,
        dateFrom,
        dateTo
      } = options;

      // Build query
      const query = { userId };
      
      // Add date filters if provided
      if (dateFrom || dateTo) {
        query.consumed_at = {};
        if (dateFrom) query.consumed_at.$gte = new Date(dateFrom);
        if (dateTo) query.consumed_at.$lte = new Date(dateTo);
      }

      const meals = await mongoDBService.find('meal', query, {
        sort: { [sortBy]: sortDesc ? -1 : 1 },
        limit,
        skip: offset
      });
      
      return { meals: meals || [], error: null };
    } catch (error) {
      console.error('Unexpected error fetching meals:', error);
      return { meals: [], error: error.message };
    }
  }

  /**
   * Add a new meal
   * @param {Object} mealData - Meal data to add
   * @returns {Promise<Object>} Added meal or error
   */
  async addMeal(mealData) {
    try {
      if (!mealData.userId && !mealData.user_id) {
        return { meal: null, error: 'User ID is required' };
      }
      
      // Ensure nutritional values are numbers
      const meal = {
        userId: mealData.userId || mealData.user_id,
        name: mealData.name,
        calories: Number(mealData.calories) || 0,
        protein: Number(mealData.protein) || 0,
        carbs: Number(mealData.carbs) || 0,
        fats: Number(mealData.fats) || 0,
        meal_type: mealData.meal_type || 'snack',
        consumed_at: mealData.consumed_at || new Date().toISOString()
      };
      
      const addedMeal = await mongoDBService.insertOne('meal', meal);
      
      return { meal: addedMeal, error: null };
    } catch (error) {
      console.error('Unexpected error adding meal:', error);
      return { meal: null, error: error.message };
    }
  }

  /**
   * Update an existing meal
   * @param {string} mealId - ID of the meal to update
   * @param {Object} mealData - Updated meal data
   * @returns {Promise<Object>} Updated meal or error
   */
  async updateMeal(mealId, mealData) {
    try {
      // Convert nutritional values to numbers
      const updatedFields = {
        ...(mealData.name && { name: mealData.name }),
        ...(mealData.calories !== undefined && { calories: Number(mealData.calories) }),
        ...(mealData.protein !== undefined && { protein: Number(mealData.protein) }),
        ...(mealData.carbs !== undefined && { carbs: Number(mealData.carbs) }),
        ...(mealData.fats !== undefined && { fats: Number(mealData.fats) }),
        ...(mealData.meal_type && { meal_type: mealData.meal_type })
      };
      
      const updatedMeal = await mongoDBService.updateOne(
        'meal',
        { id: mealId },
        updatedFields
      );
      
      return { meal: updatedMeal, error: null };
    } catch (error) {
      console.error('Unexpected error updating meal:', error);
      return { meal: null, error: error.message };
    }
  }

  /**
   * Delete a meal
   * @param {string} mealId - ID of the meal to delete
   * @returns {Promise<Object>} Success or error
   */
  async deleteMeal(mealId) {
    try {
      await mongoDBService.deleteOne('meal', { id: mealId });
      return { error: null };
    } catch (error) {
      console.error('Unexpected error deleting meal:', error);
      return { error: error.message };
    }
  }

  /**
   * Get all water logs for a user
   * @param {string} userId - User ID
   * @param {Object} options - Options for filtering and sorting
   * @returns {Promise<Object>} List of water logs or error
   */
  async getWaterLogs(userId, options = {}) {
    try {
      const {
        limit = 50,
        offset = 0,
        sortBy = 'createdAt',
        sortDesc = true,
        dateFrom,
        dateTo
      } = options;

      // Build query
      const query = { userId };
      
      // Add date filters if provided
      if (dateFrom || dateTo) {
        query.consumed_at = {};
        if (dateFrom) query.consumed_at.$gte = new Date(dateFrom);
        if (dateTo) query.consumed_at.$lte = new Date(dateTo);
      }

      const logs = await mongoDBService.find('water_log', query, {
        sort: { [sortBy]: sortDesc ? -1 : 1 },
        limit,
        skip: offset
      });
      
      return { logs: logs || [], error: null };
    } catch (error) {
      console.error('Unexpected error fetching water logs:', error);
      return { logs: [], error: error.message };
    }
  }

  /**
   * Add a new water log
   * @param {Object} logData - Water log data to add
   * @returns {Promise<Object>} Added water log or error
   */
  async addWaterLog(logData) {
    try {
      if (!logData.userId && !logData.user_id) {
        return { log: null, error: 'User ID is required' };
      }
      
      // Ensure amount is a number
      const log = {
        userId: logData.userId || logData.user_id,
        amount_ml: Number(logData.amount_ml) || 0,
        consumed_at: logData.consumed_at || new Date().toISOString()
      };
      
      const addedLog = await mongoDBService.insertOne('water_log', log);
      
      return { log: addedLog, error: null };
    } catch (error) {
      console.error('Unexpected error adding water log:', error);
      return { log: null, error: error.message };
    }
  }

  /**
   * Get nutrition goals for a user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Nutrition goals or error
   */
  async getNutritionGoals(userId) {
    try {
      const goals = await mongoDBService.findOne('nutrition_goal', { userId });
      
      return { goals: goals || null, error: null };
    } catch (error) {
      console.error('Unexpected error fetching nutrition goals:', error);
      return { goals: null, error: error.message };
    }
  }

  /**
   * Update or create nutrition goals for a user
   * @param {Object} goalsData - Nutrition goals data
   * @returns {Promise<Object>} Updated goals or error
   */
  async updateNutritionGoals(goalsData) {
    try {
      const userId = goalsData.userId || goalsData.user_id;
      if (!userId) {
        return { goals: null, error: 'User ID is required' };
      }
      
      // Ensure nutritional values are numbers
      const goals = {
        calories: Number(goalsData.calories) || 0,
        protein: Number(goalsData.protein) || 0,
        carbs: Number(goalsData.carbs) || 0,
        fats: Number(goalsData.fats) || 0,
        water_ml: Number(goalsData.water_ml) || 0
      };
      
      // Check if goals exist
      const existingGoals = await mongoDBService.findOne('nutrition_goal', { userId });
      
      let updatedGoals;
      if (existingGoals) {
        updatedGoals = await mongoDBService.updateOne(
          'nutrition_goal',
          { userId },
          goals
        );
      } else {
        updatedGoals = await mongoDBService.insertOne('nutrition_goal', {
          userId,
          ...goals
        });
      }
      
      return { goals: updatedGoals, error: null };
    } catch (error) {
      console.error('Unexpected error updating nutrition goals:', error);
      return { goals: null, error: error.message };
    }
  }

  /**
   * Get user preferences
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User preferences or error
   */
  async getUserPreferences(userId) {
    try {
      const preferences = await mongoDBService.findOne('preference', { userId });
      
      return { preferences: preferences || null, error: null };
    } catch (error) {
      console.error('Unexpected error fetching user preferences:', error);
      return { preferences: null, error: error.message };
    }
  }

  /**
   * Update user preferences
   * @param {Object} preferencesData - User preferences data
   * @returns {Promise<Object>} Updated preferences or error
   */
  async updateUserPreferences(preferencesData) {
    try {
      const userId = preferencesData.userId || preferencesData.user_id;
      if (!userId) {
        return { preferences: null, error: 'User ID is required' };
      }
      
      // Check if preferences exist
      const existingPrefs = await mongoDBService.findOne('preference', { userId });
      
      let updatedPrefs;
      if (existingPrefs) {
        updatedPrefs = await mongoDBService.updateOne(
          'preference',
          { userId },
          preferencesData
        );
      } else {
        updatedPrefs = await mongoDBService.insertOne('preference', {
          userId,
          ...preferencesData
        });
      }
      
      return { preferences: updatedPrefs, error: null };
    } catch (error) {
      console.error('Unexpected error updating user preferences:', error);
      return { preferences: null, error: error.message };
    }
  }

  /**
   * Get daily nutrition summary
   * @param {string} userId - User ID
   * @param {string} date - Date to get summary for (YYYY-MM-DD)
   * @returns {Promise<Object>} Nutrition summary or error
   */
  async getDailyNutritionSummary(userId, date) {
    try {
      // Get meals for the specified date
      const startDate = `${date}T00:00:00.000Z`;
      const endDate = `${date}T23:59:59.999Z`;
      
      const [mealsResult, waterResult] = await Promise.all([
        this.getMeals(userId, { dateFrom: startDate, dateTo: endDate }),
        this.getWaterLogs(userId, { dateFrom: startDate, dateTo: endDate })
      ]);
      
      if (mealsResult.error) {
        return { summary: null, error: mealsResult.error };
      }
      
      if (waterResult.error) {
        return { summary: null, error: waterResult.error };
      }
      
      // Calculate totals
      const summary = {
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
        waterMl: 0,
        meals: mealsResult.meals.length,
        date
      };
      
      mealsResult.meals.forEach(meal => {
        summary.calories += Number(meal.calories) || 0;
        summary.protein += Number(meal.protein) || 0;
        summary.carbs += Number(meal.carbs) || 0;
        summary.fats += Number(meal.fats) || 0;
      });
      
      waterResult.logs.forEach(log => {
        summary.waterMl += Number(log.amount_ml) || 0;
      });
      
      return { summary, error: null };
    } catch (error) {
      console.error('Unexpected error getting daily nutrition summary:', error);
      return { summary: null, error: error.message };
    }
  }
}

// Create and export a singleton instance
const nutritionService = new NutritionService();
export default nutritionService;
