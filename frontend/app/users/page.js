'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAlert } from '@/components/AlertProvider';
import { Users, UserPlus, Search, Edit2, Trash2, Shield, Mail, Key, User as UserIcon, Loader2, X, Plus, Crown, ShieldCheck, Box, Crosshair, Settings, Star, ChevronDown, Radio, Utensils } from 'lucide-react';
import api from '@/lib/axios';
import Pagination from '@/components/Pagination';

const roleMap = {
    'super_admin': 'Super Administrator',
    'main_admin': 'Main Administrator',
    'hr': 'Human Resources',
    'logistics': 'Logistics',
    'armory': 'Armory',
    'comm': 'Communication Officer',
    'mess': 'Mess & Rations Officer',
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
    'SM': 'Sergeant Major (SM)',
    'SMD': 'Sergeant Major Driver (SMD)',
    'PS': 'Police Sergeant (PS)',
    'PSD': 'Police Sergeant Driver (PSD)',
    'PC': 'Police Constable (PC)',
    'PCD': 'Police Constable Driver (PCD)',
    'WPC': 'Women Police Constable (WPC)',
    'WPS': 'Women Police Sergeant (WPS)',
    'WSI': 'Women Sub Inspector (WSI)',
    'WIP': 'Women Inspector of Police (WIP)',
    'WCI': 'Women Chief Inspector (WCI)',
    'WASP': 'Women Assistant Superintendent of Police (WASP)',
    'WSP': 'Women Superintendent of Police (WSP)',
    'WSSP': 'Women Senior Superintendent of Police (WSSP)'
};

