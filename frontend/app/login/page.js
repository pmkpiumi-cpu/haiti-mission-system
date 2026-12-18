'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { Loader2, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import api from '@/lib/axios';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const router = useRouter();

    const executeLogin = async (emailToSubmit, passwordToSubmit) => {
        const cleanEmail = (emailToSubmit || '').trim();
        const cleanPassword = passwordToSubmit || '';

        if (!cleanEmail || !cleanPassword) {
            setError('PLEASE ENTER EMAIL AND PASSWORD');
            return;
        }

        setError('');
        setLoading(true);

        try {
            const res = await api.post('/login', { email: cleanEmail, password: cleanPassword });
            if (res.data && res.data.access_token) {
                localStorage.setItem('token', res.data.access_token);
                localStorage.setItem('user', JSON.stringify(res.data.user));
                document.cookie = "is_logged_in=1; path=/; max-age=86400";
                window.location.href = '/';
            } else {
                throw new Error('No access token returned');
            }
        } catch (err) {
            console.error('Login error:', err);
            const msg = err.response?.data?.message || err.message || 'ACCESS DENIED: Invalid credentials.';
            setError(msg.toUpperCase());
        } finally {
            setLoading(false);
        }
    };

    const handleLogin = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const emailInput = document.getElementById('login-email');
        const passwordInput = document.getElementById('login-password');
        const emailVal = email.trim() || emailInput?.value?.trim() || '';
        const passVal = password || passwordInput?.value || '';
        await executeLogin(emailVal, passVal);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden font-sans selection:bg-blue-500/30">
            {/* Ambient Backgrounds */}
            <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-blue-600/10 rounded-full blur-[150px] pointer-events-none mix-blend-screen animate-ambient"></div>
            <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-indigo-600/10 rounded-full blur-[150px] pointer-events-none mix-blend-screen animate-ambient" style={{ animationDelay: '3s' }}></div>
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none"></div>

            <div className="w-full max-w-[420px] relative z-10 animate-in fade-in zoom-in-95 duration-1000 p-6">
                
                {/* Logo Section */}
                <div className="flex flex-col items-center mb-10">
                    <div className="relative group mb-6">
                        <div className="absolute inset-0 bg-blue-500/30 blur-2xl rounded-full group-hover:bg-blue-500/50 transition-all duration-700 animate-pulse-glow"></div>
                        <img src="/STF.png" alt="STF Logo" className="w-24 h-auto drop-shadow-2xl relative z-10 animate-float" />
                    </div>
                    <h1 className="text-2xl font-black tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400 uppercase text-center">Haiti Mission</h1>
                    <div className="mt-2 text-[10px] font-bold tracking-[0.4em] text-blue-400 uppercase flex items-center gap-2">
                        <ShieldAlert size={12} /> Secure Access Terminal
                    </div>
                </div>

                {/* Login Card */}
                <div className="glass-panel rounded-[2rem] p-8 md:p-10 border-t border-t-white/10 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-1/4 w-1/2 h-[1px] bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50"></div>
                    
                    <form id="login-form" onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Identity Node (Email)</label>
                            <input
                                id="login-email"
                                name="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:bg-blue-900/10 transition-all text-sm tracking-wide shadow-inner"
                                placeholder="Enter registered email..."
                                required
                                autoComplete="email"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Authorization Code</label>
                            <div className="relative">
                                <input
                                    id="login-password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:bg-blue-900/10 transition-all text-sm tracking-wide shadow-inner pr-12"
                                    placeholder="••••••••"
                                    required
                                    autoComplete="current-password"
                                />
                                <button
                                    id="toggle-password-btn"
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors focus:outline-none cursor-pointer"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <div 
                            id="login-error"
                            style={{ display: error ? 'block' : 'none' }}
                            className="text-[10px] font-bold text-red-400 uppercase tracking-[0.1em] text-center bg-red-500/10 border border-red-500/20 py-3 rounded-xl animate-in shake"
                        >
                            {error}
                        </div>

                        <button 
                            id="login-btn"
                            type="button" 
                            disabled={loading}
                            className="w-full glass-button py-4 rounded-2xl font-black tracking-[0.2em] text-xs uppercase flex justify-center items-center gap-3 mt-4 group cursor-pointer"
                        >
                            {loading ? (
                                <><Loader2 className="animate-spin" size={16}/> Authenticating</>
                            ) : (
                                <>Establish Connection <span className="group-hover:translate-x-1 transition-transform">&rarr;</span></>
                            )}
                        </button>
                    </form>
                </div>
                
                <div className="text-center mt-8 text-[9px] font-semibold tracking-[0.2em] text-slate-600 uppercase">
                    Unauthorized access is strictly prohibited.
                </div>
            </div>

            {/* Official Next.js Client Script Engine for 100% Reliable Execution */}
            <Script id="login-terminal-engine" strategy="afterInteractive" dangerouslySetInnerHTML={{
                __html: `
(function() {
    function initLogin() {
        var form = document.getElementById('login-form');
        var btn = document.getElementById('login-btn');
        var emailInp = document.getElementById('login-email');
        var passInp = document.getElementById('login-password');
        var errBox = document.getElementById('login-error');
        var toggleBtn = document.getElementById('toggle-password-btn');

        if (!form || !btn || form.__initialized) return;
        form.__initialized = true;

        if (toggleBtn) {
            toggleBtn.onclick = function(e) {
                if (e && e.preventDefault) e.preventDefault();
                if (passInp) {
                    passInp.type = passInp.type === 'password' ? 'text' : 'password';
                }
            };
        }

        async function submitDirect(e) {
            if (e && e.preventDefault) e.preventDefault();
            var emailVal = (emailInp ? emailInp.value : '').trim();
            var passVal = passInp ? passInp.value : '';

            if (!emailVal || !passVal) {
                if (errBox) {
                    errBox.innerText = 'PLEASE ENTER EMAIL AND PASSWORD';
                    errBox.style.display = 'block';
                }
                return;
            }

            if (errBox) errBox.style.display = 'none';
            btn.disabled = true;
            btn.innerHTML = 'AUTHENTICATING...';

            try {
                var response = await fetch('/api/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({ email: emailVal, password: passVal })
                });

                var data = await response.json();

                if (response.ok && data.access_token) {
                    localStorage.setItem('token', data.access_token);
                    localStorage.setItem('user', JSON.stringify(data.user));
                    document.cookie = "is_logged_in=1; path=/; max-age=86400";
                    window.location.href = '/';
                } else {
                    var msg = data.message || 'ACCESS DENIED: INVALID CREDENTIALS.';
                    if (errBox) {
                        errBox.innerText = msg.toUpperCase();
                        errBox.style.display = 'block';
                    }
                    btn.disabled = false;
                    btn.innerHTML = 'Establish Connection &rarr;';
                }
            } catch (err) {
                if (errBox) {
                    errBox.innerText = 'CONNECTION ERROR: UNABLE TO REACH AUTH NODE';
                    errBox.style.display = 'block';
                }
                btn.disabled = false;
                btn.innerHTML = 'Establish Connection &rarr;';
            }
        }

        form.onsubmit = submitDirect;
        btn.onclick = submitDirect;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLogin);
    } else {
        initLogin();
    }
    setTimeout(initLogin, 300);
    setTimeout(initLogin, 1000);
    setTimeout(initLogin, 2500);
})();
                `
            }} />
        </div>
    );
}
