'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAlert } from '@/components/AlertProvider';
import { Shield, Key, Loader2, Save, User as UserIcon, Lock, CheckCircle2, ChevronRight, Hash } from 'lucide-react';
import api from '@/lib/axios';

const roleMap = {
    'super_admin': 'Super Administrator',
    'main_admin': 'Main Administrator',
    'hr': 'Human Resources',
    'logistics': 'Logistics',
    'armory': 'Armory',
    'top_level': 'Top Level Viewer',
    'admin': 'Administrator',
    'system_admin': 'System Administrator'
};

const officerRankMap = {
    'IGP': 'Inspector General of Police (IGP)',
    'SDIG': 'Senior Deputy Inspector General of Police (SDIG)',
    'DIG': 'Deputy Inspector General of Police (DIG)',
    'SSP': 'Senior Superintendent of Police (SSP)',
    'SP': 'Superintendent of Police (SP)',
    'ASP': 'Asst. Superintendent of Police (ASP)',
    'CI': 'Chief Inspector (CI)',
    'IP': 'Inspector of Police (IP)',
    'SI': 'Sub Inspector (SI)',
    'PS': 'Police Sergeant (PS)',
    'PC': 'Police Constable (PC)',
    'WPC': 'Women Police Constable (WPC)',
    'Women Police Constable': 'Women Police Constable',
    'WPS': 'Women Police Sergeant (WPS)',
    'Women Police Sergeant': 'Women Police Sergeant',
    'WSI': 'Women Sub Inspector (WSI)',
    'Women Sub Inspector of Police': 'Women Sub Inspector of Police',
    'WIP': 'Women Inspector of Police (WIP)',
    'Women Inspector of Police': 'Women Inspector of Police',
    'WCI': 'Women Chief Inspector (WCI)',
    'Women Chief Inspector of Police': 'Women Chief Inspector of Police',
    'WASP': 'Women Assistant Superintendent of Police (WASP)',
    'WSP': 'Women Superintendent of Police (WSP)',
    'WSSP': 'Women Senior Superintendent of Police (WSSP)',
    'PSD': 'Police Sergeant Driver (PSD)',
    'PCD': 'Police Constable Driver (PCD)',
    'SM': 'Sergeant Major (SM)',
    'SMD': 'Sergeant Major Driver (SMD)'
};

const getNameWithInitials = (fullName) => {
    if (!fullName) return '';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    const lastName = parts.pop();
    const initials = parts.map(part => part.charAt(0).toUpperCase() + '.').join(' ');
    return `${initials} ${lastName}`;
};

