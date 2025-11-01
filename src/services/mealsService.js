import { config } from '../config.js';
import authService from './authService.js';

const API_URL = config.BACKEND_URL;

class MealsService {
  async getMeals() {
    try {
      // Get current user
      const { user } = await authService.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const response = await fetch(`${API_URL}/api/meals/${user.id}`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to fetch meals');
      }
      
      return data.meals;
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

      const response = await fetch(`${API_URL}/api/meals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...mealData,
          userId: user.id,
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to add meal');
      }
      
      return data.meal;
    } catch (error) {
      console.error('Error adding meal:', error);
      throw error;
    }
  }

  async updateMeal(id, mealData) {
    try {
      const response = await fetch(`${API_URL}/api/meals/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(mealData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to update meal');
      }
      
      return data.meal;
    } catch (error) {
      console.error('Error updating meal:', error);
      throw error;
    }
  }

  async deleteMeal(id) {
    try {
      const response = await fetch(`${API_URL}/api/meals/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to delete meal');
      }
      
      return true;
    } catch (error) {
      console.error('Error deleting meal:', error);
      throw error;
    }
  }

  async testConnection() {
    try {
      const response = await fetch(`${API_URL}/api/health`);
      return response.ok;
    } catch (error) {
      return false;
    }
  }
}

const mealsService = new MealsService();
export default mealsService;
