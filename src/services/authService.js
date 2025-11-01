import { config } from '../config.js';

const API_URL = config.BACKEND_URL;

/**
 * Service for handling authentication operations with Backend API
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
      const response = await fetch(`${API_URL}/api/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          username: userData.username,
          full_name: userData.full_name
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        return { user: null, error: data.detail || 'Signup failed' };
      }
      
      // Store user in localStorage
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('access_token', data.session.access_token);
      
      return { user: data.user, session: data.session, error: null };
    } catch (error) {
      console.error('Error signing up:', error);
      return { user: null, error: error.message };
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
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        return { user: null, session: null, error: data.detail || 'Login failed' };
      }
      
      // Store user in localStorage
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('access_token', data.session.access_token);
      
      return { user: data.user, session: data.session, error: null };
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
   * Send a password reset email
   * @param {string} email - User's email
   * @returns {Promise<Object>} Result of password reset operation
   */
  async resetPassword(email) {
    try {
      return { error: null, message: 'Password reset not implemented yet' };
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
      return { error: 'Password update not implemented yet' };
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
      return { error: 'Email update not implemented yet' };
    } catch (error) {
      console.error('Error updating email:', error);
      return { error: error.message };
    }
  }

  /**
   * Set up auth state change listener
   * @param {Function} callback - Function to call when auth state changes
   * @returns {Object} Subscription that can be unsubscribed
   */
  onAuthStateChange(callback) {
    return { 
      subscription: { 
        unsubscribe: () => {} 
      } 
    };
  }
}

// Create and export a singleton instance
const authService = new AuthService();
export default authService;
