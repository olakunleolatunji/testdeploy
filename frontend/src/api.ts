import axios from 'axios';

const API_URL = 'http://127.0.0.1:8000';


export interface BackendResponse {
  current: {
    temp: number;
    humidity: number;
    co2: number;
    lights: string;
    outsideTemp: number;
    solarRad: number;
    tempTrend?: string;
    humTrend?: string;
    efficiency?: number;
  };
  costsToday: {
    elecPeak: number;
    water: number;
    totalCost: number;
    savings: number;
    projected: number;
  };
  weeklyStats: Array<{
    name: string;
    usage: number;
    cost: number;
  }>;
  aiInsight: {
    recommendation: string;
    peakShaving: boolean;
    hints: string[];
  };
  chartData: Array<{
    time: string;
    temp: number;
    energy: number;
  }>;
}

export const fetchDashboardData = async (): Promise<BackendResponse | null> => {
  try {
    const response = await axios.get(`${API_URL}/api/dashboard`);
    return response.data;
  } catch (error) {
    console.error("Backend offline:", error);
    return null;
  }
};

export const toggleEcoMode = async (enabled: boolean): Promise<boolean> => {
  try {
    const response = await axios.post(`${API_URL}/api/control/eco-mode`, { enabled });
    return response.data.status === 'success';
  } catch (error) {
    console.error("Failed to toggle Eco Mode:", error);
    return false;
  }
};

// --- AUTH API ---

export const loginUser = async (email: string, password: string) => {
  try {
    const response = await axios.post(`${API_URL}/api/login`, { email, password });
    return response.data;
  } catch (error: any) {
    console.error("Login Error:", error);
    if (error.response) {
        console.error("Response Data:", error.response.data);
        console.error("Response Status:", error.response.status);
    } else if (error.request) {
        console.error("No Response:", error.request);
    } else {
        console.error("Error Message:", error.message);
    }
    return { status: "error", message: error.response?.data?.detail || "Login failed. Check console for details." };
  }
};

export const registerUser = async (email: string, password: string, role: string) => {
  try {
    const response = await axios.post(`${API_URL}/api/register`, { email, password, role });
    return response.data;
  } catch (error: any) {
    console.error("Register Error:", error);
    if (error.response) {
        console.error("Response Data:", error.response.data);
        console.error("Response Status:", error.response.status);
    } else if (error.request) {
        console.error("No Response:", error.request);
    } else {
        console.error("Error Message:", error.message);
    }
    return { status: "error", message: error.response?.data?.detail || "Signup failed. Check console for details." };
  }
};