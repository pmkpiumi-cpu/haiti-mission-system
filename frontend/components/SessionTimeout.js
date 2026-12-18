'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Lock } from 'lucide-react';
import api from '@/lib/axios';

export default function SessionTimeout({ children }) {
    const pathname = usePathname();
    const [isLocked, setIsLocked] = useState(false);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const timerRef = useRef(null);
    const router = useRouter();

    if (pathname === '/login') return <>{children}</>;

    const TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

    const resetTimer = () => {
        if (isLocked) return;
        if (timerRef.current) clearTimeout(timerRef.current);
        
        timerRef.current = setTimeout(() => {
            setIsLocked(true);
        }, TIMEOUT_MS);
    };

    useEffect(() => {
        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
        events.forEach(event => document.addEventListener(event, resetTimer));
        
        resetTimer();

        return () => {
            events.forEach(event => document.removeEventListener(event, resetTimer));
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [isLocked]);

    const handleUnlock = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // We verify the password by calling a lightweight endpoint or just re-authenticating
            // Assuming the backend has a /api/me or we can just send the password to a specific unlock route.
            // For simplicity in this implementation, we will verify by checking if a request to /api/change-password or a new unlock route succeeds.
            // A dedicated /api/unlock endpoint should be added to backend, but we can simulate it for now by making a request to a protected route and seeing if token is valid.
            // Actually, we need to verify the *password*. We'll call the standard login endpoint with the current user's email.
            
            const userStr = localStorage.getItem('user');
            if (!userStr) {
                router.push('/login');
                return;
            }
            
            const user = JSON.parse(userStr);
            
            const res = await api.post('/login', {
                email: user.email,
                password: password
            });

            if (res.data.access_token) {
                // Update token just in case
                localStorage.setItem('token', res.data.access_token);
                setIsLocked(false);
                setPassword('');
            }
        } catch (err) {
            setError('Incorrect password');
        } finally {
            setLoading(false);
        }
    };

    if (isLocked) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900 bg-opacity-75 backdrop-blur-sm">
                <div className="glass-panel p-8 max-w-md w-full text-center">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                        <Lock className="h-6 w-6 text-red-600" aria-hidden="true" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Session Locked</h2>
                    <p className="text-gray-300 mb-6">You have been inactive for 15 minutes. Please enter your password to resume.</p>
                    
                    <form onSubmit={handleUnlock}>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter Password"
                            className="w-full px-4 py-2 mb-4 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full btn-primary py-2"
                        >
                            {loading ? 'Unlocking...' : 'Unlock'}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
