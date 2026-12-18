'use client';
import React, { useState, useEffect, useRef } from 'react';
import api from '@/lib/axios';
import { useAlert } from '@/components/AlertProvider';
import { Package, Plus, Trash2, ArrowRightLeft, ArrowDownToLine, Archive, Utensils, PenTool, Loader2, X, FileText, CheckCircle2, AlertTriangle, User as UserIcon, Search, MapPin, Calendar, Pencil, Eye, History, Settings, Armchair, Monitor, Truck, Paperclip, Sparkles, HeartPulse, Fuel, Wrench, Zap, Briefcase } from 'lucide-react';
import Pagination from '@/components/Pagination';

export const subCategories = {
    'Permanent': ['Furniture', 'IT Equipment', 'Machinery', 'Vehicles', 'Office Equipment', 'Other'],
    'Consumables': ['Office Supplies', 'Cleaning Supplies', 'Medical Supplies', 'Fuel & Lubricants', 'Other'],
    'Temporary': ['Hand Tools', 'Power Tools', 'Event Gear', 'Other']
};

export const getBgImage = (category, sub_category) => {
    if (sub_category === 'Furniture') return '/images/categories/furniture_bg.jpg';
    if (sub_category === 'IT Equipment') return '/images/categories/it_equipment_bg.jpg';
    if (sub_category === 'Vehicles') return '/images/categories/vehicles_bg.jpg';
    if (sub_category === 'Office Supplies') return '/images/categories/office_supplies_bg.jpg';
    if (sub_category === 'Cleaning Supplies') return '/images/categories/cleaning_bg.jpg';
    if (sub_category === 'Medical Supplies') return '/images/categories/medical_bg.jpg';
    if (sub_category === 'Hand Tools' || sub_category === 'Power Tools') return '/images/categories/tools_bg.jpg';
    
    // Fallbacks
    if (category === 'Permanent') return '/images/categories/permanent_bg.jpg';
    if (category === 'Consumables') return '/images/categories/consumables_bg.jpg';
    if (category === 'Temporary') return '/images/categories/tools_bg.jpg';
    
    return '/images/categories/default_bg.jpg';
};

export const getIconImage = (category, sub_category) => {
    if (sub_category === 'Furniture') return '/images/categories/furniture_icon.png';
    if (sub_category === 'IT Equipment') return '/images/categories/it_equipment_icon.png';
    if (sub_category === 'Vehicles') return '/images/categories/vehicles_icon.png';
    if (sub_category === 'Office Supplies') return '/images/categories/office_supplies_icon.png';
    if (sub_category === 'Cleaning Supplies') return '/images/categories/cleaning_icon.png';
    if (sub_category === 'Medical Supplies') return '/images/categories/medical_icon.png';
    if (sub_category === 'Hand Tools' || sub_category === 'Power Tools') return '/images/categories/tools_icon.png';
    
    if (category === 'Permanent') return '/images/categories/permanent_icon.png';
    if (category === 'Consumables') return '/images/categories/consumables_icon.png';
    if (category === 'Temporary') return '/images/categories/tools_icon.png';
    
    return '/images/categories/default_icon.png';
};

export const getSubCategoryLucideIcon = (category, sub_category) => {
    if (sub_category === 'Furniture') return <Armchair size={20} />;
    if (sub_category === 'IT Equipment') return <Monitor size={20} />;
    if (sub_category === 'Machinery') return <Settings size={20} />;
    if (sub_category === 'Vehicles') return <Truck size={20} />;
    if (sub_category === 'Office Supplies' || sub_category === 'Office Equipment') return <Paperclip size={20} />;
    if (sub_category === 'Cleaning Supplies') return <Sparkles size={20} />;
    if (sub_category === 'Medical Supplies') return <HeartPulse size={20} />;
    if (sub_category === 'Fuel & Lubricants') return <Fuel size={20} />;
    if (sub_category === 'Hand Tools') return <Wrench size={20} />;
    if (sub_category === 'Power Tools') return <Zap size={20} />;
    if (sub_category === 'Event Gear') return <Briefcase size={20} />;
    
    if (category === 'Permanent') return <Archive size={20} />;
    if (category === 'Consumables') return <Package size={20} />;
    if (category === 'Temporary') return <Wrench size={20} />;
    return <Package size={20} />;
};
const formatNameWithInitials = (fullName) => {
    if (!fullName) return '';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    const lastName = parts.pop();
    const initials = parts.map(p => p.charAt(0).toUpperCase() + '.').join('');
    return `${initials} ${lastName}`;
};

