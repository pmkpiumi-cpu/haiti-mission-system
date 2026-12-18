'use client';
import { useState, useEffect, useMemo } from 'react';
import api from '@/lib/axios';
import { useAlert } from '@/components/AlertProvider';
import { 
    Radio, Plus, Search, Edit2, Trash2, ArrowRightLeft, 
    CheckCircle2, XCircle, AlertTriangle, User as UserIcon, 
    Loader2, X, RotateCcw, Shield, Layers, BatteryCharging, 
    Wifi, Sun, Activity, Clock, FileSpreadsheet, Eye, Phone
} from 'lucide-react';
import Pagination from '@/components/Pagination';
import SearchableSelect from '@/components/SearchableSelect';

const formatOfficerName = (officer) => {
    if (!officer) return 'N/A';
    const parts = (officer.name || '').trim().split(/\s+/);
    const initials = parts.length > 1
        ? parts.slice(0, -1).map(p => p.charAt(0).toUpperCase() + '.').join('') + ' ' + parts[parts.length - 1]
        : officer.name;
    const rank = officer.rank || '';
    const rg = officer.rg_number ? ` [RG: ${officer.rg_number}]` : '';
    return `${initials} - ${rank}${rg}`;
};

export default function CommunicationPage() {
    const { showAlert, showConfirm } = useAlert();

    // Data states
    const [items, setItems] = useState([]);
    const [stats, setStats] = useState(null);
    const [officers, setOfficers] = useState([]);
    const [issues, setIssues] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filter states
    const [activeTab, setActiveTab] = useState('all'); // 'all', 'UHF Handheld', 'UHF Base/Vehicle', 'HF Radio', 'Search Light', 'issues'
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(12);

    // Modal states
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [selectedIssue, setSelectedIssue] = useState(null);
    const [saving, setSaving] = useState(false);

    // Form states
    const initialItemForm = {
        name: '',
        category: 'VHF Handheld',
        brand_model: '',
        serial_number: '',
        frequency_band: '',
        power_source: '',
        accessories: '',
        location: 'Comm Room',
        condition: 'Good',
        status: 'Available',
        notes: ''
    };
    const [itemForm, setItemForm] = useState(initialItemForm);

    const [ledgerRecipientFilter, setLedgerRecipientFilter] = useState('all'); // all, officer, army

    const initialIssueForm = {
        communication_item_id: '',
        communication_item_ids: [],
        recipient_type: 'officer', // 'officer' or 'army'
        officer_id: '',
        recipient_name: '',
        recipient_rank: 'Corporal',
        recipient_phone: '',
        recipient_unit: 'Sri Lanka Army',
        recipient_regt_no: '',
        expected_return_at: '',
        duty_type: 'Night Patrol',
        battery_serial: '',
        condition_on_issue: 'Good',
        notes: ''
    };
    const [issueForm, setIssueForm] = useState(initialIssueForm);

    const initialReturnForm = {
        condition_on_return: 'Good',
        item_status: 'Available',
        notes: ''
    };
    const [returnForm, setReturnForm] = useState(initialReturnForm);

    useEffect(() => {
        fetchData(true);
        const interval = setInterval(() => fetchData(false), 12000);
        return () => clearInterval(interval);
    }, []);

    const fetchData = async (showLoader = false) => {
        if (showLoader) setLoading(true);
        try {
            const [itemsRes, statsRes, officersRes, issuesRes] = await Promise.all([
                api.get('/communication/items').catch(() => ({ data: [] })),
                api.get('/communication/stats').catch(() => ({ data: null })),
                api.get('/officers').catch(() => ({ data: [] })),
                api.get('/communication/issues').catch(() => ({ data: [] }))
            ]);
            setItems(itemsRes.data || []);
            setStats(statsRes.data || null);
            setOfficers(officersRes.data || []);
            setIssues(issuesRes.data || []);
        } catch (e) {
            // silent catch to avoid Next dev overlay
        } finally {
            if (showLoader) setLoading(false);
        }
    };

    // Filter items
    const filteredItems = useMemo(() => {
        return items.filter(item => {
            // Category filter
            if (activeTab !== 'all' && activeTab !== 'issues') {
                if (item.category !== activeTab) return false;
            }
            // Status filter
            if (statusFilter !== 'all') {
                if (statusFilter === 'available' && (item.is_issued || item.status !== 'Available')) return false;
                if (statusFilter === 'issued' && !item.is_issued) return false;
                if (statusFilter === 'maintenance' && item.status !== 'Under Maintenance') return false;
                if (statusFilter === 'damaged' && item.status !== 'Damaged') return false;
            }
            // Search query
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const matchName = (item.name || '').toLowerCase().includes(q);
                const matchSN = (item.serial_number || '').toLowerCase().includes(q);
                const matchModel = (item.brand_model || '').toLowerCase().includes(q);
                const matchLoc = (item.location || '').toLowerCase().includes(q);
                const matchOfficer = item.officer && (
                    (item.officer.name || '').toLowerCase().includes(q) ||
                    (item.officer.service_number || '').toLowerCase().includes(q)
                );
                const matchRecipient = (item.recipient_name || '').toLowerCase().includes(q) ||
                    (item.recipient_phone || '').toLowerCase().includes(q) ||
                    (item.recipient_unit || '').toLowerCase().includes(q) ||
                    (item.recipient_regt_no || '').toLowerCase().includes(q) ||
                    (item.recipient_rank || '').toLowerCase().includes(q);
                return matchName || matchSN || matchModel || matchLoc || matchOfficer || matchRecipient;
            }
            return true;
        });
    }, [items, activeTab, statusFilter, searchQuery]);

    // Filter issues ledger
    const filteredIssues = useMemo(() => {
        return issues.filter(issue => {
            if (ledgerRecipientFilter !== 'all') {
                const issueType = issue.recipient_type || 'officer';
                if (issueType !== ledgerRecipientFilter) return false;
            }
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase();
            const matchItem = issue.item && (
                (issue.item.name || '').toLowerCase().includes(q) ||
                (issue.item.serial_number || '').toLowerCase().includes(q)
            );
            const matchOfficer = issue.officer && (
                (issue.officer.name || '').toLowerCase().includes(q) ||
                (issue.officer.service_number || '').toLowerCase().includes(q)
            );
            const matchArmy = (issue.recipient_name || '').toLowerCase().includes(q) ||
                (issue.recipient_rank || '').toLowerCase().includes(q) ||
                (issue.recipient_phone || '').toLowerCase().includes(q) ||
                (issue.recipient_unit || '').toLowerCase().includes(q) ||
                (issue.recipient_regt_no || '').toLowerCase().includes(q) ||
                (issue.batch_issue_code || '').toLowerCase().includes(q);
            const matchDuty = (issue.duty_type || '').toLowerCase().includes(q);
            return matchItem || matchOfficer || matchArmy || matchDuty;
        });
    }, [issues, searchQuery, ledgerRecipientFilter]);

    // Paginated active items
    const paginatedItems = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredItems.slice(start, start + itemsPerPage);
    }, [filteredItems, currentPage, itemsPerPage]);

    // Handle Create Item
    const handleCreateItem = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post('/communication/items', itemForm);
            setIsAddModalOpen(false);
            setItemForm(initialItemForm);
            fetchData();
            showAlert('Communication equipment registered successfully!', 'success');
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to register equipment. Please check serial number.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Handle Update Item
    const handleUpdateItem = async (e) => {
        e.preventDefault();
        if (!selectedItem) return;
        setSaving(true);
        try {
            await api.put(`/communication/items/${selectedItem.id}`, itemForm);
            setIsEditModalOpen(false);
            setSelectedItem(null);
            fetchData();
            showAlert('Equipment updated successfully!', 'success');
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to update equipment.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Handle Delete Item
    const handleDeleteItem = (item) => {
        if (item.is_issued) {
            showAlert('Cannot delete equipment that is currently issued. Please return it first.', 'warning');
            return;
        }
        showConfirm(
            `Are you sure you want to delete ${item.name} (S/N: ${item.serial_number})?`,
            async () => {
                try {
                    await api.delete(`/communication/items/${item.id}`);
                    fetchData();
                    showAlert('Equipment deleted successfully.', 'success');
                } catch (e) {
                    showAlert(e.response?.data?.message || 'Failed to delete equipment.', 'error');
                }
            },
            null,
            'danger'
        );
    };

    // Open Issue Modal (Supports single or multi-item issue to Officer or Army)
    const openIssueModal = (item = null) => {
        const itemIds = item ? [item.id] : [];
        setIssueForm({
            ...initialIssueForm,
            communication_item_id: item ? item.id : '',
            communication_item_ids: itemIds,
            recipient_type: 'officer'
        });
        setSelectedItem(item);
        setIsIssueModalOpen(true);
    };

    // Handle Submit Issue
    const handleIssueSubmit = async (e) => {
        e.preventDefault();
        
        const selectedIds = issueForm.communication_item_ids && issueForm.communication_item_ids.length > 0 
            ? issueForm.communication_item_ids 
            : (issueForm.communication_item_id ? [issueForm.communication_item_id] : []);

        if (selectedIds.length === 0) {
            showAlert('Please select at least one equipment set to issue.', 'warning');
            return;
        }

        if (issueForm.recipient_type === 'officer' && !issueForm.officer_id) {
            showAlert('Please select the receiving contingent officer.', 'warning');
            return;
        }

        if (issueForm.recipient_type === 'army') {
            if (!issueForm.recipient_name.trim()) {
                showAlert('Please enter the Army Soldier Name.', 'warning');
                return;
            }
            if (!issueForm.recipient_rank.trim()) {
                showAlert('Please enter or select the Soldier Rank.', 'warning');
                return;
            }
        }

        setSaving(true);
        try {
            const payload = {
                ...issueForm,
                communication_item_ids: selectedIds,
                communication_item_id: selectedIds[0]
            };
            const res = await api.post('/communication/issues', payload);
            setIsIssueModalOpen(false);
            setIssueForm(initialIssueForm);
            setSelectedItem(null);
            fetchData();
            showAlert(res.data?.message || 'Equipment issued successfully!', 'success');
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to issue equipment.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Open Return Modal
    const openReturnModal = (item, issue = null) => {
        setSelectedItem(item);
        // If issue was not directly passed, find the active issue
        const activeIssue = issue || issues.find(i => i.communication_item_id === item.id && !i.returned_at) || item.active_issue;
        setSelectedIssue(activeIssue);
        setReturnForm({
            condition_on_return: item.condition || 'Good',
            item_status: 'Available',
            notes: ''
        });
        setIsReturnModalOpen(true);
    };

    // Handle Submit Return
    const handleReturnSubmit = async (e) => {
        e.preventDefault();
        if (!selectedIssue) {
            showAlert('Cannot find active issue record for this item.', 'error');
            return;
        }
        setSaving(true);
        try {
            await api.put(`/communication/issues/${selectedIssue.id}/return`, returnForm);
            setIsReturnModalOpen(false);
            setSelectedItem(null);
            setSelectedIssue(null);
            fetchData();
            showAlert('Equipment returned and logged successfully!', 'success');
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to return equipment.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Open Edit Modal
    const openEditModal = (item) => {
        setSelectedItem(item);
        setItemForm({
            name: item.name || '',
            category: item.category || 'UHF Handheld',
            brand_model: item.brand_model || '',
            serial_number: item.serial_number || '',
            frequency_band: item.frequency_band || '',
            power_source: item.power_source || '',
            accessories: item.accessories || '',
            location: item.location || 'Comm Room',
            condition: item.condition || 'Good',
            status: item.status || 'Available',
            notes: item.notes || ''
        });
        setIsEditModalOpen(true);
    };

    const getCategoryBadge = (cat) => {
        switch(cat) {
            case 'VHF Handheld':
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center gap-1"><Radio size={10} /> VHF Handheld</span>;
            case 'VHF Mobile Set':
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center gap-1"><Radio size={10} /> VHF Mobile</span>;
            case 'VHF Base Station':
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1"><Wifi size={10} /> VHF Base</span>;
            case 'VHF Man Pack':
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1"><Radio size={10} /> VHF Man Pack</span>;
            case 'Repeater Station':
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20 flex items-center gap-1"><Wifi size={10} /> Repeater</span>;
            case 'HF Radio':
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1"><Layers size={10} /> HF Radio</span>;
            case 'Search Light':
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 flex items-center gap-1"><Sun size={10} /> Search Light</span>;
            case 'UHF Handheld':
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/10 text-violet-400 border border-violet-500/20 flex items-center gap-1"><Radio size={10} /> UHF Handheld</span>;
            case 'UHF Base/Vehicle':
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1"><Wifi size={10} /> UHF Base</span>;
            default:
                return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-500/10 text-slate-400 border border-slate-500/20 flex items-center gap-1"><Radio size={10} /> {cat}</span>;
        }
    };

    const getStatusBadge = (item) => {
        if (item.is_issued) {
            return (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1.5 shadow-[0_0_12px_rgba(168,85,247,0.2)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse"></span>
                    Issued
                </span>
            );
        }
        switch(item.status) {
            case 'Available':
                return (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 shadow-[0_0_12px_rgba(52,211,153,0.15)]">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                        Available
                    </span>
                );
            case 'Under Maintenance':
                return (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                        Maintenance
                    </span>
                );
            case 'Damaged':
                return (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-red-500/15 text-red-400 border border-red-500/30 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                        Damaged
                    </span>
                );
            default:
                return (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-500/15 text-slate-400 border border-slate-500/30">
                        {item.status}
                    </span>
                );
        }
    };

    return (
        <div className="flex-1 flex flex-col h-screen overflow-hidden bg-gradient-to-br from-[#0c0d12] via-[#090a0f] to-[#050608] text-slate-200">
            {/* Ambient Background Lights */}
            <div className="absolute top-10 left-[25%] w-[450px] h-[450px] bg-violet-600/10 rounded-full blur-[140px] pointer-events-none mix-blend-screen"></div>
            <div className="absolute bottom-10 right-[15%] w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[150px] pointer-events-none mix-blend-screen"></div>

            {/* Top Navigation Bar */}
            <header className="px-8 py-6 border-b border-white/5 flex items-center justify-between shrink-0 relative z-10 backdrop-blur-md">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center text-white shadow-[0_0_25px_rgba(139,92,246,0.35)] border border-white/20">
                        <Radio size={24} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                            Communication & Tactical Equipment
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-widest uppercase bg-violet-500/15 text-violet-300 border border-violet-500/30">
                                COMM OPS
                            </span>
                        </h1>
                        <p className="text-xs text-slate-400 font-medium">
                            UHF / HF Tactical Sets, Search Lights & Serial Number Issue Tracking
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => openIssueModal()}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 hover:border-violet-500/50 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(139,92,246,0.2)]"
                    >
                        <ArrowRightLeft size={14} />
                        Issue Equipment
                    </button>
                    <button 
                        onClick={() => {
                            setItemForm(initialItemForm);
                            setIsAddModalOpen(true);
                        }}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-[0_0_20px_rgba(139,92,246,0.35)] transition-all flex items-center gap-2"
                    >
                        <Plus size={15} />
                        Register Equipment
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto px-8 py-6 space-y-6 relative z-10 custom-scrollbar">
                
                {/* Stats Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-10 gap-2.5">
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-violet-500/30 transition-all">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 truncate">Total Assets</div>
                        <div className="text-2xl font-black text-white">{stats?.total ?? items.length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">Serialized units</div>
                    </div>
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-emerald-500/30 transition-all">
                        <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1 truncate">Available</div>
                        <div className="text-2xl font-black text-emerald-300">{stats?.available ?? items.filter(i => !i.is_issued && i.status === 'Available').length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">Ready for duty</div>
                    </div>
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-purple-500/30 transition-all">
                        <div className="text-[10px] font-bold text-purple-400 uppercase tracking-widest mb-1 truncate">Issued</div>
                        <div className="text-2xl font-black text-purple-300">{stats?.issued ?? items.filter(i => i.is_issued).length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">
                            {stats?.issued_to_army ? `Army: ${stats.issued_to_army} | Pol: ${stats.issued_to_officer ?? 0}` : 'Active deployment'}
                        </div>
                    </div>
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-sky-500/30 transition-all">
                        <div className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-1 truncate">VHF Handheld</div>
                        <div className="text-2xl font-black text-sky-300">{stats?.by_category?.vhf_handheld ?? items.filter(i => i.category === 'VHF Handheld').length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">Hytera PD 688</div>
                    </div>
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-indigo-500/30 transition-all">
                        <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1 truncate">VHF Mobile Set</div>
                        <div className="text-2xl font-black text-indigo-300">{stats?.by_category?.vhf_mobile ?? items.filter(i => i.category === 'VHF Mobile Set').length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">Hytera MD 788</div>
                    </div>
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-blue-500/30 transition-all">
                        <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1 truncate">VHF Base Station</div>
                        <div className="text-2xl font-black text-blue-300">{stats?.by_category?.vhf_base ?? items.filter(i => i.category === 'VHF Base Station').length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">Hytera MD 788G</div>
                    </div>
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-teal-500/30 transition-all">
                        <div className="text-[10px] font-bold text-teal-400 uppercase tracking-widest mb-1 truncate">VHF Man Pack</div>
                        <div className="text-2xl font-black text-teal-300">{stats?.by_category?.vhf_manpack ?? items.filter(i => i.category === 'VHF Man Pack').length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">Hytera tactical</div>
                    </div>
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-amber-500/30 transition-all">
                        <div className="text-[10px] font-bold text-amber-400 uppercase tracking-widest mb-1 truncate">HF Radios</div>
                        <div className="text-2xl font-black text-amber-300">{stats?.by_category?.hf_radio ?? items.filter(i => i.category === 'HF Radio').length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">Codan 2110M/2310</div>
                    </div>
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-yellow-500/30 transition-all">
                        <div className="text-[10px] font-bold text-yellow-400 uppercase tracking-widest mb-1 truncate">Search Lights</div>
                        <div className="text-2xl font-black text-yellow-300">{stats?.by_category?.search_light ?? items.filter(i => i.category === 'Search Light').length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">Tactical torch units</div>
                    </div>
                    <div className="glass-panel p-3 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-fuchsia-500/30 transition-all">
                        <div className="text-[10px] font-bold text-fuchsia-400 uppercase tracking-widest mb-1 truncate">Repeaters</div>
                        <div className="text-2xl font-black text-fuchsia-300">{stats?.by_category?.repeater ?? items.filter(i => i.category === 'Repeater Station').length}</div>
                        <div className="text-[10px] text-slate-500 mt-1 truncate">Hytera Repeater</div>
                    </div>
                </div>

                {/* Filter and Tab Bar */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 glass-panel p-3 rounded-2xl border border-white/5">
                    {/* Tabs */}
                    <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto p-1 custom-scrollbar">
                        {[
                            { id: 'all', label: 'All Equipment' },
                            { id: 'VHF Handheld', label: 'VHF Handheld (140)' },
                            { id: 'VHF Mobile Set', label: 'VHF Mobile (40)' },
                            { id: 'VHF Base Station', label: 'VHF Base (10)' },
                            { id: 'VHF Man Pack', label: 'VHF Man Pack (16)' },
                            { id: 'HF Radio', label: 'HF Radios (24)' },
                            { id: 'Search Light', label: 'Search Lights (60)' },
                            { id: 'Repeater Station', label: 'Repeaters (3)' },
                            { id: 'issues', label: 'Issue Ledger' }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    setActiveTab(tab.id);
                                    setCurrentPage(1);
                                }}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shrink-0 whitespace-nowrap ${
                                    activeTab === tab.id
                                        ? 'bg-violet-600 text-white shadow-[0_0_15px_rgba(139,92,246,0.4)]'
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Search & Status Filters */}
                    <div className="flex items-center gap-3 w-full md:w-auto">
                        <div className="relative flex-1 md:w-64">
                            <Search size={14} className="absolute inset-y-0 left-3 my-auto text-slate-500" />
                            <input
                                type="text"
                                placeholder="Search serial, model, officer..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="w-full pl-9 pr-4 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500/50"
                            />
                        </div>

                        {activeTab !== 'issues' && (
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-violet-500/50"
                            >
                                <option value="all">All Statuses</option>
                                <option value="available">Available Only</option>
                                <option value="issued">Issued Only</option>
                                <option value="maintenance">Maintenance</option>
                                <option value="damaged">Damaged</option>
                            </select>
                        )}
                    </div>
                </div>

                {/* Content View */}
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                        <Loader2 size={32} className="animate-spin text-violet-500 mb-3" />
                        <span className="text-xs uppercase font-bold tracking-widest">Loading Communication Equipment...</span>
                    </div>
                ) : activeTab === 'issues' ? (
                    /* Issue Ledger View */
                    <div className="glass-panel rounded-2xl border border-white/5 overflow-hidden">
                        <div className="p-4 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                                <ArrowRightLeft size={16} className="text-violet-400" />
                                Equipment Issue & Return Ledger ({filteredIssues.length})
                            </h2>
                            {/* Recipient Filter Pills */}
                            <div className="flex items-center gap-1.5 p-1 bg-black/40 rounded-xl border border-white/5 self-start md:self-auto">
                                <button
                                    onClick={() => setLedgerRecipientFilter('all')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                        ledgerRecipientFilter === 'all'
                                            ? 'bg-violet-600 text-white shadow-sm'
                                            : 'text-slate-400 hover:text-white'
                                    }`}
                                >
                                    All Recipients ({issues.length})
                                </button>
                                <button
                                    onClick={() => setLedgerRecipientFilter('officer')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                        ledgerRecipientFilter === 'officer'
                                            ? 'bg-violet-600 text-white shadow-sm'
                                            : 'text-slate-400 hover:text-white'
                                    }`}
                                >
                                    <UserIcon size={12} />
                                    Contingent ({issues.filter(i => (i.recipient_type || 'officer') === 'officer').length})
                                </button>
                                <button
                                    onClick={() => setLedgerRecipientFilter('army')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                        ledgerRecipientFilter === 'army'
                                            ? 'bg-amber-600 text-white shadow-sm'
                                            : 'text-amber-400/80 hover:text-amber-300'
                                    }`}
                                >
                                    <Shield size={12} />
                                    Army ({issues.filter(i => i.recipient_type === 'army').length})
                                </button>
                            </div>
                        </div>
                        <div className="overflow-x-auto custom-scrollbar">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-white/5 text-slate-400 font-bold uppercase tracking-wider bg-white/[0.02]">
                                        <th className="py-3 px-4">Equipment & Serial</th>
                                        <th className="py-3 px-4">Category</th>
                                        <th className="py-3 px-4">Issued To (Recipient)</th>
                                        <th className="py-3 px-4">Duty / Assignment</th>
                                        <th className="py-3 px-4">Issue Date</th>
                                        <th className="py-3 px-4">Return Status</th>
                                        <th className="py-3 px-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {filteredIssues.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" className="py-12 text-center text-slate-500">
                                                No issue records found for this filter.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredIssues.map((issue) => {
                                            const isReturned = !!issue.returned_at;
                                            return (
                                                <tr key={issue.id} className="hover:bg-white/[0.02] transition-colors">
                                                    <td className="py-3 px-4">
                                                        <div className="font-bold text-white">{issue.item?.name || 'N/A'}</div>
                                                        <div className="font-mono text-[11px] text-violet-400 font-semibold">
                                                            S/N: {issue.item?.serial_number || 'N/A'}
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        {getCategoryBadge(issue.item?.category)}
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        {issue.recipient_type === 'army' ? (
                                                            <div className="space-y-0.5">
                                                                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                                                                    <Shield size={12} className="text-amber-400 shrink-0" />
                                                                    <span>{issue.recipient_rank || ''} {issue.recipient_name || ''}</span>
                                                                </div>
                                                                <div className="text-[10px] text-slate-400">
                                                                    {issue.recipient_unit || 'Sri Lanka Army'}
                                                                    {issue.recipient_regt_no ? ` • Regt: ${issue.recipient_regt_no}` : ''}
                                                                </div>
                                                                {issue.recipient_phone && (
                                                                    <div className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
                                                                        <Phone size={10} /> {issue.recipient_phone}
                                                                    </div>
                                                                )}
                                                                {issue.batch_issue_code && (
                                                                    <span className="text-[9px] font-mono px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded mt-0.5 inline-block">
                                                                        Batch: {issue.batch_issue_code}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-0.5">
                                                                <div className="font-medium text-slate-200 flex items-center gap-1.5">
                                                                    <UserIcon size={12} className="text-violet-400 shrink-0" />
                                                                    <span>{issue.officer ? formatOfficerName(issue.officer) : (issue.recipient_name || 'Contingent Officer')}</span>
                                                                </div>
                                                                <div className="text-[10px] text-slate-500">
                                                                    Contingent Officer (Police/STF)
                                                                </div>
                                                                {issue.batch_issue_code && (
                                                                    <span className="text-[9px] font-mono px-1.5 py-0.5 bg-violet-500/10 border border-violet-500/20 text-violet-300 rounded mt-0.5 inline-block">
                                                                        Batch: {issue.batch_issue_code}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/5 text-slate-300">
                                                            {issue.duty_type || 'General'}
                                                        </span>
                                                        {issue.battery_serial && (
                                                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                                                Bat: {issue.battery_serial}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-4 text-slate-400">
                                                        <div className="font-medium text-slate-200">
                                                            {issue.issued_at_formatted ? issue.issued_at_formatted.split(' ')[0] : (issue.issued_at ? issue.issued_at.split(' ')[0] : '-')}
                                                        </div>
                                                        <div className="text-[10px] text-slate-500">
                                                            {issue.issued_at_formatted ? issue.issued_at_formatted.split(' ').slice(1).join(' ') : (issue.issued_at ? issue.issued_at.split(' ')[1] : '')}
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        {isReturned ? (
                                                            <div>
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                                                                    <CheckCircle2 size={12} /> Returned
                                                                </span>
                                                                <div className="text-[10px] text-slate-500 mt-0.5">
                                                                    {issue.returned_at_formatted || (issue.returned_at ? issue.returned_at : '')} ({issue.condition_on_return || 'Good'})
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20">
                                                                <Clock size={12} /> On Field (Active)
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-4 text-right">
                                                        {!isReturned && (
                                                            <button
                                                                onClick={() => openReturnModal(issue.item, issue)}
                                                                className="px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 transition-all shadow-sm"
                                                            >
                                                                Return Item
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    /* Equipment Grid View */
                    <div>
                        {filteredItems.length === 0 ? (
                            <div className="glass-panel p-16 rounded-3xl text-center border border-white/5">
                                <Radio size={48} className="mx-auto text-slate-600 mb-4" />
                                <h3 className="text-lg font-bold text-white mb-1">No Communication Equipment Found</h3>
                                <p className="text-xs text-slate-400 mb-6">Register your tactical UHF/HF radios and searchlights to start tracking.</p>
                                <button
                                    onClick={() => {
                                        setItemForm(initialItemForm);
                                        setIsAddModalOpen(true);
                                    }}
                                    className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-violet-600 hover:bg-violet-500 text-white shadow-lg transition-all"
                                >
                                    + Register Equipment
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {paginatedItems.map((item) => (
                                    <div 
                                        key={item.id}
                                        className="glass-panel rounded-2xl p-5 border border-white/5 hover:border-violet-500/30 transition-all flex flex-col justify-between group relative overflow-hidden shadow-lg"
                                    >
                                        <div className="space-y-3">
                                            {/* Header: Category & Status */}
                                            <div className="flex items-center justify-between gap-2">
                                                {getCategoryBadge(item.category)}
                                                {getStatusBadge(item)}
                                            </div>

                                            {/* Name & Model */}
                                            <div>
                                                <h3 className="text-base font-bold text-white group-hover:text-violet-300 transition-colors line-clamp-1">
                                                    {item.name}
                                                </h3>
                                                <div className="text-xs text-slate-400 font-medium">
                                                    {item.brand_model || 'Standard Tactical'}
                                                </div>
                                            </div>

                                            {/* Serial Number Badge (CRITICAL) */}
                                            <div className="bg-black/50 border border-violet-500/25 rounded-xl p-2.5 flex items-center justify-between">
                                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Serial No</div>
                                                <div className="font-mono text-sm font-bold text-violet-300 tracking-wider">
                                                    {item.serial_number}
                                                </div>
                                            </div>

                                            {/* Assigned Recipient (if issued) */}
                                            {item.is_issued ? (
                                                <div className={`p-2.5 rounded-xl border text-xs ${
                                                    item.recipient_type === 'army' 
                                                        ? 'bg-amber-500/10 border-amber-500/30' 
                                                        : 'bg-purple-500/10 border-purple-500/20'
                                                }`}>
                                                    <div className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 mb-0.5 ${
                                                        item.recipient_type === 'army' ? 'text-amber-400' : 'text-purple-400'
                                                    }`}>
                                                        {item.recipient_type === 'army' ? (
                                                            <><Shield size={11} className="text-amber-400" /> Issued to Army</>
                                                        ) : (
                                                            <><UserIcon size={11} /> Assigned Officer</>
                                                        )}
                                                    </div>
                                                    <div className="font-semibold text-white truncate">
                                                        {item.recipient_type === 'army' 
                                                            ? `${item.recipient_rank || ''} ${item.recipient_name || ''} (${item.recipient_unit || 'Army'})`
                                                            : (item.officer ? formatOfficerName(item.officer) : (item.recipient_name || 'Contingent Officer'))
                                                        }
                                                    </div>
                                                    {item.recipient_type === 'army' && item.recipient_phone && (
                                                        <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-0.5 font-mono truncate">
                                                            <Phone size={10} /> {item.recipient_phone}
                                                            {item.recipient_regt_no ? ` • Regt: ${item.recipient_regt_no}` : ''}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-white/5">
                                                    <span>Location: <strong className="text-slate-300">{item.location || 'Comm Room'}</strong></span>
                                                    <span>Cond: <strong className="text-slate-300">{item.condition || 'Good'}</strong></span>
                                                </div>
                                            )}

                                            {/* Specs / Frequency */}
                                            {item.frequency_band && (
                                                <div className="text-[10px] text-slate-500 font-mono">
                                                    Freq: {item.frequency_band}
                                                </div>
                                            )}
                                        </div>

                                        {/* Action Bar */}
                                        <div className="pt-4 mt-3 border-t border-white/5 flex items-center justify-between gap-2">
                                            {item.is_issued ? (
                                                <button
                                                    onClick={() => openReturnModal(item)}
                                                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 transition-all flex items-center justify-center gap-1.5"
                                                >
                                                    <RotateCcw size={13} />
                                                    Return
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => openIssueModal(item)}
                                                    disabled={item.status === 'Damaged' || item.status === 'Under Maintenance'}
                                                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 disabled:opacity-40 disabled:pointer-events-none transition-all flex items-center justify-center gap-1.5"
                                                >
                                                    <ArrowRightLeft size={13} />
                                                    Issue
                                                </button>
                                            )}

                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => openEditModal(item)}
                                                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                                                    title="Edit Details"
                                                >
                                                    <Edit2 size={14} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteItem(item)}
                                                    disabled={item.is_issued}
                                                    className="p-2 rounded-xl text-slate-500 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                                    title="Delete Equipment"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Pagination */}
                        <Pagination 
                            currentPage={currentPage}
                            totalItems={filteredItems.length}
                            itemsPerPage={itemsPerPage}
                            onPageChange={setCurrentPage}
                        />
                    </div>
                )}
            </main>

            {/* MODAL 1: Register New Equipment */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsAddModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-xl relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl flex flex-col border border-white/10 max-h-[90vh]">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                                <Radio size={18} className="text-violet-400" />
                                Register Communication Equipment
                            </h2>
                            <button onClick={() => setIsAddModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <form onSubmit={handleCreateItem} className="p-6 overflow-y-auto space-y-4 custom-scrollbar">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1 sm:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Equipment Name *</label>
                                    <input 
                                        type="text" 
                                        required 
                                        placeholder="e.g. Motorola Handheld Walkie-Talkie"
                                        value={itemForm.name} 
                                        onChange={e => setItemForm({...itemForm, name: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Category *</label>
                                    <select
                                        value={itemForm.category}
                                        onChange={e => setItemForm({...itemForm, category: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    >
                                        <option value="VHF Handheld">VHF Handheld (Hytera PD 688)</option>
                                        <option value="VHF Mobile Set">VHF Mobile Set (Hytera MD 788)</option>
                                        <option value="VHF Base Station">VHF Base Station (Hytera MD 788G)</option>
                                        <option value="VHF Man Pack">VHF Man Pack (Hytera)</option>
                                        <option value="Repeater Station">Repeater Station (Hytera)</option>
                                        <option value="HF Radio">HF Tactical Radio Set (Codan)</option>
                                        <option value="Search Light">Search Light / Tactical Torch</option>
                                        <option value="UHF Handheld">UHF Handheld (Walkie-Talkie)</option>
                                        <option value="UHF Base/Vehicle">UHF Base / Vehicle Set</option>
                                        <option value="Other">Other Communication Asset</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Brand & Model</label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. Motorola GP328 Plus / Barrett 2050"
                                        value={itemForm.brand_model} 
                                        onChange={e => setItemForm({...itemForm, brand_model: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1 sm:col-span-2">
                                    <label className="text-[10px] font-bold text-violet-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                        Serial Number (Unique) *
                                    </label>
                                    <input 
                                        type="text" 
                                        required 
                                        placeholder="Enter device serial number (e.g. MOT-UHF-89212)"
                                        value={itemForm.serial_number} 
                                        onChange={e => setItemForm({...itemForm, serial_number: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/60 border border-violet-500/40 rounded-xl text-violet-200 font-mono font-bold text-sm focus:outline-none focus:border-violet-500 shadow-inner"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Frequency / Channel</label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. 400-470 MHz / Ch 1-16"
                                        value={itemForm.frequency_band} 
                                        onChange={e => setItemForm({...itemForm, frequency_band: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Storage Location</label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. Comm Center Rack B"
                                        value={itemForm.location} 
                                        onChange={e => setItemForm({...itemForm, location: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1 sm:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Included Accessories</label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. Antenna, Battery, Charging Cradle, Belt Clip"
                                        value={itemForm.accessories} 
                                        onChange={e => setItemForm({...itemForm, accessories: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Condition</label>
                                    <select
                                        value={itemForm.condition}
                                        onChange={e => setItemForm({...itemForm, condition: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    >
                                        <option value="Good">Good (Operational)</option>
                                        <option value="Fair">Fair</option>
                                        <option value="Faulty">Faulty (Needs Attention)</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Status</label>
                                    <select
                                        value={itemForm.status}
                                        onChange={e => setItemForm({...itemForm, status: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    >
                                        <option value="Available">Available</option>
                                        <option value="Under Maintenance">Under Maintenance</option>
                                        <option value="Damaged">Damaged</option>
                                    </select>
                                </div>
                            </div>
                            <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white">Cancel</button>
                                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-violet-600 hover:bg-violet-500 text-white flex items-center gap-2">
                                    {saving && <Loader2 size={14} className="animate-spin" />}
                                    Register Equipment
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: Issue Equipment to Officer or Army (Multi-Item Batch Support) */}
            {isIssueModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={() => setIsIssueModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl flex flex-col border border-white/10">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-white/10 flex items-center justify-between shrink-0 bg-white/[0.02]">
                            <div>
                                <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                                    <ArrowRightLeft size={18} className="text-violet-400" />
                                    Issue Communication Equipment Sets
                                </h2>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Issue one or multiple tactical sets to Contingent Officers or Sri Lanka Army Personnel
                                </p>
                            </div>
                            <button onClick={() => setIsIssueModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleIssueSubmit} className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
                            
                            {/* 1. Equipment Selection (Multi-Item Support) */}
                            <div className="space-y-2 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                                <div className="flex items-center justify-between">
                                    <label className="text-[10px] font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                                        <Radio size={12} className="text-violet-400" />
                                        Select Equipment Sets to Issue * ({issueForm.communication_item_ids?.length || 0} Selected)
                                    </label>
                                    {issueForm.communication_item_ids?.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setIssueForm({...issueForm, communication_item_ids: [], communication_item_id: ''})}
                                            className="text-[10px] text-red-400 hover:text-red-300 font-bold uppercase tracking-wider"
                                        >
                                            Clear All Sets
                                        </button>
                                    )}
                                </div>

                                {/* Search & Add Dropdown */}
                                <SearchableSelect 
                                    options={items
                                        .filter(i => !i.is_issued && i.status === 'Available' && !issueForm.communication_item_ids?.includes(i.id))
                                        .map(i => ({
                                            value: i.id,
                                            label: `${i.name} [S/N: ${i.serial_number}] (${i.category})`,
                                            searchString: `${i.name} ${i.serial_number} ${i.brand_model || ''} ${i.category}`
                                        }))
                                    }
                                    value=""
                                    onChange={(val) => {
                                        if (val) {
                                            const updated = [...(issueForm.communication_item_ids || [])];
                                            if (!updated.includes(val)) updated.push(val);
                                            setIssueForm({
                                                ...issueForm, 
                                                communication_item_ids: updated,
                                                communication_item_id: updated[0] || ''
                                            });
                                        }
                                    }}
                                    placeholder={issueForm.communication_item_ids?.length > 0 ? "+ Click to add another equipment set to this recipient..." : "-- Search & Select Equipment Sets --"}
                                />

                                {/* Selected Sets Tag Chips */}
                                {issueForm.communication_item_ids?.length > 0 ? (
                                    <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2.5 bg-black/50 rounded-xl border border-violet-500/30 custom-scrollbar">
                                        {issueForm.communication_item_ids.map(id => {
                                            const itm = items.find(i => i.id === id);
                                            if (!itm) return null;
                                            return (
                                                <div key={id} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-violet-600/20 border border-violet-500/40 text-violet-200 text-xs shadow-sm animate-in fade-in">
                                                    <span className="font-bold">{itm.name}</span>
                                                    <span className="font-mono text-[11px] font-bold text-violet-300 bg-black/60 px-1.5 py-0.5 rounded border border-violet-500/30">
                                                        S/N: {itm.serial_number}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 font-medium">({itm.category})</span>
                                                    <button 
                                                        type="button" 
                                                        onClick={() => {
                                                            const updated = issueForm.communication_item_ids.filter(x => x !== id);
                                                            setIssueForm({
                                                                ...issueForm,
                                                                communication_item_ids: updated,
                                                                communication_item_id: updated[0] || ''
                                                            });
                                                        }}
                                                        className="p-1 rounded-md hover:bg-white/20 text-slate-400 hover:text-white transition-colors"
                                                        title="Remove this set"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="p-3 rounded-xl bg-black/30 border border-dashed border-white/10 text-center text-xs text-slate-500">
                                        No sets selected yet. Use the dropdown above to add one or multiple communication sets.
                                    </div>
                                )}
                            </div>

                            {/* 2. Recipient Category Switcher: Contingent vs Army */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-slate-300 uppercase tracking-widest ml-1">
                                    Recipient Category *
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setIssueForm({...issueForm, recipient_type: 'officer'})}
                                        className={`py-3 px-4 rounded-2xl border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all ${
                                            issueForm.recipient_type === 'officer'
                                                ? 'bg-violet-600/30 border-violet-500 text-white shadow-[0_0_20px_rgba(139,92,246,0.25)]'
                                                : 'bg-black/40 border-white/10 text-slate-400 hover:bg-white/5'
                                        }`}
                                    >
                                        <UserIcon size={16} className={issueForm.recipient_type === 'officer' ? 'text-violet-400' : 'text-slate-500'} />
                                        Contingent Officer (STF/Police)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIssueForm({...issueForm, recipient_type: 'army'})}
                                        className={`py-3 px-4 rounded-2xl border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all ${
                                            issueForm.recipient_type === 'army'
                                                ? 'bg-amber-600/30 border-amber-500 text-white shadow-[0_0_20px_rgba(245,158,11,0.25)]'
                                                : 'bg-black/40 border-white/10 text-slate-400 hover:bg-white/5'
                                        }`}
                                    >
                                        <Shield size={16} className={issueForm.recipient_type === 'army' ? 'text-amber-400' : 'text-slate-500'} />
                                        Sri Lanka Army Personnel
                                    </button>
                                </div>
                            </div>

                            {/* 3. Conditional Recipient Inputs */}
                            {issueForm.recipient_type === 'officer' ? (
                                <div className="space-y-1 p-4 rounded-2xl bg-violet-500/5 border border-violet-500/20">
                                    <label className="text-[10px] font-bold text-violet-300 uppercase tracking-widest flex items-center gap-1.5 mb-1">
                                        <UserIcon size={13} /> Receiving Contingent Officer *
                                    </label>
                                    <SearchableSelect 
                                        options={officers.map(o => {
                                            const label = formatOfficerName(o);
                                            return {
                                                value: o.id,
                                                label: label,
                                                searchString: `${o.name || ''} ${o.rank || ''} ${o.service_number || ''} ${o.passport_details || ''}`
                                            };
                                        })}
                                        value={issueForm.officer_id}
                                        onChange={(val) => setIssueForm({...issueForm, officer_id: val})}
                                        placeholder="-- Search Officer by Name, Rank, Number --"
                                    />
                                </div>
                            ) : (
                                <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                                    <div className="text-[11px] font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                                        <Shield size={14} /> Sri Lanka Army Personnel Information
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Soldier Name *</label>
                                            <input 
                                                type="text"
                                                required
                                                placeholder="e.g. K.M.D. Perera"
                                                value={issueForm.recipient_name}
                                                onChange={e => setIssueForm({...issueForm, recipient_name: e.target.value})}
                                                className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 placeholder-slate-600"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Rank *</label>
                                            <input 
                                                type="text"
                                                required
                                                placeholder="e.g. Major, Captain, Sergeant, Corporal, L/Cpl"
                                                value={issueForm.recipient_rank}
                                                onChange={e => setIssueForm({...issueForm, recipient_rank: e.target.value})}
                                                className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 placeholder-slate-600"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Contact Number</label>
                                            <input 
                                                type="text"
                                                placeholder="e.g. +509 ... / +94 ..."
                                                value={issueForm.recipient_phone}
                                                onChange={e => setIssueForm({...issueForm, recipient_phone: e.target.value})}
                                                className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 placeholder-slate-600"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Regt / Service No</label>
                                            <input 
                                                type="text"
                                                placeholder="e.g. S/54321"
                                                value={issueForm.recipient_regt_no}
                                                onChange={e => setIssueForm({...issueForm, recipient_regt_no: e.target.value})}
                                                className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 placeholder-slate-600"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Unit / Regiment</label>
                                            <input 
                                                type="text"
                                                placeholder="e.g. Sri Lanka Army / SF / Commando"
                                                value={issueForm.recipient_unit}
                                                onChange={e => setIssueForm({...issueForm, recipient_unit: e.target.value})}
                                                className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 placeholder-slate-600"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* 4. Duty & Battery */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Duty / Mission</label>
                                    <select
                                        value={issueForm.duty_type}
                                        onChange={e => setIssueForm({...issueForm, duty_type: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    >
                                        <option value="Night Patrol">Night Patrol</option>
                                        <option value="Convoy Escort">Convoy Escort</option>
                                        <option value="Perimeter Security">Perimeter Security</option>
                                        <option value="Base HQ Duty">Base HQ Duty</option>
                                        <option value="VIP Escort">VIP Escort</option>
                                        <option value="Army Joint Ops">Army Joint Ops</option>
                                        <option value="UN Joint Ops">UN Joint Ops</option>
                                        <option value="Other Duty">Other Duty</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Battery S/N (Optional)</label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. BAT-01821"
                                        value={issueForm.battery_serial} 
                                        onChange={e => setIssueForm({...issueForm, battery_serial: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500 placeholder-slate-600"
                                    />
                                </div>
                            </div>

                            {/* 5. System Timestamp (Auto Server Time) */}
                            <div className="p-3.5 rounded-xl bg-violet-950/20 border border-violet-500/20 flex items-start gap-3">
                                <Clock size={18} className="text-violet-400 mt-0.5 shrink-0" />
                                <div className="flex-1">
                                    <div className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                                        <span>Issue Date & Time</span>
                                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                            Host Server Time (Auto)
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        The exact timestamp is automatically captured from the host system clock upon confirmation. No manual date selection required.
                                    </p>
                                    <details className="mt-2 text-slate-400">
                                        <summary className="text-[10px] text-slate-500 cursor-pointer hover:text-slate-300 select-none">
                                            + Set Expected Return Date (Optional)
                                        </summary>
                                        <div className="mt-2 pt-2 border-t border-white/5">
                                            <input 
                                                type="datetime-local" 
                                                value={issueForm.expected_return_at} 
                                                onChange={e => setIssueForm({...issueForm, expected_return_at: e.target.value})}
                                                className="w-full px-3 py-1.5 bg-black/40 border border-white/10 rounded-lg text-white text-xs focus:outline-none focus:border-violet-500"
                                            />
                                        </div>
                                    </details>
                                </div>
                            </div>

                            {/* 6. Notes / Special Accessories */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Notes / Special Accessories</label>
                                <textarea 
                                    rows="2"
                                    placeholder="e.g. Issued with holster, spare battery, charger, hands-free earpiece..."
                                    value={issueForm.notes} 
                                    onChange={e => setIssueForm({...issueForm, notes: e.target.value})}
                                    className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-violet-500 resize-none placeholder-slate-600"
                                />
                            </div>

                            {/* Submit Bar */}
                            <div className="pt-4 border-t border-white/10 flex justify-end gap-3 sticky bottom-0 bg-[#0d0e14] py-2">
                                <button type="button" onClick={() => setIsIssueModalOpen(false)} className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white">Cancel</button>
                                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white flex items-center gap-2 shadow-lg shadow-violet-600/30">
                                    {saving && <Loader2 size={14} className="animate-spin" />}
                                    Confirm Issue {issueForm.communication_item_ids?.length > 1 ? `(${issueForm.communication_item_ids.length} Sets)` : ''}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: Return Equipment */}
            {isReturnModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsReturnModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl flex flex-col border border-white/10">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                                <RotateCcw size={18} className="text-purple-400" />
                                Return Equipment
                            </h2>
                            <button onClick={() => setIsReturnModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <form onSubmit={handleReturnSubmit} className="p-6 space-y-4">
                            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 space-y-1">
                                <div className="text-xs font-bold text-white">{selectedItem.name}</div>
                                <div className="text-xs font-mono text-purple-300">S/N: {selectedItem.serial_number}</div>
                                {selectedItem.officer && (
                                    <div className="text-[11px] text-slate-300 pt-1 border-t border-purple-500/20">
                                        Returning Officer: <strong>{formatOfficerName(selectedItem.officer)}</strong>
                                    </div>
                                )}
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
                                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-purple-600 hover:bg-purple-500 text-white flex items-center gap-2">
                                    {saving && <Loader2 size={14} className="animate-spin" />}
                                    Confirm Return
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 4: Edit Equipment */}
            {isEditModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsEditModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-xl relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl flex flex-col border border-white/10 max-h-[90vh]">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                                <Edit2 size={18} className="text-violet-400" />
                                Edit Equipment Details
                            </h2>
                            <button onClick={() => setIsEditModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <form onSubmit={handleUpdateItem} className="p-6 overflow-y-auto space-y-4 custom-scrollbar">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1 sm:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Equipment Name *</label>
                                    <input 
                                        type="text" 
                                        required 
                                        value={itemForm.name} 
                                        onChange={e => setItemForm({...itemForm, name: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Category *</label>
                                    <select
                                        value={itemForm.category}
                                        onChange={e => setItemForm({...itemForm, category: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    >
                                        <option value="VHF Handheld">VHF Handheld (Hytera PD 688)</option>
                                        <option value="VHF Mobile Set">VHF Mobile Set (Hytera MD 788)</option>
                                        <option value="VHF Base Station">VHF Base Station (Hytera MD 788G)</option>
                                        <option value="VHF Man Pack">VHF Man Pack (Hytera)</option>
                                        <option value="Repeater Station">Repeater Station (Hytera)</option>
                                        <option value="HF Radio">HF Tactical Radio Set (Codan)</option>
                                        <option value="Search Light">Search Light / Tactical Torch</option>
                                        <option value="UHF Handheld">UHF Handheld (Walkie-Talkie)</option>
                                        <option value="UHF Base/Vehicle">UHF Base / Vehicle Set</option>
                                        <option value="Other">Other Communication Asset</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Brand & Model</label>
                                    <input 
                                        type="text" 
                                        value={itemForm.brand_model} 
                                        onChange={e => setItemForm({...itemForm, brand_model: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1 sm:col-span-2">
                                    <label className="text-[10px] font-bold text-violet-400 uppercase tracking-widest ml-1">
                                        Serial Number (Unique) *
                                    </label>
                                    <input 
                                        type="text" 
                                        required 
                                        value={itemForm.serial_number} 
                                        onChange={e => setItemForm({...itemForm, serial_number: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/60 border border-violet-500/40 rounded-xl text-violet-200 font-mono font-bold text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Frequency / Channel</label>
                                    <input 
                                        type="text" 
                                        value={itemForm.frequency_band} 
                                        onChange={e => setItemForm({...itemForm, frequency_band: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Storage Location</label>
                                    <input 
                                        type="text" 
                                        value={itemForm.location} 
                                        onChange={e => setItemForm({...itemForm, location: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1 sm:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Included Accessories</label>
                                    <input 
                                        type="text" 
                                        value={itemForm.accessories} 
                                        onChange={e => setItemForm({...itemForm, accessories: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Condition</label>
                                    <select
                                        value={itemForm.condition}
                                        onChange={e => setItemForm({...itemForm, condition: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    >
                                        <option value="Good">Good (Operational)</option>
                                        <option value="Fair">Fair</option>
                                        <option value="Faulty">Faulty (Needs Attention)</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Status</label>
                                    <select
                                        value={itemForm.status}
                                        disabled={selectedItem.is_issued}
                                        onChange={e => setItemForm({...itemForm, status: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500 disabled:opacity-50"
                                    >
                                        <option value="Available">Available</option>
                                        <option value="Issued" disabled>Issued (Managed via Issue/Return)</option>
                                        <option value="Under Maintenance">Under Maintenance</option>
                                        <option value="Damaged">Damaged</option>
                                    </select>
                                </div>
                            </div>
                            <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white">Cancel</button>
                                <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-violet-600 hover:bg-violet-500 text-white flex items-center gap-2">
                                    {saving && <Loader2 size={14} className="animate-spin" />}
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