const getRoleStyle = (role) => {
    switch(role) {
        case 'super_admin': return { icon: <Crown size={14} />, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(251,191,36,0.3)]' };
        case 'main_admin': return { icon: <ShieldCheck size={14} />, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(52,211,153,0.3)]' };
        case 'hr': return { icon: <Users size={14} />, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(96,165,250,0.3)]' };
        case 'logistics': return { icon: <Box size={14} />, color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(251,146,60,0.3)]' };
        case 'armory': return { icon: <Crosshair size={14} />, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(248,113,113,0.3)]' };
        case 'comm': return { icon: <Radio size={14} />, color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(167,139,250,0.3)]' };
        case 'mess': return { icon: <Utensils size={14} />, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(245,158,11,0.3)]' };
        case 'admin': return { icon: <Settings size={14} />, color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(34,211,238,0.3)]' };
        case 'system_admin': return { icon: <Settings size={14} />, color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(129,140,248,0.3)]' };
        default: return { icon: <Star size={14} />, color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/20', glow: 'group-hover:shadow-[0_0_15px_rgba(148,163,184,0.3)]' };
    }
};

const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

const getNameWithInitials = (fullName) => {
    if (!fullName) return '';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    const lastName = parts.pop();
    const initials = parts.map(part => part.charAt(0).toUpperCase() + '.').join(' ');
    return `${initials} ${lastName}`;
};

const getDisplayServiceNo = (sn) => {
    if (!sn) return null;
    if (sn.startsWith('TMP-')) return null;
    return sn;
};

const CustomOfficerSelect = ({ officers, value, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const query = search.trim().toLowerCase();
    const filtered = officers.filter(o => {
        if (!query) return true;
        const name = (o.name || '').toLowerCase();
        const nameWithInitials = getNameWithInitials(o.name).toLowerCase();
        const serviceNo = (o.service_number || '').toLowerCase();
        const passport = (o.passport_details || '').toLowerCase();
        const nic = (o.nic || '').toLowerCase();
        const rankCode = (o.rank || '').toLowerCase();
        const rankFull = (rankMap[o.rank] || '').toLowerCase();
        return (
            name.includes(query) ||
            nameWithInitials.includes(query) ||
            serviceNo.includes(query) ||
            passport.includes(query) ||
            nic.includes(query) ||
            rankCode.includes(query) ||
            rankFull.includes(query)
        );
    });

    const selected = officers.find(o => o.id == value);
    const selectedSN = selected ? getDisplayServiceNo(selected.service_number) : null;

    return (
        <div className="relative" ref={dropdownRef}>
            <div 
                onClick={() => setIsOpen(!isOpen)}
                className="w-full pl-11 pr-5 py-3 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-purple-500/50 text-sm shadow-inner flex items-center justify-between gap-2 cursor-pointer hover:bg-white/[0.02] transition-colors"
            >
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500"><UserIcon size={16} /></div>
                <span className={selected ? 'text-white font-semibold truncate' : 'text-slate-500 truncate'}>
                    {selected
                        ? `${getNameWithInitials(selected.name)} (${rankMap[selected.rank] || selected.rank})${selectedSN ? ` | ${selectedSN}` : ''}`
                        : '-- Select an Officer --'}
                </span>
                <ChevronDown size={16} className={`text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </div>

            {isOpen && (
                <div className="absolute z-50 w-full mt-2 bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] overflow-hidden animate-in fade-in slide-in-from-top-2">
                    <div className="p-3 border-b border-white/10">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                                <Search size={14} />
                            </div>
                            <input 
                                type="text" 
                                className="w-full pl-9 pr-3 py-2 bg-black/50 border border-white/5 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500/50 shadow-inner"
                                placeholder="Search by name, service number, or passport..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                onClick={e => e.stopPropagation()}
                                autoFocus
                            />
                        </div>
                    </div>
                    <div className="max-h-60 overflow-y-auto custom-scrollbar">
                        {filtered.length > 0 ? filtered.map(off => {
                            const displaySN = getDisplayServiceNo(off.service_number);
                            return (
                                <div 
                                    key={off.id}
                                    onClick={() => {
                                        onChange(off.id);
                                        setIsOpen(false);
                                        setSearch('');
                                    }}
                                    className={`px-4 py-3 cursor-pointer hover:bg-purple-500/20 transition-colors flex flex-col ${value == off.id ? 'bg-purple-500/10 border-l-2 border-purple-500' : ''}`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-white">{getNameWithInitials(off.name)}</span>
                                        {displaySN && (
                                            <span className="text-[11px] font-mono font-bold text-purple-300 bg-purple-500/15 border border-purple-500/25 px-2 py-0.5 rounded-md shrink-0">
                                                {displaySN}
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider mt-1">
                                        {rankMap[off.rank] || off.rank}
                                        {displaySN ? ` | SN: ${displaySN}` : ''}
                                        {off.passport_details ? ` | PP: ${off.passport_details}` : (off.service_number?.startsWith('TMP-') ? ` | Ref: ${off.service_number.replace('TMP-', '')}` : '')}
                                    </span>
                                </div>
                            );
                        }) : (
                            <div className="p-4 text-center text-slate-500 text-sm">No officers found matching your search.</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default function UserManagement() {
    const router = useRouter();
    const { showAlert, showConfirm } = useAlert();
    const [users, setUsers] = useState([]);
    const [officers, setOfficers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState('add'); // 'add' or 'edit'
    const [selectedUser, setSelectedUser] = useState(null);
    const [formData, setFormData] = useState({
        officer_id: '',
        email: '',
        role: 'top_level'
    });
    const [saving, setSaving] = useState(false);
    const [generatedPassword, setGeneratedPassword] = useState(null);

    // Delete states
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        fetchUsers(true);
        fetchOfficers();
        const interval = setInterval(() => {
            fetchUsers(false);
            fetchOfficers();
        }, 10000);
        return () => clearInterval(interval);
    }, []);

    const fetchOfficers = async () => {
        try {
            const res = await api.get('/officers');
            setOfficers(res.data);
        } catch (e) {
            console.error('Failed to fetch officers', e);
        }
    };

    const fetchUsers = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const res = await api.get('/users');
            setUsers(res.data);
        } catch (e) {
            console.error('Failed to fetch users', e);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const openAddModal = () => {
        setModalMode('add');
        setFormData({ officer_id: '', email: '', role: 'top_level' });
        setSelectedUser(null);
        setIsModalOpen(true);
    };

    const openEditModal = (user) => {
        router.push(`/users/${user.id}/edit`);
    };

    const openDeleteModal = (id) => {
        setDeletingId(id);
        setIsDeleteModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await api.post('/users', formData);
            setIsModalOpen(false);
            fetchUsers();
            setGeneratedPassword(res.data.generated_password);
            showAlert(`User added successfully.`, 'success');
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to save user. Please check inputs.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        setDeleting(true);
        try {
            await api.delete(`/users/${deletingId}`);
            setIsDeleteModalOpen(false);
            fetchUsers();
            showAlert('User deleted successfully.', 'success');
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to delete user.', 'error');
        } finally {
            setDeleting(false);
        }
    };

    const filteredUsers = users.filter(user => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
            (user.name || '').toLowerCase().includes(q) ||
            getNameWithInitials(user.name).toLowerCase().includes(q) ||
            (user.email || '').toLowerCase().includes(q) ||
            (roleMap[user.role] || '').toLowerCase().includes(q) ||
            (user.officer?.service_number || '').toLowerCase().includes(q) ||
            (user.officer?.rank || '').toLowerCase().includes(q)
        );
    }).sort((a, b) => b.id - a.id);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery]);

    const paginatedUsers = filteredUsers.slice((currentPage - 1) * 10, currentPage * 10);

    // Officers who do not already have a user account
    const availableOfficers = officers.filter(o => !users.some(u => u.officer_id === o.id));

    return (
        <div className="space-y-8 animate-in fade-in duration-700 relative">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel rounded-3xl p-6 md:px-8 border-b-0 border-r-0">
                <div>
                    <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-500 tracking-tight flex items-center gap-3">
                        <Shield size={24} className="text-purple-500" />
                        System Users
                    </h1>
                    <p className="text-[11px] font-semibold tracking-[0.2em] text-slate-500 uppercase mt-2">Access Control & Role Management</p>
                </div>
                <button 
                    onClick={openAddModal}
                    className="glass-button px-6 py-3 rounded-full font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 text-purple-400 border-purple-500/30 hover:text-white"
                >
                    <UserPlus size={14} strokeWidth={2.5} /> Add New User
                </button>
            </div>

            {/* Search */}
            <div className="glass-panel rounded-3xl relative overflow-hidden">
                <div className="p-4 md:p-6 flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                        <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-500">
                            <Search size={16} strokeWidth={2} />
                        </div>
                        <input 
                            type="text" 
                            className="w-full pl-12 pr-4 py-3 bg-black/40 border border-white/5 rounded-2xl text-white placeholder-slate-500 focus:border-purple-500/50 text-sm shadow-inner transition-all"
                            placeholder="Search by name, service number, email, or role..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Data Table */}
            <div className="glass-panel rounded-3xl overflow-hidden shadow-2xl relative">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                        <Loader2 className="animate-spin text-purple-500 mb-4" size={32} />
                        <p className="text-sm font-semibold tracking-widest uppercase">Loading Users...</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse min-w-[800px]">
                            <thead>
                                <tr className="bg-black/40 border-b border-white/5">
                                    <th className="py-5 px-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Identity</th>
                                    <th className="py-5 px-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Email Address</th>
                                    <th className="py-5 px-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Assigned Role</th>
                                    <th className="py-5 px-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {paginatedUsers.map((user) => {
                                    const roleStyle = getRoleStyle(user.role);
                                    return (
                                        <tr key={user.id} className="hover:bg-white/[0.04] transition-all duration-300 group">
                                            <td className="py-4 px-6">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br from-black to-slate-900 flex items-center justify-center border border-white/10 ${roleStyle.glow} transition-all duration-500 overflow-hidden relative`}>
                                                        <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                                        <span className="text-sm font-black tracking-wider text-slate-300 group-hover:text-white transition-colors relative z-10">
                                                            {getInitials(user.name)}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <div className="text-sm font-bold text-slate-200 group-hover:text-white transition-colors tracking-wide">{getNameWithInitials(user.name)}</div>
                                                        {user.officer ? (
                                                            <div className="text-[10px] text-slate-500 font-medium tracking-[0.1em] uppercase mt-0.5 group-hover:text-slate-400 transition-colors">
                                                                {rankMap[user.officer.rank] || user.officer.rank} {user.officer.service_number ? `| ${user.officer.service_number}` : ''}
                                                            </div>
                                                        ) : (
                                                            <div className="text-[10px] text-slate-500 font-medium tracking-[0.1em] uppercase mt-0.5 group-hover:text-slate-400 transition-colors">
                                                                ID: {user.id.toString().padStart(4, '0')}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6">
                                                <div className="flex items-center gap-2.5 text-slate-400 group-hover:text-slate-300 transition-colors">
                                                    <Mail size={14} className="opacity-50" />
                                                    <span className="text-sm font-medium">{user.email}</span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6">
                                                <div className={`inline-flex items-center gap-2 px-3 py-1.5 ${roleStyle.bg} ${roleStyle.color} text-[10px] font-bold uppercase tracking-wider rounded-xl border ${roleStyle.border} ${roleStyle.glow} transition-all duration-500`}>
                                                    {roleStyle.icon}
                                                    {roleMap[user.role] || user.role}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-right">
                                                <div className="inline-flex items-center justify-end p-1 rounded-2xl bg-black/40 border border-white/5 opacity-40 group-hover:opacity-100 transition-all duration-500 shadow-inner group-hover:bg-white/[0.02]">
                                                    <button onClick={() => openEditModal(user)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-300 hover:shadow-[0_0_20px_rgba(96,165,250,0.2)] group/btn" title="Edit Profile">
                                                        <Edit2 size={14} strokeWidth={2.5} className="group-hover/btn:scale-110 transition-transform" />
                                                        <span className="text-[10px] font-bold uppercase tracking-wider">Edit</span>
                                                    </button>
                                                    <div className="w-px h-4 bg-white/10 mx-1"></div>
                                                    <button onClick={() => openDeleteModal(user.id)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-300 hover:shadow-[0_0_20px_rgba(248,113,113,0.2)] group/btn" title="Revoke Access">
                                                        <Trash2 size={14} strokeWidth={2.5} className="group-hover/btn:scale-110 transition-transform" />
                                                        <span className="text-[10px] font-bold uppercase tracking-wider">Delete</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {paginatedUsers.length === 0 && (
                                    <tr>
                                        <td colSpan="4" className="py-12 text-center text-sm font-semibold tracking-widest text-slate-500 uppercase">
                                            No users found matching your criteria.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                        <Pagination 
                            currentPage={currentPage} 
                            totalItems={filteredUsers.length} 
                            itemsPerPage={10}
                            onPageChange={setCurrentPage} 
                        />
                    </div>
                )}
            </div>

            {/* Add / Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
                    <div className="relative w-full max-w-lg glass-panel rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 blur-[100px] rounded-full pointer-events-none mix-blend-screen"></div>
                        <div className="p-6 border-b border-white/5 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                                {modalMode === 'add' ? <UserPlus size={18} className="text-purple-400" /> : <Edit2 size={18} className="text-blue-400" />}
                                {modalMode === 'add' ? 'Add New User' : 'Edit User Profile'}
                            </h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-6 relative z-10">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Select Officer</label>
                                    <CustomOfficerSelect 
                                        officers={availableOfficers} 
                                        value={formData.officer_id} 
                                        onChange={(val) => setFormData({...formData, officer_id: val})} 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Email Address</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500"><Mail size={16} /></div>
                                        <input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full pl-11 pr-5 py-3 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-purple-500/50 text-sm shadow-inner" placeholder="john@example.com" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">System Role</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500"><Shield size={16} /></div>
                                        <select required value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full pl-11 pr-5 py-3 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-purple-500/50 text-sm shadow-inner appearance-none cursor-pointer">
                                            {Object.entries(roleMap).map(([val, label]) => (
                                                <option key={val} value={val} className="bg-slate-900">{label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                            <div className="pt-4 flex items-center justify-end gap-3 border-t border-white/5">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-xs font-bold text-slate-400 hover:text-white uppercase tracking-wider transition-colors">Cancel</button>
                                <button type="submit" disabled={saving} className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 flex items-center gap-2">
                                    {saving && <Loader2 size={14} className="animate-spin" />}
                                    Create User
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Generated Password Modal */}
            {generatedPassword && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setGeneratedPassword(null)}></div>
                    <div className="relative w-full max-w-sm glass-panel rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300 p-8 text-center">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/10 blur-[100px] rounded-full pointer-events-none mix-blend-screen"></div>
                        
                        <div className="w-16 h-16 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center mx-auto mb-6 border border-green-500/30 shadow-[0_0_30px_rgba(34,197,94,0.2)]">
                            <Key size={28} />
                        </div>
                        
                        <h3 className="text-xl font-black text-white mb-2 tracking-wide">User Created</h3>
                        <p className="text-xs text-slate-400 mb-6 font-medium">Please copy and share this temporary password with the new user.</p>
                        
                        <div className="bg-black/60 rounded-2xl p-4 border border-white/10 mb-8 shadow-inner select-all">
                            <code className="text-xl font-mono text-green-400 tracking-wider font-bold">
                                {generatedPassword}
                            </code>
                        </div>

                        <button 
                            onClick={() => setGeneratedPassword(null)} 
                            className="w-full px-4 py-3.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                        >
                            Done
                        </button>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsDeleteModalOpen(false)}></div>
                    <div className="relative w-full max-w-sm glass-panel rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300 p-6 text-center">
                        <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-4 border border-red-500/20">
                            <Trash2 size={24} />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">Delete User?</h3>
                        <p className="text-sm text-slate-400 mb-6">This action cannot be undone. This will permanently remove the user from the system.</p>
                        <div className="flex items-center gap-3">
                            <button onClick={() => setIsDeleteModalOpen(false)} className="flex-1 px-4 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors">Cancel</button>
                            <button onClick={handleDelete} disabled={deleting} className="flex-1 px-4 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                                {deleting && <Loader2 size={14} className="animate-spin" />}
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
