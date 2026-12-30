import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { INDIA_STATES_DISTRICTS } from '../data/indiaStatesDistricts';
import { API_BASE_URL } from '../services/api';

interface ServiceDetails {
  branch: string;
  rank: string;
  fromDate: string;
  toDate: string;
}

interface FormData {
  name: string;
  email: string;
  password: string;
  phone: string;
  state: string;
  district: string;
  city: string;
  serviceDetails: ServiceDetails;
}

export default function Register() {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    password: '',
    phone: '',
    state: '',
    district: '',
    city: '',
    serviceDetails: {
      branch: '',
      rank: '',
      fromDate: '',
      toDate: ''
    }
  });
  
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [otpToken, setOtpToken] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const [infoMessage, setInfoMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'state') {
      setFormData(prev => ({
        ...prev,
        state: value,
        district: ''
      }));
    } else if (name.startsWith('service.')) {
      const serviceName = name.split('.')[1] as keyof ServiceDetails;
      setFormData(prev => ({
        ...prev,
        serviceDetails: {
          ...prev.serviceDetails,
          [serviceName]: value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const requestOtp = async () => {
    setLoading(true);
    setError('');
    setInfoMessage('');

    try {
      const response = await axios.post(`${API_BASE_URL}/user-auth/send-otp`, {
        email: formData.email.trim(),
      });
      setOtpToken(response.data.otpToken);
      setOtpCode('');
      setStep('otp');
      setInfoMessage(`A 6-digit verification code has been sent to ${formData.email.trim()}.`);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to send verification code');
      } else {
        setError('Failed to send verification code');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'form') {
      await requestOtp();
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const { state, district, city, ...rest } = formData;
      const address = [city.trim(), district, state].filter(Boolean).join(', ');
      const response = await axios.post(`${API_BASE_URL}/user-auth/register`, {
        ...rest,
        address,
        otpToken,
        otpCode: otpCode.trim(),
      });
      localStorage.setItem('user-token', response.data.token);
      navigate('/');
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Registration failed');
      } else {
        setError('Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8 text-navy font-serif">Register as Ex-Serviceman</h1>
      
        <form onSubmit={handleSubmit} className="card space-y-6 p-8">
        {step === 'otp' ? (
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-lg p-4 text-sm">
              {infoMessage || `Enter the 6-digit verification code sent to ${formData.email}.`}
            </div>

            <div>
              <label className="block text-gray-700 mb-2">Email Verification Code (OTP) *</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit code"
                className="input-field text-center tracking-widest text-xl font-semibold"
                required
              />
            </div>

            {error && <div className="text-red-600 text-center py-2">{error}</div>}

            <button
              type="submit"
              disabled={loading || otpCode.length < 6}
              className="btn-primary w-full py-3 disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify & Complete Registration'}
            </button>

            <div className="flex items-center justify-between text-sm pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setStep('form');
                  setError('');
                }}
                className="text-gray-600 hover:text-navy underline disabled:opacity-50"
              >
                Edit details
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={requestOtp}
                className="text-navy font-medium hover:underline disabled:opacity-50"
              >
                Resend code
              </button>
            </div>
          </div>
        ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-gray-700 mb-2">Full Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
          
          <div>
            <label className="block text-gray-700 mb-2">Email Address *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
          
          <div>
            <label className="block text-gray-700 mb-2">Password *</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
          
          <div>
            <label className="block text-gray-700 mb-2">Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="input-field"
            />
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-gray-700 mb-2">Address</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">State</label>
                <select
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select State</option>
                  {Object.keys(INDIA_STATES_DISTRICTS).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">District</label>
                <select
                  name="district"
                  value={formData.district}
                  onChange={handleChange}
                  disabled={!formData.state}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="">{formData.state ? 'Select District' : 'Select State first'}</option>
                  {(INDIA_STATES_DISTRICTS[formData.state] || []).map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Enter City / Town"
                  className="input-field"
                />
              </div>
            </div>
          </div>
        </div>
        
        <div className="border-t pt-6">
          <h2 className="text-xl font-bold text-navy font-serif mb-4">Service Details</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-gray-700 mb-2">Branch</label>
              <input
                type="text"
                name="service.branch"
                value={formData.serviceDetails.branch}
                onChange={handleChange}
                className="input-field"
                placeholder="Army, Navy, Air Force, etc."
              />
            </div>
            
            <div>
              <label className="block text-gray-700 mb-2">Rank</label>
              <input
                type="text"
                name="service.rank"
                value={formData.serviceDetails.rank}
                onChange={handleChange}
                className="input-field"
              />
            </div>
            
            <div>
              <label className="block text-gray-700 mb-2">From Date</label>
              <input
                type="date"
                name="service.fromDate"
                value={formData.serviceDetails.fromDate}
                onChange={handleChange}
                className="input-field"
              />
            </div>
            
            <div>
              <label className="block text-gray-700 mb-2">To Date</label>
              <input
                type="date"
                name="service.toDate"
                value={formData.serviceDetails.toDate}
                onChange={handleChange}
                className="input-field"
              />
            </div>
          </div>
        </div>
        
        {error && <div className="text-red-600 text-center py-2">{error}</div>}
        
        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full py-3 disabled:opacity-50"
        >
          {loading ? 'Sending Verification Code...' : 'Send Verification Code'}
        </button>
        </>
        )}
      </form>
      
      <div className="text-center mt-6">
        <p className="text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-navy font-medium hover:underline">
            Login here
          </Link>
        </p>
      </div>
      </div>
    </div>
  );
}