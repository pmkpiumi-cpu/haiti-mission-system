'use client';
import { useState, useEffect, useMemo, Fragment } from 'react';
import Link from 'next/link';
import api from '@/lib/axios';
import { 
    Shield, Clock, Calendar, Users, Crosshair, Radio, Plus, Search, 
    Filter, AlertCircle, CheckCircle2, RefreshCw, Printer, Sparkles, 
    ChevronRight, ChevronDown, ChevronLeft, ArrowRightLeft, Layers, 
    MapPin, Compass, AlertTriangle, Eye, Edit2, Trash2, X, Loader2,
    Check, FileText, Send, Building2
} from 'lucide-react';

export default function DutyRosterPage() {
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState('live'); // 'live' | 'matrix' | 'logbook' | 'locations' | 'print'
    
    // Core Data
    const getTodayLocalDate = () => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };
    const [selectedDate, setSelectedDate] = useState(getTodayLocalDate);
    const [locations, setLocations] = useState([]);
    const [rosterData, setRosterData] = useState({ roster: [], total_assigned: 0, on_duty_count: 0 });
    const [liveData, setLiveData] = useState(null);
    const [officers, setOfficers] = useState([]);
    const [logs, setLogs] = useState([]);
    
    // Loading States
    const [loading, setLoading] = useState(true);
    const [liveLoading, setLiveLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [filterCategory, setFilterCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [toastMessage, setToastMessage] = useState(null);

    // Modals
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [assignForm, setAssignForm] = useState({
        duty_date: selectedDate,
        duty_location_id: '',
        officer_id: '',
        shift_name: '1st Watch (06:00 - 10:00)',
        start_time: '06:00',
        end_time: '10:00',
        weapon_assigned: 'T-56 Type 2 Rifle',
        comms_callsign: '',
        operational_notes: '',
        status: 'scheduled'
    });

    const [isReliefModalOpen, setIsReliefModalOpen] = useState(false);
    const [selectedRosterForRelief, setSelectedRosterForRelief] = useState(null);
    const [relievingOfficerId, setRelievingOfficerId] = useState('');

    const [isLogModalOpen, setIsLogModalOpen] = useState(false);
    const [logForm, setLogForm] = useState({
        log_type: 'night_rounds_check',
        location_name: 'All Perimeter Watchtowers & ACP',
        description: 'Physical inspection completed. All sentries alert, weapons checked, perimeter security nominal.',
        reported_by: 'Duty Officer'
    });

    const [isNewPostModalOpen, setIsNewPostModalOpen] = useState(false);
    const [newPostForm, setNewPostForm] = useState({
        name: '',
        code: '',
        category: 'guard_point',
        default_shift_hours: 4,
        required_rank_level: 'Trooper',
        requires_weapon: true,
        requires_radio: true,
        location_description: ''
    });

    useEffect(() => {
        try {
            const stored = localStorage.getItem('user');
            if (stored) setUser(JSON.parse(stored));
        } catch (e) {}

        fetchInitialData();
    }, []);

    useEffect(() => {
        fetchRoster();
    }, [selectedDate]);

    useEffect(() => {
        if (activeTab === 'live') {
            fetchLiveStatus();
            const interval = setInterval(fetchLiveStatus, 15000);
            return () => clearInterval(interval);
        }
        if (activeTab === 'logbook') {
            fetchLogs();
        }
    }, [activeTab]);

    const showToast = (msg, type = 'success') => {
        setToastMessage({ msg, type });
        setTimeout(() => setToastMessage(null), 4000);
    };

    const fetchInitialData = async () => {
        setLoading(true);
        try {
            const [locRes, offRes] = await Promise.all([
                api.get('/duty-roster/locations'),
                api.get('/officers').catch(() => ({ data: [] }))
            ]);
            setLocations(locRes.data || []);
            setOfficers(offRes.data || []);
            await fetchRoster();
            await fetchLiveStatus();
        } catch (e) {
            console.error('Failed to load initial duty roster data', e);
        } finally {
            setLoading(false);
        }
    };

    const fetchRoster = async () => {
        try {
            const res = await api.get(`/duty-roster?duty_date=${selectedDate}`);
            setRosterData(res.data || { roster: [] });
        } catch (e) {
            console.error('Failed to fetch roster', e);
        }
    };

    const fetchLiveStatus = async () => {
        setLiveLoading(true);
        try {
            const res = await api.get('/duty-roster/live');
            setLiveData(res.data || null);
        } catch (e) {
            console.error('Failed to fetch live telemetry', e);
        } finally {
            setLiveLoading(false);
        }
    };

    const fetchLogs = async () => {
        try {
            const res = await api.get('/duty-roster/logs');
            setLogs(res.data || []);
        } catch (e) {
            console.error('Failed to fetch logs', e);
        }
    };

    // Date Shift helpers
    const changeDate = (days) => {
        const parts = selectedDate.split('-');
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        d.setDate(d.getDate() + days);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        setSelectedDate(`${year}-${month}-${day}`);
    };

    // Actions
    const handleQuickAction = async (rosterId, action, extra = {}) => {
        setActionLoading(true);
        try {
            const res = await api.post(`/duty-roster/${rosterId}/action`, { action, ...extra });
            showToast(res.data?.message || 'Sentry status updated.');
            await fetchLiveStatus();
            await fetchRoster();
            if (activeTab === 'logbook') await fetchLogs();
        } catch (e) {
            showToast(e.response?.data?.message || 'Failed to update sentry action.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleAssignSubmit = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        try {
            const payload = { ...assignForm, duty_date: selectedDate };
            await api.post('/duty-roster', payload);
            setIsAssignModalOpen(false);
            showToast('Officer assigned to duty roster successfully.');
            await fetchRoster();
            await fetchLiveStatus();
        } catch (e) {
            showToast(e.response?.data?.message || 'Failed to assign officer. Check for duty conflict.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReliefSubmit = async (e) => {
        e.preventDefault();
        if (!selectedRosterForRelief) return;
        setActionLoading(true);
        try {
            await handleQuickAction(selectedRosterForRelief.id, 'relieve', { relieved_by_officer_id: relievingOfficerId });
            setIsReliefModalOpen(false);
            setSelectedRosterForRelief(null);
            setRelievingOfficerId('');
        } catch (e) {
            showToast('Failed to complete relief.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleAutoGenerateTemplate = async () => {
        if (!confirm(`Generate standard 24-Hour Guard Roster for ${selectedDate}? This will populate empty watch slots across Main Gate, Towers and Recon posts with available troops.`)) return;
        setActionLoading(true);
        try {
            const res = await api.post('/duty-roster/template/daily', { duty_date: selectedDate });
            showToast(res.data?.message || 'Standard template generated successfully!');
            await fetchRoster();
            await fetchLiveStatus();
        } catch (e) {
            showToast(e.response?.data?.message || 'Failed to generate template.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleLogSubmit = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        try {
            await api.post('/duty-roster/logs', logForm);
            setIsLogModalOpen(false);
            showToast('Occurrence logged in DO Logbook.');
            await fetchLogs();
        } catch (e) {
            showToast('Failed to record log.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleNewPostSubmit = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        try {
            await api.post('/duty-roster/locations', newPostForm);
            setIsNewPostModalOpen(false);
            showToast('New guard location created successfully!');
            const locRes = await api.get('/duty-roster/locations');
            setLocations(locRes.data || []);
        } catch (e) {
            showToast(e.response?.data?.message || 'Failed to create guard post.', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteRosterEntry = async (id) => {
        if (!confirm('Remove this duty slot from the roster?')) return;
        try {
            await api.delete(`/duty-roster/${id}`);
            showToast('Duty slot removed.');
            fetchRoster();
            fetchLiveStatus();
        } catch (e) {
            showToast('Failed to delete duty entry.', 'error');
        }
    };

    // Filtered Roster
    const filteredRoster = useMemo(() => {
        if (!rosterData.roster) return [];
        return rosterData.roster.filter(item => {
            const matchCat = filterCategory === 'All' || item.location?.category === filterCategory;
            const matchSearch = !searchQuery.trim() || (
                (item.officer?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (item.officer?.service_number || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (item.location?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (item.location?.code || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (item.weapon_assigned || '').toLowerCase().includes(searchQuery.toLowerCase())
            );
            return matchCat && matchSearch;
        });
    }, [rosterData, filterCategory, searchQuery]);

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-16">
            {/* TOAST ALERT */}
            {toastMessage && (
                <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl backdrop-blur-md border animate-in slide-in-from-top-4 ${
                    toastMessage.type === 'error' 
                        ? 'bg-rose-950/80 border-rose-500/40 text-rose-200' 
                        : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200'
                }`}>
                    {toastMessage.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                    <span className="text-xs font-bold">{toastMessage.msg}</span>
                </div>
            )}

            {/* COMMAND HEADER */}
            <div className="glass-panel rounded-3xl p-6 md:p-8 border-white/10 relative overflow-hidden bg-gradient-to-r from-blue-950/30 via-slate-900/40 to-teal-950/20">
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                    <Shield size={160} className="text-teal-400" />
                </div>
                
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-400 text-[10px] font-black uppercase tracking-[0.2em]">
                            <Shield size={12} /> Contingent Operations & Guard Command
                        </div>
                        <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                            <span>Tactical Duty Roster & Sentry Overwatch</span>
                        </h1>
                        <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
                            24/7 Base perimeter sentry management, watchtower shifts, drone surveillance flights, convoy route security and DO occurrence logbook.
                        </p>
                    </div>

                    {/* Operational Actions */}
                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            onClick={() => {
                                setAssignForm({
                                    ...assignForm,
                                    duty_date: selectedDate,
                                    duty_location_id: locations[0]?.id || '',
                                    officer_id: officers[0]?.id || ''
                                });
                                setIsAssignModalOpen(true);
                            }}
                            className="glass-button px-4 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 bg-teal-500/20 text-teal-300 border-teal-500/30 hover:bg-teal-500/30"
                        >
                            <Plus size={15} />
                            <span>Schedule Slot</span>
                        </button>

                        <button
                            onClick={handleAutoGenerateTemplate}
                            disabled={actionLoading}
                            className="glass-button px-4 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 bg-amber-500/20 text-amber-300 border-amber-500/30 hover:bg-amber-500/30"
                            title="Auto-schedule 24-hr standard guard shifts across all towers using available Haiti troops"
                        >
                            <Sparkles size={15} />
                            <span>Auto Roster</span>
                        </button>

                        <button
                            onClick={() => setIsLogModalOpen(true)}
                            className="glass-button px-4 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 bg-blue-500/20 text-blue-300 border-blue-500/30 hover:bg-blue-500/30"
                        >
                            <FileText size={15} />
                            <span>DO Log</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('print')}
                            className="glass-button px-4 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 text-slate-300 hover:text-white"
                        >
                            <Printer size={15} />
                            <span>Print A4</span>
                        </button>
                    </div>
                </div>

                {/* Sub-bar: Telemetry Status */}
                <div className="mt-6 pt-5 border-t border-white/5 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1.5 text-slate-400">
                            <Clock size={14} className="text-teal-400" />
                            <span>Haiti Theater Time: <strong className="text-white font-mono">{liveData?.current_time_display || 'EST'}</strong></span>
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="flex items-center gap-1.5 text-slate-400">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                            <span>Defense Status: <strong className="text-emerald-400">DEFCON 2 NOMINAL</strong></span>
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-bold uppercase text-[10px] tracking-wider">Posts Manned:</span>
                        <div className="w-28 h-2 bg-black/60 rounded-full overflow-hidden border border-white/10">
                            <div 
                                className="bg-gradient-to-r from-teal-500 to-emerald-400 h-full rounded-full transition-all"
                                style={{ width: `${liveData?.coverage_percentage || 0}%` }}
                            ></div>
                        </div>
                        <span className="font-mono font-bold text-teal-400 text-xs">{liveData?.coverage_percentage || 0}%</span>
                    </div>
                </div>
            </div>

            {/* TAB SELECTOR BAR */}
            <div className="flex flex-wrap items-center justify-between gap-4 glass-panel rounded-2xl p-2 border-white/5">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                    {[
                        { id: 'live', label: 'Live Guard Monitor', icon: Compass, badge: `${liveData?.manned_posts || 0}/${liveData?.total_guard_posts || 0}` },
                        { id: 'matrix', label: '24-Hour Duty Matrix', icon: Layers, badge: `${rosterData.total_assigned || 0}` },
                        { id: 'logbook', label: 'DO Occurrence Book & Rounds', icon: FileText, badge: `${logs.length}` },
                        { id: 'locations', label: 'Guard Posts & Locations', icon: MapPin, badge: `${locations.length}` },
                    ].map(tab => {
                        const IconComponent = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                                    isActive 
                                        ? 'bg-teal-500 text-black shadow-[0_0_20px_rgba(20,184,166,0.4)]'
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <IconComponent size={14} />
                                <span>{tab.label}</span>
                                {tab.badge && (
                                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-black ${
                                        isActive ? 'bg-black/20 text-black' : 'bg-white/10 text-slate-300'
                                    }`}>
                                        {tab.badge}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Date Navigator (Visible on Matrix & Print) */}
                {['matrix', 'print'].includes(activeTab) && (
                    <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl p-1 text-xs">
                        <button onClick={() => changeDate(-1)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white">
                            <ChevronLeft size={16} />
                        </button>
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="bg-transparent border-0 text-white font-mono text-xs focus:outline-none"
                        />
                        <button onClick={() => changeDate(1)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white">
                            <ChevronRight size={16} />
                        </button>
                        <button 
                            onClick={() => setSelectedDate(getTodayLocalDate())} 
                            className="px-2 py-1 rounded bg-teal-500/20 text-teal-400 text-[10px] font-bold uppercase"
                        >
                            Today
                        </button>
                    </div>
                )}
            </div>

            {/* TAB 1: LIVE GUARD ROOM MONITOR */}
            {activeTab === 'live' && (
                <div className="space-y-6">
                    {/* Live Overview Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-teal-500 bg-gradient-to-b from-teal-500/[0.05] to-transparent">
                            <div className="flex items-center justify-between text-slate-400 mb-1">
                                <span className="text-[10px] font-black uppercase tracking-widest">Active Sentries On Duty</span>
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                            </div>
                            <div className="text-3xl font-black text-white font-mono">{liveData?.manned_posts || 0}</div>
                            <div className="text-[11px] text-slate-400 mt-1">Sentry posts actively guarded</div>
                        </div>

                        <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-amber-500 bg-gradient-to-b from-amber-500/[0.05] to-transparent">
                            <div className="flex items-center justify-between text-slate-400 mb-1">
                                <span className="text-[10px] font-black uppercase tracking-widest">Unmanned Guard Posts</span>
                                <AlertTriangle size={15} className="text-amber-400" />
                            </div>
                            <div className="text-3xl font-black text-amber-300 font-mono">{liveData?.unmanned_posts_count || 0}</div>
                            <div className="text-[11px] text-slate-400 mt-1">Requiring sentry deployment</div>
                        </div>

                        <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-blue-500 bg-gradient-to-b from-blue-500/[0.05] to-transparent">
                            <div className="flex items-center justify-between text-slate-400 mb-1">
                                <span className="text-[10px] font-black uppercase tracking-widest">Today&apos;s Total Slots</span>
                                <Calendar size={15} className="text-blue-400" />
                            </div>
                            <div className="text-3xl font-black text-blue-300 font-mono">{rosterData.total_assigned || 0}</div>
                            <div className="text-[11px] text-slate-400 mt-1">Scheduled across 6 watches</div>
                        </div>

                        <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-purple-500 bg-gradient-to-b from-purple-500/[0.05] to-transparent">
                            <div className="flex items-center justify-between text-slate-400 mb-1">
                                <span className="text-[10px] font-black uppercase tracking-widest">Tactical Operations</span>
                                <Compass size={15} className="text-purple-400" />
                            </div>
                            <div className="text-3xl font-black text-purple-300 font-mono">
                                {locations.filter(l => ['drone', 'convoy', 'operation'].includes(l.category)).length}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1">Drone, Convoy & QRF units</div>
                        </div>
                    </div>

                    {/* SENTRY POSTS GRID */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                                <Compass size={14} className="text-teal-400" /> Live Perimeter Posts & Active Sentries
                            </h3>
                            <button 
                                onClick={fetchLiveStatus} 
                                className="text-xs text-teal-400 hover:text-white flex items-center gap-1 font-bold"
                            >
                                <RefreshCw size={12} className={liveLoading ? 'animate-spin' : ''} />
                                Refresh Live Feed
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {liveData?.active_sentries?.map((sentry, idx) => (
                                <div key={idx} className="glass-panel rounded-3xl p-6 border-white/10 hover:border-teal-500/30 transition-all space-y-4 relative overflow-hidden group">
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-teal-500/20 text-teal-300 border border-teal-500/30">
                                                    {sentry.location.code}
                                                </span>
                                                <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-white/5 text-slate-400">
                                                    {sentry.location.category.replace('_', ' ')}
                                                </span>
                                            </div>
                                            <h4 className="text-base font-black text-white">{sentry.location.name}</h4>
                                        </div>

                                        <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                            ON DUTY
                                        </span>
                                    </div>

                                    {/* Sentry Profile */}
                                    <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-2">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500/20 to-blue-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 font-bold text-sm">
                                                {sentry.officer.rank?.substring(0, 3) || 'OFF'}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 flex-wrap">
                                                    <span>{sentry.officer.rank}</span>
                                                    {sentry.officer.rg_number && (
                                                        <span className="px-1.5 py-0.2 rounded font-mono font-bold text-[9px] bg-sky-500/20 text-sky-300 border border-sky-500/30">
                                                            RG: {sentry.officer.rg_number}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-sm font-black text-white truncate">{sentry.officer.name}</div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5 text-[10px]">
                                            <div>
                                                <span className="text-slate-500 block uppercase font-bold">Shift Watch</span>
                                                <span className="font-mono text-slate-200">{sentry.start_time} – {sentry.end_time}</span>
                                            </div>
                                            <div>
                                                <span className="text-slate-500 block uppercase font-bold">Assigned Weapon</span>
                                                <span className="font-mono text-amber-300 truncate block">{sentry.weapon || 'Armory Sentry Issue'}</span>
                                            </div>
                                        </div>

                                        {sentry.callsign && (
                                            <div className="pt-2 text-[10px] flex items-center gap-1.5 text-violet-300">
                                                <Radio size={12} />
                                                <span className="font-mono">Radio Net: {sentry.callsign}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Quick Sentry Relief Actions */}
                                    <div className="flex items-center justify-between gap-2 pt-2">
                                        <button
                                            onClick={() => {
                                                setSelectedRosterForRelief(sentry.roster);
                                                setRelievingOfficerId('');
                                                setIsReliefModalOpen(true);
                                            }}
                                            className="flex-1 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 transition-all flex items-center justify-center gap-1.5"
                                        >
                                            <ArrowRightLeft size={13} />
                                            <span>Relieve Sentry</span>
                                        </button>

                                        <button
                                            onClick={() => handleQuickAction(sentry.roster.id, 'complete')}
                                            className="px-3 py-2 rounded-xl text-[11px] font-bold uppercase text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-all"
                                            title="Mark this watch as successfully completed"
                                        >
                                            <Check size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}

                            {/* Unmanned Warning Posts */}
                            {liveData?.unmanned_posts?.map((loc) => (
                                <div key={loc.id} className="glass-panel rounded-3xl p-6 border-dashed border-amber-500/30 bg-amber-500/5 space-y-4 flex flex-col justify-between">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                                {loc.code}
                                            </span>
                                            <h4 className="text-base font-bold text-white mt-1">{loc.name}</h4>
                                            <p className="text-[11px] text-slate-400">{loc.location_description || 'Active defense position'}</p>
                                        </div>
                                        <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-500/20 text-amber-300">
                                            Standby
                                        </span>
                                    </div>

                                    <div className="p-4 rounded-2xl bg-black/30 border border-white/5 text-center py-6">
                                        <div className="text-xs text-amber-400 font-semibold mb-1">No Active Sentry On Post</div>
                                        <p className="text-[10px] text-slate-500">Deploy troop or assign watch schedule</p>
                                        <button
                                            onClick={() => {
                                                setAssignForm({
                                                    ...assignForm,
                                                    duty_date: selectedDate,
                                                    duty_location_id: loc.id,
                                                    officer_id: officers[0]?.id || ''
                                                });
                                                setIsAssignModalOpen(true);
                                            }}
                                            className="mt-3 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 inline-flex items-center gap-1.5 transition-all"
                                        >
                                            <Plus size={13} />
                                            <span>Deploy Sentry</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: 24-HOUR INTERACTIVE DUTY MATRIX */}
            {activeTab === 'matrix' && (
                <div className="space-y-4">
                    {/* Controls & Filters */}
                    <div className="glass-panel rounded-2xl p-4 border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="relative w-full md:w-80">
                            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by sentry name, post, weapon..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-teal-500/50"
                            />
                        </div>

                        {/* Category Filter Pills */}
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                            {['All', 'guard_point', 'operation', 'convoy', 'drone', 'admin'].map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setFilterCategory(cat)}
                                    className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                                        filterCategory === cat
                                            ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                                            : 'text-slate-400 hover:text-white bg-white/5'
                                    }`}
                                >
                                    {cat === 'All' ? 'All Duties' : cat.replace('_', ' ')}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Duty Roster Table */}
                    <div className="glass-panel rounded-3xl border-white/5 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="bg-black/40 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-white/5">
                                        <th className="py-3.5 pl-6">Duty Post / Location</th>
                                        <th className="py-3.5">Watch / Timing</th>
                                        <th className="py-3.5">Assigned Officer / Sentry</th>
                                        <th className="py-3.5">RG Number</th>
                                        <th className="py-3.5">Weapon Assigned</th>
                                        <th className="py-3.5">Status</th>
                                        <th className="py-3.5 pr-6 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 font-mono">
                                    {filteredRoster.length > 0 ? (
                                        filteredRoster.map((slot) => (
                                            <tr key={slot.id} className="hover:bg-white/[0.02] text-slate-300 transition-colors">
                                                <td className="py-3.5 pl-6 font-sans">
                                                    <div className="flex items-center gap-2">
                                                        <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-teal-500/20 text-teal-300 border border-teal-500/30">
                                                            {slot.location?.code}
                                                        </span>
                                                        <span className="font-bold text-white">{slot.location?.name}</span>
                                                    </div>
                                                </td>

                                                <td className="py-3.5">
                                                    <div className="font-bold text-white">{slot.start_time} – {slot.end_time}</div>
                                                    <div className="text-[10px] text-slate-500 font-sans">{slot.shift_name}</div>
                                                </td>

                                                <td className="py-3.5 font-sans">
                                                    <div className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                                                        <span className="text-teal-400">{slot.officer?.rank}</span>
                                                        {slot.officer?.rg_number && (
                                                            <span className="px-1.5 py-0.2 rounded font-mono font-bold text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30">
                                                                RG: {slot.officer?.rg_number}
                                                            </span>
                                                        )}
                                                        <span>{slot.officer?.name}</span>
                                                    </div>
                                                    <div className="text-[10px] text-slate-500">{slot.officer?.unit || 'Sri Lanka Contingent'}</div>
                                                </td>

                                                <td className="py-3.5">
                                                    <div className="font-mono text-sky-400 font-bold">{slot.officer?.rg_number ? `RG: ${slot.officer.rg_number}` : '—'}</div>
                                                </td>

                                                <td className="py-3.5 text-amber-300">
                                                    {slot.weapon_assigned || '—'}
                                                </td>

                                                <td className="py-3.5 font-sans">
                                                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1 ${
                                                        slot.status === 'on_duty' 
                                                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                                                            : slot.status === 'scheduled'
                                                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                                            : slot.status === 'relieved'
                                                            ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                                                            : 'bg-white/10 text-slate-400'
                                                    }`}>
                                                        {slot.status === 'on_duty' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>}
                                                        {slot.status.replace('_', ' ')}
                                                    </span>
                                                </td>

                                                <td className="py-3.5 pr-6 text-right font-sans">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {slot.status === 'scheduled' && (
                                                            <button
                                                                onClick={() => handleQuickAction(slot.id, 'mount')}
                                                                className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 transition-all"
                                                                title="Mount sentry to post now"
                                                            >
                                                                Mount
                                                            </button>
                                                        )}
                                                        {slot.status === 'on_duty' && (
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedRosterForRelief(slot);
                                                                    setRelievingOfficerId('');
                                                                    setIsReliefModalOpen(true);
                                                                }}
                                                                className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase bg-teal-500/20 text-teal-300 hover:bg-teal-500/30 transition-all"
                                                                title="Relieve sentry"
                                                            >
                                                                Relieve
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => handleDeleteRosterEntry(slot.id)}
                                                            className="p-1 rounded-lg text-slate-500 hover:text-rose-400 transition-colors"
                                                            title="Delete duty slot"
                                                        >
                                                            <Trash2 size={13} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={7} className="py-16 text-center text-slate-500 font-sans">
                                                <Shield size={32} className="mx-auto text-slate-600 mb-2" />
                                                <p className="text-sm font-bold text-white">No Duties Scheduled for {selectedDate}</p>
                                                <p className="text-xs text-slate-400 mt-1">
                                                    Click &quot;Auto Roster&quot; above to auto-generate standard guard watches, or click &quot;Schedule Slot&quot; to assign manually.
                                                </p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 3: DO OCCURRENCE BOOK & NIGHT ROUNDS */}
            {activeTab === 'logbook' && (
                <div className="space-y-4">
                    <div className="glass-panel rounded-2xl p-4 border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                                <FileText size={16} className="text-teal-400" />
                                Duty Officer Occurrence Book & Night Rounds
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Official records of guard mounting, sentry relief, drone flights, and night perimeter inspections.
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => {
                                    setLogForm({
                                        log_type: 'night_rounds_check',
                                        location_name: 'Watchtowers 1, 2, 3 & Main Gate',
                                        description: 'Night inspection rounds conducted with Orderly Sergeant. All sentries vigilant on towers, razor wire unbreached, weapons secure.',
                                        reported_by: 'Duty Officer'
                                    });
                                    setIsLogModalOpen(true);
                                }}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-teal-500/20 text-teal-300 border border-teal-500/30 hover:bg-teal-500/30 transition-all flex items-center gap-1.5"
                            >
                                <Sparkles size={13} />
                                <span>+ Log Night Rounds Check</span>
                            </button>

                            <button
                                onClick={() => {
                                    setLogForm({
                                        log_type: 'general_observation',
                                        location_name: 'Camp Perimeter',
                                        description: '',
                                        reported_by: 'Duty Officer'
                                    });
                                    setIsLogModalOpen(true);
                                }}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/10 text-white hover:bg-white/20 transition-all flex items-center gap-1.5"
                            >
                                <Plus size={13} />
                                <span>Record Occurrence</span>
                            </button>
                        </div>
                    </div>

                    {/* Timeline List of Logs */}
                    <div className="space-y-3">
                        {logs.length > 0 ? (
                            logs.map((log) => (
                                <div key={log.id} className="glass-panel rounded-2xl p-5 border-white/5 hover:border-white/10 transition-all flex flex-col md:flex-row md:items-start justify-between gap-4">
                                    <div className="flex items-start gap-4">
                                        <div className={`p-3 rounded-xl shrink-0 ${
                                            log.log_type === 'night_rounds_check' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                                            log.log_type === 'drone_flight' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                                            log.log_type === 'sentry_mounted' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                            log.log_type === 'sentry_relieved' ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20' :
                                            'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                        }`}>
                                            <Shield size={18} />
                                        </div>

                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-white/5 text-slate-300 font-mono">
                                                    {log.log_type.replace(/_/g, ' ')}
                                                </span>
                                                {log.location_name && (
                                                    <span className="text-xs font-bold text-teal-300">
                                                        • {log.location_name}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-slate-200 leading-relaxed font-sans">{log.description}</p>
                                            <div className="text-[11px] text-slate-500">
                                                Recorded by: <strong className="text-slate-400">{log.reported_by || 'Operations Desk'}</strong>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <div className="font-mono text-xs text-slate-400">
                                            {new Date(log.log_time).toLocaleDateString()}
                                        </div>
                                        <div className="font-mono font-bold text-sm text-white">
                                            {new Date(log.log_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="py-16 text-center glass-panel rounded-2xl border-white/5 text-slate-500">
                                <FileText size={32} className="mx-auto text-slate-600 mb-2" />
                                <p className="text-sm font-bold text-white">No DO Logbook Entries Recorded</p>
                                <p className="text-xs text-slate-400 mt-1">Use the buttons above to log nightly rounds or sentry occurrences.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 4: GUARD POSTS & LOCATIONS */}
            {activeTab === 'locations' && (
                <div className="space-y-4">
                    <div className="glass-panel rounded-2xl p-4 border-white/5 flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Camp Guard Locations & Defense Positions</h3>
                            <p className="text-xs text-slate-400 mt-0.5">Configured watchtowers, access control points, drone station, and administrative posts.</p>
                        </div>
                        <button
                            onClick={() => setIsNewPostModalOpen(true)}
                            className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-teal-500/20 text-teal-300 border border-teal-500/30 hover:bg-teal-500/30 flex items-center gap-1.5"
                        >
                            <Plus size={14} />
                            <span>Add Guard Post</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {locations.map((loc) => (
                            <div key={loc.id} className="glass-panel rounded-2xl p-5 border-white/5 space-y-3">
                                <div className="flex items-start justify-between">
                                    <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-teal-500/20 text-teal-300 border border-teal-500/30">
                                        {loc.code}
                                    </span>
                                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/5 text-slate-400">
                                        {loc.category.replace('_', ' ')}
                                    </span>
                                </div>

                                <div>
                                    <h4 className="text-base font-bold text-white">{loc.name}</h4>
                                    <p className="text-xs text-slate-400 mt-1">{loc.location_description || 'Active defense point'}</p>
                                </div>

                                <div className="pt-2 border-t border-white/5 grid grid-cols-2 gap-2 text-[10px] text-slate-400 font-mono">
                                    <div>Shift Duration: <strong className="text-white">{loc.default_shift_hours} Hours</strong></div>
                                    <div>Rank: <strong className="text-white">{loc.required_rank_level || 'Trooper'}</strong></div>
                                    <div>Weapon: <strong className="text-emerald-400">{loc.requires_weapon ? 'YES' : 'NO'}</strong></div>
                                    <div>Radio: <strong className="text-violet-400">{loc.requires_radio ? 'YES' : 'NO'}</strong></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB 5: PRINTABLE A4 MILITARY ROSTER SHEET */}
            {activeTab === 'print' && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between glass-panel p-4 rounded-2xl border-white/5">
                        <span className="text-xs font-bold text-slate-300">
                            Printable UN Sri Lanka Contingent Daily Duty Detail Sheet for {selectedDate}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => window.print()}
                                className="px-4 py-2 rounded-xl bg-teal-500 text-black font-bold text-xs uppercase flex items-center gap-2 shadow-lg"
                            >
                                <Printer size={15} />
                                Print Official Sheet
                            </button>
                        </div>
                    </div>

                    {/* A4 Document Container */}
                    <div className="bg-white text-black p-8 md:p-12 rounded-2xl shadow-2xl max-w-4xl mx-auto font-serif print:p-0 print:shadow-none print:max-w-full">
                        {/* UN & Military Header */}
                        <div className="text-center border-b-2 border-black pb-4 mb-6">
                            <div className="text-xs uppercase tracking-widest font-bold">UNITED NATIONS STABILIZATION MISSION IN HAITI (MSS)</div>
                            <h2 className="text-xl font-bold uppercase tracking-wider mt-1">SRI LANKA CONTINGENT (PORT-AU-PRINCE)</h2>
                            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-800 mt-1">
                                DAILY DETAIL & GUARD OVERWATCH ROSTER
                            </h3>
                            <div className="text-xs font-sans mt-2 flex justify-between px-4 font-semibold">
                                <span>DATE: {selectedDate}</span>
                                <span>SECURITY CLASSIFICATION: CONFIDENTIAL (OPS)</span>
                                <span>HQ FOB ALPHA</span>
                            </div>
                        </div>

                        {/* Roster Table for Print */}
                        <table className="w-full text-left text-xs border-collapse border border-slate-400 font-sans mb-6">
                            <thead>
                                <tr className="bg-slate-100 uppercase text-[10px] font-bold border-b border-slate-400">
                                    <th className="p-2 border border-slate-400">Post Code</th>
                                    <th className="p-2 border border-slate-400">Guard Post / Duty Position</th>
                                    <th className="p-2 border border-slate-400">Watch Hours</th>
                                    <th className="p-2 border border-slate-400">Rank</th>
                                    <th className="p-2 border border-slate-400">RG No</th>
                                    <th className="p-2 border border-slate-400">Sentry Name</th>
                                    <th className="p-2 border border-slate-400">Weapon</th>
                                    <th className="p-2 border border-slate-400">Radio Call</th>
                                    <th className="p-2 border border-slate-400">Sentry Sign</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredRoster.map((r, i) => (
                                    <tr key={i} className="border-b border-slate-300 text-[11px]">
                                        <td className="p-2 border border-slate-300 font-mono font-bold">{r.location?.code}</td>
                                        <td className="p-2 border border-slate-300 font-semibold">{r.location?.name}</td>
                                        <td className="p-2 border border-slate-300 font-mono">{r.start_time} - {r.end_time}</td>
                                        <td className="p-2 border border-slate-300 font-semibold">{r.officer?.rank}</td>
                                        <td className="p-2 border border-slate-300 font-mono font-bold text-center">{r.officer?.rg_number || '—'}</td>
                                        <td className="p-2 border border-slate-300 font-bold">{r.officer?.name}</td>
                                        <td className="p-2 border border-slate-300">{r.weapon_assigned || 'T-56'}</td>
                                        <td className="p-2 border border-slate-300 font-mono">{r.comms_callsign || 'NET-1'}</td>
                                        <td className="p-2 border border-slate-300"></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {/* Bottom Sign-off Box */}
                        <div className="grid grid-cols-2 gap-8 pt-8 text-xs font-sans border-t border-slate-300 mt-8">
                            <div className="space-y-4">
                                <div className="font-bold">PREPARED BY:</div>
                                <div className="pt-6 border-b border-dashed border-black w-48"></div>
                                <div className="text-[11px] text-slate-700">Contingent Duty Officer / Ops Desk</div>
                            </div>

                            <div className="space-y-4 text-right">
                                <div className="font-bold">APPROVED BY:</div>
                                <div className="pt-6 border-b border-dashed border-black w-48 ml-auto"></div>
                                <div className="text-[11px] text-slate-700">Contingent Commander / Second-in-Command</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* MODALS */}
            {/* ======================================================== */}

            {/* MODAL 1: SCHEDULE DUTY SLOT */}
            {isAssignModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                    <div className="glass-panel rounded-3xl w-full max-w-lg p-6 border-white/10 space-y-4 animate-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                            <h3 className="text-base font-black text-white flex items-center gap-2">
                                <Plus size={16} className="text-teal-400" />
                                Schedule Guard / Duty Slot
                            </h3>
                            <button onClick={() => setIsAssignModalOpen(false)} className="text-slate-400 hover:text-white"><X size={18}/></button>
                        </div>

                        <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs font-sans">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Duty Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={assignForm.duty_date}
                                        onChange={(e) => setAssignForm({ ...assignForm, duty_date: e.target.value })}
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Guard Post / Location</label>
                                    <select
                                        required
                                        value={assignForm.duty_location_id}
                                        onChange={(e) => setAssignForm({ ...assignForm, duty_location_id: e.target.value })}
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-sans"
                                    >
                                        <option value="">Select Post...</option>
                                        {locations.map(l => (
                                            <option key={l.id} value={l.id}>{l.code} - {l.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="text-slate-400 block mb-1 font-bold">Deploy Officer / Sentry</label>
                                <select
                                    required
                                    value={assignForm.officer_id}
                                    onChange={(e) => setAssignForm({ ...assignForm, officer_id: e.target.value })}
                                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-sans"
                                >
                                    <option value="">Select Officer...</option>
                                    {officers.map(o => (
                                        <option key={o.id} value={o.id}>
                                            {o.rank} {o.rg_number ? `[RG: ${o.rg_number}] ` : ''}{o.name} {o.on_leave ? ' [ON LEAVE]' : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Watch Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={assignForm.shift_name}
                                        onChange={(e) => setAssignForm({ ...assignForm, shift_name: e.target.value })}
                                        placeholder="1st Watch"
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white"
                                    />
                                </div>
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Start Time</label>
                                    <input
                                        type="text"
                                        required
                                        value={assignForm.start_time}
                                        onChange={(e) => setAssignForm({ ...assignForm, start_time: e.target.value })}
                                        placeholder="06:00"
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">End Time</label>
                                    <input
                                        type="text"
                                        required
                                        value={assignForm.end_time}
                                        onChange={(e) => setAssignForm({ ...assignForm, end_time: e.target.value })}
                                        placeholder="10:00"
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-mono"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Weapon Serial / Issue</label>
                                    <input
                                        type="text"
                                        value={assignForm.weapon_assigned}
                                        onChange={(e) => setAssignForm({ ...assignForm, weapon_assigned: e.target.value })}
                                        placeholder="T-56 Type 2 Rifle"
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white"
                                    />
                                </div>
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Radio Callsign</label>
                                    <input
                                        type="text"
                                        value={assignForm.comms_callsign}
                                        onChange={(e) => setAssignForm({ ...assignForm, comms_callsign: e.target.value })}
                                        placeholder="Alpha-1 / Tower-Net"
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-slate-400 block mb-1 font-bold">Operational Instructions / Notes</label>
                                <textarea
                                    value={assignForm.operational_notes}
                                    onChange={(e) => setAssignForm({ ...assignForm, operational_notes: e.target.value })}
                                    rows={2}
                                    placeholder="Keep sharp observation on perimeter wire..."
                                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-white/5">
                                <button
                                    type="button"
                                    onClick={() => setIsAssignModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="px-5 py-2 rounded-xl bg-teal-500 text-black font-bold uppercase tracking-wider hover:bg-teal-400 transition-all flex items-center gap-1.5"
                                >
                                    {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                                    <span>Confirm Assignment</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: RELIEVE SENTRY MODAL */}
            {isReliefModalOpen && selectedRosterForRelief && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                    <div className="glass-panel rounded-3xl w-full max-w-md p-6 border-white/10 space-y-4 animate-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                            <div>
                                <span className="text-[10px] font-mono font-bold text-teal-400 uppercase">Sentry Relief Handover</span>
                                <h3 className="text-base font-black text-white">{selectedRosterForRelief.location?.name}</h3>
                            </div>
                            <button onClick={() => setIsReliefModalOpen(false)} className="text-slate-400 hover:text-white"><X size={18}/></button>
                        </div>

                        <form onSubmit={handleReliefSubmit} className="space-y-4 text-xs font-sans">
                            <div className="p-3.5 rounded-2xl bg-black/40 border border-white/5 space-y-1">
                                <div className="text-[10px] text-slate-500 font-bold uppercase">Current Sentry Standing Down</div>
                                <div className="text-sm font-bold text-white">
                                    {selectedRosterForRelief.officer?.rank} {selectedRosterForRelief.officer?.name}
                                </div>
                                <div className="text-[10px] font-mono text-slate-400">
                                    {selectedRosterForRelief.officer?.rg_number ? `RG: ${selectedRosterForRelief.officer.rg_number} • ` : ''}Weapon: {selectedRosterForRelief.weapon_assigned || 'T-56'}
                                </div>
                            </div>

                            <div>
                                <label className="text-slate-300 block mb-1 font-bold">Relieving Officer / Incoming Sentry</label>
                                <select
                                    required
                                    value={relievingOfficerId}
                                    onChange={(e) => setRelievingOfficerId(e.target.value)}
                                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-sans text-xs"
                                >
                                    <option value="">Select Relieving Sentry...</option>
                                    {officers.filter(o => o.id !== selectedRosterForRelief.officer_id).map(o => (
                                        <option key={o.id} value={o.id}>
                                            {o.rank} {o.rg_number ? `[RG: ${o.rg_number}] ` : ''}{o.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <p className="text-[11px] text-slate-400 italic">
                                Sentry dismount time and incoming relief sign-off will be recorded in the DO Logbook automatically.
                            </p>

                            <div className="flex justify-end gap-2 pt-3 border-t border-white/5">
                                <button type="button" onClick={() => setIsReliefModalOpen(false)} className="px-4 py-2 rounded-xl text-slate-400 hover:text-white">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="px-5 py-2 rounded-xl bg-teal-500 text-black font-bold uppercase tracking-wider hover:bg-teal-400 transition-all flex items-center gap-1.5"
                                >
                                    {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <ArrowRightLeft size={14} />}
                                    <span>Execute Relief</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: DO LOGBOOK OCCURRENCE */}
            {isLogModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                    <div className="glass-panel rounded-3xl w-full max-w-lg p-6 border-white/10 space-y-4 animate-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                            <h3 className="text-base font-black text-white flex items-center gap-2">
                                <FileText size={16} className="text-teal-400" />
                                Record Duty Occurrence / Night Rounds Check
                            </h3>
                            <button onClick={() => setIsLogModalOpen(false)} className="text-slate-400 hover:text-white"><X size={18}/></button>
                        </div>

                        <form onSubmit={handleLogSubmit} className="space-y-4 text-xs font-sans">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Log Category</label>
                                    <select
                                        value={logForm.log_type}
                                        onChange={(e) => setLogForm({ ...logForm, log_type: e.target.value })}
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-sans text-xs"
                                    >
                                        <option value="night_rounds_check">Night Rounds Inspection</option>
                                        <option value="drone_flight">Drone Reconnaissance Flight</option>
                                        <option value="convoy_movement">Convoy / Vehicle Movement</option>
                                        <option value="sentry_mounted">Sentry Mounted Note</option>
                                        <option value="incident">Security Incident / Alarm</option>
                                        <option value="general_observation">General Occurrence Observation</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Location / Sector</label>
                                    <input
                                        type="text"
                                        required
                                        value={logForm.location_name}
                                        onChange={(e) => setLogForm({ ...logForm, location_name: e.target.value })}
                                        placeholder="Tower 1, 2, 3 & ACP Gate"
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-slate-400 block mb-1 font-bold">Occurrence Description / Sentry Alertness Note</label>
                                <textarea
                                    required
                                    rows={4}
                                    value={logForm.description}
                                    onChange={(e) => setLogForm({ ...logForm, description: e.target.value })}
                                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs leading-relaxed"
                                    placeholder="State findings, perimeter wire condition, sentry alertness, radio check..."
                                />
                            </div>

                            <div>
                                <label className="text-slate-400 block mb-1 font-bold">Reported By</label>
                                <input
                                    type="text"
                                    value={logForm.reported_by}
                                    onChange={(e) => setLogForm({ ...logForm, reported_by: e.target.value })}
                                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-white/5">
                                <button type="button" onClick={() => setIsLogModalOpen(false)} className="px-4 py-2 rounded-xl text-slate-400 hover:text-white">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="px-5 py-2 rounded-xl bg-teal-500 text-black font-bold uppercase tracking-wider hover:bg-teal-400 transition-all flex items-center gap-1.5"
                                >
                                    {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                    <span>Log Entry</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 4: NEW GUARD POST / LOCATION */}
            {isNewPostModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                    <div className="glass-panel rounded-3xl w-full max-w-md p-6 border-white/10 space-y-4 animate-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3">
                            <h3 className="text-base font-black text-white flex items-center gap-2">
                                <Building2 size={16} className="text-teal-400" />
                                Add Guard Post / Duty Position
                            </h3>
                            <button onClick={() => setIsNewPostModalOpen(false)} className="text-slate-400 hover:text-white"><X size={18}/></button>
                        </div>

                        <form onSubmit={handleNewPostSubmit} className="space-y-4 text-xs font-sans">
                            <div>
                                <label className="text-slate-400 block mb-1 font-bold">Post Name</label>
                                <input
                                    type="text"
                                    required
                                    value={newPostForm.name}
                                    onChange={(e) => setNewPostForm({ ...newPostForm, name: e.target.value })}
                                    placeholder="Sentry Tower 04 (West)"
                                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Post Code</label>
                                    <input
                                        type="text"
                                        required
                                        value={newPostForm.code}
                                        onChange={(e) => setNewPostForm({ ...newPostForm, code: e.target.value.toUpperCase() })}
                                        placeholder="TWR-04"
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-mono text-xs"
                                    />
                                </div>

                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Category</label>
                                    <select
                                        value={newPostForm.category}
                                        onChange={(e) => setNewPostForm({ ...newPostForm, category: e.target.value })}
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-sans text-xs"
                                    >
                                        <option value="guard_point">Guard Point</option>
                                        <option value="operation">Tactical Operation</option>
                                        <option value="drone">Drone Recon</option>
                                        <option value="convoy">Convoy Security</option>
                                        <option value="admin">Camp Admin</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Default Shift Hours</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={24}
                                        value={newPostForm.default_shift_hours}
                                        onChange={(e) => setNewPostForm({ ...newPostForm, default_shift_hours: parseInt(e.target.value) || 4 })}
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs font-mono"
                                    />
                                </div>

                                <div>
                                    <label className="text-slate-400 block mb-1 font-bold">Required Rank</label>
                                    <input
                                        type="text"
                                        value={newPostForm.required_rank_level}
                                        onChange={(e) => setNewPostForm({ ...newPostForm, required_rank_level: e.target.value })}
                                        placeholder="Trooper / NCO"
                                        className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-slate-400 block mb-1 font-bold">Location Description</label>
                                <textarea
                                    value={newPostForm.location_description}
                                    onChange={(e) => setNewPostForm({ ...newPostForm, location_description: e.target.value })}
                                    rows={2}
                                    placeholder="Overwatch on western razor wire..."
                                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-white/5">
                                <button type="button" onClick={() => setIsNewPostModalOpen(false)} className="px-4 py-2 rounded-xl text-slate-400 hover:text-white">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="px-5 py-2 rounded-xl bg-teal-500 text-black font-bold uppercase tracking-wider hover:bg-teal-400 transition-all flex items-center gap-1.5"
                                >
                                    {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                                    <span>Create Post</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
