'use client';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import api from '@/lib/axios';
import { 
    Users, Crosshair, CarFront, Search, ShieldCheck, Activity, 
    Package, MapPin, Loader2, AlertCircle, Sparkles, Radio, 
    Wifi, Layers, Sun, ArrowRightLeft, CheckCircle2, Clock, 
    RotateCcw, X, ArrowUpRight, Wrench, Shield, Utensils, Droplet, Fuel,
    Zap, Boxes, FileText, ChevronRight, RefreshCw, Building2, Flame,
    TrendingUp, ExternalLink
} from 'lucide-react';
import MessFuelDashboardView from '@/components/MessFuelDashboardView';
import CommandAnalyticsCharts from '@/components/CommandAnalyticsCharts';

/* -------------------------------------------------------------------------- */
/*                        COMMUNICATION OFFICER DASHBOARD                     */
/* -------------------------------------------------------------------------- */
function CommDashboardView() {
    const [commStats, setCommStats] = useState(null);
    const [activeIssues, setActiveIssues] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Quick Return modal state
    const [selectedIssue, setSelectedIssue] = useState(null);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [returnForm, setReturnForm] = useState({ condition_on_return: 'Good', item_status: 'Available', notes: '' });
    const [returning, setReturning] = useState(false);

    useEffect(() => {
        fetchCommData(true);
        const interval = setInterval(() => fetchCommData(false), 12000);
        return () => clearInterval(interval);
    }, []);

    const fetchCommData = async (showLoader = false) => {
        if (showLoader) setLoading(true);
        try {
            const [statsRes, issuesRes] = await Promise.all([
                api.get('/communication/stats').catch(() => ({ data: null })),
                api.get('/communication/issues?type=active').catch(() => ({ data: [] }))
            ]);
            setCommStats(statsRes.data);
            setActiveIssues(issuesRes.data || []);
        } catch (e) {
            // silent catch
        } finally {
            if (showLoader) setLoading(false);
        }
    };

    const handleReturnSubmit = async (e) => {
        e.preventDefault();
        if (!selectedIssue) return;
        setReturning(true);
        try {
            await api.put(`/communication/issues/${selectedIssue.id}/return`, returnForm);
            setIsReturnModalOpen(false);
            setSelectedIssue(null);
            fetchCommData(false);
        } catch (e) {
            alert(e.response?.data?.message || 'Failed to return equipment.');
        } finally {
            setReturning(false);
        }
    };

    const formatOfficer = (officer, issue) => {
        if (issue?.recipient_type === 'army') {
            return (
                <div className="space-y-0.5">
                    <div className="font-bold text-amber-300 flex items-center gap-1.5">
                        <Shield size={12} className="text-amber-400" />
                        <span>{issue.recipient_rank || ''} {issue.recipient_name || ''}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                        {issue.recipient_unit || 'Sri Lanka Army'}
                        {issue.recipient_phone ? ` • Tel: ${issue.recipient_phone}` : ''}
                    </div>
                </div>
            );
        }
        if (!officer) return issue?.recipient_name || 'N/A';
        const parts = (officer.name || '').trim().split(/\s+/);
        const initials = parts.length > 1 
            ? parts.slice(0, -1).map(p => p.charAt(0).toUpperCase() + '.').join('') + ' ' + parts[parts.length - 1] 
            : officer.name;
        const sn = officer.service_number && !officer.service_number.startsWith('TMP-') 
            ? ` (${officer.service_number})` 
            : '';
        return `${initials} - ${officer.rank || ''}${sn}`;
    };

    const filteredIssues = useMemo(() => {
        if (!searchQuery.trim()) return activeIssues;
        const q = searchQuery.toLowerCase();
        return activeIssues.filter(i => {
            const matchItem = i.item && (
                (i.item.name || '').toLowerCase().includes(q) ||
                (i.item.serial_number || '').toLowerCase().includes(q) ||
                (i.item.category || '').toLowerCase().includes(q)
            );
            const matchOfficer = i.officer && (
                (i.officer.name || '').toLowerCase().includes(q) ||
                (i.officer.service_number || '').toLowerCase().includes(q)
            );
            const matchArmy = (i.recipient_name || '').toLowerCase().includes(q) ||
                (i.recipient_rank || '').toLowerCase().includes(q) ||
                (i.recipient_phone || '').toLowerCase().includes(q) ||
                (i.recipient_unit || '').toLowerCase().includes(q) ||
                (i.recipient_regt_no || '').toLowerCase().includes(q);
            const matchDuty = (i.duty_type || '').toLowerCase().includes(q);
            return matchItem || matchOfficer || matchArmy || matchDuty;
        });
    }, [activeIssues, searchQuery]);

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel rounded-3xl p-6 md:px-8 border-b-0 border-r-0 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-violet-600/10 rounded-full blur-[100px] pointer-events-none"></div>
                <div className="flex items-center gap-4 relative z-10">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center text-white shadow-[0_0_30px_rgba(139,92,246,0.35)] border border-white/20">
                        <Radio size={28} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-violet-300 tracking-tight flex items-center gap-3">
                            Communication Operations Command
                            <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase bg-violet-500/20 text-violet-300 border border-violet-500/30">
                                COMM OPS
                            </span>
                        </h1>
                        <p className="text-[11px] font-semibold tracking-[0.2em] text-slate-400 uppercase mt-2">
                            Tactical UHF/HF Radio Sets, Active Deployments & Searchlight Ledger
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3 relative z-10">
                    <Link 
                        href="/communication"
                        className="glass-button px-5 py-2.5 rounded-full font-bold tracking-[0.1em] text-[10px] uppercase flex items-center justify-center gap-2 text-violet-300 hover:text-white border-violet-500/30 shadow-[0_0_15px_rgba(139,92,246,0.2)]"
                    >
                        Comms Inventory & Ledger <ArrowUpRight size={14} />
                    </Link>
                    <div className="flex items-center gap-3 px-5 py-2.5 bg-violet-500/10 border border-violet-500/25 rounded-full shadow-[inset_0_0_15px_rgba(139,92,246,0.1)]">
                        <Activity size={14} className="text-violet-400 animate-pulse" strokeWidth={2.5} />
                        <span className="text-[10px] font-bold text-violet-300 uppercase tracking-[0.2em]">Signal Active</span>
                    </div>
                </div>
            </div>

            {/* Primary KPI Grid (4 Cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Total Comms Assets */}
                <div className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-[0_10px_40px_-10px_rgba(139,92,246,0.3)]">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                        <Radio size={80} className="text-violet-500" strokeWidth={1} />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="w-10 h-10 flex items-center justify-center bg-violet-500/20 border border-violet-500/30 rounded-xl mb-4 text-violet-400">
                            <Radio size={20} strokeWidth={1.5} />
                        </div>
                        <div className="mt-auto">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Total Comms Assets</div>
                            <div className="text-4xl font-black text-white tracking-tighter">{commStats?.total ?? 0}</div>
                            <div className="text-[10px] text-slate-500 mt-1 font-medium">Registered serialized devices</div>
                        </div>
                    </div>
                </div>

                {/* Available in Base */}
                <div className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-[0_10px_40px_-10px_rgba(52,211,153,0.3)]">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                        <CheckCircle2 size={80} className="text-emerald-500" strokeWidth={1} />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="w-10 h-10 flex items-center justify-center bg-emerald-500/20 border border-emerald-500/30 rounded-xl mb-4 text-emerald-400">
                            <CheckCircle2 size={20} strokeWidth={1.5} />
                        </div>
                        <div className="mt-auto">
                            <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em] mb-1">Available in Base</div>
                            <div className="text-4xl font-black text-emerald-300 tracking-tighter">{commStats?.available ?? 0}</div>
                            <div className="text-[10px] text-slate-500 mt-1 font-medium">Ready for deployment</div>
                        </div>
                    </div>
                </div>

                {/* Active on Duty */}
                <div className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:border-purple-500/40 hover:shadow-[0_10px_40px_-10px_rgba(168,85,247,0.3)]">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                        <ArrowRightLeft size={80} className="text-purple-500" strokeWidth={1} />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="w-10 h-10 flex items-center justify-center bg-purple-500/20 border border-purple-500/30 rounded-xl mb-4 text-purple-400">
                            <ArrowRightLeft size={20} strokeWidth={1.5} />
                        </div>
                        <div className="mt-auto">
                            <div className="text-[10px] font-bold text-purple-400 uppercase tracking-[0.2em] mb-1">Active on Duty</div>
                            <div className="text-4xl font-black text-purple-300 tracking-tighter">{commStats?.issued ?? 0}</div>
                            <div className="text-[10px] text-slate-500 mt-1 font-medium">Deployed with officers</div>
                        </div>
                    </div>
                </div>

                {/* Maintenance / Faulty */}
                <div className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:border-amber-500/40 hover:shadow-[0_10px_40px_-10px_rgba(245,158,11,0.3)]">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                        <Wrench size={80} className="text-amber-500" strokeWidth={1} />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="w-10 h-10 flex items-center justify-center bg-amber-500/20 border border-amber-500/30 rounded-xl mb-4 text-amber-400">
                            <Wrench size={20} strokeWidth={1.5} />
                        </div>
                        <div className="mt-auto">
                            <div className="text-[10px] font-bold text-amber-400 uppercase tracking-[0.2em] mb-1">In Maintenance</div>
                            <div className="text-4xl font-black text-amber-300 tracking-tighter">{(commStats?.maintenance ?? 0) + (commStats?.damaged ?? 0)}</div>
                            <div className="text-[10px] text-slate-500 mt-1 font-medium">Under repair / inspection</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Equipment Breakdown by Category (6 Mini-panels) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="glass-panel p-3.5 rounded-2xl border border-white/5 flex items-center justify-between">
                    <div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">VHF Handheld</div>
                        <div className="text-2xl font-black text-sky-400 mt-0.5">{commStats?.by_category?.vhf_handheld ?? 0}</div>
                        <div className="text-[9px] text-slate-500 truncate">Hytera PD 688</div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center shrink-0">
                        <Radio size={16} />
                    </div>
                </div>
                <div className="glass-panel p-3.5 rounded-2xl border border-white/5 flex items-center justify-between">
                    <div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">VHF Mobile</div>
                        <div className="text-2xl font-black text-indigo-400 mt-0.5">{commStats?.by_category?.vhf_mobile ?? 0}</div>
                        <div className="text-[9px] text-slate-500 truncate">Hytera MD 788</div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                        <Radio size={16} />
                    </div>
                </div>
                <div className="glass-panel p-3.5 rounded-2xl border border-white/5 flex items-center justify-between">
                    <div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">VHF Base</div>
                        <div className="text-2xl font-black text-blue-400 mt-0.5">{commStats?.by_category?.vhf_base ?? 0}</div>
                        <div className="text-[9px] text-slate-500 truncate">Hytera MD 788G</div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0">
                        <Wifi size={16} />
                    </div>
                </div>
                <div className="glass-panel p-3.5 rounded-2xl border border-white/5 flex items-center justify-between">
                    <div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">VHF Man Pack</div>
                        <div className="text-2xl font-black text-teal-400 mt-0.5">{commStats?.by_category?.vhf_manpack ?? 0}</div>
                        <div className="text-[9px] text-slate-500 truncate">Hytera tactical</div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20 flex items-center justify-center shrink-0">
                        <Radio size={16} />
                    </div>
                </div>
                <div className="glass-panel p-3.5 rounded-2xl border border-white/5 flex items-center justify-between">
                    <div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">HF Tactical</div>
                        <div className="text-2xl font-black text-amber-400 mt-0.5">{commStats?.by_category?.hf_radio ?? 0}</div>
                        <div className="text-[9px] text-slate-500 truncate">Codan 2110M/2310</div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
                        <Layers size={16} />
                    </div>
                </div>
                <div className="glass-panel p-3.5 rounded-2xl border border-white/5 flex items-center justify-between">
                    <div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">Search Lights</div>
                        <div className="text-2xl font-black text-yellow-400 mt-0.5">{commStats?.by_category?.search_light ?? 0}</div>
                        <div className="text-[9px] text-slate-500 truncate">Tactical torch units</div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 flex items-center justify-center shrink-0">
                        <Sun size={16} />
                    </div>
                </div>
            </div>

            {/* Live Field Deployments (Active Issued Radios & Searchlights) */}
            <div className="glass-panel rounded-3xl border border-white/5 overflow-hidden shadow-2xl">
                <div className="p-6 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                            <Clock size={18} className="text-violet-400" />
                            Active Field Comms Deployments ({filteredIssues.length})
                        </h2>
                        <p className="text-xs text-slate-400 mt-1">Currently issued radio sets, searchlights, and assigned field officers</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative w-64">
                            <Search size={14} className="absolute inset-y-0 left-3 my-auto text-slate-500" />
                            <input
                                type="text"
                                placeholder="Search serial, officer, duty..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500/50"
                            />
                        </div>
                        <Link
                            href="/communication"
                            className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-violet-600 hover:bg-violet-500 text-white shadow-md transition-all flex items-center gap-1.5"
                        >
                            + Issue / Manage Gear
                        </Link>
                    </div>
                </div>

                <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr className="border-b border-white/5 text-slate-400 font-bold uppercase tracking-wider bg-white/[0.02]">
                                <th className="py-4 px-6">Equipment & Serial Number</th>
                                <th className="py-4 px-6">Category</th>
                                <th className="py-4 px-6">Assigned Officer</th>
                                <th className="py-4 px-6">Duty / Mission</th>
                                <th className="py-4 px-6">Issued At</th>
                                <th className="py-4 px-6 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {filteredIssues.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="py-16 text-center text-slate-500">
                                        <Radio size={36} className="mx-auto text-slate-600 mb-2" />
                                        <div className="font-bold text-white text-sm">No Active Deployments on Field</div>
                                        <div className="text-xs text-slate-400 mt-1">All communication sets and searchlights are currently secured in base.</div>
                                    </td>
                                </tr>
                            ) : (
                                filteredIssues.map(issue => (
                                    <tr key={issue.id} className="hover:bg-white/[0.02] transition-colors">
                                        <td className="py-4 px-6">
                                            <div className="font-bold text-white text-sm">{issue.item?.name || 'N/A'}</div>
                                            <div className="inline-flex items-center gap-1 font-mono text-xs font-bold text-violet-300 bg-violet-500/15 border border-violet-500/25 px-2 py-0.5 rounded-md mt-1">
                                                S/N: {issue.item?.serial_number || 'N/A'}
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/10 text-violet-300 border border-violet-500/20">
                                                {issue.item?.category || 'Comms Gear'}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6">
                                            <div className="font-semibold text-slate-200">
                                                {formatOfficer(issue.officer, issue)}
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-white/5 text-slate-300">
                                                {issue.duty_type || 'Duty Assignment'}
                                            </span>
                                            {issue.battery_serial && (
                                                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                                    Battery: {issue.battery_serial}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-4 px-6 text-slate-400">
                                            <div className="font-medium text-slate-200">
                                                {issue.issued_at_formatted ? issue.issued_at_formatted.split(' ')[0] : (issue.issued_at ? issue.issued_at.split(' ')[0] : '-')}
                                            </div>
                                            <div className="text-[10px] text-slate-500">
                                                {issue.issued_at_formatted ? issue.issued_at_formatted.split(' ').slice(1).join(' ') : (issue.issued_at ? issue.issued_at.split(' ')[1] : '')}
                                            </div>
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            <button
                                                onClick={() => {
                                                    setSelectedIssue(issue);
                                                    setReturnForm({ condition_on_return: 'Good', item_status: 'Available', notes: '' });
                                                    setIsReturnModalOpen(true);
                                                }}
                                                className="px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 transition-all shadow-sm"
                                            >
                                                Return Item
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Quick Return Modal */}
            {isReturnModalOpen && selectedIssue && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsReturnModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl flex flex-col border border-white/10">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                                <RotateCcw size={18} className="text-purple-400" />
                                Return Equipment to Base
                            </h2>
                            <button onClick={() => setIsReturnModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <form onSubmit={handleReturnSubmit} className="p-6 space-y-4">
                            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 space-y-1">
                                <div className="text-xs font-bold text-white">{selectedIssue.item?.name}</div>
                                <div className="text-xs font-mono text-purple-300">S/N: {selectedIssue.item?.serial_number}</div>
                                <div className="text-[11px] text-slate-300 pt-1 border-t border-purple-500/20">
                                    Returning Officer: <strong>{formatOfficer(selectedIssue.officer)}</strong>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Return Condition</label>
                                <select
                                    value={returnForm.condition_on_return}
                                    onChange={e => setReturnForm({...returnForm, condition_on_return: e.target.value})}
                                    className="w-full px-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                >
                                    <option value="Good">Good (Full working order)</option>
                                    <option value="Fair">Fair (Minor wear, working)</option>
                                    <option value="Faulty">Faulty (Requires comm tech repair)</option>
                                    <option value="Damaged">Damaged / Broken</option>
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Asset Status After Return</label>
                                <select
                                    value={returnForm.item_status}
                                    onChange={e => setReturnForm({...returnForm, item_status: e.target.value})}
                                    className="w-full px-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                >
                                    <option value="Available">Available (Ready for next duty)</option>
                                    <option value="Under Maintenance">Under Maintenance (In Workshop)</option>
                                    <option value="Damaged">Damaged / Needs Replacement</option>
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Inspection Notes</label>
                                <textarea 
                                    rows="2"
                                    placeholder="Note battery level, accessories returned, or any issues observed..."
                                    value={returnForm.notes} 
                                    onChange={e => setReturnForm({...returnForm, notes: e.target.value})}
                                    className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-violet-500 resize-none"
                                />
                            </div>

                            <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsReturnModalOpen(false)} className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white">Cancel</button>
                                <button type="submit" disabled={returning} className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-purple-600 hover:bg-purple-500 text-white flex items-center gap-2">
                                    {returning && <Loader2 size={14} className="animate-spin" />}
                                    Confirm Return
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*                        STANDARD MISSION OVERVIEW DASHBOARD                 */
/* -------------------------------------------------------------------------- */
export default function Dashboard() {
    const [user, setUser] = useState(null);
    const [adminDashboardView, setAdminDashboardView] = useState('command'); // 'command' | 'comm' | 'mess'
    const [stats, setStats] = useState(null);
    const [alerts, setAlerts] = useState(null);
    const [searchId, setSearchId] = useState('');
    const [officerData, setOfficerData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        try {
            const stored = localStorage.getItem('user');
            const token = localStorage.getItem('token');
            if (!stored || !token) {
                window.location.replace('/login');
                return;
            }
            setUser(JSON.parse(stored));
        } catch (e) {
            window.location.replace('/login');
            return;
        }

        fetchStats();
        fetchAlerts();
        const interval = setInterval(() => {
            fetchStats();
            fetchAlerts();
        }, 10000);
        return () => clearInterval(interval);
    }, []);

    const fetchStats = async () => {
        try {
            const res = await api.get('/dashboard');
            setStats(res.data);
        } catch (e) {}
    };

    const fetchAlerts = async () => {
        try {
            const res = await api.get('/alerts');
            setAlerts(res.data);
        } catch (e) {}
    };

    const handleExport = async () => {
        try {
            const res = await api.get('/export/nominal-roll?format=csv', {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'nominal_roll.csv');
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
        } catch (e) {
            console.error('Export failed', e);
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchId) return;
        setLoading(true);
        setError('');
        setOfficerData(null);
        try {
            const res = await api.get(`/dashboard?officer_id=${searchId}`);
            setOfficerData(res.data);
        } catch (e) {
            setError('ACCESS DENIED: Entity not found or restricted classification.');
        } finally {
            setLoading(false);
        }
    };

    // If logged in as Communication Officer, show the dedicated Communication Command Dashboard!
    if (user?.role === 'comm') {
        return <CommDashboardView />;
    }

    // If logged in as Mess & Rations / Fuel Officer, show the dedicated Mess & Fuel Dashboard!
    if (user?.role === 'mess') {
        return <MessFuelDashboardView />;
    }

    // Allow Admins to toggle between command views
    if (adminDashboardView === 'comm') {
        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between glass-panel p-3 px-6 rounded-2xl border-white/10">
                    <span className="text-xs font-bold text-violet-300 flex items-center gap-2">
                        <Radio size={14} /> Admin Inspection Mode: Communication Command View
                    </span>
                    <button 
                        onClick={() => setAdminDashboardView('command')} 
                        className="px-3 py-1.5 rounded-xl bg-white/10 text-xs text-white hover:bg-white/20 font-bold transition-all"
                    >
                        ← Return to Base Overview
                    </button>
                </div>
                <CommDashboardView />
            </div>
        );
    }

    if (adminDashboardView === 'mess') {
        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between glass-panel p-3 px-6 rounded-2xl border-white/10">
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-2">
                        <Utensils size={14} /> Admin Inspection Mode: Mess & Fuel Command View
                    </span>
                    <button 
                        onClick={() => setAdminDashboardView('command')} 
                        className="px-3 py-1.5 rounded-xl bg-white/10 text-xs text-white hover:bg-white/20 font-bold transition-all"
                    >
                        ← Return to Base Overview
                    </button>
                </div>
                <MessFuelDashboardView />
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel rounded-3xl p-6 md:px-8 border-b-0 border-r-0">
                <div>
                    <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-500 tracking-tight flex items-center gap-3">
                        <Sparkles size={24} className="text-blue-500" />
                        Mission Overview
                    </h1>
                    <p className="text-[11px] font-semibold tracking-[0.2em] text-slate-500 uppercase mt-2">Classified Intelligence & Asset Tracking</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    {['super_admin', 'main_admin'].includes(user?.role) && (
                        <div className="flex items-center gap-1 p-1 rounded-full glass-panel border-white/10">
                            <button
                                onClick={() => setAdminDashboardView('command')}
                                className={`px-3 py-1 rounded-full text-[10px] font-black uppercase transition-all ${
                                    adminDashboardView === 'command' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                Base
                            </button>
                            <button
                                onClick={() => setAdminDashboardView('comm')}
                                className="px-3 py-1 rounded-full text-[10px] font-black uppercase text-slate-400 hover:text-violet-300 transition-all flex items-center gap-1"
                            >
                                <Radio size={11} /> Comms
                            </button>
                            <button
                                onClick={() => setAdminDashboardView('mess')}
                                className="px-3 py-1 rounded-full text-[10px] font-black uppercase text-slate-400 hover:text-amber-300 transition-all flex items-center gap-1"
                            >
                                <Utensils size={11} /> Mess & Fuel
                            </button>
                        </div>
                    )}
                    <button 
                        onClick={handleExport}
                        className="glass-button px-5 py-2.5 rounded-full font-bold tracking-[0.1em] text-[10px] uppercase flex items-center justify-center gap-2 text-white/90 hover:text-white"
                    >
                        Export Nominal Roll
                    </button>
                    <div className="flex items-center gap-3 px-5 py-2.5 bg-emerald-500/5 border border-emerald-500/20 rounded-full shadow-[inset_0_0_15px_rgba(16,185,129,0.05)]">
                        <Activity size={14} className="text-emerald-400 animate-pulse" strokeWidth={2.5} />
                        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em]">Grid Secure</span>
                    </div>
                </div>
            </div>

            {/* Alerts Section */}
            {alerts && !officerData && (alerts.expiring_passports?.length > 0 || alerts.pending_leaves?.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {alerts.expiring_passports?.length > 0 && (
                        <div className="glass-panel rounded-3xl p-6 border-amber-500/30 bg-amber-500/5">
                            <h3 className="text-[11px] font-black text-amber-500 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                <AlertCircle size={14} /> Expiring Passports (&lt; 3 Months)
                            </h3>
                            <div className="space-y-3">
                                {alerts.expiring_passports.map(officer => (
                                    <div key={officer.id} className="flex justify-between items-center bg-black/40 p-3 rounded-xl">
                                        <div>
                                            <div className="text-sm font-semibold text-slate-200">{officer.name}</div>
                                            <div className="text-[10px] text-slate-500 uppercase tracking-widest">{officer.service_number}</div>
                                        </div>
                                        <div className="text-xs font-bold text-amber-400">{officer.passport_expiry}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {alerts.pending_leaves?.length > 0 && (
                        <div className="glass-panel rounded-3xl p-6 border-blue-500/30 bg-blue-500/5">
                            <h3 className="text-[11px] font-black text-blue-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                <AlertCircle size={14} /> Pending Leaves
                            </h3>
                            <div className="space-y-3">
                                {alerts.pending_leaves.map(leave => (
                                    <div key={leave.id} className="flex justify-between items-center bg-black/40 p-3 rounded-xl border border-white/5">
                                        <div>
                                            <div className="text-sm font-semibold text-slate-200">{leave.officer?.name}</div>
                                            <div className="text-[10px] text-slate-500 uppercase tracking-widest">{leave.start_date} to {leave.end_date}</div>
                                        </div>
                                        <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">{leave.type}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Stats Overview */}
            {stats && !officerData && (
                <div className="space-y-8">
                    {/* Contingent Deployment Overview Hero Banner */}
                    <div className="glass-panel rounded-3xl p-6 md:p-8 relative overflow-hidden border border-blue-500/20 bg-gradient-to-r from-blue-950/30 via-slate-900/40 to-indigo-950/20">
                        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                            <Building2 size={160} className="text-blue-400" />
                        </div>
                        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                            <div className="space-y-2 max-w-2xl">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.2em]">
                                    <ShieldCheck size={12} /> Contingent Deployment Status
                                </div>
                                <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                                    Haiti Mission Force Strength: {stats.sections?.personnel?.total || stats.total_officers || 178} Officers
                                </h2>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    Multi-echelon deployment tracking between Sri Lanka staging mobilization and Port-au-Prince base camp operations.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-4">
                                <div className="bg-black/40 border border-white/10 rounded-2xl px-5 py-3 text-center min-w-[120px]">
                                    <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center justify-center gap-1.5">
                                        <MapPin size={11} /> Advance Team
                                    </div>
                                    <div className="text-2xl font-black text-white mt-0.5">
                                        {stats.sections?.personnel?.advance ?? 45}
                                    </div>
                                    <div className="text-[9px] text-slate-500 font-semibold uppercase">In Haiti (Arrived)</div>
                                </div>

                                <div className="bg-black/40 border border-white/10 rounded-2xl px-5 py-3 text-center min-w-[120px]">
                                    <div className="text-[10px] font-bold text-amber-400 uppercase tracking-widest flex items-center justify-center gap-1.5">
                                        <Clock size={11} /> Main Body
                                    </div>
                                    <div className="text-2xl font-black text-white mt-0.5">
                                        {stats.sections?.personnel?.main_body ?? 133}
                                    </div>
                                    <div className="text-[9px] text-slate-500 font-semibold uppercase">In SL (Pending)</div>
                                </div>

                                <Link 
                                    href="/personnel"
                                    className="glass-button px-5 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 text-white hover:text-blue-300 self-stretch lg:self-auto justify-center"
                                >
                                    <span>Deployment Roll</span>
                                    <ExternalLink size={14} />
                                </Link>
                            </div>
                        </div>

                        {/* Deployment Progress Bar */}
                        <div className="mt-6 pt-6 border-t border-white/5 space-y-2 relative z-10">
                            <div className="flex justify-between items-center text-xs font-semibold">
                                <span className="text-slate-400 flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>
                                    In-Theater Arrival: {stats.sections?.personnel?.advance ?? 45} / {stats.sections?.personnel?.total ?? 178}
                                </span>
                                <span className="text-emerald-400 font-mono font-bold">
                                    {(((stats.sections?.personnel?.advance ?? 45) / (stats.sections?.personnel?.total ?? 178)) * 100).toFixed(1)}% Deployed
                                </span>
                            </div>
                            <div className="w-full h-2.5 bg-black/50 rounded-full overflow-hidden border border-white/10 flex">
                                <div 
                                    className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-1000"
                                    style={{ width: `${(((stats.sections?.personnel?.advance ?? 45) / (stats.sections?.personnel?.total ?? 178)) * 100).toFixed(1)}%` }}
                                ></div>
                            </div>
                        </div>
                    </div>

                    {/* 8 Sector Command Matrix */}
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                                <Activity size={14} className="text-blue-400" /> Core Command Sectors (All 8 Modules)
                            </h3>
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Live Synchronized Telemetry</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                            {/* Sector 1: Personnel */}
                            <Link href="/personnel" className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(59,130,246,0.3)] border-blue-500/20 block">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                                    <Users size={80} className="text-blue-500" strokeWidth={1} />
                                </div>
                                <div className="flex flex-col h-full relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-10 h-10 flex items-center justify-center bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
                                            <Users size={20} strokeWidth={1.5} />
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1">
                                            Troops <ChevronRight size={10} />
                                        </span>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Personnel Strength</div>
                                        <div className="text-3xl font-black text-white tracking-tighter">
                                            {stats.sections?.personnel?.total || stats.total_officers || 178}
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-white/5 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-400">
                                            <span>Advance Party:</span>
                                            <span className="font-bold text-emerald-400">{stats.sections?.personnel?.advance ?? 45} (Haiti)</span>
                                        </div>
                                        <div className="flex justify-between text-slate-400">
                                            <span>Main Body:</span>
                                            <span className="font-bold text-amber-400">{stats.sections?.personnel?.main_body ?? 133} (SL)</span>
                                        </div>
                                    </div>
                                </div>
                            </Link>

                            {/* Sector 2: Armory */}
                            <Link href="/armory" className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(239,68,68,0.2)] border-red-500/20 block">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                                    <Crosshair size={80} className="text-red-500" strokeWidth={1} />
                                </div>
                                <div className="flex flex-col h-full relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-10 h-10 flex items-center justify-center bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
                                            <Crosshair size={20} strokeWidth={1.5} />
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 flex items-center gap-1">
                                            Armory <ChevronRight size={10} />
                                        </span>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Weapons & Munitions</div>
                                        <div className="text-3xl font-black text-white tracking-tighter">
                                            {stats.sections?.armory?.total || stats.total_weapons || 229}
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-white/5 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-400">
                                            <span>Depot Available:</span>
                                            <span className="font-bold text-emerald-400">{stats.sections?.armory?.available ?? 229}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-400">
                                            <span>Field Issued:</span>
                                            <span className="font-bold text-slate-200">{stats.sections?.armory?.issued ?? 0}</span>
                                        </div>
                                    </div>
                                </div>
                            </Link>

                            {/* Sector 3: Vehicles */}
                            <Link href="/vehicles" className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(245,158,11,0.2)] border-amber-500/20 block">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                                    <CarFront size={80} className="text-amber-500" strokeWidth={1} />
                                </div>
                                <div className="flex flex-col h-full relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-10 h-10 flex items-center justify-center bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                                            <CarFront size={20} strokeWidth={1.5} />
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                                            Fleet <ChevronRight size={10} />
                                        </span>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Tactical Vehicles</div>
                                        <div className="text-3xl font-black text-white tracking-tighter">
                                            {stats.sections?.vehicles?.total || stats.total_vehicles || 39}
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-white/5 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-400">
                                            <span>Operational:</span>
                                            <span className="font-bold text-emerald-400">{stats.sections?.vehicles?.operational ?? 0}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-400">
                                            <span>Workshop / Maint:</span>
                                            <span className="font-bold text-amber-400">{stats.sections?.vehicles?.maintenance ?? 39}</span>
                                        </div>
                                    </div>
                                </div>
                            </Link>

                            {/* Sector 4: Generators */}
                            <Link href="/generators" className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(234,179,8,0.2)] border-yellow-500/20 block">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                                    <Zap size={80} className="text-yellow-500" strokeWidth={1} />
                                </div>
                                <div className="flex flex-col h-full relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-10 h-10 flex items-center justify-center bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-yellow-400">
                                            <Zap size={20} strokeWidth={1.5} />
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 flex items-center gap-1">
                                            Power <ChevronRight size={10} />
                                        </span>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Base Power Grid</div>
                                        <div className="text-3xl font-black text-white tracking-tighter">
                                            {stats.sections?.generators?.operational ?? 9}
                                            <span className="text-lg text-slate-500 font-normal"> / {stats.sections?.generators?.total ?? 9}</span>
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-white/5 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-400">
                                            <span>Grid Status:</span>
                                            <span className="font-bold text-emerald-400">100% Operational</span>
                                        </div>
                                        <div className="flex justify-between text-slate-400">
                                            <span>Running Hours:</span>
                                            <span className="font-bold text-yellow-400">{stats.sections?.generators?.total_running_hours ?? 0} hrs</span>
                                        </div>
                                    </div>
                                </div>
                            </Link>

                            {/* Sector 5: Communications */}
                            <Link href="/communication" className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(139,92,246,0.2)] border-violet-500/20 block">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                                    <Radio size={80} className="text-violet-500" strokeWidth={1} />
                                </div>
                                <div className="flex flex-col h-full relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-10 h-10 flex items-center justify-center bg-violet-500/10 border border-violet-500/20 rounded-xl text-violet-400">
                                            <Radio size={20} strokeWidth={1.5} />
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20 flex items-center gap-1">
                                            Signals <ChevronRight size={10} />
                                        </span>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Signal Comms Assets</div>
                                        <div className="text-3xl font-black text-white tracking-tighter">
                                            {stats.sections?.communication?.total || stats.total_comm_items || 293}
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-white/5 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-400">
                                            <span>In Depot:</span>
                                            <span className="font-bold text-emerald-400">{stats.sections?.communication?.available ?? 287}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-400">
                                            <span>Issued:</span>
                                            <span className="font-bold text-violet-400">{stats.sections?.communication?.issued ?? 6}</span>
                                        </div>
                                    </div>
                                </div>
                            </Link>

                            {/* Sector 6: Fuel Depot */}
                            <Link href="/fuel" className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(16,185,129,0.2)] border-emerald-500/20 block">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                                    <Fuel size={80} className="text-emerald-500" strokeWidth={1} />
                                </div>
                                <div className="flex flex-col h-full relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-10 h-10 flex items-center justify-center bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
                                            <Fuel size={20} strokeWidth={1.5} />
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                                            Fuel <ChevronRight size={10} />
                                        </span>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Fuel Station Depot</div>
                                        <div className="text-3xl font-black text-white tracking-tighter">
                                            {stats.sections?.fuel?.total_remaining ?? 0}
                                            <span className="text-sm font-bold text-slate-500"> L</span>
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-white/5 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-400">
                                            <span>Active Lots:</span>
                                            <span className="font-bold text-emerald-400">{stats.sections?.fuel?.active_lots ?? 0} lots</span>
                                        </div>
                                        <div className="flex justify-between text-slate-400">
                                            <span>Disbursed:</span>
                                            <span className="font-bold text-slate-200">{stats.sections?.fuel?.total_disbursed ?? 0} L</span>
                                        </div>
                                    </div>
                                </div>
                            </Link>

                            {/* Sector 7: Mess & Rations */}
                            <Link href="/mess" className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(249,115,22,0.2)] border-orange-500/20 block">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                                    <Utensils size={80} className="text-orange-500" strokeWidth={1} />
                                </div>
                                <div className="flex flex-col h-full relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-10 h-10 flex items-center justify-center bg-orange-500/10 border border-orange-500/20 rounded-xl text-orange-400">
                                            <Utensils size={20} strokeWidth={1.5} />
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20 flex items-center gap-1">
                                            Mess <ChevronRight size={10} />
                                        </span>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Mess & Food Rations</div>
                                        <div className="text-3xl font-black text-white tracking-tighter">
                                            {(stats.sections?.mess?.sl_total ?? 0) + (stats.sections?.mess?.un_total ?? 0)}
                                            <span className="text-sm font-bold text-slate-500"> Items</span>
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-white/5 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-400">
                                            <span>SL Contingent:</span>
                                            <span className="font-bold text-orange-400">{stats.sections?.mess?.sl_in_stock ?? 0}/{stats.sections?.mess?.sl_total ?? 0} In Stock</span>
                                        </div>
                                        <div className="flex justify-between text-slate-400">
                                            <span>UN Standard:</span>
                                            <span className="font-bold text-amber-300">{stats.sections?.mess?.un_in_stock ?? 0}/{stats.sections?.mess?.un_total ?? 0} Active</span>
                                        </div>
                                    </div>
                                </div>
                            </Link>

                            {/* Sector 8: Logistics */}
                            <Link href="/logistics" className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(6,182,212,0.2)] border-cyan-500/20 block">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                                    <Package size={80} className="text-cyan-500" strokeWidth={1} />
                                </div>
                                <div className="flex flex-col h-full relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-10 h-10 flex items-center justify-center bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
                                            <Package size={20} strokeWidth={1.5} />
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center gap-1">
                                            Stores <ChevronRight size={10} />
                                        </span>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Logistics Quartermaster</div>
                                        <div className="text-3xl font-black text-white tracking-tighter">
                                            {stats.sections?.logistics?.total_items ?? 25}
                                            <span className="text-sm font-bold text-slate-500"> Types</span>
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-white/5 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-400">
                                            <span>Depot Holdings:</span>
                                            <span className="font-bold text-cyan-400">Audited & Active</span>
                                        </div>
                                        <div className="flex justify-between text-slate-400">
                                            <span>Open Requests:</span>
                                            <span className="font-bold text-slate-200">{stats.sections?.logistics?.active_issues ?? 0}</span>
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        </div>
                    </div>

                    {/* Tactical Visual Analytics & Interactive Charts */}
                    <CommandAnalyticsCharts stats={stats} />

                    {/* Dual Operation Panels: Activity Log & Fast Command Launchpad */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Live Cross-Sector Activity Stream */}
                        <div className="lg:col-span-2 glass-panel rounded-3xl p-6 md:p-8 border border-white/10">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
                                    <Activity size={14} className="text-emerald-400 animate-pulse" /> Live Multi-Sector Operations Stream
                                </h3>
                                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Real-time Feeds</span>
                            </div>

                            {stats.recent_activity && stats.recent_activity.length > 0 ? (
                                <div className="space-y-3">
                                    {stats.recent_activity.map((act, idx) => (
                                        <div key={idx} className="flex items-center justify-between bg-black/40 hover:bg-white/[0.04] p-4 rounded-2xl border border-white/5 transition-all">
                                            <div className="flex items-center gap-4 min-w-0">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                                    act.section === 'Personnel' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                                                    act.section === 'Mess & Rations' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                                                    act.section === 'Fuel Station' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                                    'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                                                }`}>
                                                    {act.section === 'Personnel' && <Users size={16} />}
                                                    {act.section === 'Mess & Rations' && <Utensils size={16} />}
                                                    {act.section === 'Fuel Station' && <Fuel size={16} />}
                                                    {!['Personnel', 'Mess & Rations', 'Fuel Station'].includes(act.section) && <Activity size={16} />}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-sm font-semibold text-white truncate">{act.title}</div>
                                                    <div className="text-xs text-slate-400 truncate">{act.description}</div>
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0 ml-4">
                                                <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider mb-1 ${
                                                    act.section === 'Personnel' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                                                    act.section === 'Mess & Rations' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                                                    'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                                }`}>
                                                    {act.section}
                                                </span>
                                                <div className="text-[10px] text-slate-500 font-mono">{act.date}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-slate-500 text-xs font-semibold uppercase tracking-wider bg-black/20 rounded-2xl border border-dashed border-white/5">
                                    No immediate transactions logged. System telemetry nominal across all sectors.
                                </div>
                            )}
                        </div>

                        {/* High Command Rapid Navigation Launchpad */}
                        <div className="glass-panel rounded-3xl p-6 md:p-8 border border-white/10 space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
                                    <Building2 size={14} className="text-blue-400" /> Command Launchpad
                                </h3>
                                <span className="text-[10px] font-bold text-slate-500 uppercase">Direct Access</span>
                            </div>
                            <p className="text-[11px] text-slate-400">One-click fast routing to all command divisions:</p>

                            <div className="grid grid-cols-1 gap-2 pt-2">
                                {[
                                    { label: 'Personnel & Nominal Roll', path: '/personnel', icon: Users, color: 'text-blue-400 hover:border-blue-500/40' },
                                    { label: 'Tactical Duty Roster', path: '/duty-roster', icon: Clock, color: 'text-teal-400 hover:border-teal-500/40' },
                                    { label: 'Weapons & Armory Depot', path: '/armory', icon: Crosshair, color: 'text-red-400 hover:border-red-500/40' },
                                    { label: 'Motor Transport Fleet', path: '/vehicles', icon: CarFront, color: 'text-amber-400 hover:border-amber-500/40' },
                                    { label: 'Power Grid & Generators', path: '/generators', icon: Zap, color: 'text-yellow-400 hover:border-yellow-500/40' },
                                    { label: 'Signal Communications', path: '/communication', icon: Radio, color: 'text-violet-400 hover:border-violet-500/40' },
                                    { label: 'Fuel Station & Depots', path: '/fuel', icon: Fuel, color: 'text-emerald-400 hover:border-emerald-500/40' },
                                    { label: 'Mess & Food Rations', path: '/mess', icon: Utensils, color: 'text-orange-400 hover:border-orange-500/40' },
                                    { label: 'Logistics Quartermaster', path: '/logistics', icon: Package, color: 'text-cyan-400 hover:border-cyan-500/40' },
                                    { label: 'Access & User Accounts', path: '/users', icon: ShieldCheck, color: 'text-indigo-400 hover:border-indigo-500/40' },
                                ].map((sec, i) => {
                                    const IconComponent = sec.icon;
                                    return (
                                        <Link
                                            key={i}
                                            href={sec.path}
                                            className={`flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5 ${sec.color} hover:bg-white/[0.04] transition-all group`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <IconComponent size={16} />
                                                <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors">{sec.label}</span>
                                            </div>
                                            <ChevronRight size={14} className="text-slate-600 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Global Search Section */}
            <div className="glass-panel rounded-3xl p-8 md:p-10 relative overflow-hidden group border-blue-500/10 hover:border-blue-500/30 transition-colors duration-500">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
                
                <h2 className="text-[11px] font-black text-blue-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-3 relative z-10">
                    <Search size={14} strokeWidth={2.5} /> Database Query Terminal
                </h2>
                
                <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 relative z-10">
                    <div className="relative flex-1">
                        <div className="absolute inset-y-0 left-0 flex items-center pl-6 pointer-events-none text-slate-500">
                            <Search size={18} strokeWidth={2} />
                        </div>
                        <input
                            type="text"
                            placeholder="Enter Subject Identifier..."
                            value={searchId}
                            onChange={(e) => setSearchId(e.target.value)}
                            className="w-full pl-14 pr-6 py-5 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm tracking-wide font-medium shadow-inner"
                        />
                    </div>
                    <button 
                        type="submit" 
                        disabled={loading}
                        className="glass-button px-10 py-5 rounded-2xl font-bold tracking-[0.1em] text-xs uppercase flex items-center justify-center gap-3"
                    >
                        {loading ? <><Loader2 className="animate-spin" size={16}/> Processing</> : 'Execute Query'}
                    </button>
                </form>

                {error && (
                    <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold tracking-wider uppercase flex items-center gap-3 animate-in fade-in">
                        <AlertCircle size={16} /> {error}
                    </div>
                )}
            </div>

            {/* Queried Officer Details View */}
            {officerData && (
                <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="flex flex-col md:flex-row md:items-center justify-between p-8 rounded-3xl glass-panel border border-white/10">
                        <div className="flex items-center gap-6">
                            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/5 border border-white/10 flex items-center justify-center text-blue-400">
                                <Users size={32} />
                            </div>
                            <div>
                                <h2 className="text-3xl font-black text-white tracking-tight">{officerData.officer.name}</h2>
                                <div className="flex items-center gap-3 mt-2">
                                    <span className="text-[10px] font-bold tracking-[0.2em] text-blue-400 uppercase">{officerData.officer.rank}</span>
                                    <span className="w-1 h-1 rounded-full bg-slate-600"></span>
                                    <span className="text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase font-mono">{officerData.officer.service_number}</span>
                                </div>
                            </div>
                        </div>
                        <div className="mt-6 md:mt-0">
                            {officerData.officer.on_leave ? (
                                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 font-bold uppercase text-[9px] tracking-[0.2em]">
                                    <AlertCircle size={12} strokeWidth={2.5} /> On Leave
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 font-bold uppercase text-[9px] tracking-[0.2em]">
                                    <ShieldCheck size={12} strokeWidth={2.5} /> Active Duty
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {/* Duty Info Panel */}
                        <div className="glass-panel rounded-3xl p-8 hover:bg-white/[0.03] transition-colors duration-500">
                            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-8 flex items-center gap-3">
                                <div className="p-1.5 rounded-md bg-blue-500/10 text-blue-400"><MapPin size={12} strokeWidth={2.5}/></div> 
                                Deployment Status
                            </h3>
                            <div className="space-y-6">
                                <div>
                                    <p className="text-[9px] text-slate-600 uppercase tracking-[0.2em] font-bold mb-1">Current Assignment</p>
                                    <p className="text-base font-semibold text-slate-200">{officerData.officer.current_duty || 'Unassigned'}</p>
                                </div>
                                <div>
                                    <p className="text-[9px] text-slate-600 uppercase tracking-[0.2em] font-bold mb-1">Designated Coordinates</p>
                                    <p className="text-base font-semibold text-slate-200">{officerData.officer.current_location || 'Classified'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Assigned Weapons Panel */}
                        <div className="glass-panel rounded-3xl p-8 hover:bg-white/[0.03] transition-colors duration-500">
                            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-8 flex items-center gap-3">
                                <div className="p-1.5 rounded-md bg-red-500/10 text-red-400"><Crosshair size={12} strokeWidth={2.5}/></div> 
                                Armory Issued
                            </h3>
                            {officerData.weapons.length === 0 ? (
                                <div className="text-[10px] font-bold tracking-widest text-slate-600 uppercase">No registered firearms.</div>
                            ) : (
                                <ul className="space-y-3">
                                    {officerData.weapons.map(w => (
                                        <li key={w.id} className="flex items-center justify-between p-4 rounded-2xl bg-black/40 border border-white/5">
                                            <div>
                                                <div className="text-sm font-semibold text-slate-200">{w.type}</div>
                                                <div className="text-[10px] text-slate-500 font-mono tracking-widest mt-1">S/N: {w.serial_number}</div>
                                            </div>
                                            <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,1)] animate-pulse"></div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* Assigned Communication Gear Panel */}
                        <div className="glass-panel rounded-3xl p-8 hover:bg-white/[0.03] transition-colors duration-500">
                            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-8 flex items-center gap-3">
                                <div className="p-1.5 rounded-md bg-violet-500/10 text-violet-400"><Radio size={12} strokeWidth={2.5}/></div> 
                                Communication Equipment
                            </h3>
                            {(!officerData.communication_items || officerData.communication_items.length === 0) ? (
                                <div className="text-[10px] font-bold tracking-widest text-slate-600 uppercase">No communication items issued.</div>
                            ) : (
                                <ul className="space-y-3">
                                    {officerData.communication_items.map(c => (
                                        <li key={c.id} className="flex items-center justify-between p-4 rounded-2xl bg-black/40 border border-white/5">
                                            <div>
                                                <div className="text-sm font-semibold text-slate-200">{c.name}</div>
                                                <div className="text-[10px] text-violet-400 font-mono font-bold tracking-widest mt-1">S/N: {c.serial_number}</div>
                                                <div className="text-[9px] text-slate-500 uppercase mt-0.5">{c.category}</div>
                                            </div>
                                            <div className="w-1.5 h-1.5 rounded-full bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,1)] animate-pulse"></div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* Assigned Vehicles Panel */}
                        <div className="glass-panel rounded-3xl p-8 hover:bg-white/[0.03] transition-colors duration-500">
                            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-8 flex items-center gap-3">
                                <div className="p-1.5 rounded-md bg-amber-500/10 text-amber-400"><CarFront size={12} strokeWidth={2.5}/></div> 
                                Motorcade
                            </h3>
                            {officerData.vehicles.length === 0 ? (
                                <div className="text-[10px] font-bold tracking-widest text-slate-600 uppercase">No assigned transport.</div>
                            ) : (
                                <ul className="space-y-3">
                                    {officerData.vehicles.map(v => (
                                        <li key={v.id} className="flex items-center justify-between p-4 rounded-2xl bg-black/40 border border-white/5">
                                            <div>
                                                <div className="text-sm font-bold text-slate-200 font-mono tracking-wide">{v.vehicle_number}</div>
                                                <div className={`text-[9px] uppercase tracking-[0.2em] font-bold mt-1 ${v.status === 'active' ? 'text-emerald-500' : 'text-amber-500'}`}>
                                                    [{v.status}]
                                                </div>
                                            </div>
                                            <CarFront size={16} className="text-slate-600" strokeWidth={1.5} />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* Logistics Items Panel */}
                        <div className="glass-panel rounded-3xl p-8 md:col-span-2 xl:col-span-3 hover:bg-white/[0.03] transition-colors duration-500 border-t border-t-white/10 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-1/3 h-[1px] bg-gradient-to-l from-indigo-500 to-transparent"></div>
                            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-8 flex items-center gap-3">
                                <div className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-400"><Package size={12} strokeWidth={2.5}/></div> 
                                Tactical Assets (Logistics)
                            </h3>
                            {officerData.temporary_items.length === 0 ? (
                                <div className="text-[10px] font-bold tracking-widest text-slate-600 uppercase">No temporary gear logged.</div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {officerData.temporary_items.map(t => (
                                        <div key={t.id} className="flex items-center gap-4 p-4 rounded-2xl bg-black/40 border border-white/5 transition-transform hover:scale-[1.02]">
                                            <div className="w-10 h-10 rounded-xl bg-indigo-500/5 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-sm shadow-[inset_0_0_10px_rgba(99,102,241,0.1)]">
                                                ×{t.quantity}
                                            </div>
                                            <div className="text-sm font-semibold text-slate-300 tracking-wide">{t.logistic_item?.name || 'Asset'}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    
                    <button 
                        onClick={() => setOfficerData(null)}
                        className="mt-8 text-[10px] font-bold tracking-[0.2em] uppercase text-slate-500 hover:text-white transition-colors flex items-center gap-2 px-4 py-2"
                    >
                        &larr; Return to Dashboard
                    </button>
                </div>
            )}
        </div>
    );
}
