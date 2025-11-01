import mongoDBService from './mongodb.js';
import bcrypt from 'bcryptjs';

/**
 * Service for handling authentication operations with MongoDB
 */
class AuthService {
  /**
   * Get the current user session from localStorage
   * @returns {Promise<Object>} The current session or null
   */
  async getSession() {
    try {
      const userStr = localStorage.getItem('user');
      if (!userStr) {
        return { session: null, error: null };
      }
      
      const user = JSON.parse(userStr);
      const session = {
        user,
        access_token: localStorage.getItem('access_token') || 'session-token'
      };
      
      return { session, error: null };
    } catch (error) {
      console.error('Error getting session:', error.message);
      return { session: null, error: error.message };
    }
  }

  /**
   * Get the current user from localStorage
   * @returns {Promise<Object>} The current user or null
   */
  async getUser() {
    try {
      const userStr = localStorage.getItem('user');
      if (!userStr) {
        return { user: null, error: null };
      }
      
      const user = JSON.parse(userStr);
      return { user, error: null };
    } catch (error) {
      console.error('Error getting user:', error.message);
      return { user: null, error: error.message };
    }
  }

  /**
   * Sign up a new user
   * @param {string} email - User's email
   * @param {string} password - User's password
   * @param {Object} userData - Optional user metadata
   * @returns {Promise<Object>} Result of sign up operation
   */
  async signUp(email, password, userData = {}) {
    try {
      // Check if user already exists
      const existingUser = await mongoDBService.findOne('user', { email });
      if (existingUser) {
        return { user: null, error: 'User with this email already exists' };
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Create user document
      const userDoc = await mongoDBService.insertOne('user', {
        email,
        password: hashedPassword,
        metadata: userData,
        created_at: new Date().toISOString()
      });
      
      // Remove password from returned user object
      const user = {
        id: userDoc.id,
        email: userDoc.email,
        user_metadata: userDoc.metadata,
        created_at: userDoc.created_at
      };
      
      // Create default profile and nutrition goals
      await this.createUserDefaults(user.id, email, userData);
      
      // Store user in localStorage
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('access_token', 'session-token-' + user.id);
      
      const session = {
        user,
        access_token: 'session-token-' + user.id
      };
      
      return { user, session, error: null };
    } catch (error) {
      console.error('Error signing up:', error);
      return { user: null, error: error.message };
    }
  }

  /**
   * Create default profile and nutrition goals for new user
   */
  async createUserDefaults(userId, email, userData) {
    try {
      // Create profile
      await mongoDBService.insertOne('profile', {
        userId,
        username: userData.username || email.split('@')[0],
        full_name: userData.full_name || '',
        avatar_url: userData.avatar_url || null,
        height_cm: null,
        weight_kg: null,
        date_of_birth: null,
        gender: null,
        activity_level: 'moderate',
        goal: 'maintain'
      });
      
      // Create default nutrition goals
      await mongoDBService.insertOne('nutrition_goal', {
        userId,
        calories: 2000,
        protein: 150,
        carbs: 250,
        fats: 65,
        water_ml: 2500
      });
      
      // Create default preferences
      await mongoDBService.insertOne('preference', {
        userId,
        theme: 'light',
        notifications_enabled: true,
        water_reminder_interval: 60
      });
      
      console.log('Default user data created successfully');
    } catch (error) {
      console.error('Error creating user defaults:', error);
    }
  }

  /**
   * Sign in a user with email and password
   * @param {string} email - User's email
   * @param {string} password - User's password
   * @returns {Promise<Object>} Result of sign in operation
   */
  async signIn(email, password) {
    try {
      // Find user by email
      const userDoc = await mongoDBService.findOne('user', { email });
      
      if (!userDoc) {
        return { user: null, session: null, error: 'Invalid email or password' };
      }
      
      // Verify password
      const isValidPassword = await bcrypt.compare(password, userDoc.password);
      
      if (!isValidPassword) {
        return { user: null, session: null, error: 'Invalid email or password' };
      }
      
      // Create user object (without password)
      const user = {
        id: userDoc.id,
        email: userDoc.email,
        user_metadata: userDoc.metadata || {},
        created_at: userDoc.created_at
      };
      
      // Store user in localStorage
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('access_token', 'session-token-' + user.id);
      
      const session = {
        user,
        access_token: 'session-token-' + user.id
      };
      
      return { user, session, error: null };
    } catch (error) {
      console.error('Error signing in:', error);
      return { user: null, session: null, error: error.message };
    }
  }

  /**
   * Sign out the current user
   * @returns {Promise<Object>} Result of sign out operation
   */
  async signOut() {
    try {
      // Remove user from localStorage
      localStorage.removeItem('user');
      localStorage.removeItem('access_token');
      
      return { error: null };
    } catch (error) {
      console.error('Error signing out:', error);
      return { error: error.message };
    }
  }

  /**
   * Send a password reset email (not implemented for simple auth)
   * @param {string} email - User's email
   * @returns {Promise<Object>} Result of password reset operation
   */
  async resetPassword(email) {
    try {
      // For simple auth, we'll just check if user exists
      const userDoc = await mongoDBService.findOne('user', { email });
      
      if (!userDoc) {
        return { error: 'User not found' };
      }
      
      // In a real application, you would send an email here
      console.log('Password reset requested for:', email);
      
      return { error: null, message: 'Password reset not implemented in simple auth mode' };
    } catch (error) {
      console.error('Error resetting password:', error);
      return { error: error.message };
    }
  }

  /**
   * Update the password for the current user
   * @param {string} newPassword - The new password
   * @returns {Promise<Object>} Result of password update operation
   */
  async updatePassword(newPassword) {
    try {
      const { user } = await this.getUser();
      
      if (!user) {
        return { error: 'Not authenticated' };
      }
      
      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      
      // Update password in database
      await mongoDBService.updateOne(
        'user',
        { email: user.email },
        { password: hashedPassword }
      );
      
      return { error: null };
    } catch (error) {
      console.error('Error updating password:', error);
      return { error: error.message };
    }
  }

  /**
   * Update the user's email
   * @param {string} newEmail - The new email
   * @returns {Promise<Object>} Result of email update operation
   */
  async updateEmail(newEmail) {
    try {
      const { user } = await this.getUser();
      
      if (!user) {
        return { error: 'Not authenticated' };
      }
      
      // Check if new email is already in use
      const existingUser = await mongoDBService.findOne('user', { email: newEmail });
      if (existingUser && existingUser.id !== user.id) {
        return { error: 'Email already in use' };
      }
      
      // Update email in database
      await mongoDBService.updateOne(
        'user',
        { email: user.email },
        { email: newEmail }
      );
      
      // Update localStorage
      user.email = newEmail;
      localStorage.setItem('user', JSON.stringify(user));
      
      return { error: null };
    } catch (error) {
      console.error('Error updating email:', error);
      return { error: error.message };
    }
  }

  /**
   * Set up auth state change listener (simplified for localStorage-based auth)
   * @param {Function} callback - Function to call when auth state changes
   * @returns {Object} Subscription that can be unsubscribed
   */
  onAuthStateChange(callback) {
    try {
      // For simple localStorage auth, we can't really listen to changes
      // But we can provide a dummy subscription
      return { 
        subscription: { 
          unsubscribe: () => {} 
        } 
      };
    } catch (error) {
      console.error('Error setting up auth listener:', error);
      return { subscription: { unsubscribe: () => {} } };
    }
  }
}

// Create and export a singleton instance
const authService = new AuthService();
export default authService;
