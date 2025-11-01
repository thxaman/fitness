// Configuration file for environment variables

// Get environment variables from the appropriate source
const getEnvVar = (name) => {
  // In browser environment, use import.meta.env (Vite)
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    const value = import.meta.env[name];
    if (value) {
      console.log(`✅ ${name}: Found (length: ${value.length})`);
    } else {
      console.warn(`❌ ${name}: Not found in import.meta.env`);
    }
    return value;
  }
  // In Node.js environment, use process.env
  if (typeof process !== 'undefined' && process.env) {
    const value = process.env[name];
    if (value) {
      console.log(`✅ ${name}: Found in process.env (length: ${value.length})`);
    } else {
      console.warn(`❌ ${name}: Not found in process.env`);
    }
    return value;
  }
  // Fallback
  console.error(`❌ ${name}: No environment variable source available`);
  return undefined;
};

// Debug environment loading
console.log('🔍 Environment variables debug:');
console.log('- import.meta available:', typeof import.meta !== 'undefined');
console.log('- import.meta.env available:', typeof import.meta !== 'undefined' && !!import.meta.env);
console.log('- process available:', typeof process !== 'undefined');
console.log('- process.env available:', typeof process !== 'undefined' && !!process.env);

// Export configuration
export const config = {
  BACKEND_URL: getEnvVar('VITE_BACKEND_URL') || 'http://localhost:8001',
  GROQ_API_KEY: getEnvVar('VITE_GROQ_API_KEY'),
  GROQ_API_URL: 'https://api.groq.com/openai/v1/chat/completions'
};

// Debug final config (without showing sensitive values)
console.log('📋 Final config:', {
  BACKEND_URL: config.BACKEND_URL,
  GROQ_API_KEY: config.GROQ_API_KEY ? `${config.GROQ_API_KEY.substring(0, 20)}...` : 'MISSING',
  GROQ_API_URL: config.GROQ_API_URL
});
