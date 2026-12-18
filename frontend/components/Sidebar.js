'use client';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Home, Users, Box, Crosshair, CarFront, LogOut, Shield, ChevronDown, User as UserIcon, Utensils, Zap, Droplet, Radio, Clock, ShieldAlert } from 'lucide-react';
import api from '@/lib/axios';

const formatNameWithInitials = (fullName) => {
    if (!fullName) return '';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase();
    const lastName = parts.pop();
    const initials = parts.map(p => p.charAt(0).toUpperCase() + '.').join('');
    return `${initials} ${lastName.charAt(0).toUpperCase() + lastName.slice(1).toLowerCase()}`;
};

export default function Sidebar({ children }) {
    const [mounted, setMounted] = useState(false);
    const [user, setUser] = useState(null);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (pathname === '/login') return;
        setMounted(true);
        try {
            const token = localStorage.getItem('token');
            const storedUserStr = localStorage.getItem('user');
            
            if (!token || !storedUserStr || storedUserStr === 'undefined' || storedUserStr === 'null') {
                if (window.location.pathname !== '/login') {
                    window.location.replace('/login');
                }
                return;
            }
            
            const parsedUser = JSON.parse(storedUserStr);
            if (parsedUser && typeof parsedUser === 'object') {
                setUser(parsedUser);
            } else {
                try {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                } catch (err) {}
                if (window.location.pathname !== '/login') {
                    window.location.replace('/login');
                }
            }
        } catch (e) {
            try {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
            } catch (err) {}
            if (window.location.pathname !== '/login') {
                window.location.replace('/login');
            }
        }

        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [pathname]);

    const handleLogout = async () => {
        try {
            await api.post('/logout');
        } catch (e) {}
        try {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            document.cookie = "is_logged_in=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        } catch (e) {}
        window.location.replace('/login');
    };

    if (pathname === '/login') return <>{children}</>;

    const navItems = [
        { name: 'Dashboard', path: '/', icon: <Home size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'logistics', 'armory', 'hr', 'top_level', 'comm', 'mess', 'duty_officer'] },
        { name: 'Personnel', path: '/personnel', icon: <Users size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'hr'] },
        { name: 'Duty Roster', path: '/duty-roster', icon: <Clock size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'duty_officer', 'hr', 'top_level'] },
        { name: 'Armory', path: '/armory', icon: <Crosshair size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'armory', 'top_level'] },
        { name: 'Communication', path: '/communication', icon: <Radio size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'comm', 'top_level'] },
        { name: 'Logistics', path: '/logistics', icon: <Box size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'logistics', 'top_level'] },
        { name: 'Mess & Rations', path: '/mess', icon: <Utensils size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'top_level', 'mess'] },
        { name: 'Vehicles', path: '/vehicles', icon: <CarFront size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'logistics'] },
        { name: 'Generators', path: '/generators', icon: <Zap size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'logistics'] },
        { name: 'Fuel Station', path: '/fuel', icon: <Droplet size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin', 'logistics', 'mess'] },
        { name: 'User Management', path: '/users', icon: <Shield size={18} strokeWidth={1.5} />, roles: ['super_admin', 'main_admin'] },
    ];

    const visibleNavItems = (mounted && user?.role) 
        ? navItems.filter(item => item.roles.includes(user.role))
        : navItems;

    return (
        <div className="flex h-screen bg-black text-slate-200 font-sans overflow-hidden relative selection:bg-blue-500/30">
            {/* Ambient Background Glows */}
            <div className="absolute top-0 left-[20%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none mix-blend-screen animate-ambient"></div>
            <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[150px] pointer-events-none mix-blend-screen animate-ambient" style={{ animationDelay: '2s' }}></div>
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none"></div>

            {/* Floating Sidebar */}
            <aside className="w-64 my-4 ml-4 flex flex-col glass-panel rounded-3xl shrink-0 z-20">
                <div className="p-8 flex flex-col items-center">
                    <div className="relative group">
                        <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full group-hover:bg-blue-500/40 transition-all duration-500"></div>
                        <img src="/STF.png" alt="STF Logo" className="w-16 h-auto drop-shadow-2xl relative z-10 transition-transform duration-500 group-hover:scale-105" />
                    </div>
                    <div className="mt-4 text-center">
                        <h2 className="text-sm font-black tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400 uppercase">Haiti Mission</h2>
                        <div className="mt-1 text-[9px] uppercase tracking-[0.3em] text-slate-500 font-semibold flex items-center justify-center gap-2">
                            <span className="w-1 h-1 rounded-full bg-blue-500 animate-pulse"></span>
                            Command System
                        </div>
                    </div>
                </div>
                
                <nav className="flex-1 overflow-y-auto px-4 py-2 space-y-1 mt-4">
                    <div className="text-[10px] font-bold tracking-[0.2em] text-slate-600 uppercase mb-4 px-2">Navigation</div>
                    {visibleNavItems.map(item => {
                        const isActive = pathname === item.path;
                        return (
                            <Link 
                                key={item.path} 
                                href={item.path}
                                className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 text-sm font-medium relative group overflow-hidden ${
                                    isActive 
                                    ? 'text-white' 
                                    : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
                                }`}
                            >
                                {isActive && (
                                    <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-transparent"></div>
                                )}
                                {isActive && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-1/2 bg-blue-500 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,1)]"></div>
                                )}
                                <span className={`relative z-10 ${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300 transition-colors'}`}>
                                    {item.icon}
                                </span>
                                <span className="relative z-10 tracking-wide">{item.name}</span>
                            </Link>
                        )
                    })}
                </nav>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden relative">
                
                {/* Floating Top Navbar */}
                <header className="relative z-[100] h-20 mt-4 mr-4 ml-4 flex items-center justify-between px-6 glass-panel rounded-3xl">
                    <div className="flex items-center">
                        <div className="flex items-center gap-4">
                            {navItems.find(i => i.path === pathname) ? (
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-[inset_0_0_15px_rgba(59,130,246,0.1)]">
                                    {navItems.find(i => i.path === pathname).icon}
                                </div>
                            ) : (
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-[inset_0_0_15px_rgba(59,130,246,0.1)]">
                                    <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping"></span>
                                    <span className="absolute w-2 h-2 rounded-full bg-blue-500"></span>
                                </div>
                            )}
                            <div>
                                <h1 className="text-sm font-black text-white tracking-[0.1em] uppercase drop-shadow-md">
                                    {navItems.find(i => i.path === pathname)?.name || pathname.split('/').pop().replace(/-/g, ' ') || 'System Overview'}
                                </h1>
                                <div className="text-[9px] font-bold tracking-[0.2em] text-slate-500 uppercase mt-0.5 flex items-center gap-2">
                                    <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></span>
                                    Node Active
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="relative" ref={dropdownRef}>
                        <button 
                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            className="flex items-center gap-3 px-3 py-2 rounded-full hover:bg-white/[0.05] border border-transparent hover:border-white/[0.1] transition-all duration-300 focus:outline-none group relative"
                        >
                            <div className="text-right hidden md:block mr-2" suppressHydrationWarning>
                                <div className="text-[13px] font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 tracking-wide" suppressHydrationWarning>{mounted && user?.name ? formatNameWithInitials(user.name) : ''}</div>
                                <div className="text-[9px] font-bold tracking-[0.2em] text-blue-400 uppercase mt-0.5 group-hover:text-blue-300 transition-colors" suppressHydrationWarning>{mounted && user?.role ? user.role.replace('_', ' ') : ''}</div>
                            </div>
                            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-blue-900/80 to-slate-900 border border-blue-500/40 text-white font-black text-sm shadow-[0_0_15px_rgba(59,130,246,0.3)] overflow-hidden relative group-hover:shadow-[0_0_20px_rgba(59,130,246,0.5)] group-hover:border-blue-400/60 transition-all duration-300">
                                <div className="absolute inset-0 bg-blue-400/20 mix-blend-overlay group-hover:bg-blue-400/40 transition-colors"></div>
                                <span className="relative z-10 drop-shadow-md" suppressHydrationWarning>{mounted && user?.name ? user.name.charAt(0).toUpperCase() : 'U'}</span>
                            </div>
                            <ChevronDown size={14} className={`text-slate-400 group-hover:text-white transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {isDropdownOpen && (
                            <div className="absolute right-0 mt-4 w-60 rounded-3xl bg-slate-950 border border-white/10 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.8)] py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200 ring-1 ring-white/5">
                                <div className="px-5 py-4 border-b border-white/10 mb-2 md:hidden bg-gradient-to-b from-white/[0.02] to-transparent rounded-t-3xl" suppressHydrationWarning>
                                    <div className="text-[13px] font-black text-white tracking-wide" suppressHydrationWarning>{mounted && user?.name ? formatNameWithInitials(user.name) : ''}</div>
                                    <div className="text-[9px] font-bold text-blue-400 tracking-[0.2em] uppercase mt-1.5" suppressHydrationWarning>{mounted && user?.role ? user.role.replace('_', ' ') : ''}</div>
                                </div>
                                <div className="px-2">
                                    <Link href="/account" onClick={() => setIsDropdownOpen(false)} className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold tracking-wide text-slate-300 hover:text-white hover:bg-white/10 transition-all duration-200 group">
                                        <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:bg-blue-500/20 group-hover:scale-110 transition-all duration-200">
                                            <UserIcon size={14} strokeWidth={2.5} />
                                        </div>
                                        Account Settings
                                    </Link>
                                    <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent my-1"></div>
                                    <button 
                                        onClick={handleLogout}
                                        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold tracking-wide text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-200 group"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center text-red-400 group-hover:bg-red-500/20 group-hover:scale-110 transition-all duration-200">
                                            <LogOut size={14} strokeWidth={2.5} />
                                        </div>
                                        Terminate Session
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </header>

                {/* Main Viewport */}
                <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 z-0">
                    <div className="w-full">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
