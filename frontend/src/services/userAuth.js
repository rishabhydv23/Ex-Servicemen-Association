import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

// Create axios instance for user authentication
const userApi = axios.create({
  baseURL: `${baseURL}/user-auth`
});

// Add token to requests
userApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('user-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Send registration OTP
export const sendRegistrationOtp = async (email) => {
  try {
    const response = await userApi.post('/send-otp', { email });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Failed to send verification code' };
  }
};

// Registration function
export const registerUser = async (userData) => {
  try {
    const response = await userApi.post('/register', userData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Registration failed' };
  }
};

// Login function
export const loginUser = async (credentials) => {
  try {
    const response = await userApi.post('/login', credentials);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Login failed' };
  }
};

// Logout function
export const logoutUser = () => {
  localStorage.removeItem('user-token');
};

// Get current user from token payload
export const getCurrentUser = () => {
  const token = localStorage.getItem('user-token');
  if (!token) return null;
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem('user-token');
      return null;
    }
    return payload;
  } catch (error) {
    return null;
  }
};

// Fetch full user profile from backend
export const fetchCurrentUser = async () => {
  try {
    const response = await userApi.get('/me');
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) {
      localStorage.removeItem('user-token');
    }
    return null;
  }
};

// Check if user is authenticated
export const isAuthenticated = () => {
  const user = getCurrentUser();
  return !!user;
};