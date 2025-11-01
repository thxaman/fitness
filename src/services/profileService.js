import { config } from '../config.js';

const API_URL = config.BACKEND_URL;

class ProfileService {
  async getProfile(userId) {
    try {
      const response = await fetch(`${API_URL}/api/profile/${userId}`);
      const data = await response.json();
      
      if (!response.ok) {
        return { profile: null, error: data.detail || 'Failed to fetch profile' };
      }
      
      return { profile: data.profile, error: null };
    } catch (error) {
      console.error('Error getting profile:', error);
      return { profile: null, error: error.message };
    }
  }

  async updateProfile(userId, profileData) {
    try {
      const response = await fetch(`${API_URL}/api/profile/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profileData),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        return { profile: null, error: data.detail || 'Failed to update profile' };
      }
      
      return { profile: data.profile, error: null };
    } catch (error) {
      console.error('Error updating profile:', error);
      return { profile: null, error: error.message };
    }
  }

  async uploadAvatar(userId, file) {
    try {
      // Convert file to base64 data URL
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = async (e) => {
          const dataUrl = e.target.result;
          
          // Update profile with avatar URL
          const result = await this.updateProfile(userId, { avatar_url: dataUrl });
          
          if (result.error) {
            resolve({ url: null, error: result.error });
          } else {
            resolve({ url: dataUrl, error: null });
          }
        };
        
        reader.onerror = (error) => {
          resolve({ url: null, error: error.message });
        };
        
        reader.readAsDataURL(file);
      });
    } catch (error) {
      console.error('Error uploading avatar:', error);
      return { url: null, error: error.message };
    }
  }

  async deleteProfile(userId) {
    try {
      // Not implementing delete for now
      return { success: false, error: 'Delete not implemented' };
    } catch (error) {
      console.error('Error deleting profile:', error);
      return { success: false, error: error.message };
    }
  }
}

const profileService = new ProfileService();
export default profileService;
