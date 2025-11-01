import { config } from '../config.js';

const API_URL = config.BACKEND_URL;

/**
 * Service for handling nutrition operations with Backend API
 */
class NutritionService {
  async getMeals(userId, options = {}) {
    try {
      const params = new URLSearchParams();
      if (options.limit) params.append('limit', options.limit);
      if (options.offset) params.append('skip', options.offset);
      
      const response = await fetch(`${API_URL}/api/meals/${userId}?${params}`);
      const data = await response.json();
      
      if (!response.ok) {
        return { meals: [], error: data.detail || 'Failed to fetch meals' };
      }
      
      return { meals: data.meals || [], error: null };
    } catch (error) {
      console.error('Error fetching meals:', error);
      return { meals: [], error: error.message };
    }
  }

  async addMeal(mealData) {
    try {
      const response = await fetch(`${API_URL}/api/meals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mealData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        return { meal: null, error: data.detail || 'Failed to add meal' };
      }
      
      return { meal: data.meal, error: null };
    } catch (error) {
      console.error('Error adding meal:', error);
      return { meal: null, error: error.message };
    }
  }

  async updateMeal(mealId, mealData) {
    try {
      const response = await fetch(`${API_URL}/api/meals/${mealId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mealData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        return { meal: null, error: data.detail || 'Failed to update meal' };
      }
      
      return { meal: data.meal, error: null };
    } catch (error) {
      console.error('Error updating meal:', error);
      return { meal: null, error: error.message };
    }
  }

  async deleteMeal(mealId) {
    try {
      const response = await fetch(`${API_URL}/api/meals/${mealId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const data = await response.json();
        return { error: data.detail || 'Failed to delete meal' };
      }
      
      return { error: null };
    } catch (error) {
      console.error('Error deleting meal:', error);
      return { error: error.message };
    }
  }

  async getWaterLogs(userId, options = {}) {
    try {
      const params = new URLSearchParams();
      if (options.limit) params.append('limit', options.limit);
      
      const response = await fetch(`${API_URL}/api/water-logs/${userId}?${params}`);
      const data = await response.json();
      
      if (!response.ok) {
        return { logs: [], error: data.detail || 'Failed to fetch water logs' };
      }
      
      return { logs: data.logs || [], error: null };
    } catch (error) {
      console.error('Error fetching water logs:', error);
      return { logs: [], error: error.message };
    }
  }

  async addWaterLog(logData) {
    try {
      const response = await fetch(`${API_URL}/api/water-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        return { log: null, error: data.detail || 'Failed to add water log' };
      }
      
      return { log: data.log, error: null };
    } catch (error) {
      console.error('Error adding water log:', error);
      return { log: null, error: error.message };
    }
  }

  async getNutritionGoals(userId) {
    try {
      const response = await fetch(`${API_URL}/api/nutrition-goals/${userId}`);
      const data = await response.json();
      
      if (!response.ok) {
        return { goals: null, error: data.detail || 'Failed to fetch nutrition goals' };
      }
      
      return { goals: data.goals, error: null };
    } catch (error) {
      console.error('Error fetching nutrition goals:', error);
      return { goals: null, error: error.message };
    }
  }

  async updateNutritionGoals(goalsData) {
    try {
      const response = await fetch(`${API_URL}/api/nutrition-goals`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(goalsData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        return { goals: null, error: data.detail || 'Failed to update nutrition goals' };
      }
      
      return { goals: data.goals, error: null };
    } catch (error) {
      console.error('Error updating nutrition goals:', error);
      return { goals: null, error: error.message };
    }
  }

  async getUserPreferences(userId) {
    try {
      // Not implemented yet, return defaults
      return { 
        preferences: {
          theme: 'light',
          notifications_enabled: true,
          water_reminder_interval: 60
        }, 
        error: null 
      };
    } catch (error) {
      console.error('Error fetching user preferences:', error);
      return { preferences: null, error: error.message };
    }
  }

  async updateUserPreferences(preferencesData) {
    try {
      // Not implemented yet
      return { preferences: preferencesData, error: null };
    } catch (error) {
      console.error('Error updating user preferences:', error);
      return { preferences: null, error: error.message };
    }
  }

  async getDailyNutritionSummary(userId, date) {
    try {
      // Get meals and water logs for the date
      const [mealsResult, waterResult] = await Promise.all([
        this.getMeals(userId),
        this.getWaterLogs(userId)
      ]);
      
      if (mealsResult.error) {
        return { summary: null, error: mealsResult.error };
      }
      
      if (waterResult.error) {
        return { summary: null, error: waterResult.error };
      }
      
      // Filter by date
      const targetDate = new Date(date).toDateString();
      const dayMeals = mealsResult.meals.filter(meal => {
        const mealDate = new Date(meal.consumed_at || meal.createdAt).toDateString();
        return mealDate === targetDate;
      });
      
      const dayWater = waterResult.logs.filter(log => {
        const logDate = new Date(log.consumed_at || log.createdAt).toDateString();
        return logDate === targetDate;
      });
      
      // Calculate totals
      const summary = {
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
        waterMl: 0,
        meals: dayMeals.length,
        date
      };
      
      dayMeals.forEach(meal => {
        summary.calories += Number(meal.calories) || 0;
        summary.protein += Number(meal.protein) || 0;
        summary.carbs += Number(meal.carbs) || 0;
        summary.fats += Number(meal.fats) || 0;
      });
      
      dayWater.forEach(log => {
        summary.waterMl += Number(log.amount_ml) || 0;
      });
      
      return { summary, error: null };
    } catch (error) {
      console.error('Error getting daily nutrition summary:', error);
      return { summary: null, error: error.message };
    }
  }
}

const nutritionService = new NutritionService();
export default nutritionService;