export default function AccountSettingsPage() {
    const router = useRouter();
    const { showAlert } = useAlert();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [passwords, setPasswords] = useState({
        current_password: '',
        new_password: '',
        new_password_confirmation: ''
    });

    useEffect(() => {
        fetchUser();
    }, []);

    const fetchUser = async () => {
        try {
            const res = await api.get('/me');
            setUser(res.data);
        } catch (e) {
            showAlert('Failed to load user profile.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setPasswords({
            ...passwords,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (passwords.new_password !== passwords.new_password_confirmation) {
            showAlert('New passwords do not match.', 'error');
            return;
        }

        if (passwords.new_password.length < 6) {
            showAlert('New password must be at least 6 characters long.', 'error');
            return;
        }

        setSaving(true);
        try {
            await api.post('/change-password', passwords);
            showAlert('Password changed successfully.', 'success');
            setPasswords({
                current_password: '',
                new_password: '',
                new_password_confirmation: ''
            });
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to change password.', 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-40">
                <Loader2 className="animate-spin text-purple-500" size={40} />
            </div>
        );
    }

    return (
        <div className="animate-in fade-in duration-700 relative pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel rounded-3xl p-6 md:px-8 border-b-0 border-r-0 border-l-purple-500/20 mb-8">
                <div>
                    <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-purple-500/50 tracking-tight flex items-center gap-3">
                        <UserIcon size={24} className="text-purple-500" />
                        Account Settings
                    </h1>
                    <p className="text-[11px] font-semibold tracking-[0.2em] text-slate-500 uppercase mt-2 flex items-center gap-2">
                        Profile & Security <ChevronRight size={12} className="text-slate-600" /> Password Management
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Profile Card (Read Only) */}
                <div className="lg:col-span-1">
                    <div className="glass-panel rounded-3xl overflow-hidden relative shadow-2xl p-8 border-t-purple-500/20">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-purple-500/5 blur-[80px] rounded-full pointer-events-none mix-blend-screen"></div>
                        
                        <div className="text-center">
                            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-purple-500/20 to-black mx-auto mb-6 flex items-center justify-center border border-purple-500/30 shadow-inner relative group">
                                <div className="absolute inset-0 bg-purple-500/10 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                <span className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-purple-400">
                                    {user?.name.charAt(0).toUpperCase()}
                                </span>
                            </div>
                            
                            <h2 className="text-2xl font-black text-white mb-1 tracking-tight">
                                {user?.officer ? getNameWithInitials(user.officer.name) : getNameWithInitials(user?.name || '')}
                            </h2>
                            {user?.officer && (
                                <div className="text-xs text-slate-400 font-medium mb-3 px-4">
                                    {officerRankMap[user.officer.rank] || user.officer.rank}
                                    {user.officer.service_number && ` | ${user.officer.service_number}`}
                                </div>
                            )}
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-[10px] font-bold uppercase tracking-widest mb-6 shadow-[0_0_15px_rgba(168,85,247,0.15)] mt-2">
                                <Shield size={12} />
                                {roleMap[user?.role] || user?.role?.replace('_', ' ')}
                            </div>
                        </div>

                        <div className="space-y-4 mt-4">
                            <div className="p-4 bg-black/40 rounded-2xl border border-white/5 group hover:border-purple-500/30 transition-colors">
                                <div className="text-[10px] font-semibold tracking-widest text-slate-500 uppercase mb-1">Email Address</div>
                                <div className="text-sm font-medium text-white flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-slate-400 group-hover:text-purple-400 transition-colors">@</div>
                                    {user?.email}
                                </div>
                            </div>
                            
                            <div className="p-4 bg-black/40 rounded-2xl border border-white/5 group hover:border-purple-500/30 transition-colors">
                                <div className="text-[10px] font-semibold tracking-widest text-slate-500 uppercase mb-1">System User ID</div>
                                <div className="text-sm font-medium text-white flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-slate-400 group-hover:text-purple-400 transition-colors">
                                        <Hash size={12} />
                                    </div>
                                    UID-{String(user?.id).padStart(4, '0')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Change Password Form */}
                <div className="lg:col-span-2">
                    <div className="glass-panel rounded-3xl overflow-hidden relative shadow-2xl p-8 border-t-blue-500/20 h-full">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20 text-blue-400">
                                <Key size={20} />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-white tracking-wide">Security Settings</h2>
                                <p className="text-xs text-slate-500 font-medium">Update your account password</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase ml-1">Current Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-blue-400 transition-colors">
                                        <Lock size={16} />
                                    </div>
                                    <input 
                                        type="password"
                                        name="current_password"
                                        value={passwords.current_password}
                                        onChange={handleChange}
                                        required
                                        className="w-full pl-11 pr-4 py-3.5 bg-black/40 border border-white/5 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 text-sm shadow-inner transition-all"
                                        placeholder="Enter current password"
                                    />
                                </div>
                            </div>

                            <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent my-6"></div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase ml-1">New Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-blue-400 transition-colors">
                                        <Key size={16} />
                                    </div>
                                    <input 
                                        type="password"
                                        name="new_password"
                                        value={passwords.new_password}
                                        onChange={handleChange}
                                        required
                                        className="w-full pl-11 pr-4 py-3.5 bg-black/40 border border-white/5 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 text-sm shadow-inner transition-all"
                                        placeholder="Enter new password (min. 6 characters)"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase ml-1">Confirm New Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-blue-400 transition-colors">
                                        <CheckCircle2 size={16} />
                                    </div>
                                    <input 
                                        type="password"
                                        name="new_password_confirmation"
                                        value={passwords.new_password_confirmation}
                                        onChange={handleChange}
                                        required
                                        className="w-full pl-11 pr-4 py-3.5 bg-black/40 border border-white/5 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 text-sm shadow-inner transition-all"
                                        placeholder="Re-type new password"
                                    />
                                </div>
                            </div>

                            <div className="pt-4 flex justify-end">
                                <button 
                                    type="submit" 
                                    disabled={saving || !passwords.current_password || !passwords.new_password || passwords.new_password !== passwords.new_password_confirmation}
                                    className="px-8 py-3.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 hover:text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition-all border border-blue-500/30 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group relative overflow-hidden"
                                >
                                    {saving ? (
                                        <><Loader2 className="animate-spin" size={16} /> UPDATING...</>
                                    ) : (
                                        <><Save size={16} className="group-hover:scale-110 transition-transform" /> CHANGE PASSWORD</>
                                    )}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
                
            </div>
        </div>
    );
}
