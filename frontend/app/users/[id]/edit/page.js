'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { use } from 'react';
import { useAlert } from '@/components/AlertProvider';
import { Shield, Mail, Key, User as UserIcon, Loader2, ArrowLeft, ChevronDown, Save, RefreshCw, CheckCircle2 } from 'lucide-react';
import api from '@/lib/axios';

const roleMap = {
    'super_admin': 'Super Administrator',
    'main_admin': 'Main Administrator',
    'hr': 'Human Resources',
    'logistics': 'Logistics',
    'armory': 'Armory',
    'comm': 'Communication Officer',
    'top_level': 'Top Level Viewer',
    'admin': 'Administrator',
    'system_admin': 'System Administrator'
};

const rankMap = {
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
    'WPS': 'Women Police Sergeant (WPS)',
    'WSI': 'Women Sub Inspector (WSI)',
    'WIP': 'Women Inspector of Police (WIP)',
    'WCI': 'Women Chief Inspector (WCI)',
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

export default function EditUserPage({ params }) {
    const unwrappedParams = use(params);
    const userId = unwrappedParams.id;
    const router = useRouter();
    const { showAlert, showConfirm } = useAlert();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [resetPasswordResult, setResetPasswordResult] = useState(null);
    const [officers, setOfficers] = useState([]);
    const [formData, setFormData] = useState({
        role: ''
    });
    const [originalUser, setOriginalUser] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [userRes, officersRes] = await Promise.all([
                    api.get(`/users/${userId}`),
                    api.get('/officers')
                ]);
                const u = userRes.data;
                setOriginalUser(u);
                setFormData({
                    role: u.role || 'top_level'
                });
                setOfficers(officersRes.data);
            } catch (error) {
                console.error("Failed to load data", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [userId]);

    const handleRoleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.put(`/users/${userId}`, { role: formData.role });
            // Show a tiny success animation or just return
            const btn = document.getElementById('save-role-btn');
            if(btn) {
                const originalText = btn.innerHTML;
                btn.innerHTML = `<svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg> Saved!`;
                btn.classList.add('bg-emerald-500', 'text-white');
                setTimeout(() => {
                    btn.innerHTML = originalText;
                    btn.classList.remove('bg-emerald-500', 'text-white');
                }, 2000);
            }
        } catch (error) {
            console.error("Failed to update role", error);
        } finally {
            setSaving(false);
        }
    };

    const handleResetPassword = () => {
        showConfirm("Are you sure you want to reset this user's password?", async () => {
            setResetting(true);
            try {
                const res = await api.post(`/users/${userId}/reset-password`);
                setResetPasswordResult(res.data.new_password);
                showAlert('Password reset successfully.', 'success');
            } catch (error) {
                console.error("Failed to reset password", error);
                showAlert("Error resetting password.", 'error');
            } finally {
                setResetting(false);
            }
        });
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-black">
                <div className="flex flex-col items-center gap-4 text-purple-500">
                    <Loader2 className="animate-spin w-10 h-10" />
                    <span className="text-sm font-black tracking-[0.2em] uppercase">Loading Profile...</span>
                </div>
            </div>
        );
    }

    const selectedOfficer = officers.find(o => o.id == originalUser?.officer_id);

    return (
        <div className="flex flex-col min-h-screen bg-black text-slate-200 font-sans p-6 md:p-12 relative overflow-hidden">
            {/* Background Glows */}
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none mix-blend-screen animate-ambient"></div>
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[150px] pointer-events-none mix-blend-screen animate-ambient" style={{ animationDelay: '2s' }}></div>
            
            <div className="max-w-5xl w-full mx-auto relative z-10">
                {/* Header Section */}
                <div className="mb-8">
                    <button onClick={() => router.back()} className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors text-sm font-bold tracking-widest uppercase mb-4">
                        <ArrowLeft size={16} /> Back to Users
                    </button>
                    <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400 tracking-tight">
                        User Profile
                    </h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Left Column: Profile Card */}
                    <div className="lg:col-span-1">
                        <div className="glass-panel rounded-[2.5rem] p-8 relative overflow-hidden shadow-2xl border border-white/10 flex flex-col items-center text-center h-full">
                            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/10 to-transparent pointer-events-none"></div>
                            
                            <div className="w-32 h-32 rounded-[2rem] bg-gradient-to-br from-purple-900/50 to-black flex items-center justify-center border-2 border-purple-500/30 shadow-[0_0_30px_rgba(168,85,247,0.3)] mb-6 relative z-10">
                                <span className="text-4xl font-black tracking-wider text-white">
                                    {getNameWithInitials(originalUser?.name).split(' ').pop().substring(0,2).toUpperCase()}
                                </span>
                            </div>
                            
                            <h2 className="text-xl font-bold text-white mb-1 relative z-10">{getNameWithInitials(originalUser?.name)}</h2>
                            
                            {selectedOfficer ? (
                                <div className="inline-flex items-center justify-center gap-2 px-3 py-1 bg-purple-500/10 text-purple-400 rounded-lg text-[10px] font-bold uppercase tracking-wider mb-6 relative z-10">
                                    <UserIcon size={12} />
                                    {rankMap[selectedOfficer.rank] || selectedOfficer.rank} {selectedOfficer.service_number ? `| ${selectedOfficer.service_number}` : ''}
                                </div>
                            ) : (
                                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-6 relative z-10">No Linked Officer</div>
                            )}

                            <div className="w-full space-y-4 text-left relative z-10 mt-auto pt-6 border-t border-white/10">
                                <div>
                                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1 block">Email Address</label>
                                    <div className="text-sm font-medium text-slate-300 flex items-center gap-2">
                                        <Mail size={14} className="text-emerald-400" />
                                        {originalUser?.email}
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1 block">System ID</label>
                                    <div className="text-sm font-medium text-slate-300">
                                        #{originalUser?.id.toString().padStart(4, '0')}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Settings */}
                    <div className="lg:col-span-2 space-y-8">
                        
                        {/* Role Management Card */}
                        <div className="glass-panel rounded-[2.5rem] p-8 relative overflow-hidden shadow-2xl border border-white/10">
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent pointer-events-none"></div>
                            
                            <div className="relative z-10">
                                <h3 className="text-lg font-black text-white flex items-center gap-2 mb-6">
                                    <Shield size={20} className="text-blue-400" /> Access Management
                                </h3>
                                
                                <form onSubmit={handleRoleSubmit} className="flex flex-col sm:flex-row items-end gap-4">
                                    <div className="flex-1 w-full space-y-2">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">System Access Role</label>
                                        <div className="relative">
                                            <select 
                                                required 
                                                value={formData.role} 
                                                onChange={e => setFormData({...formData, role: e.target.value})} 
                                                className="w-full pl-5 pr-12 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-blue-500/50 text-sm shadow-inner appearance-none cursor-pointer transition-all hover:bg-white/[0.02]"
                                            >
                                                {Object.entries(roleMap).map(([val, label]) => (
                                                    <option key={val} value={val} className="bg-slate-900">{label}</option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-500"><ChevronDown size={16} /></div>
                                        </div>
                                    </div>
                                    <button 
                                        type="submit" 
                                        id="save-role-btn"
                                        disabled={saving} 
                                        className="h-[56px] w-full sm:w-auto px-8 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold uppercase tracking-widest text-xs rounded-2xl transition-all flex items-center justify-center gap-2"
                                    >
                                        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                        Update Role
                                    </button>
                                </form>
                            </div>
                        </div>

                        {/* Security Card */}
                        <div className="glass-panel rounded-[2.5rem] p-8 relative overflow-hidden shadow-2xl border border-red-500/10">
                            <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-transparent pointer-events-none"></div>
                            
                            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                                <div>
                                    <h3 className="text-lg font-black text-white flex items-center gap-2 mb-2">
                                        <Key size={20} className="text-red-400" /> Security Settings
                                    </h3>
                                    <p className="text-sm text-slate-400">Reset the user's password if they have forgotten it or for security reasons. A new secure password will be generated automatically.</p>
                                </div>
                                <button 
                                    onClick={handleResetPassword}
                                    disabled={resetting} 
                                    className="shrink-0 h-[56px] px-6 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 text-red-400 font-bold uppercase tracking-widest text-xs rounded-2xl transition-all flex items-center justify-center gap-2 group shadow-[0_0_15px_rgba(248,113,113,0.1)] hover:shadow-[0_0_25px_rgba(248,113,113,0.2)]"
                                >
                                    {resetting ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} className="group-hover:rotate-180 transition-transform duration-500" />}
                                    Reset Password
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Password Reset Result Modal */}
            {resetPasswordResult && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setResetPasswordResult(null)}></div>
                    <div className="relative w-full max-w-sm glass-panel rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300 p-8 text-center border border-emerald-500/30">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/20 blur-[50px] rounded-full pointer-events-none"></div>
                        <div className="w-20 h-20 rounded-[2rem] bg-gradient-to-br from-emerald-500/20 to-black flex items-center justify-center mx-auto mb-6 border border-emerald-500/40 shadow-[0_0_30px_rgba(52,211,153,0.3)]">
                            <CheckCircle2 size={32} className="text-emerald-400" />
                        </div>
                        <h3 className="text-2xl font-black text-white mb-2">Password Reset!</h3>
                        <p className="text-sm text-slate-400 mb-6">The password for this user has been reset successfully. Please share these credentials securely.</p>
                        
                        <div className="bg-black/50 border border-white/5 rounded-2xl p-4 mb-8">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">New Password</p>
                            <p className="text-xl font-mono text-emerald-400 font-bold tracking-wider select-all">{resetPasswordResult}</p>
                        </div>
                        
                        <button 
                            onClick={() => setResetPasswordResult(null)} 
                            className="w-full py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                            Done
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