const SearchableSelect = ({ options, value, onChange, placeholder }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const wrapperRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find(o => o.value === value);
    const filteredOptions = options.filter(o => o.label.toLowerCase().includes(search.toLowerCase()));

    return (
        <div ref={wrapperRef} className="relative w-full group">
            <div 
                className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white cursor-pointer hover:border-white/20 hover:bg-black/60 shadow-inner flex items-center justify-between transition-all"
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className={selectedOption ? "text-white text-sm" : "text-slate-500 text-sm"}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <span className="text-slate-500 text-xs">▼</span>
            </div>
            
            {isOpen && (
                <div className="absolute z-[100] w-full mt-2 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
                    <div className="p-3 border-b border-white/5 bg-black/50">
                        <input 
                            type="text" 
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500/50 shadow-inner" 
                            placeholder="Type to search..." 
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            autoFocus
                        />
                    </div>
                    <div className="max-h-60 overflow-y-auto custom-scrollbar">
                        {filteredOptions.length === 0 ? (
                            <div className="p-4 text-center text-slate-500 text-sm font-medium">No results found</div>
                        ) : (
                            filteredOptions.map(option => (
                                <div 
                                    key={option.value} 
                                    className="px-5 py-3 hover:bg-indigo-500/20 cursor-pointer text-sm text-slate-300 hover:text-white transition-colors border-b border-white/5 last:border-0"
                                    onClick={() => {
                                        onChange(option.value);
                                        setIsOpen(false);
                                        setSearch('');
                                    }}
                                >
                                    {option.label}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default function LogisticsPage() {
    const [items, setItems] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeCategory, setActiveCategory] = useState('Permanent'); // Permanent, Consumables, Mess, Temporary, AuditLogs
    const [auditCategoryFilter, setAuditCategoryFilter] = useState('All'); // All, Permanent, Consumables, Temporary
    const [isHydrated, setIsHydrated] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        const saved = localStorage.getItem('logistics_activeCategory');
        if (saved) setActiveCategory(saved);
        setIsHydrated(true);
    }, []);

    useEffect(() => {
        if (isHydrated) {
            localStorage.setItem('logistics_activeCategory', activeCategory);
        }
    }, [activeCategory, isHydrated]);

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
    const { showAlert, showConfirm } = useAlert();
    
    const [selectedItem, setSelectedItem] = useState(null);
    const [officers, setOfficers] = useState([]);
    const [saving, setSaving] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // Forms
    const [addForm, setAddForm] = useState({ name: '', category: 'Permanent', sub_category: 'Furniture', is_serialized: false, serial_numbers_input: '', stock_level: 0, expiry_date: '' });
    const [transactionForm, setTransactionForm] = useState({ officer_id: '', location: '', type: 'Issue', quantity: 1, notes: '', expected_return_date: '', serial_ids: [] });

    // Modals for CRUD
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editForm, setEditForm] = useState({ id: null, name: '', category: 'Permanent', sub_category: 'Furniture', is_serialized: false, serial_numbers_input: '', stock_level: 0 });
    
    const [isAssignmentsModalOpen, setIsAssignmentsModalOpen] = useState(false);
    const [assignmentsItem, setAssignmentsItem] = useState(null);

    const [isDamageModalOpen, setIsDamageModalOpen] = useState(false);
    const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
    const [restockItem, setRestockItem] = useState(null);
    const [restockForm, setRestockForm] = useState({ amount: 1, notes: '' });
    const [damageForm, setDamageForm] = useState({ item_id: null, action: 'report_damage', quantity: 1, max_quantity: 0, serial_ids: [], notes: '' });

    const categories = [
        { id: 'Permanent', label: 'Fixed Assets', icon: <Archive size={14} /> },
        { id: 'Consumables', label: 'Consumables', icon: <FileText size={14} /> },
        { id: 'Temporary', label: 'Tools & Temp', icon: <PenTool size={14} /> },
        { id: 'AuditLogs', label: 'Audit Logs', icon: <History size={14} /> },
    ];

    useEffect(() => {
        if (!isHydrated) return;
        fetchData(true);
        const interval = setInterval(() => {
            fetchData(false);
        }, 10000);
        return () => clearInterval(interval);
    }, [activeCategory, isHydrated]);

    const fetchData = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            if (activeCategory === 'AuditLogs') {
                const res = await api.get('/logistic-transactions');
                setAuditLogs(res.data);
            } else {
                const [iRes, oRes] = await Promise.all([
                    api.get(`/logistic-items?category=${activeCategory}`),
                    api.get('/officers').catch(() => ({ data: [] }))
                ]);
                setItems(iRes.data);
                setOfficers(oRes.data);
            }
        } catch (e) {
            if (showLoading) {
                showAlert(e.response?.data?.message || 'Failed to load logistics data.', 'error');
            }
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const filteredItems = items.filter(item => {
        const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
        const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                              (item.sub_category && item.sub_category.toLowerCase().includes(searchQuery.toLowerCase())) ||
                              (item.id && item.id.toString().includes(searchQuery));
        return matchesCategory && matchesSearch;
    }).sort((a, b) => b.id - a.id);

    const filteredAuditLogs = auditLogs.filter(log => {
        const matchesCategory = auditCategoryFilter === 'All' || log.logistic_item?.category === auditCategoryFilter;
        const searchLower = searchQuery.toLowerCase();
        const matchesSearch = !searchQuery || (
            (log.logistic_item?.name || '').toLowerCase().includes(searchLower) ||
            (log.type || '').toLowerCase().includes(searchLower) ||
            (log.notes || '').toLowerCase().includes(searchLower) ||
            (log.officer?.name || '').toLowerCase().includes(searchLower) ||
            (log.location || '').toLowerCase().includes(searchLower)
        );
        return matchesCategory && matchesSearch;
    }).sort((a, b) => b.id - a.id);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, activeCategory, auditCategoryFilter]);

    const paginatedItems = filteredItems.slice((currentPage - 1) * 10, currentPage * 10);
    const paginatedAuditLogs = filteredAuditLogs.slice((currentPage - 1) * 10, currentPage * 10);

    const handleAddItem = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = { ...addForm, category: activeCategory };
            if (payload.is_serialized && payload.serial_numbers_input) {
                payload.serial_numbers = payload.serial_numbers_input.split(/[\n,]+/).map(s => s.trim()).filter(s => s);
            }
            await api.post('/logistic-items', payload);
            setIsAddModalOpen(false);
            setAddForm({ name: '', category: activeCategory, sub_category: subCategories[activeCategory]?.[0] || 'Furniture', is_serialized: false, serial_numbers_input: '', stock_level: 0, expiry_date: '' });
            fetchData();
            showAlert('Item registered successfully.', 'success');
        } catch (e) {
            showAlert('Failed to register item.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleTransaction = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = { ...transactionForm, logistic_item_id: selectedItem.id };
            if (payload.type === 'Issue') {
                payload.expected_return_date = new Date().toISOString().split('T')[0];
            }
            await api.post('/logistic-transactions', payload);
            setIsTransactionModalOpen(false);
            fetchData();
            showAlert('Transaction successful.', 'success');
        } catch (e) {
            showAlert('Transaction failed. Check stock levels or officer selection.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (id) => {
        showConfirm('Delete this logistics record permanently?', async () => {
            try {
                await api.delete(`/logistic-items/${id}`);
                fetchData();
                showAlert('Logistics record deleted.', 'success');
            } catch (e) {
                showAlert('Failed to delete record.', 'error');
            }
        });
    };

    const openDamageModal = (item, action) => {
        setSelectedItem(item);
        const max_qty = action === 'report_damage' ? item.stock_level : item.damaged_stock;
        setDamageForm({ item_id: item.id, action, quantity: 1, max_quantity: max_qty, serial_ids: [] });
        setIsDamageModalOpen(true);
    };

    const handleDamageSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                action: damageForm.action,
                quantity: damageForm.quantity,
                serial_ids: damageForm.serial_ids,
                notes: damageForm.notes
            };
            await api.put(`/logistic-items/${damageForm.item_id}`, payload);
            setIsDamageModalOpen(false);
            fetchData();
            showAlert(damageForm.action === 'report_damage' ? 'Damage reported successfully.' : 'Item repaired successfully.', 'success');
        } catch (e) {
            showAlert('Failed to process damage action.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const openEditModal = (item) => {
        setEditForm({ 
            id: item.id, 
            name: item.name, 
            category: item.category,
            sub_category: item.sub_category || '',
            is_serialized: Boolean(item.is_serialized),
            serial_numbers_input: item.serials ? item.serials.map(s => s.serial_number).join(', ') : '',
            stock_level: item.stock_level,
            unit: item.unit || 'Nos'
        });
        setIsEditModalOpen(true);
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = { ...editForm };
            if (payload.is_serialized && payload.serial_numbers_input) {
                payload.serial_numbers = payload.serial_numbers_input.split(/[\n,]+/).map(s => s.trim()).filter(s => s);
            }
            await api.put(`/logistic-items/${editForm.id}`, payload);
            setIsEditModalOpen(false);
            fetchData();
            showAlert('Item updated successfully.', 'success');
        } catch (e) {
            showAlert('Failed to update item.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const openRestockModal = (item) => {
        setRestockItem(item);
        setRestockForm({ amount: 1, notes: '' });
        setIsRestockModalOpen(true);
    };

    const handleRestockSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.put(`/logistic-items/${restockItem.id}`, { 
                action: 'restock', 
                amount: parseInt(restockForm.amount),
                notes: restockForm.notes 
            });
            setIsRestockModalOpen(false);
            fetchData();
            showAlert('Stock updated successfully.', 'success');
        } catch (error) {
            console.error('Failed to restock item:', error);
            showAlert('Failed to restock item.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const openAssignmentsModal = (item) => {
        setAssignmentsItem(item);
        setIsAssignmentsModalOpen(true);
    };

    const openTransaction = (item, type) => {
        setSelectedItem(item);
        setTransactionForm({ officer_id: '', location: '', type, quantity: 1, notes: '', expected_return_date: '', serial_ids: [], issue_transaction_id: '' });
        setIsTransactionModalOpen(true);
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-700 relative">
            
            {/* Header Section */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 glass-panel rounded-3xl p-6 md:px-8 border-b-0 border-r-0 border-l-indigo-500/20">
                <div>
                    <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-indigo-500/50 tracking-tight flex items-center gap-3">
                        <Package size={24} className="text-indigo-500" />
                        Logistics Command
                    </h1>
                    <p className="text-[11px] font-semibold tracking-[0.2em] text-slate-500 uppercase mt-2">Asset, Supply & Ration Management</p>
                </div>
                
                <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                    <div className="flex flex-wrap bg-black/40 p-1 rounded-2xl border border-white/5">
                        {categories.map(cat => (
                            <button 
                                key={cat.id}
                                onClick={() => setActiveCategory(cat.id)}
                                className={`px-4 py-2.5 rounded-xl text-[10px] font-bold tracking-widest uppercase transition-all flex items-center gap-2 ${activeCategory === cat.id ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shadow-[inset_0_0_15px_rgba(99,102,241,0.2)]' : 'text-slate-500 hover:text-white'}`}
                            >
                                {cat.icon} <span className="hidden sm:inline">{cat.label}</span>
                            </button>
                        ))}
                    </div>
                    <button 
                        onClick={() => setIsAddModalOpen(true)}
                        className="glass-button px-6 py-3 rounded-xl font-bold tracking-[0.1em] text-[10px] uppercase flex items-center gap-2 text-indigo-400 border-indigo-500/30 hover:text-white hover:border-indigo-500/50"
                    >
                        <Plus size={14} strokeWidth={2.5} /> Register Item
                    </button>
                </div>
            </div>

            {/* Search Bar & Filters */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 px-5 py-3.5 bg-black/40 border border-white/5 rounded-2xl shadow-inner w-full md:w-[400px]">
                    <Search size={16} className="text-slate-500" />
                    <input 
                        type="text" 
                        placeholder="Search logs or items..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-transparent border-none outline-none text-xs font-bold text-white placeholder-slate-500 w-full tracking-wide"
                    />
                </div>
                
                {activeCategory === 'AuditLogs' && (
                    <div className="flex items-center gap-2 p-1.5 bg-black/40 border border-white/5 rounded-2xl shadow-inner overflow-x-auto w-full sm:w-auto">
                        {[{id: 'All', label: 'All Logs'}, {id: 'Permanent', label: 'Fixed Assets'}, {id: 'Consumables', label: 'Consumables'}, {id: 'Temporary', label: 'Tools & Temp'}].map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => setAuditCategoryFilter(cat.id)}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black tracking-widest uppercase transition-all whitespace-nowrap ${
                                    auditCategoryFilter === cat.id 
                                    ? 'bg-white/10 text-white shadow-md' 
                                    : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="animate-spin text-indigo-500" size={32} /></div>
            ) : activeCategory === 'AuditLogs' ? (
                <div className="w-full overflow-x-auto glass-panel rounded-3xl animate-in slide-in-from-bottom-4 duration-500 border border-white/5 shadow-2xl">
                    <table className="w-full text-left border-collapse min-w-[1000px]">
                        <thead>
                            <tr className="border-b border-white/10 bg-black/40">
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Date & Time</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Transaction Type</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Item Details</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Officer / Location</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap text-center">Qty</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap text-center">Balance Stock</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Remarks</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Authorized By</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {paginatedAuditLogs.map(log => (
                                <tr key={log.id} className="hover:bg-white/[0.02] transition-colors group">
                                    <td className="p-5">
                                        <div className="text-xs text-white font-bold">{new Date(log.created_at).toLocaleDateString()}</div>
                                        <div className="text-[10px] text-slate-500 font-mono mt-1 tracking-widest">{new Date(log.created_at).toLocaleTimeString()}</div>
                                    </td>
                                    <td className="p-5">
                                        <div className={`inline-flex px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border shadow-inner ${
                                            log.type === 'Issue' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                                            log.type === 'Return' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                            log.type === 'Add Stock' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                                            log.type === 'Damage' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                                            log.type === 'Repair' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                            'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                        }`}>
                                            {log.type}
                                        </div>
                                    </td>
                                    <td className="p-5">
                                        <div className="text-xs font-black text-white">{log.logistic_item?.name || 'Unknown Item'}</div>
                                        <div className="text-[10px] text-slate-500 mt-1 uppercase tracking-widest">{log.logistic_item?.category}</div>
                                    </td>
                                    <td className="p-5">
                                        {log.officer ? (
                                            <div>
                                                <div className="text-xs font-bold text-white flex items-center gap-2"><UserIcon size={12} className="text-indigo-400"/> {log.officer.rank} {log.officer.name}</div>
                                                <div className="text-[10px] text-slate-500 font-mono mt-1 tracking-widest">{log.officer.service_number}</div>
                                            </div>
                                        ) : log.location ? (
                                            <div className="text-xs font-bold text-slate-300 flex items-center gap-2"><MapPin size={12} className="text-slate-500"/> {log.location}</div>
                                        ) : (
                                            <div className="text-xs font-bold text-slate-600">-</div>
                                        )}
                                    </td>
                                    <td className="p-5 text-center">
                                        <div className="text-sm font-black text-white font-mono">{log.quantity}</div>
                                    </td>
                                    <td className="p-5 text-center">
                                        <div className="text-sm font-black text-emerald-400 font-mono">{log.balance_stock}</div>
                                    </td>
                                    <td className="p-5 max-w-[200px]">
                                        <div className="text-[11px] text-slate-400 whitespace-pre-wrap">{log.notes || '-'}</div>
                                    </td>
                                    <td className="p-5">
                                        <div className="text-[11px] font-bold text-slate-300 tracking-wider flex items-center gap-2">
                                            <div className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[8px] border border-indigo-500/30">
                                                {log.user?.name ? log.user.name.charAt(0) : 'A'}
                                            </div>
                                            {log.user?.name || 'Admin'}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredAuditLogs.length === 0 && (
                                <tr>
                                    <td colSpan="8" className="p-10 text-center text-slate-500 text-sm font-bold tracking-widest uppercase">No audit logs found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                    <Pagination 
                        currentPage={currentPage} 
                        totalItems={filteredAuditLogs.length} 
                        onPageChange={setCurrentPage} 
                    />
                </div>
            ) : (
                <div className="w-full overflow-x-auto glass-panel rounded-3xl animate-in slide-in-from-bottom-4 duration-500 border border-white/5 shadow-2xl">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead>
                            <tr className="border-b border-white/10 bg-black/40">
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Item Details</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap text-center">Stock Levels</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap text-center">Condition Stats</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap w-64">Latest Assignments</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {paginatedItems.map(item => {
                                    const activeIssues = item.transactions ? item.transactions.filter(t => t.type === 'Issue' && !t.is_returned) : [];
                                    const totalIssued = activeIssues.reduce((sum, t) => sum + parseInt(t.quantity), 0);

                                    return (
                                        <tr key={item.id} className="hover:bg-white/[0.02] transition-colors group">
                                            <td className="p-5">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center flex-shrink-0 shadow-inner group-hover:border-indigo-500/30 group-hover:bg-indigo-500/5 transition-all">
                                                        {getSubCategoryLucideIcon(item.category, item.sub_category) || <Package size={18} className="text-indigo-400" />}
                                                    </div>
                                                    <div>
                                                        <h3 className="text-sm font-black text-white tracking-wide">{item.name}</h3>
                                                        <div className="flex items-center gap-1.5 mt-1.5">
                                                            <Archive size={10} className="text-slate-500" />
                                                            <span className="text-[10px] font-bold text-slate-500 font-mono tracking-widest uppercase">
                                                                {item.is_serialized ? `${item.serials?.length || 0} Serialized Units` : 'Bulk Asset'}
                                                            </span>
                                                            {item.sub_category && (
                                                                <span className="text-[10px] font-bold text-indigo-500/70 font-mono tracking-widest uppercase ml-2 px-1.5 py-0.5 bg-indigo-500/10 rounded">
                                                                    {item.sub_category}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            
                                            <td className="p-5 text-center align-middle">
                                                <div className="flex items-center justify-center gap-4">
                                                    <div className="text-center">
                                                        <div className="text-[8px] font-bold text-emerald-500 uppercase tracking-widest mb-1">Avail</div>
                                                        <div className="text-lg font-black text-emerald-400 font-mono flex items-baseline justify-center gap-1">
                                                            {item.stock_level}
                                                            <span className="text-[10px] font-bold text-emerald-500/50 uppercase tracking-widest">{item.unit || 'Nos'}</span>
                                                        </div>
                                                    </div>
                                                    <div className="w-px h-8 bg-white/10"></div>
                                                    <div className="text-center">
                                                        <div className="text-[8px] font-bold text-blue-500 uppercase tracking-widest mb-1">Issued</div>
                                                        <div className="text-lg font-black text-blue-400 font-mono">{totalIssued}</div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="p-5 text-center align-middle">
                                                <div className="flex items-center justify-center gap-2">
                                                    <div className="text-center bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 shadow-[inset_0_0_10px_rgba(52,211,153,0.1)]">
                                                        <div className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Working</div>
                                                        <div className="text-sm font-black text-emerald-400 font-mono flex items-baseline justify-center gap-1">
                                                            {item.stock_level + totalIssued}
                                                            <span className="text-[8px] font-bold text-emerald-500/50 uppercase tracking-widest">{item.unit || 'Nos'}</span>
                                                        </div>
                                                    </div>
                                                    <div className="text-center bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20 shadow-[inset_0_0_10px_rgba(239,68,68,0.1)]">
                                                        <div className="text-[8px] font-black text-red-500 uppercase tracking-widest">Damaged</div>
                                                        <div className="text-sm font-black text-red-400 font-mono">{item.damaged_stock || 0}</div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="p-5 align-middle w-64">
                                                {totalIssued > 0 ? (
                                                    <div className="space-y-2">
                                                        {activeIssues.slice(0, 2).map(tx => (
                                                            <div key={tx.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
                                                                <div className="flex items-center gap-2 overflow-hidden mr-2">
                                                                    <UserIcon size={10} className="text-blue-400 flex-shrink-0" />
                                                                    <span className="text-[10px] font-bold text-blue-100 truncate line-clamp-1">
                                                                        {tx.officer && tx.location ? `${tx.officer.rank} ${formatNameWithInitials(tx.officer.name)} (${tx.location})` : (tx.officer ? `${tx.officer.rank} ${formatNameWithInitials(tx.officer.name)}` : tx.location)}
                                                                    </span>
                                                                </div>
                                                                <div className="text-[9px] font-black text-blue-400 bg-blue-500/20 px-1.5 py-0.5 rounded flex-shrink-0 flex items-center gap-1">
                                                                    x{tx.quantity}
                                                                    <span className="text-[7px] uppercase tracking-widest opacity-70">{item.unit || 'Nos'}</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                        {activeIssues.length > 2 && (
                                                            <div className="text-center text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-2 cursor-pointer hover:text-indigo-400 transition-colors" onClick={() => openAssignmentsModal(item)}>
                                                                + {activeIssues.length - 2} more (Click View)
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest py-3">
                                                        In Storage
                                                    </div>
                                                )}
                                            </td>

                                            <td className="p-5 text-right align-middle">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button onClick={() => openEditModal(item)} className="w-9 h-9 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all shadow-sm group/btn relative">
                                                        <Pencil size={14} />
                                                        <span className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/90 backdrop-blur-md border border-white/10 text-white text-[9px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg opacity-0 group-hover/btn:opacity-100 transition-all duration-300 pointer-events-none shadow-2xl z-50 translate-y-1 group-hover/btn:translate-y-0">Edit</span>
                                                    </button>
                                                    
                                                    <div className="w-px h-6 bg-white/10 mx-1"></div>
                                                    
                                                    {activeCategory === 'Consumables' && (
                                                        <button onClick={() => openRestockModal(item)} className="w-9 h-9 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center text-fuchsia-400 hover:text-fuchsia-300 hover:bg-fuchsia-500/20 hover:border-fuchsia-500/40 hover:shadow-[0_0_15px_rgba(217,70,239,0.2)] transition-all shadow-sm group/btn relative">
                                                            <Plus size={14} />
                                                            <span className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/90 backdrop-blur-md border border-fuchsia-500/30 text-fuchsia-100 text-[9px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg opacity-0 group-hover/btn:opacity-100 transition-all duration-300 pointer-events-none shadow-[0_0_20px_rgba(217,70,239,0.3)] z-50 translate-y-1 group-hover/btn:translate-y-0">Add Stock</span>
                                                        </button>
                                                    )}
                                                    
                                                    <button onClick={() => openTransaction(item, 'Issue')} disabled={item.stock_level < 1} className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/20 hover:border-indigo-500/40 hover:shadow-[0_0_15px_rgba(99,102,241,0.2)] transition-all shadow-sm disabled:opacity-30 disabled:cursor-not-allowed group/btn relative">
                                                        <ArrowRightLeft size={14} />
                                                        <span className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/90 backdrop-blur-md border border-indigo-500/30 text-indigo-100 text-[9px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg opacity-0 group-hover/btn:opacity-100 transition-all duration-300 pointer-events-none shadow-[0_0_20px_rgba(99,102,241,0.3)] z-50 translate-y-1 group-hover/btn:translate-y-0">Issue</span>
                                                    </button>
                                                    {activeCategory !== 'Consumables' && (
                                                        <button onClick={() => openTransaction(item, 'Return')} disabled={totalIssued < 1} className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-500/40 hover:shadow-[0_0_15px_rgba(52,211,153,0.2)] transition-all shadow-sm disabled:opacity-30 disabled:cursor-not-allowed group/btn relative">
                                                            <ArrowDownToLine size={14} />
                                                            <span className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/90 backdrop-blur-md border border-emerald-500/30 text-emerald-100 text-[9px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg opacity-0 group-hover/btn:opacity-100 transition-all duration-300 pointer-events-none shadow-[0_0_20px_rgba(52,211,153,0.3)] z-50 translate-y-1 group-hover/btn:translate-y-0">Return</span>
                                                        </button>
                                                    )}

                                                    <div className="w-px h-6 bg-white/10 mx-1"></div>
                                                    
                                                    <button onClick={() => openDamageModal(item, 'report_damage')} disabled={item.stock_level < 1} className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 hover:text-amber-300 hover:bg-amber-500/20 hover:border-amber-500/40 hover:shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all shadow-sm disabled:opacity-30 disabled:cursor-not-allowed group/btn relative">
                                                        <AlertTriangle size={14} />
                                                        <span className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/90 backdrop-blur-md border border-amber-500/30 text-amber-100 text-[9px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg opacity-0 group-hover/btn:opacity-100 transition-all duration-300 pointer-events-none shadow-[0_0_20px_rgba(245,158,11,0.3)] z-50 translate-y-1 group-hover/btn:translate-y-0">Damage</span>
                                                    </button>
                                                    <button onClick={() => openDamageModal(item, 'repair_damage')} disabled={!item.damaged_stock || item.damaged_stock < 1} className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-500/40 hover:shadow-[0_0_15px_rgba(6,182,212,0.2)] transition-all shadow-sm disabled:opacity-30 disabled:cursor-not-allowed group/btn relative">
                                                        <PenTool size={14} />
                                                        <span className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/90 backdrop-blur-md border border-cyan-500/30 text-cyan-100 text-[9px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg opacity-0 group-hover/btn:opacity-100 transition-all duration-300 pointer-events-none shadow-[0_0_20px_rgba(6,182,212,0.3)] z-50 translate-y-1 group-hover/btn:translate-y-0">Repair</span>
                                                    </button>

                                                    <div className="w-px h-6 bg-white/10 mx-1"></div>
                                                    
                                                    <button onClick={() => openAssignmentsModal(item)} disabled={totalIssued < 1} className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 hover:border-blue-500/40 hover:shadow-[0_0_15px_rgba(59,130,246,0.2)] transition-all shadow-sm disabled:opacity-30 disabled:cursor-not-allowed group/btn relative">
                                                        <Eye size={14} />
                                                        <span className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/90 backdrop-blur-md border border-blue-500/30 text-blue-100 text-[9px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg opacity-0 group-hover/btn:opacity-100 transition-all duration-300 pointer-events-none shadow-[0_0_20px_rgba(59,130,246,0.3)] z-50 translate-y-1 group-hover/btn:translate-y-0">View</span>
                                                    </button>

                                                    <div className="w-px h-6 bg-white/10 mx-1"></div>

                                                    <button onClick={() => handleDelete(item.id)} className="w-9 h-9 rounded-xl bg-red-500/5 border border-red-500/10 flex items-center justify-center text-red-500/70 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/30 transition-all shadow-sm group/btn relative">
                                                        <Trash2 size={14} />
                                                        <span className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/90 backdrop-blur-md border border-red-500/30 text-red-100 text-[9px] font-bold uppercase tracking-[0.2em] px-3 py-1.5 rounded-lg opacity-0 group-hover/btn:opacity-100 transition-all duration-300 pointer-events-none shadow-[0_0_20px_rgba(239,68,68,0.3)] z-50 translate-y-1 group-hover/btn:translate-y-0">Delete</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {filteredItems.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="p-16 text-center text-slate-500 font-bold uppercase tracking-widest text-xs">
                                            No assets found
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                        <Pagination 
                            currentPage={currentPage} 
                            totalItems={filteredItems.length} 
                            onPageChange={setCurrentPage} 
                        />
                    </div>
            )}


            {/* Add Item Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsAddModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"><Plus size={16} /></div>
                                Add {activeCategory} Asset
                            </h2>
                            <button onClick={() => setIsAddModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <div className="p-6">
                            <form id="addForm" onSubmit={handleAddItem} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Item Name *</label>
                                    <input type="text" required value={addForm.name} onChange={e => setAddForm({...addForm, name: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm shadow-inner" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Sub Category *</label>
                                    <select required value={addForm.sub_category} onChange={e => setAddForm({...addForm, sub_category: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm shadow-inner appearance-none cursor-pointer">
                                        {subCategories[activeCategory]?.map(sc => (
                                            <option key={sc} value={sc}>{sc}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Initial Stock Level</label>
                                        <input type="number" required={!addForm.is_serialized} disabled={addForm.is_serialized} value={addForm.is_serialized ? (addForm.serial_numbers_input ? addForm.serial_numbers_input.split(/[\n,]+/).filter(s => s.trim()).length : 0) : addForm.stock_level} onChange={e => setAddForm({...addForm, stock_level: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm font-mono shadow-inner disabled:opacity-50" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Unit</label>
                                        <select value={addForm.unit || 'Nos'} onChange={e => setAddForm({...addForm, unit: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm font-mono shadow-inner appearance-none cursor-pointer">
                                            <option value="Nos">Nos (Pieces)</option>
                                            <option value="Bundles">Bundles</option>
                                            <option value="Sets">Sets</option>
                                            <option value="Packs">Packs</option>
                                            <option value="Kg">Kg</option>
                                            <option value="L">Liters (L)</option>
                                            <option value="ml">ml</option>
                                            <option value="Boxes">Boxes</option>
                                        </select>
                                    </div>
                                </div>
                                {activeCategory === 'Permanent' && (
                                    <>
                                        <div className="flex items-center gap-3 mt-4 mb-2">
                                            <input 
                                                type="checkbox" 
                                                id="is_serialized" 
                                                checked={addForm.is_serialized} 
                                                onChange={e => setAddForm({...addForm, is_serialized: e.target.checked})}
                                                className="w-4 h-4 rounded border-white/10 bg-black/50 text-indigo-500 focus:ring-indigo-500/50"
                                            />
                                            <label htmlFor="is_serialized" className="text-xs font-bold text-slate-300">This item has specific Serial Numbers</label>
                                        </div>
                                        {addForm.is_serialized && (
                                            <div className="space-y-1">
                                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Serial Numbers (Comma or Newline separated)</label>
                                                <textarea 
                                                    value={addForm.serial_numbers_input} 
                                                    onChange={e => setAddForm({...addForm, serial_numbers_input: e.target.value})} 
                                                    className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm font-mono shadow-inner min-h-[100px] custom-scrollbar" 
                                                    placeholder="e.g. SN001, SN002&#10;SN003"
                                                />
                                            </div>
                                        )}
                                    </>
                                )}
                                {activeCategory === 'Mess' && (
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Expiry Date</label>
                                        <input type="date" value={addForm.expiry_date} onChange={e => setAddForm({...addForm, expiry_date: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm shadow-inner" />
                                    </div>
                                )}
                            </form>
                        </div>
                        <div className="p-6 border-t border-white/10 flex justify-end gap-4 bg-black/20 rounded-b-3xl">
                            <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Cancel</button>
                            <button type="submit" form="addForm" disabled={saving} className="glass-button px-8 py-3 rounded-xl font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 border-indigo-500/30 text-indigo-400 hover:text-white">
                                {saving ? <Loader2 className="animate-spin" size={14}/> : 'Register Item'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Item Modal */}
            {isEditModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"><Pencil size={16} /></div>
                                Edit {activeCategory} Asset
                            </h2>
                            <button onClick={() => setIsEditModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <div className="p-6">
                            <form id="editForm" onSubmit={handleEditSubmit} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Item Name *</label>
                                    <input type="text" required value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm shadow-inner" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Sub Category *</label>
                                    <select required value={editForm.sub_category} onChange={e => setEditForm({...editForm, sub_category: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm shadow-inner appearance-none cursor-pointer">
                                        {subCategories[editForm.category]?.map(sc => (
                                            <option key={sc} value={sc}>{sc}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Stock Level</label>
                                        <input type="number" required={!editForm.is_serialized} disabled={editForm.is_serialized} value={editForm.is_serialized ? (editForm.serial_numbers_input ? editForm.serial_numbers_input.split(/[\n,]+/).filter(s => s.trim()).length : 0) : editForm.stock_level} onChange={e => setEditForm({...editForm, stock_level: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm font-mono shadow-inner disabled:opacity-50" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Unit</label>
                                        <select value={editForm.unit || 'Nos'} onChange={e => setEditForm({...editForm, unit: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm font-mono shadow-inner appearance-none cursor-pointer">
                                            <option value="Nos">Nos (Pieces)</option>
                                            <option value="Bundles">Bundles</option>
                                            <option value="Sets">Sets</option>
                                            <option value="Packs">Packs</option>
                                            <option value="Kg">Kg</option>
                                            <option value="L">Liters (L)</option>
                                            <option value="ml">ml</option>
                                            <option value="Boxes">Boxes</option>
                                        </select>
                                    </div>
                                </div>
                                {activeCategory === 'Permanent' && (
                                    <>
                                        <div className="flex items-center gap-3 mt-4 mb-2">
                                            <input 
                                                type="checkbox" 
                                                id="edit_is_serialized" 
                                                checked={editForm.is_serialized} 
                                                onChange={e => setEditForm({...editForm, is_serialized: e.target.checked})}
                                                className="w-4 h-4 rounded border-white/10 bg-black/50 text-indigo-500 focus:ring-indigo-500/50"
                                            />
                                            <label htmlFor="edit_is_serialized" className="text-xs font-bold text-slate-300">This item has specific Serial Numbers</label>
                                        </div>
                                        {editForm.is_serialized && (
                                            <div className="space-y-1">
                                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Serial Numbers (Comma or Newline separated)</label>
                                                <textarea 
                                                    value={editForm.serial_numbers_input} 
                                                    onChange={e => setEditForm({...editForm, serial_numbers_input: e.target.value})} 
                                                    className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-indigo-500/50 text-sm font-mono shadow-inner min-h-[100px] custom-scrollbar" 
                                                    placeholder="e.g. SN001, SN002&#10;SN003"
                                                />
                                            </div>
                                        )}
                                    </>
                                )}
                            </form>
                        </div>
                        <div className="p-6 border-t border-white/10 flex justify-end gap-4 bg-black/20 rounded-b-3xl">
                            <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Cancel</button>
                            <button type="submit" form="editForm" disabled={saving} className="glass-button px-8 py-3 rounded-xl font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 border-indigo-500/30 text-indigo-400 hover:text-white">
                                {saving ? <Loader2 className="animate-spin" size={14}/> : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* View Assignments Modal */}
            {isAssignmentsModalOpen && assignmentsItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsAssignmentsModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-2xl relative z-10 animate-in zoom-in-95 duration-300 shadow-2xl border border-white/10 flex flex-col max-h-[85vh]">
                        <div className="p-6 border-b border-white/5 relative overflow-hidden bg-gradient-to-b from-white/5 to-transparent rounded-t-3xl flex-shrink-0">
                            <div className="absolute -top-10 -right-10 w-40 h-40 blur-[70px] rounded-full pointer-events-none opacity-30 bg-blue-500"></div>
                            
                            <div className="flex items-start justify-between relative z-10">
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-2xl bg-black/50 border border-blue-500/30 text-blue-400 flex items-center justify-center shadow-[0_0_30px_rgba(59,130,246,0.2)]">
                                        <History size={24} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 tracking-tight">
                                            Active Assignments
                                        </h2>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{assignmentsItem.name}</span>
                                            {assignmentsItem.is_serialized ? (
                                                <>
                                                    <span className="text-slate-600">•</span>
                                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] font-mono">{assignmentsItem.serials?.length || 0} UNITS</span>
                                                </>
                                            ) : null}
                                        </div>
                                    </div>
                                </div>
                                <button onClick={() => setIsAssignmentsModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400 bg-black/20"><X size={16} /></button>
                            </div>
                        </div>
                        
                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                            {assignmentsItem.transactions && assignmentsItem.transactions.filter(t => t.type === 'Issue' && !t.is_returned).length > 0 ? (
                                <div className="space-y-3">
                                    {assignmentsItem.transactions.filter(t => t.type === 'Issue' && !t.is_returned).map(tx => (
                                        <div key={tx.id} className="flex items-center justify-between p-4 rounded-2xl bg-black/40 border border-white/5 hover:border-blue-500/30 transition-all group">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
                                                    <UserIcon size={16} />
                                                </div>
                                                <div>
                                                    <div className="text-sm font-black text-white tracking-wide">
                                                        {tx.officer ? `${tx.officer.rank} ${formatNameWithInitials(tx.officer.name)}` : (tx.location || 'Unknown Destination')}
                                                    </div>
                                                    <div className="flex items-center gap-3 mt-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                                                        {(tx.officer && tx.location) && (
                                                            <div className="flex items-center gap-1 text-slate-400">
                                                                <MapPin size={10} /> {tx.location}
                                                            </div>
                                                        )}
                                                        <div className="flex items-center gap-1">
                                                            <Calendar size={10} /> {new Date(tx.created_at).toLocaleDateString()}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-center bg-blue-500/10 px-4 py-2 rounded-xl border border-blue-500/20 shadow-inner flex flex-col items-center justify-center min-w-[100px]">
                                                <div className="text-[9px] font-black text-blue-400 uppercase tracking-widest mb-0.5">Qty Issued</div>
                                                <div className="text-lg font-black text-white font-mono flex items-baseline gap-1">
                                                    {tx.quantity}
                                                    <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">{assignmentsItem.unit || 'Nos'}</span>
                                                </div>
                                                {assignmentsItem.is_serialized ? (tx.serials && tx.serials.length > 0 && (
                                                    <div className="mt-2 pt-2 border-t border-blue-500/20 w-full text-left">
                                                        <div className="text-[8px] font-bold text-blue-400/70 uppercase tracking-widest mb-1">Serial Numbers</div>
                                                        <div className="max-h-20 overflow-y-auto custom-scrollbar flex flex-col gap-1">
                                                            {tx.serials.map(s => (
                                                                <div key={s.id} className="text-[10px] font-mono text-slate-300 bg-black/40 px-2 py-1 rounded truncate">
                                                                    {s.serial_number}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )) : null}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-20 text-center flex flex-col items-center justify-center">
                                    <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
                                        <Archive size={24} className="text-slate-600" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Active Assignments</p>
                                    <p className="text-xs font-medium text-slate-500 mt-2">All stock is currently available in storage.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Damage Modal */}
            {isDamageModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsDamageModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-sm relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl overflow-hidden">
                        <div className={`absolute top-0 left-0 right-0 h-1 ${damageForm.action === 'report_damage' ? 'bg-gradient-to-r from-amber-500 to-red-500' : 'bg-gradient-to-r from-cyan-500 to-emerald-500'}`}></div>
                        <div className="p-6 border-b border-white/5 relative bg-gradient-to-b from-white/5 to-transparent text-center">
                            <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4 border ${damageForm.action === 'report_damage' ? 'bg-amber-500/10 border-amber-500/30 text-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.2)]' : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.2)]'}`}>
                                {damageForm.action === 'report_damage' ? <AlertTriangle size={28} /> : <PenTool size={28} />}
                            </div>
                            <h2 className="text-xl font-black text-white tracking-tight">
                                {damageForm.action === 'report_damage' ? 'Report Damage' : 'Repair Item'}
                            </h2>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">
                                Max available: {damageForm.max_quantity} {selectedItem?.unit || 'Nos'}
                            </p>
                        </div>
                        <div className="p-6">
                            <form id="damageForm" onSubmit={handleDamageSubmit} className="space-y-4">
                                {selectedItem?.is_serialized ? (
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Select Serial Numbers</label>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-2 bg-black/40 border border-white/5 rounded-2xl shadow-inner">
                                            {selectedItem.serials?.filter(s => damageForm.action === 'report_damage' ? s.status === 'Available' : s.status === 'Damaged').map(serial => (
                                                <label key={serial.id} className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer border transition-all ${damageForm.serial_ids.includes(serial.id) ? (damageForm.action === 'report_damage' ? 'bg-amber-500/20 border-amber-500/50 text-white' : 'bg-cyan-500/20 border-cyan-500/50 text-white') : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}>
                                                    <input 
                                                        type="checkbox" 
                                                        className="hidden"
                                                        checked={damageForm.serial_ids.includes(serial.id)}
                                                        onChange={(e) => {
                                                            if (e.target.checked) {
                                                                setDamageForm({...damageForm, serial_ids: [...damageForm.serial_ids, serial.id], quantity: damageForm.serial_ids.length + 1});
                                                            } else {
                                                                setDamageForm({...damageForm, serial_ids: damageForm.serial_ids.filter(id => id !== serial.id), quantity: damageForm.serial_ids.length - 1});
                                                            }
                                                        }}
                                                    />
                                                    <span className="text-[10px] font-mono tracking-wider truncate">{serial.serial_number}</span>
                                                </label>
                                            ))}
                                            {selectedItem.serials?.filter(s => damageForm.action === 'report_damage' ? s.status === 'Available' : s.status === 'Damaged').length === 0 && (
                                                <div className="col-span-full text-center text-xs text-slate-500 py-4">No serial numbers available to {damageForm.action === 'report_damage' ? 'report' : 'repair'}</div>
                                            )}
                                        </div>
                                        <div className="text-right text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                                            Selected Quantity: {damageForm.serial_ids.length}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Quantity ({selectedItem?.unit || 'Nos'})</label>
                                        <input 
                                            type="number" 
                                            required 
                                            min="1" 
                                            max={damageForm.max_quantity}
                                            value={damageForm.quantity} 
                                            onChange={e => setDamageForm({...damageForm, quantity: e.target.value})} 
                                            className="w-full px-4 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-white/20 text-center text-xl font-black font-mono shadow-inner transition-all hover:bg-black/60" 
                                        />
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1 flex items-center gap-2">
                                        <FileText size={12} className="text-slate-500" /> Remarks / Notes <span className="text-slate-600">(Optional)</span>
                                    </label>
                                    <input 
                                        type="text" 
                                        placeholder="Any special remarks or reasons..." 
                                        value={damageForm.notes || ''} 
                                        onChange={e => setDamageForm({...damageForm, notes: e.target.value})} 
                                        className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-slate-600 focus:border-indigo-500/50 text-sm shadow-inner transition-all hover:border-white/20 hover:bg-black/60 focus:bg-black/60 focus:ring-1 focus:ring-indigo-500/50" 
                                    />
                                </div>
                            </form>
                        </div>
                        <div className="p-4 border-t border-white/5 flex gap-3 bg-black/40">
                            <button type="button" onClick={() => setIsDamageModalOpen(false)} className="flex-1 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-all">Cancel</button>
                            <button type="submit" form="damageForm" disabled={saving || damageForm.quantity > damageForm.max_quantity || damageForm.quantity < 1} className={`flex-1 py-3 rounded-xl font-black tracking-widest text-xs uppercase flex items-center justify-center gap-2 transition-all ${damageForm.action === 'report_damage' ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30' : 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 border border-cyan-500/30'} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                {saving ? <Loader2 className="animate-spin" size={14}/> : 'Confirm'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Transaction Modal */}
            {isTransactionModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsTransactionModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-300 shadow-2xl border border-white/10">
                        <div className="p-8 border-b border-white/5 text-center relative overflow-hidden bg-gradient-to-b from-white/5 to-transparent rounded-t-3xl">
                            {/* Background Glow */}
                            <div className={`absolute -top-10 -right-10 w-40 h-40 blur-[70px] rounded-full pointer-events-none opacity-30 ${transactionForm.type === 'Issue' ? 'bg-indigo-500' : 'bg-emerald-500'}`}></div>
                            <div className={`absolute -bottom-10 -left-10 w-40 h-40 blur-[70px] rounded-full pointer-events-none opacity-20 ${transactionForm.type === 'Issue' ? 'bg-blue-500' : 'bg-green-500'}`}></div>
                            
                            <div className={`w-20 h-20 mx-auto rounded-3xl bg-black/50 border flex items-center justify-center mb-5 shadow-inner relative z-10 backdrop-blur-xl ${transactionForm.type === 'Issue' ? 'border-indigo-500/30 text-indigo-400 shadow-[0_0_30px_rgba(99,102,241,0.2)]' : 'border-emerald-500/30 text-emerald-400 shadow-[0_0_30px_rgba(52,211,153,0.2)]'}`}>
                                {transactionForm.type === 'Issue' ? <ArrowRightLeft size={32} /> : <ArrowDownToLine size={32} />}
                            </div>
                            <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-400 tracking-tight relative z-10 mb-4">
                                {transactionForm.type} Logistics Item
                            </h2>
                            <div className="flex flex-wrap items-center justify-center gap-3 relative z-10">
                                <div className="px-4 py-2 bg-black/40 rounded-xl text-[11px] text-slate-300 font-black tracking-widest uppercase border border-white/5 shadow-inner flex items-center gap-2">
                                    <Package size={14} className="text-slate-500"/>
                                    {selectedItem.name}
                                </div>
                                <div className={`px-4 py-2 rounded-xl text-[11px] font-black tracking-widest uppercase border shadow-inner flex items-center gap-2 ${transactionForm.type === 'Issue' ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20' : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'}`}>
                                    <Archive size={14} className={transactionForm.type === 'Issue' ? 'text-indigo-400' : 'text-emerald-400'}/>
                                    Avail: {selectedItem.stock_level} {selectedItem.unit || 'Nos'}
                                </div>
                            </div>
                        </div>
                        <div className="p-8">
                            <form id="txForm" onSubmit={handleTransaction} className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1 flex items-center gap-2">
                                        {transactionForm.type === 'Issue' ? <><UserIcon size={12} className="text-slate-500" /> Officer Handling Request <span className="text-slate-600">(Optional)</span></> : <><ArrowDownToLine size={12} className="text-emerald-500" /> Select Issued Transaction</>}
                                    </label>
                                    <div className="relative group">
                                        {transactionForm.type === 'Issue' ? (
                                            <SearchableSelect 
                                                options={[
                                                    { value: "", label: "-- SELECT PERSONNEL --" },
                                                    ...officers.map(o => ({
                                                        value: o.id,
                                                        label: `${o.rank} ${o.name} (${o.service_number})`
                                                    }))
                                                ]}
                                                value={transactionForm.officer_id}
                                                onChange={(val) => setTransactionForm({...transactionForm, officer_id: val})}
                                                placeholder="-- SELECT PERSONNEL --"
                                            />
                                        ) : (
                                            <SearchableSelect 
                                                options={[
                                                    { value: "", label: "-- SELECT PENDING ISSUE TO RETURN --" },
                                                    ...(selectedItem.transactions?.filter(t => t.type === 'Issue' && !t.is_returned).map(t => {
                                                        const officerName = t.officer ? `${t.officer.rank} ${t.officer.name}` : 'Unknown Officer';
                                                        const location = t.location ? ` - ${t.location}` : '';
                                                        return {
                                                            value: t.id.toString(),
                                                            label: `${officerName}${location} (Qty: ${t.quantity}) - ${new Date(t.created_at).toLocaleDateString()}`
                                                        };
                                                    }) || [])
                                                ]}
                                                value={transactionForm.issue_transaction_id || ''}
                                                onChange={(val) => {
                                                    const issue = selectedItem.transactions?.find(t => t.id.toString() === val);
                                                    setTransactionForm({
                                                        ...transactionForm, 
                                                        issue_transaction_id: val,
                                                        officer_id: issue?.officer_id || '',
                                                        location: issue?.location || '',
                                                        quantity: issue?.quantity || 1
                                                    });
                                                }}
                                                placeholder="-- SELECT PENDING ISSUE --"
                                            />
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1 flex items-center gap-2">
                                        <MapPin size={12} className="text-slate-500" /> Destination / Location <span className="text-slate-600">(Optional)</span>
                                    </label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. Main Gate, Alpha Company" 
                                        value={transactionForm.location} 
                                        onChange={e => setTransactionForm({...transactionForm, location: e.target.value})} 
                                        className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-slate-600 focus:border-indigo-500/50 text-sm shadow-inner transition-all hover:border-white/20 hover:bg-black/60 focus:bg-black/60 focus:ring-1 focus:ring-indigo-500/50" 
                                    />
                                </div>

                                {(!transactionForm.officer_id && !transactionForm.location) && (
                                    <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-r from-amber-500/20 to-amber-500/5 border border-amber-500/30 text-amber-400/90 shadow-[inset_0_0_15px_rgba(245,158,11,0.05)] animate-in fade-in zoom-in-95">
                                        <AlertTriangle size={16} className="flex-shrink-0 text-amber-500" />
                                        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-amber-200">Please select an officer or enter a destination.</p>
                                    </div>
                                )}

                                {selectedItem.is_serialized ? (
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Select Serial Numbers</label>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-2 bg-black/40 border border-white/5 rounded-2xl shadow-inner">
                                            {selectedItem.serials?.filter(s => transactionForm.type === 'Issue' ? s.status === 'Available' : s.status === 'Issued').map(serial => (
                                                <label key={serial.id} className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer border transition-all ${transactionForm.serial_ids.includes(serial.id) ? 'bg-indigo-500/20 border-indigo-500/50 text-white' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}>
                                                    <input 
                                                        type="checkbox" 
                                                        className="hidden"
                                                        checked={transactionForm.serial_ids.includes(serial.id)}
                                                        onChange={(e) => {
                                                            if (e.target.checked) {
                                                                setTransactionForm({...transactionForm, serial_ids: [...transactionForm.serial_ids, serial.id], quantity: transactionForm.serial_ids.length + 1});
                                                            } else {
                                                                setTransactionForm({...transactionForm, serial_ids: transactionForm.serial_ids.filter(id => id !== serial.id), quantity: transactionForm.serial_ids.length - 1});
                                                            }
                                                        }}
                                                    />
                                                    <span className="text-[10px] font-mono tracking-wider truncate">{serial.serial_number}</span>
                                                </label>
                                            ))}
                                            {selectedItem.serials?.filter(s => transactionForm.type === 'Issue' ? s.status === 'Available' : s.status === 'Issued').length === 0 && (
                                                <div className="col-span-full text-center text-xs text-slate-500 py-4">No serial numbers available to {transactionForm.type.toLowerCase()}</div>
                                            )}
                                        </div>
                                        <div className="text-right text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                                            Selected Quantity: {transactionForm.serial_ids.length}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Quantity ({selectedItem?.unit || 'Nos'})</label>
                                            <input 
                                                type="number" 
                                                required 
                                                min="1" 
                                                max={transactionForm.type === 'Issue' ? selectedItem.stock_level : undefined}
                                                value={transactionForm.quantity}
                                                onChange={e => setTransactionForm({...transactionForm, quantity: e.target.value})}
                                                className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white focus:border-indigo-500/50 text-xl font-black font-mono shadow-inner transition-all hover:border-white/20 hover:bg-black/60 focus:bg-black/60 focus:ring-1 focus:ring-indigo-500/50"
                                            />
                                        </div>

                                    </div>
                                )}
                                
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1 flex items-center gap-2">
                                        <FileText size={12} className="text-slate-500" /> Remarks / Notes <span className="text-slate-600">(Optional)</span>
                                    </label>
                                    <input 
                                        type="text" 
                                        placeholder="Any special remarks or reasons..." 
                                        value={transactionForm.notes || ''} 
                                        onChange={e => setTransactionForm({...transactionForm, notes: e.target.value})} 
                                        className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-slate-600 focus:border-indigo-500/50 text-sm shadow-inner transition-all hover:border-white/20 hover:bg-black/60 focus:bg-black/60 focus:ring-1 focus:ring-indigo-500/50" 
                                    />
                                </div>
                            </form>
                        </div>
                        <div className="p-6 border-t border-white/5 flex gap-4 bg-black/50 rounded-b-3xl backdrop-blur-xl">
                            <button type="button" onClick={() => setIsTransactionModalOpen(false)} className="flex-[0.35] py-4 rounded-xl text-[11px] font-bold uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/5 transition-all border border-transparent hover:border-white/10">Cancel</button>
                            <button type="submit" form="txForm" disabled={saving || (!transactionForm.officer_id && !transactionForm.location)} className={`flex-1 py-4 rounded-xl font-black tracking-[0.1em] text-xs uppercase flex items-center justify-center gap-3 border shadow-[inset_0_0_20px_rgba(255,255,255,0.05)] transition-all duration-300 ${transactionForm.type === 'Issue' ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/40 hover:bg-indigo-500/20 hover:shadow-[0_0_25px_rgba(99,102,241,0.3)]' : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/20 hover:shadow-[0_0_25px_rgba(52,211,153,0.3)]'} disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-[inset_0_0_20px_rgba(255,255,255,0.05)]`}>
                                {saving ? <Loader2 className="animate-spin" size={16}/> : (transactionForm.type === 'Issue' ? 'Confirm Issue' : 'Confirm Return')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            {isRestockModalOpen && restockItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsRestockModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-300 shadow-2xl border border-white/10 flex flex-col max-h-[85vh]">
                        <div className="p-6 border-b border-white/5 relative overflow-hidden bg-gradient-to-b from-fuchsia-500/10 to-transparent rounded-t-3xl flex-shrink-0">
                            <div className="absolute -top-10 -right-10 w-40 h-40 blur-[70px] rounded-full pointer-events-none opacity-30 bg-fuchsia-500"></div>
                            <div className="flex items-start justify-between relative z-10">
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-2xl bg-black/50 border border-fuchsia-500/30 text-fuchsia-400 flex items-center justify-center shadow-[0_0_30px_rgba(217,70,239,0.2)]">
                                        <Plus size={24} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 tracking-tight">
                                            Restock Item
                                        </h2>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{restockItem.name}</span>
                                        </div>
                                    </div>
                                </div>
                                <button onClick={() => setIsRestockModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400 bg-black/20"><X size={16} /></button>
                            </div>
                        </div>
                        
                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                            <form id="restockForm" onSubmit={handleRestockSubmit} className="space-y-6">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1 mb-2 block">Stock Received Amount</label>
                                    <input 
                                        type="number" 
                                        min="1"
                                        required
                                        value={restockForm.amount}
                                        onChange={e => setRestockForm({...restockForm, amount: e.target.value})}
                                        className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white focus:border-fuchsia-500/50 text-sm shadow-inner transition-all hover:border-white/20 hover:bg-black/60 focus:bg-black/60 focus:ring-1 focus:ring-fuchsia-500/50"
                                    />
                                </div>
                                
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1 mb-2 block">
                                        Remarks / Notes <span className="text-slate-600">(Optional)</span>
                                    </label>
                                    <input 
                                        type="text" 
                                        placeholder="Supplier details or remarks..." 
                                        value={restockForm.notes || ''} 
                                        onChange={e => setRestockForm({...restockForm, notes: e.target.value})} 
                                        className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white focus:border-fuchsia-500/50 text-sm shadow-inner transition-all hover:border-white/20 hover:bg-black/60 focus:bg-black/60 focus:ring-1 focus:ring-fuchsia-500/50" 
                                    />
                                </div>
                            </form>

                            <div className="mt-8 border-t border-white/10 pt-6">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Current Stock Batches</h3>
                                {restockItem.batches && restockItem.batches.filter(b => b.remaining_quantity > 0).length > 0 ? (
                                    <div className="space-y-3">
                                        {restockItem.batches.filter(b => b.remaining_quantity > 0).map((batch, index) => (
                                            <div key={batch.id} className="flex items-center justify-between p-4 rounded-2xl bg-black/40 border border-white/5 transition-all">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-white/5 text-slate-400 flex items-center justify-center border border-white/10">
                                                        #{index + 1}
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-black text-white tracking-wide">
                                                            {new Date(batch.created_at).toLocaleDateString()}
                                                        </div>
                                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                                                            Initial: {batch.initial_quantity} {restockItem.unit || 'Nos'}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-center bg-fuchsia-500/10 px-4 py-2 rounded-xl border border-fuchsia-500/20">
                                                    <div className="text-[9px] font-black text-fuchsia-400 uppercase tracking-widest mb-0.5">Remaining</div>
                                                    <div className="text-lg font-black text-white font-mono flex items-baseline gap-1">
                                                        {batch.remaining_quantity}
                                                        <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">{restockItem.unit || 'Nos'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest py-8 bg-black/20 rounded-2xl border border-white/5">
                                        No active stock batches found
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="p-6 border-t border-white/5 flex gap-4 bg-black/50 rounded-b-3xl backdrop-blur-xl">
                            <button type="button" onClick={() => setIsRestockModalOpen(false)} className="flex-[0.35] py-4 rounded-xl text-[11px] font-bold uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/5 transition-all border border-transparent hover:border-white/10">Cancel</button>
                            <button type="submit" form="restockForm" disabled={saving} className="flex-1 py-4 rounded-xl font-black tracking-[0.1em] text-xs uppercase flex items-center justify-center gap-3 border shadow-[inset_0_0_20px_rgba(255,255,255,0.05)] transition-all duration-300 bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/40 hover:bg-fuchsia-500/20 hover:shadow-[0_0_25px_rgba(217,70,239,0.3)] disabled:opacity-40 disabled:cursor-not-allowed">
                                {saving ? <Loader2 className="animate-spin" size={16}/> : 'Confirm Restock'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
