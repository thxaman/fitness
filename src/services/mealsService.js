import supabaseService from './supabase.js';

class MealsService {
  async getMeals() {
    try {
      // Get current user
      const { data: { user }, error: userError } = await supabaseService.getClient().auth.getUser();
      if (userError || !user) {
        throw new Error('User not authenticated');
      }

      return await supabaseService.executeQuery(client => 
        client
          .from('meals')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
      );
    } catch (error) {
      console.error('Error fetching meals:', error);
      throw error;
    }
  }

  async addMeal(mealData) {
    try {
      // Get current user
      const { data: { user }, error: userError } = await supabaseService.getClient().auth.getUser();
      if (userError || !user) {
        throw new Error('User not authenticated');
      }

      // Add user_id to meal data
      const mealWithUser = {
        ...mealData,
        user_id: user.id
      };

      return await supabaseService.executeQuery(client => 
        client
          .from('meals')
          .insert([mealWithUser])
          .select()
          .single()
      );
    } catch (error) {
      console.error('Error adding meal:', error);
      throw error;
    }
  }

  async updateMeal(id, mealData) {
    try {
      // Get current user
      const { data: { user }, error: userError } = await supabaseService.getClient().auth.getUser();
      if (userError || !user) {
        throw new Error('User not authenticated');
      }

      return await supabaseService.executeQuery(client => 
        client
          .from('meals')
          .update(mealData)
          .eq('id', id)
          .eq('user_id', user.id)  // Ensure user can only update their own meals
          .select()
          .single()
      );
    } catch (error) {
      console.error('Error updating meal:', error);
      throw error;
    }
  }

  async deleteMeal(id) {
    try {
      // Get current user
      const { data: { user }, error: userError } = await supabaseService.getClient().auth.getUser();
      if (userError || !user) {
        throw new Error('User not authenticated');
      }

      await supabaseService.executeQuery(client => 
        client
          .from('meals')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id)  // Ensure user can only delete their own meals
      );
      return true;
    } catch (error) {
      console.error('Error deleting meal:', error);
      throw error;
    }
  }

  // Test database connection
  async testConnection() {
    return await supabaseService.testConnection();
  }
}

const mealsService = new MealsService();
export default mealsService; 