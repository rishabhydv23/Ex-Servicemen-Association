import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setToken } from '../../services/api';

export default function AdminLogin(){
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const navigate = useNavigate();
  
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setToken(data.token);
      navigate('/admin');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Invalid credentials');
    }
  };
  
  return (
    <div className="bg-gray-50 min-h-screen py-16 px-4">
      <div className="max-w-md mx-auto card p-8">
        <h1 className="text-3xl font-bold text-center text-navy font-serif mb-6">Admin Login</h1>
        <form onSubmit={submit} className="space-y-4">
          <input 
            className="input-field" 
            placeholder="Email" 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
          />
          <input 
            className="input-field" 
            placeholder="Password" 
            type="password" 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
          />
          <button className="btn-primary w-full py-3">Login</button>
          {error && <p className="text-red-600 text-center text-sm">{error}</p>}
        </form>
      </div>
    </div>
  );
}