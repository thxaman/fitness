import mongoDBService from './mongodb.js';
import authService from './authService.js';

class ProfileService {
  /**
   * Get user profile
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User profile
   */
  async getProfile(userId) {
    try {
      const profile = await mongoDBService.findOne('profile', { userId });
      
      if (!profile) {
        return { profile: null, error: 'Profile not found' };
      }
      
      return { profile, error: null };
    } catch (error) {
      console.error('Error getting profile:', error);
      return { profile: null, error: error.message };
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} profileData - Profile data to update
   * @returns {Promise<Object>} Updated profile
   */
  async updateProfile(userId, profileData) {
    try {
      // Check if profile exists
      const existingProfile = await mongoDBService.findOne('profile', { userId });
      
      if (!existingProfile) {
        // Create new profile if doesn't exist
        const newProfile = await mongoDBService.insertOne('profile', {
          userId,
          ...profileData
        });
        return { profile: newProfile, error: null };
      }
      
      // Update existing profile
      const updatedProfile = await mongoDBService.updateOne(
        'profile',
        { userId },
        profileData
      );
      
      return { profile: updatedProfile, error: null };
    } catch (error) {
      console.error('Error updating profile:', error);
      return { profile: null, error: error.message };
    }
  }

  /**
   * Upload avatar (simplified - just stores URL)
   * @param {string} userId - User ID
   * @param {File} file - Avatar file
   * @returns {Promise<Object>} Avatar URL
   */
  async uploadAvatar(userId, file) {
    try {
      // In a real app, you would upload to a storage service
      // For now, we'll use a data URL or placeholder
      const reader = new FileReader();
      
      return new Promise((resolve, reject) => {
        reader.onload = async (e) => {
          const dataUrl = e.target.result;
          
          // Update profile with avatar URL
          await mongoDBService.updateOne(
            'profile',
            { userId },
            { avatar_url: dataUrl }
          );
          
          resolve({ url: dataUrl, error: null });
        };
        
        reader.onerror = (error) => {
          reject({ url: null, error: error.message });
        };
        
        reader.readAsDataURL(file);
      });
    } catch (error) {
      console.error('Error uploading avatar:', error);
      return { url: null, error: error.message };
    }
  }

  /**
   * Delete user profile
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteProfile(userId) {
    try {
      const deleted = await mongoDBService.deleteOne('profile', { userId });
      
      return { success: deleted, error: null };
    } catch (error) {
      console.error('Error deleting profile:', error);
      return { success: false, error: error.message };
    }
  }
}

const profileService = new ProfileService();
export default profileService;
