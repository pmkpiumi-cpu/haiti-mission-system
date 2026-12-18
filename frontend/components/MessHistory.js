'use client';
import { useState, useEffect, useMemo } from 'react';
import { 
    Calendar, Filter, Download, BarChart3, List, Layers, Search, 
    ChevronDown, ChevronRight, Clock, TrendingDown, RefreshCw, 
    FileSpreadsheet, Sparkles, CheckCircle2, Utensils, Package, 
    Box, CalendarRange, ArrowUpDown, ChevronLeft,
    Edit2, Trash2, KeyRound, Eye, EyeOff, AlertCircle, AlertTriangle, X, Loader2
} from 'lucide-react';
import api from '@/lib/axios';
import { useAlert } from '@/components/AlertProvider';

export default function MessHistory({ onBackToInventory, onOpenMatrix }) {
    const { showAlert } = useAlert();

    // Edit Consumption History Modal State
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedIssue, setSelectedIssue] = useState(null);
    const [editForm, setEditForm] = useState({
        quantity: '',
        issued_date: '',
        notes: '',
        admin_password: '',
    });
    const [savingEdit, setSavingEdit] = useState(false);
    const [editError, setEditError] = useState('');
    const [showAdminPassword, setShowAdminPassword] = useState(false);

    // Delete Consumption History Modal State
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [issueToDelete, setIssueToDelete] = useState(null);
    const [deleteAdminPassword, setDeleteAdminPassword] = useState('');
    const [deletingIssue, setDeletingIssue] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [showDeleteAdminPassword, setShowDeleteAdminPassword] = useState(false);

    const openEditModal = (issue, parentItem = null) => {
        const item = issue.item || parentItem || {};
        setSelectedIssue({ ...issue, item });
        setEditForm({
            quantity: issue.quantity !== undefined ? Number(issue.quantity) : '',
            issued_date: issue.issued_date ? String(issue.issued_date).split('T')[0] : '',
            notes: issue.notes || '',
            admin_password: '',
        });
        setEditError('');
        setShowAdminPassword(false);
        setIsEditModalOpen(true);
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!selectedIssue) return;
        if (!editForm.admin_password) {
            setEditError('Super Admin Password is required to authorize editing.');
            return;
        }

        setSavingEdit(true);
        setEditError('');
        try {
            const res = await api.put(`/ration-history/${selectedIssue.id}`, editForm);
            setIsEditModalOpen(false);
            setSelectedIssue(null);
            await fetchHistory();
            showAlert(res.data?.message || 'Consumption record updated successfully and stock adjusted.', 'success');
        } catch (err) {
            setEditError(err.response?.data?.message || 'Failed to update consumption record. Please verify password.');
        } finally {
            setSavingEdit(false);
        }
    };

    const openDeleteModal = (issue, parentItem = null) => {
        const item = issue.item || parentItem || {};
        setIssueToDelete({ ...issue, item });
        setDeleteAdminPassword('');
        setDeleteError('');
        setShowDeleteAdminPassword(false);
        setIsDeleteModalOpen(true);
    };

    const handleDeleteSubmit = async (e) => {
        e.preventDefault();
        if (!issueToDelete) return;
        if (!deleteAdminPassword) {
            setDeleteError('Super Admin Password is required to delete this record.');
            return;
        }

        setDeletingIssue(true);
        setDeleteError('');
        try {
            const res = await api.delete(`/ration-history/${issueToDelete.id}`, {
                data: { admin_password: deleteAdminPassword }
            });
            setIsDeleteModalOpen(false);
            setIssueToDelete(null);
            await fetchHistory();
            showAlert(res.data?.message || 'Consumption record deleted successfully and stock restored.', 'success');
        } catch (err) {
            setDeleteError(err.response?.data?.message || 'Failed to delete record. Please check password.');
        } finally {
            setDeletingIssue(false);
        }
    };
    const [issues, setIssues] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [viewMode, setViewMode] = useState('item'); // 'item' | 'date' | 'weekly' | 'monthly'
    
    // Date Filters
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [datePreset, setDatePreset] = useState('all'); // 'all' | 'nov2026' | 'last7' | 'last30' | 'custom'

    // Accordion / Expanded states
    const [expandedGroups, setExpandedGroups] = useState({});

    // Fetch Issues History from backend
    const fetchHistory = async () => {
        setLoading(true);
        try {
            const params = {};
            if (startDate) params.start_date = startDate;
            if (endDate) params.end_date = endDate;
            if (selectedCategory !== 'All') params.category = selectedCategory;

            const res = await api.get('/ration-history', { params });
            setIssues(res.data || []);
        } catch (error) {
            console.error('Failed to fetch ration history:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, [selectedCategory, startDate, endDate]);

    // Handle Quick Date Presets
    const handlePresetChange = (preset) => {
        setDatePreset(preset);
        const today = new Date();
        
        if (preset === 'all') {
            setStartDate('');
            setEndDate('');
        } else if (preset === 'nov2026') {
            setStartDate('2026-11-01');
            setEndDate('2026-11-30');
        } else if (preset === 'deductionPeriod') {
            setStartDate('2026-11-05');
            setEndDate('2026-11-14');
        } else if (preset === 'last7') {
            const past7 = new Date();
            past7.setDate(today.getDate() - 7);
            setStartDate(past7.toISOString().split('T')[0]);
            setEndDate(today.toISOString().split('T')[0]);
        } else if (preset === 'last30') {
            const past30 = new Date();
            past30.setDate(today.getDate() - 30);
            setStartDate(past30.toISOString().split('T')[0]);
            setEndDate(today.toISOString().split('T')[0]);
        }
    };

    // Toggle expand state for item / date / week / month accordions
    const toggleGroup = (key) => {
        setExpandedGroups(prev => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    // Expand / Collapse all
    const expandAll = (allKeys) => {
        const next = {};
        allKeys.forEach(k => { next[k] = true; });
        setExpandedGroups(next);
    };

    const collapseAll = () => {
        setExpandedGroups({});
    };

    // Filtered Issues by Search Query
    const filteredIssues = useMemo(() => {
        if (!searchQuery.trim()) return issues;
        const q = searchQuery.toLowerCase().trim();
        return issues.filter(issue => {
            const itemName = issue.item?.name?.toLowerCase() || '';
            const itemCode = (issue.item?.item_code || issue.item?.slrs_code || '').toLowerCase();
            const itemCat = issue.item?.category?.toLowerCase() || '';
            const itemSub = issue.item?.sub_category?.toLowerCase() || '';
            const notes = issue.notes?.toLowerCase() || '';
            const date = issue.issued_date || '';
            return itemName.includes(q) || itemCode.includes(q) || itemCat.includes(q) || itemSub.includes(q) || notes.includes(q) || date.includes(q);
        });
    }, [issues, searchQuery]);

    // Summary Statistics
    const stats = useMemo(() => {
        const totalRecords = filteredIssues.length;
        const totalQty = filteredIssues.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
        
        // Unique items count
        const uniqueItems = new Set(filteredIssues.map(i => i.ration_item_id)).size;
        
        // Find top consumed item
        const itemTotals = {};
        filteredIssues.forEach(i => {
            const name = i.item?.name || 'Unknown';
            itemTotals[name] = (itemTotals[name] || 0) + Number(i.quantity || 0);
        });
        
        let topItem = { name: 'None', quantity: 0 };
        for (const [name, qty] of Object.entries(itemTotals)) {
            if (qty > topItem.quantity) {
                topItem = { name, quantity: qty };
            }
        }

        // Active Date range
        const dates = filteredIssues.map(i => i.issued_date).filter(Boolean).sort();
        const dateRangeStr = dates.length > 0 
            ? `${dates[0]} → ${dates[dates.length - 1]}`
            : 'No dates recorded';

        return {
            totalRecords,
            totalQty: totalQty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            uniqueItems,
            topItem,
            dateRangeStr
        };
    }, [filteredIssues]);

    // 1. GROUP BY ITEM
    const itemsGrouped = useMemo(() => {
        const map = {};
        filteredIssues.forEach(issue => {
            const id = issue.ration_item_id || 'unknown';
            if (!map[id]) {
                map[id] = {
                    id,
                    item_code: issue.item?.item_code || issue.item?.slrs_code || '',
                    name: issue.item?.name || 'Unknown Item',
                    category: issue.item?.category || 'General',
                    sub_category: issue.item?.sub_category || '',
                    unit: issue.item?.unit || 'Units',
                    currentStock: issue.item?.stock_level ?? 0,
                    totalIssued: 0,
                    issueCount: 0,
                    records: []
                };
            }
            map[id].totalIssued += Number(issue.quantity || 0);
            map[id].issueCount += 1;
            map[id].records.push(issue);
        });

        // Sort by totalIssued descending
        return Object.values(map).sort((a, b) => b.totalIssued - a.totalIssued);
    }, [filteredIssues]);

    // 2. GROUP BY DATE (Daily)
    const datesGrouped = useMemo(() => {
        const map = {};
        filteredIssues.forEach(issue => {
            const date = issue.issued_date || 'No Date';
            if (!map[date]) {
                map[date] = {
                    date,
                    totalQuantity: 0,
                    itemsCount: 0,
                    records: []
                };
            }
            map[date].totalQuantity += Number(issue.quantity || 0);
            map[date].itemsCount += 1;
            map[date].records.push(issue);
        });

        // Sort by date descending
        return Object.values(map).sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [filteredIssues]);

    // 3. GROUP BY WEEK
    const weeksGrouped = useMemo(() => {
        const map = {};
        
        filteredIssues.forEach(issue => {
            if (!issue.issued_date) return;
            const d = new Date(issue.issued_date + 'T00:00:00');
            const day = d.getDay();
            const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
            const monday = new Date(d.setDate(diff));
            const sunday = new Date(monday);
            sunday.setDate(monday.getDate() + 6);

            const monStr = monday.toISOString().split('T')[0];
            const sunStr = sunday.toISOString().split('T')[0];
            const weekKey = `${monStr}_${sunStr}`;

            if (!map[weekKey]) {
                const label = `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
                map[weekKey] = {
                    weekKey,
                    label,
                    startDate: monStr,
                    endDate: sunStr,
                    totalQuantity: 0,
                    records: [],
                    itemsMap: {}
                };
            }

            map[weekKey].totalQuantity += Number(issue.quantity || 0);
            map[weekKey].records.push(issue);

            const itemName = issue.item?.name || 'Unknown';
            const unit = issue.item?.unit || '';
            const itemCode = issue.item?.item_code || issue.item?.slrs_code || '';
            if (!map[weekKey].itemsMap[itemName]) {
                map[weekKey].itemsMap[itemName] = { name: itemName, item_code: itemCode, unit, total: 0 };
            }
            map[weekKey].itemsMap[itemName].total += Number(issue.quantity || 0);
        });

        return Object.values(map).sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
    }, [filteredIssues]);

    // 4. GROUP BY MONTH
    const monthsGrouped = useMemo(() => {
        const map = {};
        
        filteredIssues.forEach(issue => {
            if (!issue.issued_date) return;
            const d = new Date(issue.issued_date + 'T00:00:00');
            const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

            if (!map[monthKey]) {
                const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                map[monthKey] = {
                    monthKey,
                    label,
                    year: d.getFullYear(),
                    month: d.getMonth() + 1,
                    totalQuantity: 0,
                    records: [],
                    itemsMap: {},
                    categoryTotals: {}
                };
            }

            map[monthKey].totalQuantity += Number(issue.quantity || 0);
            map[monthKey].records.push(issue);

            const itemName = issue.item?.name || 'Unknown';
            const unit = issue.item?.unit || '';
            const category = issue.item?.category || 'General';
            const itemCode = issue.item?.item_code || issue.item?.slrs_code || '';

            if (!map[monthKey].itemsMap[itemName]) {
                map[monthKey].itemsMap[itemName] = { name: itemName, item_code: itemCode, unit, category, total: 0 };
            }
            map[monthKey].itemsMap[itemName].total += Number(issue.quantity || 0);

            map[monthKey].categoryTotals[category] = (map[monthKey].categoryTotals[category] || 0) + Number(issue.quantity || 0);
        });

        return Object.values(map).sort((a, b) => b.monthKey.localeCompare(a.monthKey));
    }, [filteredIssues]);

    // Export CSV
    const exportCSV = () => {
        if (filteredIssues.length === 0) return;

        const headers = ['Issue ID', 'Date', 'SLRS Code', 'Item Name', 'Category', 'Sub Category', 'Quantity Issued', 'Unit', 'Remaining Stock', 'Notes'];
        const rows = filteredIssues.map(i => [
            i.id,
            i.issued_date || '',
            `"${(i.item?.item_code || i.item?.slrs_code || '').replace(/"/g, '""')}"`,
            `"${(i.item?.name || '').replace(/"/g, '""')}"`,
            `"${(i.item?.category || '').replace(/"/g, '""')}"`,
            `"${(i.item?.sub_category || '').replace(/"/g, '""')}"`,
            Number(i.quantity || 0).toFixed(2),
            `"${(i.item?.unit || '').replace(/"/g, '""')}"`,
            Number(i.item?.stock_level || 0).toFixed(2),
            `"${(i.notes || '').replace(/"/g, '""')}"`
        ]);

        const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `Ration_Issues_History_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* TOP HEADER & NAVIGATION */}
            <div className="glass-panel rounded-3xl p-6 border-b-0 border-r-0 border-l-amber-500/30 flex flex-col xl:flex-row xl:items-center justify-between gap-6 shadow-2xl relative overflow-hidden">
                <div className="absolute -right-20 -top-20 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

                <div className="flex items-center gap-5 relative z-10">
                    <button 
                        onClick={onBackToInventory}
                        className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all group flex items-center justify-center"
                        title="Back to Rations Inventory"
                    >
                        <ChevronLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                    </button>

                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.2)]">
                        <Clock size={28} strokeWidth={1.75} />
                    </div>

                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl xl:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-amber-200 tracking-tight">
                                Ration Consumption History
                            </h1>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                Analytics
                            </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                            <span>Historical logs, FIFO batch deductions & distribution timeline</span>
                        </p>
                    </div>
                </div>

                {/* VIEW MODE TOGGLE PILLS */}
                <div className="flex flex-wrap items-center gap-3 relative z-10">
                    <div className="flex p-1.5 glass-panel rounded-2xl border-white/10 bg-black/40">
                        <button
                            onClick={() => setViewMode('item')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black tracking-wide transition-all ${
                                viewMode === 'item'
                                    ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <Package size={14} />
                            By Item
                        </button>
                        <button
                            onClick={() => setViewMode('date')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black tracking-wide transition-all ${
                                viewMode === 'date'
                                    ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <Calendar size={14} />
                            Daily Log
                        </button>
                        <button
                            onClick={() => setViewMode('weekly')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black tracking-wide transition-all ${
                                viewMode === 'weekly'
                                    ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <BarChart3 size={14} />
                            Weekly
                        </button>
                        <button
                            onClick={() => setViewMode('monthly')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black tracking-wide transition-all ${
                                viewMode === 'monthly'
                                    ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <CalendarRange size={14} />
                            Monthly
                        </button>
                    </div>

                    {onOpenMatrix && (
                        <button
                            onClick={onOpenMatrix}
                            className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500/25 font-bold text-xs transition-all shadow-sm cursor-pointer"
                            title="Open SLRS Daily Consumption Matrix (A4 Landscape Print)"
                        >
                            <FileSpreadsheet size={16} />
                            A4 Daily Matrix
                        </button>
                    )}

                    <button
                        onClick={exportCSV}
                        disabled={filteredIssues.length === 0}
                        className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 font-bold text-xs transition-all disabled:opacity-40 cursor-pointer"
                        title="Download Filtered Data as CSV"
                    >
                        <Download size={16} />
                        Export CSV
                    </button>
                </div>
            </div>

            {/* OVERVIEW STATS CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-amber-500 bg-gradient-to-b from-amber-500/[0.05] to-transparent">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                        <span className="text-[10px] font-black uppercase tracking-widest">Total Issued Records</span>
                        <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400"><Clock size={16} /></div>
                    </div>
                    <div className="text-3xl font-black text-white font-mono">{stats.totalRecords}</div>
                    <div className="text-[11px] text-slate-500 mt-1 font-medium">Recorded issue transactions</div>
                </div>

                <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-indigo-500 bg-gradient-to-b from-indigo-500/[0.05] to-transparent">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                        <span className="text-[10px] font-black uppercase tracking-widest">Total Quantity Issued</span>
                        <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400"><TrendingDown size={16} /></div>
                    </div>
                    <div className="text-3xl font-black text-indigo-300 font-mono">{stats.totalQty}</div>
                    <div className="text-[11px] text-slate-500 mt-1 font-medium">Aggregated units disbursed</div>
                </div>

                <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-emerald-500 bg-gradient-to-b from-emerald-500/[0.05] to-transparent">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                        <span className="text-[10px] font-black uppercase tracking-widest">Distinct Items Active</span>
                        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400"><Package size={16} /></div>
                    </div>
                    <div className="text-3xl font-black text-emerald-400 font-mono">{stats.uniqueItems}</div>
                    <div className="text-[11px] text-slate-500 mt-1 font-medium">Items with logged deductions</div>
                </div>

                <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-purple-500 bg-gradient-to-b from-purple-500/[0.05] to-transparent">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                        <span className="text-[10px] font-black uppercase tracking-widest">Top Issued Item</span>
                        <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400"><Sparkles size={16} /></div>
                    </div>
                    <div className="text-lg font-black text-purple-300 truncate font-mono">{stats.topItem.name}</div>
                    <div className="text-[11px] text-slate-400 mt-1 font-mono">
                        {stats.topItem.quantity.toLocaleString()} issued
                    </div>
                </div>
            </div>

            {/* FILTER & SEARCH BAR */}
            <div className="glass-panel rounded-3xl p-5 border-white/5 space-y-4">
                <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                    {/* Search Input */}
                    <div className="relative w-full lg:w-96">
                        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search by item name, SLRS code (e.g. SLRS-001), category..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-11 pr-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 text-xs focus:border-amber-500/50 focus:outline-none focus:ring-1 focus:ring-amber-500/50 transition-all"
                        />
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto custom-scrollbar pb-1 lg:pb-0">
                        {['All', 'Dry Rations', 'Fresh Rations', 'Spices', 'Mess Supplies'].map(cat => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                                    selectedCategory === cat
                                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                        : 'text-slate-400 hover:text-white bg-white/5 border border-transparent'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Quick Date Presets & Custom Date Pickers */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mr-1">Period:</span>
                        <button
                            onClick={() => handlePresetChange('all')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${datePreset === 'all' ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'}`}
                        >
                            All Time
                        </button>
                        <button
                            onClick={() => handlePresetChange('deductionPeriod')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${datePreset === 'deductionPeriod' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-400 hover:text-white'}`}
                        >
                            Nov 05 – Nov 14 (Special Period)
                        </button>
                        <button
                            onClick={() => handlePresetChange('nov2026')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${datePreset === 'nov2026' ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'}`}
                        >
                            November 2026
                        </button>
                        <button
                            onClick={() => handlePresetChange('last7')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${datePreset === 'last7' ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'}`}
                        >
                            Last 7 Days
                        </button>
                        <button
                            onClick={() => handlePresetChange('last30')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${datePreset === 'last30' ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'}`}
                        >
                            Last 30 Days
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Range:</span>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => { setStartDate(e.target.value); setDatePreset('custom'); }}
                            className="px-2.5 py-1 bg-black/40 border border-white/10 rounded-lg text-white text-[11px] focus:border-amber-500/50 outline-none"
                        />
                        <span className="text-slate-600">→</span>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => { setEndDate(e.target.value); setDatePreset('custom'); }}
                            className="px-2.5 py-1 bg-black/40 border border-white/10 rounded-lg text-white text-[11px] focus:border-amber-500/50 outline-none"
                        />
                        {(startDate || endDate) && (
                            <button
                                onClick={() => { setStartDate(''); setEndDate(''); setDatePreset('all'); }}
                                className="text-[10px] text-amber-400 hover:underline font-bold ml-1"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT AREA */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-24 glass-panel rounded-3xl border-white/5">
                    <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mb-4"></div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading consumption records...</p>
                </div>
            ) : filteredIssues.length === 0 ? (
                <div className="glass-panel rounded-3xl p-16 flex flex-col items-center justify-center text-center border-dashed border border-white/10">
                    <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center mb-4">
                        <Clock size={28} />
                    </div>
                    <h3 className="text-lg font-bold text-white mb-1">No Consumption Records Found</h3>
                    <p className="text-xs text-slate-400 max-w-md mb-6">
                        No issues found matching the selected filters. Change the date range or category filter to view other records.
                    </p>
                    <button
                        onClick={() => { setSearchQuery(''); setSelectedCategory('All'); handlePresetChange('all'); }}
                        className="px-5 py-2.5 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-300 font-bold text-xs hover:bg-amber-500/30 transition-all"
                    >
                        Reset All Filters
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {/* ACCORDION CONTROLS */}
                    <div className="flex items-center justify-between px-2 text-xs text-slate-400">
                        <span className="font-semibold">
                            Showing {filteredIssues.length} entries in <span className="text-amber-400 font-bold uppercase">{viewMode} view</span>
                        </span>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => {
                                    if (viewMode === 'item') expandAll(itemsGrouped.map(i => i.id));
                                    if (viewMode === 'date') expandAll(datesGrouped.map(d => d.date));
                                    if (viewMode === 'weekly') expandAll(weeksGrouped.map(w => w.weekKey));
                                    if (viewMode === 'monthly') expandAll(monthsGrouped.map(m => m.monthKey));
                                }}
                                className="hover:text-white font-medium transition-colors"
                            >
                                Expand All
                            </button>
                            <span>•</span>
                            <button onClick={collapseAll} className="hover:text-white font-medium transition-colors">
                                Collapse All
                            </button>
                        </div>
                    </div>

                    {/* 1. VIEW MODE: BY ITEM */}
                    {viewMode === 'item' && (
                        <div className="space-y-3">
                            {itemsGrouped.map(item => {
                                const isExpanded = !!expandedGroups[item.id];
                                return (
                                    <div key={item.id} className="glass-panel rounded-2xl border-white/5 overflow-hidden transition-all duration-300 hover:border-amber-500/20">
                                        <div 
                                            onClick={() => toggleGroup(item.id)}
                                            className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                                    <Package size={20} />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        {item.item_code && (
                                                            <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm" title="Sri Lanka Ration Scale Code">
                                                                {item.item_code}
                                                            </span>
                                                        )}
                                                        <h3 className="text-base font-black text-white">{item.name}</h3>
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/5 text-slate-400 border border-white/10 uppercase">
                                                            {item.category}
                                                        </span>
                                                        {item.sub_category && (
                                                            <span className="text-[9px] font-semibold text-amber-400/80">
                                                                {item.sub_category}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                                                        <span>{item.issueCount} issue events</span>
                                                        <span>•</span>
                                                        <span>Available Stock: <strong className="text-emerald-400 font-mono">{Number(item.currentStock).toLocaleString()} {item.unit}</strong></span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-6 justify-between md:justify-end">
                                                <div className="text-right">
                                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Deducted</div>
                                                    <div className="text-xl font-black text-amber-400 font-mono">
                                                        {Number(item.totalIssued).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                        <span className="text-xs font-bold text-amber-500/70 ml-1">{item.unit}</span>
                                                    </div>
                                                </div>
                                                <div className="p-2 rounded-xl bg-white/5 text-slate-400 group-hover:text-white transition-colors">
                                                    {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                                </div>
                                            </div>
                                        </div>

                                        {/* EXPANDED ITEM ISSUES LIST */}
                                        {isExpanded && (
                                            <div className="border-t border-white/5 bg-black/40 p-4 animate-in slide-in-from-top-2 duration-200">
                                                <div className="overflow-x-auto">
                                                    <table className="w-full text-left text-xs">
                                                        <thead>
                                                            <tr className="text-[10px] font-bold uppercase tracking-widest text-slate-500 border-b border-white/5">
                                                                <th className="pb-2.5 pl-2">Issue Date</th>
                                                                <th className="pb-2.5">Quantity Deducted</th>
                                                                <th className="pb-2.5">Unit</th>
                                                                <th className="pb-2.5">Notes</th>
                                                                <th className="pb-2.5">Logged Time</th>
                                                                <th className="pb-2.5 pr-2 text-right">Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-white/5 font-mono">
                                                            {item.records.map((rec) => (
                                                                <tr key={rec.id} className="hover:bg-white/[0.02] text-slate-300 group">
                                                                    <td className="py-2.5 pl-2 font-bold text-white flex items-center gap-2">
                                                                        <Calendar size={13} className="text-amber-500" />
                                                                        {rec.issued_date}
                                                                    </td>
                                                                    <td className="py-2.5 text-amber-400 font-bold text-sm">
                                                                        -{Number(rec.quantity).toFixed(2)}
                                                                    </td>
                                                                    <td className="py-2.5 text-slate-400">{item.unit}</td>
                                                                    <td className="py-2.5 font-sans text-slate-400 italic">
                                                                        {rec.notes || '—'}
                                                                    </td>
                                                                    <td className="py-2.5 text-[10px] text-slate-500 font-sans">
                                                                        {new Date(rec.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                    </td>
                                                                    <td className="py-2.5 pr-2 text-right font-sans">
                                                                        <div className="flex items-center justify-end gap-1.5">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openEditModal(rec, item)}
                                                                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition-all inline-flex items-center gap-1 cursor-pointer shadow-sm hover:shadow-amber-500/20"
                                                                                title="Edit date, quantity or notes (Super Admin Password required)"
                                                                            >
                                                                                <Edit2 size={12} />
                                                                                <span>Edit</span>
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openDeleteModal(rec, item)}
                                                                                className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all cursor-pointer"
                                                                                title="Delete record and restore stock (Super Admin Password required)"
                                                                            >
                                                                                <Trash2 size={13} />
                                                                            </button>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* 2. VIEW MODE: DAILY LOG (DATE-WISE) */}
                    {viewMode === 'date' && (
                        <div className="space-y-3">
                            {datesGrouped.map(group => {
                                const isExpanded = !!expandedGroups[group.date];
                                return (
                                    <div key={group.date} className="glass-panel rounded-2xl border-white/5 overflow-hidden transition-all duration-300 hover:border-amber-500/20">
                                        <div 
                                            onClick={() => toggleGroup(group.date)}
                                            className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                                    <Calendar size={20} />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-3">
                                                        <h3 className="text-base font-black text-white font-mono">{group.date}</h3>
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                                            {new Date(group.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' })}
                                                        </span>
                                                    </div>
                                                    <div className="text-xs text-slate-400 mt-1">
                                                        {group.itemsCount} item(s) issued on this date
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-6 justify-between md:justify-end">
                                                <div className="text-right">
                                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Day Total</div>
                                                    <div className="text-xl font-black text-indigo-300 font-mono">
                                                        {Number(group.totalQuantity).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </div>
                                                </div>
                                                <div className="p-2 rounded-xl bg-white/5 text-slate-400">
                                                    {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                                </div>
                                            </div>
                                        </div>

                                        {/* EXPANDED DATE ISSUES */}
                                        {isExpanded && (
                                            <div className="border-t border-white/5 bg-black/40 p-4 animate-in slide-in-from-top-2 duration-200">
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                    {group.records.map(rec => (
                                                        <div key={rec.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 flex flex-col justify-between">
                                                            <div className="flex items-start justify-between gap-2 mb-2">
                                                                <div>
                                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                                        {(rec.item?.item_code || rec.item?.slrs_code) && (
                                                                            <span className="px-1.5 py-0.5 rounded font-mono font-bold text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                                                                {rec.item?.item_code || rec.item?.slrs_code}
                                                                            </span>
                                                                        )}
                                                                        <span className="text-sm font-bold text-white">{rec.item?.name}</span>
                                                                    </div>
                                                                    <div className="text-[10px] text-slate-400 mt-0.5">{rec.item?.category}</div>
                                                                </div>
                                                                <div className="text-right">
                                                                    <div className="text-base font-black text-amber-400 font-mono">
                                                                        -{Number(rec.quantity).toFixed(2)}
                                                                    </div>
                                                                    <div className="text-[10px] text-slate-500 font-bold">{rec.item?.unit}</div>
                                                                </div>
                                                            </div>
                                                            {rec.notes && (
                                                                <div className="text-[11px] text-slate-400 italic bg-black/30 p-2 rounded-lg border border-white/5 mb-2.5">
                                                                    {rec.notes}
                                                                </div>
                                                            )}
                                                            <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                                                                <span className="text-[10px] text-slate-500">
                                                                    {new Date(rec.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                </span>
                                                                <div className="flex items-center gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openEditModal(rec, rec.item)}
                                                                        className="px-2 py-0.5 rounded text-[10px] font-bold text-amber-400 hover:bg-amber-500/10 border border-amber-500/30 flex items-center gap-1 cursor-pointer"
                                                                        title="Edit record (Super Admin Password required)"
                                                                    >
                                                                        <Edit2 size={10} /> Edit
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openDeleteModal(rec, rec.item)}
                                                                        className="p-1 rounded text-slate-500 hover:text-rose-400 cursor-pointer"
                                                                        title="Delete record"
                                                                    >
                                                                        <Trash2 size={11} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* 3. VIEW MODE: WEEKLY */}
                    {viewMode === 'weekly' && (
                        <div className="space-y-3">
                            {weeksGrouped.map(week => {
                                const isExpanded = !!expandedGroups[week.weekKey];
                                const itemsList = Object.values(week.itemsMap);

                                return (
                                    <div key={week.weekKey} className="glass-panel rounded-2xl border-white/5 overflow-hidden transition-all duration-300 hover:border-amber-500/20">
                                        <div 
                                            onClick={() => toggleGroup(week.weekKey)}
                                            className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                    <BarChart3 size={20} />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-3">
                                                        <h3 className="text-base font-black text-white">{week.label}</h3>
                                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                            {itemsList.length} distinct item(s)
                                                        </span>
                                                    </div>
                                                    <div className="text-xs text-slate-400 mt-1">
                                                        {week.records.length} total issue transactions logged this week
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-6 justify-between md:justify-end">
                                                <div className="text-right">
                                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Weekly Total</div>
                                                    <div className="text-xl font-black text-emerald-400 font-mono">
                                                        {Number(week.totalQuantity).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </div>
                                                </div>
                                                <div className="p-2 rounded-xl bg-white/5 text-slate-400">
                                                    {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                                </div>
                                            </div>
                                        </div>

                                        {/* EXPANDED WEEKLY BREAKDOWN */}
                                        {isExpanded && (
                                            <div className="border-t border-white/5 bg-black/40 p-4 animate-in slide-in-from-top-2 duration-200">
                                                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Item Breakdown For This Week</h4>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                    {itemsList.map(item => (
                                                        <div key={item.name} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                                                            <div>
                                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                                    {item.item_code && (
                                                                        <span className="px-1.5 py-0.5 rounded font-mono font-bold text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                                                            {item.item_code}
                                                                        </span>
                                                                    )}
                                                                    <span className="text-sm font-bold text-white">{item.name}</span>
                                                                </div>
                                                                <div className="text-[10px] text-slate-500 mt-0.5">Weekly consumption</div>
                                                            </div>
                                                            <div className="text-right">
                                                                <span className="text-base font-black text-emerald-400 font-mono">
                                                                    {Number(item.total).toLocaleString()}
                                                                </span>
                                                                <span className="text-[10px] font-bold text-slate-500 ml-1">{item.unit}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* 4. VIEW MODE: MONTHLY */}
                    {viewMode === 'monthly' && (
                        <div className="space-y-4">
                            {monthsGrouped.map(month => {
                                const isExpanded = !!expandedGroups[month.monthKey];
                                const itemsList = Object.values(month.itemsMap).sort((a, b) => b.total - a.total);

                                return (
                                    <div key={month.monthKey} className="glass-panel rounded-2xl border-white/5 overflow-hidden transition-all duration-300 hover:border-amber-500/20">
                                        <div 
                                            onClick={() => toggleGroup(month.monthKey)}
                                            className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                                                    <CalendarRange size={24} />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-3">
                                                        <h3 className="text-lg font-black text-white">{month.label}</h3>
                                                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30">
                                                            Monthly Summary
                                                        </span>
                                                    </div>
                                                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                                                        <span>{month.records.length} issue transactions</span>
                                                        <span>•</span>
                                                        <span>{itemsList.length} unique items distributed</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-6 justify-between md:justify-end">
                                                <div className="text-right">
                                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Monthly Volume</div>
                                                    <div className="text-2xl font-black text-purple-300 font-mono">
                                                        {Number(month.totalQuantity).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </div>
                                                </div>
                                                <div className="p-2 rounded-xl bg-white/5 text-slate-400">
                                                    {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                                                </div>
                                            </div>
                                        </div>

                                        {/* EXPANDED MONTHLY DETAILS & CATEGORY BREAKDOWN */}
                                        {isExpanded && (
                                            <div className="border-t border-white/5 bg-black/40 p-5 space-y-5 animate-in slide-in-from-top-2 duration-200">
                                                {/* Category Distribution Pills */}
                                                <div>
                                                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Category Distribution</div>
                                                    <div className="flex flex-wrap gap-2">
                                                        {Object.entries(month.categoryTotals).map(([cat, qty]) => (
                                                            <div key={cat} className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/5 flex items-center gap-2">
                                                                <span className="text-xs text-slate-300 font-medium">{cat}:</span>
                                                                <span className="text-xs font-black text-amber-400 font-mono">{Number(qty).toLocaleString()}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                {/* Itemized Table */}
                                                <div>
                                                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Itemized Distribution</div>
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-left text-xs">
                                                            <thead>
                                                                <tr className="text-[10px] font-bold uppercase tracking-widest text-slate-500 border-b border-white/5">
                                                                    <th className="pb-2 pl-2">SLRS Code</th>
                                                                    <th className="pb-2">Item</th>
                                                                    <th className="pb-2">Category</th>
                                                                    <th className="pb-2 text-right">Total Month Quantity</th>
                                                                    <th className="pb-2 pr-2 text-right">Unit</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-white/5 font-mono">
                                                                {itemsList.map(item => (
                                                                    <tr key={item.name} className="hover:bg-white/[0.02]">
                                                                        <td className="py-2.5 pl-2 font-mono text-amber-300 font-bold text-[11px]">
                                                                            {item.item_code || '—'}
                                                                        </td>
                                                                        <td className="py-2.5 font-bold text-white font-sans">{item.name}</td>
                                                                        <td className="py-2.5 text-slate-400 font-sans">{item.category}</td>
                                                                        <td className="py-2.5 text-right font-black text-purple-300 text-sm">
                                                                            {Number(item.total).toLocaleString()}
                                                                        </td>
                                                                        <td className="py-2.5 pr-2 text-right text-slate-500">{item.unit}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* EDIT CONSUMPTION RECORD MODAL */}
            {isEditModalOpen && selectedIssue && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0e111a] border border-amber-500/30 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-amber-950/40 via-yellow-950/20 to-black">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                                    <Edit2 size={18} />
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-white">
                                        Edit Consumption Record
                                    </h3>
                                    <p className="text-[11px] text-amber-300/80 font-medium mt-0.5">
                                        Sri Lanka Contingent Mess &amp; Rations Stock
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsEditModalOpen(false)}
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                            {/* Item Banner */}
                            <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                                        <Package size={18} />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            {(selectedIssue.item?.item_code || selectedIssue.item?.slrs_code) && (
                                                <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                                    {selectedIssue.item?.item_code || selectedIssue.item?.slrs_code}
                                                </span>
                                            )}
                                            <div className="text-sm font-bold text-white">
                                                {selectedIssue.item?.name || 'Ration Item'}
                                            </div>
                                        </div>
                                        <div className="text-[10px] text-slate-400 mt-0.5">
                                            Category: <span className="text-amber-400">{selectedIssue.item?.category || 'General'}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-[10px] uppercase font-bold text-slate-500">Available Stock</div>
                                    <div className="text-sm font-mono font-bold text-emerald-400">
                                        {Number(selectedIssue.item?.stock_level ?? 0).toLocaleString()} {selectedIssue.item?.unit}
                                    </div>
                                </div>
                            </div>

                            {/* Inputs: Date & Quantity */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                        Issue Date *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={editForm.issued_date}
                                        onChange={(e) => setEditForm(prev => ({ ...prev, issued_date: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white font-mono text-xs focus:border-amber-500/60 outline-none"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                        Quantity Deducted ({selectedIssue.item?.unit || 'Units'}) *
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        required
                                        value={editForm.quantity}
                                        onChange={(e) => setEditForm(prev => ({ ...prev, quantity: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white font-mono text-xs focus:border-amber-500/60 outline-none font-bold"
                                    />
                                </div>
                            </div>

                            {/* Dynamic Stock Adjustment Calculation Preview */}
                            {(() => {
                                const oldQ = Number(selectedIssue.quantity) || 0;
                                const newQ = Number(editForm.quantity) || 0;
                                const diff = Math.round((newQ - oldQ) * 100) / 100;
                                if (diff > 0) {
                                    return (
                                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-center gap-2">
                                            <TrendingDown size={14} className="shrink-0 text-amber-400" />
                                            <span>
                                                Increasing deduction by <strong>+{diff.toFixed(2)} {selectedIssue.item?.unit}</strong>. This extra amount will be deducted from warehouse stock.
                                            </span>
                                        </div>
                                    );
                                } else if (diff < 0) {
                                    return (
                                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-center gap-2">
                                            <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
                                            <span>
                                                Decreasing deduction by <strong>{Math.abs(diff).toFixed(2)} {selectedIssue.item?.unit}</strong>. This amount will be restored back into warehouse stock.
                                            </span>
                                        </div>
                                    );
                                }
                                return null;
                            })()}

                            {/* Notes */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                    Operational Notes / Justification
                                </label>
                                <input
                                    type="text"
                                    value={editForm.notes}
                                    onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
                                    placeholder="e.g. Corrected kitchen issue log..."
                                    className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-xs focus:border-amber-500/60 outline-none"
                                />
                            </div>

                            {/* Super Admin Authorization Box */}
                            <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/30 space-y-2">
                                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                                    <KeyRound size={15} />
                                    <span>Super Admin Password Authorization *</span>
                                </div>
                                <p className="text-[10px] text-slate-400 leading-relaxed">
                                    Modifying historical consumption logs directly impacts mission stock balances and requires Super Admin authorization.
                                </p>
                                <div className="relative mt-2">
                                    <input
                                        type={showAdminPassword ? "text" : "password"}
                                        required
                                        value={editForm.admin_password}
                                        onChange={(e) => setEditForm(prev => ({ ...prev, admin_password: e.target.value }))}
                                        placeholder="Enter Super Admin Password"
                                        className="w-full pl-3.5 pr-10 py-2.5 bg-black/60 border border-amber-500/40 rounded-xl text-white text-xs focus:border-amber-400 outline-none font-mono"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowAdminPassword(!showAdminPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                                    >
                                        {showAdminPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                </div>
                            </div>

                            {/* Error Alert */}
                            {editError && (
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{editError}</span>
                                </div>
                            )}

                            {/* Actions */}
                            <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsEditModalOpen(false)}
                                    disabled={savingEdit}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingEdit}
                                    className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    {savingEdit && <Loader2 size={14} className="animate-spin text-black" />}
                                    <span>Save &amp; Adjust Stock</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* DELETE CONSUMPTION RECORD MODAL */}
            {isDeleteModalOpen && issueToDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0e111a] border border-rose-500/30 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-rose-950/40 via-red-950/20 to-black">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-300">
                                    <Trash2 size={18} />
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-white">
                                        Delete Consumption Record
                                    </h3>
                                    <p className="text-[11px] text-rose-300/80 font-medium mt-0.5">
                                        Restore stock to Sri Lanka Contingent warehouse
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsDeleteModalOpen(false)}
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleDeleteSubmit} className="p-6 space-y-4">
                            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-slate-300 space-y-1.5">
                                <p className="font-bold text-white flex items-center gap-1.5">
                                    <AlertTriangle size={15} className="text-rose-400" />
                                    Confirm Stock Restoration:
                                </p>
                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                    Are you sure you want to delete the issue of <strong className="text-amber-400 font-mono">-{Number(issueToDelete.quantity).toFixed(2)} {issueToDelete.item?.unit}</strong> of <strong className="text-white">{(issueToDelete.item?.item_code || issueToDelete.item?.slrs_code) ? `[${issueToDelete.item?.item_code || issueToDelete.item?.slrs_code}] ` : ''}{issueToDelete.item?.name}</strong> on <strong className="text-white font-mono">{issueToDelete.issued_date}</strong>?
                                    This full amount will be refunded back to current stock.
                                </p>
                            </div>

                            {/* Super Admin Authorization Box */}
                            <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/30 space-y-2">
                                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                                    <KeyRound size={15} />
                                    <span>Super Admin Password Authorization *</span>
                                </div>
                                <div className="relative mt-2">
                                    <input
                                        type={showDeleteAdminPassword ? "text" : "password"}
                                        required
                                        value={deleteAdminPassword}
                                        onChange={(e) => setDeleteAdminPassword(e.target.value)}
                                        placeholder="Enter Super Admin Password"
                                        className="w-full pl-3.5 pr-10 py-2.5 bg-black/60 border border-amber-500/40 rounded-xl text-white text-xs focus:border-amber-400 outline-none font-mono"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowDeleteAdminPassword(!showDeleteAdminPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                                    >
                                        {showDeleteAdminPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                </div>
                            </div>

                            {/* Error Alert */}
                            {deleteError && (
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{deleteError}</span>
                                </div>
                            )}

                            {/* Actions */}
                            <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    disabled={deletingIssue}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={deletingIssue}
                                    className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    {deletingIssue && <Loader2 size={14} className="animate-spin text-white" />}
                                    <span>Delete &amp; Restore Stock</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}
