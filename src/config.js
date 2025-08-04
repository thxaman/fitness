// Configuration file for environment variables

// Get environment variables from the appropriate source
const getEnvVar = (name) => {
  // In browser environment, use import.meta.env (Vite)
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env[name];
  }
  // In Node.js environment, use process.env
  if (typeof process !== 'undefined' && process.env) {
    return process.env[name];
  }
  // Fallback
  return undefined;
};

// Export configuration
export const config = {
  SUPABASE_URL: getEnvVar('VITE_SUPABASE_URL'),
  SUPABASE_ANON_KEY: getEnvVar('VITE_SUPABASE_ANON_KEY'),
  GROQ_API_KEY: getEnvVar('VITE_GROQ_API_KEY'),
  GROQ_API_URL: 'https://api.groq.com/openai/v1/chat/completions'
}; 