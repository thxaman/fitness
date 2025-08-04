// Configuration file for environment variables
import dotenv from 'dotenv';

// Load environment variables in Node.js environment
if (typeof process !== 'undefined') {
  dotenv.config();
}

// Get environment variables from the appropriate source
const getEnvVar = (name) => {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env[name];
  }
  return process.env[name];
};

// Export configuration
export const config = {
  SUPABASE_URL: getEnvVar('VITE_SUPABASE_URL'),
  SUPABASE_ANON_KEY: getEnvVar('VITE_SUPABASE_ANON_KEY'),
  GROQ_API_KEY: getEnvVar('VITE_GROQ_API_KEY'),
  GROQ_API_URL: 'https://api.groq.com/openai/v1/chat/completions'
}; 