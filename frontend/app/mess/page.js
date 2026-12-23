'use client';
import { useState, useEffect, useMemo } from 'react';
import { Package, Box, Utensils, Search, Plus, Calendar, Edit2, Loader2, ArrowRightLeft, Soup, MapPin, X, Archive, AlertCircle, History, ChevronDown, Trash2, Wheat, Carrot, Flame, Apple, Beef, Fish, Egg, Coffee, Clock, FileSpreadsheet, LayoutGrid, List } from 'lucide-react';
import api from '@/lib/axios';
import Pagination from '@/components/Pagination';
import MessHistory from '@/components/MessHistory';
import UnRationsManager from '@/components/UnRationsManager';
import SlrsDailyMatrix from '@/components/SlrsDailyMatrix';
import RationsReportCenter from '@/components/RationsReportCenter';

export default function MessPage() {
    const [stockSource, setStockSource] = useState('sl'); // 'sl' | 'un'
    const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'history'
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');
    const [isHydrated, setIsHydrated] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
    const [lastSlIssueDate, setLastSlIssueDate] = useState(null);
    const [lastUnIssueDate, setLastUnIssueDate] = useState(null);

    useEffect(() => {
        const saved = localStorage.getItem('mess_activeCategory');
        if (saved) setActiveCategory(saved);
        const savedSource = localStorage.getItem('mess_stock_source');
        if (savedSource) setStockSource(savedSource);
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('tab') === 'history') {
                setActiveTab('history');
            }
            if (params.get('tab') === 'matrix') {
                setActiveTab('matrix');
            }
            if (params.get('tab') === 'reports') {
                setActiveTab('reports');
            }
            if (params.get('source') === 'un') {
                setStockSource('un');
            }
        }
        setIsHydrated(true);
    }, []);

    useEffect(() => {
        if (isHydrated) {
            localStorage.setItem('mess_activeCategory', activeCategory);
        }
    }, [activeCategory, isHydrated]);
    
    // Modals
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
    const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    
    const [selectedItem, setSelectedItem] = useState(null);
    const [saving, setSaving] = useState(false);
    
    // Forms
    const [addForm, setAddForm] = useState({ name: '', item_code: '', category: 'Dry Rations', sub_category: '', unit: 'Kg', initial_quantity: 1, description: '' });
    const [editForm, setEditForm] = useState({ name: '', item_code: '', category: '', sub_category: '', unit: '', description: '' });
    const [restockForm, setRestockForm] = useState({ amount: 1 });
    const [issueForm, setIssueForm] = useState({ quantity: 1, issued_date: new Date().toISOString().split('T')[0], notes: '' });

    const subCategories = {
        'Dry Rations': ['Grains & Pulses', 'Flours & Baking', 'Sugar & Sweeteners', 'Beverages', 'Canned Goods', 'Pasta & Noodles', 'Other'],
        'Fresh Rations': ['Vegetables', 'Fruits', 'Meat', 'Poultry', 'Fish & Seafood', 'Dairy & Eggs', 'Other'],
        'Spices': ['Whole Spices', 'Powdered Spices', 'Herbs', 'Condiments & Pastes', 'Other'],
        'Mess Supplies': ['Cleaning Supplies', 'Packaging & Disposables', 'Equipment & Storage', 'Other']
    };

    const getBgImage = (category, sub_category) => {
        if (sub_category === 'Fruits') return '/images/categories/fruits.jpg';
        if (sub_category === 'Meat' || sub_category === 'Poultry') return '/images/categories/meat.jpg';
        if (sub_category === 'Fish & Seafood') return '/images/categories/fish.jpg';
        if (sub_category === 'Dairy & Eggs') return '/images/categories/dairy.jpg';
        if (sub_category === 'Vegetables' || sub_category === 'Herbs') return '/images/categories/fresh.jpg';
        if (['Whole Spices', 'Powdered Spices', 'Condiments & Pastes'].includes(sub_category)) return '/images/categories/spices.jpg';
        if (['Grains & Pulses', 'Flours & Baking', 'Pasta & Noodles', 'Sugar & Sweeteners', 'Beverages', 'Canned Goods'].includes(sub_category)) return '/images/categories/dry.jpg';

        if (category === 'Dry Rations') return '/images/categories/dry.jpg';
        if (category === 'Fresh Rations') return '/images/categories/fresh.jpg';
        if (category === 'Spices') return '/images/categories/spices.jpg';
        return '/images/categories/dry.jpg';
    };

    const getIconImage = (category, sub_category) => {
        if (sub_category === 'Fruits') return '/images/categories/fruits-icon.jpg';
        if (sub_category === 'Meat' || sub_category === 'Poultry') return '/images/categories/meat-icon.jpg';
        if (sub_category === 'Fish & Seafood') return '/images/categories/fish-icon.jpg';
        if (sub_category === 'Vegetables' || sub_category === 'Herbs') return '/images/categories/fresh-icon.jpg';
        if (['Whole Spices', 'Powdered Spices', 'Condiments & Pastes'].includes(sub_category)) return '/images/categories/spices-icon.jpg';
        if (['Grains & Pulses', 'Flours & Baking', 'Pasta & Noodles', 'Sugar & Sweeteners', 'Beverages', 'Canned Goods'].includes(sub_category)) return '/images/categories/dry-icon.jpg';

        if (category === 'Dry Rations') return '/images/categories/dry-icon.jpg';
        if (category === 'Fresh Rations') return '/images/categories/fresh-icon.jpg';
        if (category === 'Spices') return '/images/categories/spices-icon.jpg';
        return '/images/categories/dry-icon.jpg';
    };

    const getSubCategoryLucideIcon = (category, sub_category) => {
        if (sub_category === 'Fruits') return <Apple size={20} />;
        if (sub_category === 'Vegetables') return <Carrot size={20} />;
        if (sub_category === 'Meat' || sub_category === 'Poultry') return <Beef size={20} />;
        if (sub_category === 'Fish & Seafood') return <Fish size={20} />;
        if (sub_category === 'Dairy & Eggs') return <Egg size={20} />;
        if (sub_category === 'Beverages') return <Coffee size={20} />;
        if (category === 'Dry Rations') return <Wheat size={20} />;
        if (category === 'Fresh Rations') return <Carrot size={20} />;
        if (category === 'Spices') return <Flame size={20} />;
        if (category === 'Mess Supplies') return <Box size={20} />;
        return <Package size={20} />;
    };

    const categories = [
        { id: 'All', label: 'All Items', icon: <Archive size={14} /> },
        { id: 'Dry Rations', label: 'Dry Rations', icon: <Package size={14} /> },
        { id: 'Fresh Rations', label: 'Fresh Rations', icon: <Soup size={14} /> },
        { id: 'Spices', label: 'Spices', icon: <Utensils size={14} /> },
        { id: 'Mess Supplies', label: 'Mess Supplies', icon: <Box size={14} /> },
    ];

    const fetchItems = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const res = await api.get('/ration-items');
            setItems(res.data);
            try {
                const [slHist, unHist] = await Promise.all([
                    api.get('/ration-history'),
                    api.get('/un-rations/history'),
                ]);
                const slList = Array.isArray(slHist.data) ? slHist.data : (slHist.data?.data || []);
                const unList = Array.isArray(unHist.data) ? unHist.data : (unHist.data?.data || []);
                if (slList.length > 0 && slList[0].issued_date) {
                    setLastSlIssueDate(String(slList[0].issued_date).split('T')[0]);
                }
                if (unList.length > 0 && unList[0].issued_date) {
                    setLastUnIssueDate(String(unList[0].issued_date).split('T')[0]);
                }
            } catch (e) {
                // ignore history fetch errors
            }
        } catch (error) {
            console.error('Failed to fetch rations', error);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    useEffect(() => {
        fetchItems(true);
        const interval = setInterval(() => {
            fetchItems(false);
        }, 10000);
        return () => clearInterval(interval);
    }, []);

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post('/ration-items', { ...addForm, initial_quantity: parseFloat(addForm.initial_quantity) });
            setIsAddModalOpen(false);
            setAddForm({ name: '', item_code: '', category: 'Dry Rations', sub_category: '', unit: 'Kg', initial_quantity: 1, description: '' });
            fetchItems();
        } catch (error) {
            console.error('Failed to add ration', error);
        } finally {
            setSaving(false);
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.put(`/ration-items/${selectedItem.id}`, editForm);
            setIsEditModalOpen(false);
            fetchItems();
        } catch (error) {
            console.error('Failed to edit ration', error);
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteSubmit = async () => {
        setSaving(true);
        try {
            await api.delete(`/ration-items/${selectedItem.id}`);
            setIsDeleteModalOpen(false);
            fetchItems();
        } catch (error) {
            console.error('Failed to delete ration', error);
        } finally {
            setSaving(false);
        }
    };

    const handleRestockSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.put(`/ration-items/${selectedItem.id}`, { action: 'restock', amount: parseFloat(restockForm.amount) });
            setIsRestockModalOpen(false);
            fetchItems();
        } catch (error) {
            console.error('Failed to restock', error);
        } finally {
            setSaving(false);
        }
    };

    const handleIssueSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.put(`/ration-items/${selectedItem.id}`, { 
                action: 'issue', 
                quantity: parseFloat(issueForm.quantity),
                issued_date: issueForm.issued_date,
                notes: issueForm.notes
            });
            setIsIssueModalOpen(false);
            fetchItems();
        } catch (error) {
            console.error('Failed to issue rations', error);
        } finally {
            setSaving(false);
        }
    };

    const openRestock = (item) => {
        setSelectedItem(item);
        setRestockForm({ amount: 1 });
        setIsRestockModalOpen(true);
    };

    const openIssue = (item) => {
        setSelectedItem(item);
        setIssueForm({ quantity: 1, issued_date: new Date().toISOString().split('T')[0], notes: '' });
        setIsIssueModalOpen(true);
    };

    const openEdit = (item) => {
        setSelectedItem(item);
        setEditForm({
            name: item.name,
            item_code: item.item_code || item.slrs_code || '',
            category: item.category,
            sub_category: item.sub_category || '',
            unit: item.unit,
            description: item.description || ''
        });
        setIsEditModalOpen(true);
    };

    const openDelete = (item) => {
        setSelectedItem(item);
        setIsDeleteModalOpen(true);
    };

    const filteredItems = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        let itemsList = items.filter(item => {
            const matchesCat = activeCategory === 'All' || item.category === activeCategory;
            const matchesSearch = !q ||
                item.name.toLowerCase().includes(q) ||
                (item.item_code && item.item_code.toLowerCase().includes(q)) ||
                (item.slrs_code && item.slrs_code.toLowerCase().includes(q)) ||
                (item.sub_category && item.sub_category.toLowerCase().includes(q)) ||
                (item.description && item.description.toLowerCase().includes(q));
            return matchesCat && matchesSearch;
        }).sort((a, b) => b.id - a.id); // Base sort: newest first

        if (activeCategory === 'All') {
            // Group by category
            const groups = {};
            itemsList.forEach(item => {
                if (!groups[item.category]) groups[item.category] = [];
                groups[item.category].push(item);
            });
            
            // Interleave (Round-Robin) to prevent same category next to each other
            const interleaved = [];
            let added = true;
            while (added) {
                added = false;
                for (const cat in groups) {
                    if (groups[cat].length > 0) {
                        interleaved.push(groups[cat].shift());
                        added = true;
                    }
                }
            }
            return interleaved;
        }

        return itemsList;
    }, [items, activeCategory, searchQuery]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, activeCategory]);

    const paginatedItems = filteredItems.slice((currentPage - 1) * 12, currentPage * 12);

    return (
        <div className="space-y-8 animate-in fade-in duration-700 relative">
            {/* TOP SOURCE SWITCHER: SRI LANKA CONTINGENT VS UN FOOD RATIONS */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-2.5 glass-panel rounded-3xl border-white/10 bg-black/50 shadow-xl">
                <div className="flex items-center gap-2 p-1.5 bg-black/60 rounded-2xl border border-white/5 w-full sm:w-auto">
                    <button
                        onClick={() => { setStockSource('sl'); localStorage.setItem('mess_stock_source', 'sl'); }}
                        className={`flex-1 sm:flex-initial flex items-center justify-center gap-3 px-6 py-3 rounded-xl text-xs font-black tracking-wide transition-all ${
                            stockSource === 'sl'
                                ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <span className="text-base">🇱🇰</span>
                        <span>Sri Lanka Contingent Stock</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-black/30 text-slate-300">
                            National (69){lastSlIssueDate ? ` • Last Issue: ${lastSlIssueDate}` : ''}
                        </span>
                    </button>

                    <button
                        onClick={() => { setStockSource('un'); setActiveTab('inventory'); localStorage.setItem('mess_stock_source', 'un'); }}
                        className={`flex-1 sm:flex-initial flex items-center justify-center gap-3 px-6 py-3 rounded-xl text-xs font-black tracking-wide transition-all ${
                            stockSource === 'un' && activeTab !== 'reports'
                                ? 'bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <span className="text-base">🇺🇳</span>
                        <span>UN Food Rations Stock</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-black/30 text-slate-300">
                            PO 4500183660{lastUnIssueDate ? ` • Last Issue: ${lastUnIssueDate}` : ''}
                        </span>
                    </button>

                    <button
                        onClick={() => setActiveTab('reports')}
                        className={`flex-1 sm:flex-initial flex items-center justify-center gap-3 px-6 py-3 rounded-xl text-xs font-black tracking-wide transition-all ${
                            activeTab === 'reports'
                                ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-cyan-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.5)] font-black'
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <span className="text-base">📑</span>
                        <span>Reports Center</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-black/30 text-slate-300">
                            Daily • Weekly • Monthly
                        </span>
                    </button>
                </div>

                <div className="text-right hidden md:block pr-4">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                        Active Inventory Environment
                    </span>
                    <span className="text-xs font-bold text-white flex items-center justify-end gap-1.5 mt-0.5">
                        {stockSource === 'sl' ? (
                            <><span className="w-2 h-2 rounded-full bg-amber-400"></span> Sri Lanka Contingent Stock (Lanka Holdings)</>
                        ) : (
                            <><span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span> UN Food Rations System (PO 4500183660)</>
                        )}
                    </span>
                </div>
            </div>

            {activeTab === 'reports' ? (
                <RationsReportCenter 
                    initialSource={stockSource} 
                    onBackToInventory={() => setActiveTab('inventory')} 
                />
            ) : stockSource === 'un' ? (
                <UnRationsManager onOpenReports={() => setActiveTab('reports')} />
            ) : (
                <>
            <div className="glass-panel rounded-3xl p-6 border-b-0 border-r-0 border-l-amber-500/20">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.15)] relative overflow-hidden group">
                            <div className="absolute inset-0 bg-amber-400/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                            <Utensils size={32} className="relative z-10 group-hover:scale-110 transition-transform duration-300" strokeWidth={1.5} />
                        </div>
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400 tracking-tight">Mess & Rations</h1>
                            <p className="text-sm font-medium text-slate-400 mt-1 flex items-center gap-2">
                                <Calendar size={14} className="text-amber-500" />
                                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                            </p>
                        </div>
                    </div>

                    {/* TAB SWITCHER */}
                    <div className="flex items-center p-1.5 glass-panel rounded-2xl border-white/10 bg-black/40 shrink-0 no-scrollbar overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                        <button
                            onClick={() => setActiveTab('inventory')}
                            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all whitespace-nowrap ${
                                activeTab === 'inventory'
                                    ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <Package size={15} />
                            Inventory Roster
                        </button>
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all whitespace-nowrap ${
                                activeTab === 'history'
                                    ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <Clock size={15} />
                            Consumption History
                        </button>
                        <button
                            onClick={() => setActiveTab('matrix')}
                            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all whitespace-nowrap ${
                                activeTab === 'matrix'
                                    ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <FileSpreadsheet size={15} />
                            Daily Matrix (A4 Print)
                        </button>
                        <button
                            onClick={() => setActiveTab('reports')}
                            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all whitespace-nowrap ${
                                activeTab === 'reports'
                                    ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <FileSpreadsheet size={15} />
                            Reports Center (Daily / Weekly / Monthly)
                        </button>
                    </div>
                </div>
            </div>

            {activeTab === 'history' ? (
                <MessHistory onBackToInventory={() => setActiveTab('inventory')} onOpenMatrix={() => setActiveTab('matrix')} />
            ) : activeTab === 'matrix' ? (
                <SlrsDailyMatrix onBackToInventory={() => setActiveTab('inventory')} />
            ) : (
                <>
                    {/* INVENTORY CONTROLS: CATEGORIES + SEARCH & ADD NEW ITEM */}
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                        <div className="flex gap-2 p-1.5 glass-panel rounded-2xl overflow-x-auto no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden border-white/5">
                            {categories.map(cat => (
                                <button
                                    key={cat.id}
                                    onClick={() => setActiveCategory(cat.id)}
                                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${
                                        activeCategory === cat.id 
                                        ? 'bg-amber-500/20 text-amber-300 shadow-[inset_0_0_15px_rgba(245,158,11,0.1)] border border-amber-500/30' 
                                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                                    }`}
                                >
                                    {cat.icon}
                                    {cat.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center gap-3 shrink-0 flex-wrap sm:flex-nowrap">
                            <div className="relative group flex-1 sm:flex-initial">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <Search size={16} className="text-slate-400 group-focus-within:text-amber-400 transition-colors" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search rations by name or SLRS code..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full sm:w-64 md:w-72 pl-11 pr-4 py-2.5 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/50 transition-all shadow-inner hover:bg-black/60 focus:bg-black/60 text-sm"
                                />
                            </div>
                            <div className="flex items-center p-1 rounded-xl bg-black/50 border border-white/10 gap-1 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                        viewMode === 'grid'
                                            ? 'bg-amber-500 text-black shadow-sm'
                                            : 'text-slate-400 hover:text-white'
                                    }`}
                                    title="Thumbnail View"
                                >
                                    <LayoutGrid size={14} />
                                    <span className="hidden sm:inline">Thumbnails</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                        viewMode === 'list'
                                            ? 'bg-amber-500 text-black shadow-sm'
                                            : 'text-slate-400 hover:text-white'
                                    }`}
                                    title="List View"
                                >
                                    <List size={14} />
                                    <span className="hidden sm:inline">List</span>
                                </button>
                            </div>
                            <button 
                                onClick={() => setIsAddModalOpen(true)}
                                className="flex-shrink-0 px-5 sm:px-6 py-2.5 rounded-2xl bg-amber-500 text-black font-black text-xs uppercase tracking-wider hover:bg-amber-400 hover:shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer shadow-lg"
                            >
                                <Plus size={16} strokeWidth={2.5} />
                                Add New Item
                            </button>
                        </div>
                    </div>

            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <div className="relative">
                        <div className="w-16 h-16 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
                        <div className="absolute inset-0 bg-amber-500/10 blur-xl rounded-full animate-pulse"></div>
                    </div>
                </div>
            ) : filteredItems.length === 0 ? (
                <div className="glass-panel rounded-3xl p-16 flex flex-col items-center justify-center text-center border-dashed border-2 border-white/10">
                    <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mb-6">
                        <Archive size={32} className="text-amber-500/50" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">No rations found</h3>
                    <p className="text-slate-400 text-sm max-w-sm">No items matching your criteria. Add new rations using the button above.</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {viewMode === 'list' ? (
                        <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden bg-black/40">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                        <tr className="border-b border-white/10 bg-white/5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                            <th className="py-3.5 pl-5 w-12">#</th>
                                            <th className="py-3.5 px-3">Code</th>
                                            <th className="py-3.5 px-3">Item Description</th>
                                            <th className="py-3.5 px-3">Category</th>
                                            <th className="py-3.5 px-3 text-center">Unit</th>
                                            <th className="py-3.5 px-3 text-right">Stock Level</th>
                                            <th className="py-3.5 pr-5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {paginatedItems.map((item, idx) => (
                                            <tr key={item.id} className="hover:bg-white/[0.03] transition-colors">
                                                <td className="py-3 pl-5 font-mono text-slate-500">{(currentPage - 1) * 12 + idx + 1}</td>
                                                <td className="py-3 px-3 font-mono">
                                                    <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold text-[11px]">
                                                        {item.item_code || '—'}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 font-bold text-white">{item.name}</td>
                                                <td className="py-3 px-3 text-slate-400">{item.category}</td>
                                                <td className="py-3 px-3 text-center text-slate-400">{item.unit}</td>
                                                <td className="py-3 px-3 text-right font-mono">
                                                    <span className={`text-sm font-black ${Number(item.stock_level) > 0 ? 'text-emerald-400' : 'text-slate-600'}`}>
                                                        {Number(item.stock_level).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500 ml-1">{item.unit}</span>
                                                </td>
                                                <td className="py-3 pr-5 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            onClick={() => openEdit(item)}
                                                            className="p-1.5 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10 transition-all cursor-pointer"
                                                            title="Edit"
                                                        >
                                                            <Edit2 size={14} />
                                                        </button>
                                                        <button
                                                            onClick={() => openRestock(item)}
                                                            className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/30 transition-all cursor-pointer"
                                                            title="Restock"
                                                        >
                                                            <Plus size={14} />
                                                        </button>
                                                        <button
                                                            onClick={() => openIssue(item)}
                                                            disabled={Number(item.stock_level) <= 0}
                                                            className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/30 transition-all disabled:opacity-30 cursor-pointer"
                                                            title="Issue to Kitchen"
                                                        >
                                                            <Utensils size={14} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {paginatedItems.map(item => (
                            <div key={item.id} className="glass-panel rounded-3xl p-6 group hover:border-amber-500/30 transition-all duration-500 hover:shadow-[0_10px_40px_-10px_rgba(245,158,11,0.15)] flex flex-col relative overflow-hidden bg-gradient-to-b from-white/[0.02] to-transparent">
                                
                                <div 
                                    className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-overlay group-hover:scale-110 transition-transform duration-700 ease-out"
                                    style={{ backgroundImage: `url(${getBgImage(item.category, item.sub_category)})` }}
                                ></div>
                                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent"></div>

                                <div className="flex items-start justify-between mb-4 relative z-10">
                                    <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.1)] group-hover:scale-110 transition-transform duration-500 group-hover:bg-amber-500/20">
                                        {getSubCategoryLucideIcon(item.category, item.sub_category)}
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">
                                            {item.category}
                                            {item.sub_category && <span className="block text-[8px] text-amber-500/70 mt-0.5">{item.sub_category}</span>}
                                        </div>
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => openEdit(item)} className="p-1.5 text-slate-500 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-all" title="Edit"><Edit2 size={12} /></button>
                                            <button onClick={() => openDelete(item)} className="p-1.5 text-slate-500 hover:text-red-400 bg-white/5 hover:bg-red-500/10 rounded-lg transition-all" title="Delete"><Trash2 size={12} /></button>
                                        </div>
                                    </div>
                                </div>

                                {/* Decorative Large 3D Icon */}
                                <div className="absolute -right-4 top-1/2 -translate-y-1/2 w-28 h-28 pointer-events-none group-hover:scale-110 transition-transform duration-700 z-0 opacity-50 group-hover:opacity-90 mix-blend-screen">
                                    <img 
                                        src={`/images/items/${item.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.png`} 
                                        onError={(e) => { e.target.onerror = null; e.target.src = getIconImage(item.category, item.sub_category); }}
                                        alt={item.name} 
                                        className="w-full h-full object-contain drop-shadow-2xl group-hover:scale-110 transition-transform duration-500 ease-out" 
                                    />
                                </div>

                                <div className="flex items-center gap-2 mb-1 relative z-10">
                                    {(item.item_code || item.slrs_code) && (
                                        <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0 shadow-sm" title="Sri Lanka Ration Scale Code">
                                            {item.item_code || item.slrs_code}
                                        </span>
                                    )}
                                </div>
                                <h3 className="text-lg font-black text-white tracking-wide mb-1 line-clamp-1 relative z-10 w-[65%]">{item.name}</h3>
                                <p className="text-xs text-slate-400 line-clamp-2 mb-4 flex-1 font-medium relative z-10 w-[65%]">{item.description || 'No description available'}</p>

                                <div className="flex items-end justify-between mt-auto pt-4 border-t border-white/10 relative z-10">
                                    <div>
                                        <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Available Stock</div>
                                        <div className="flex items-baseline gap-1">
                                            <span className={`text-2xl font-black font-mono tracking-tight ${Number(item.stock_level) < 10 ? 'text-red-400' : 'text-emerald-400'}`}>
                                                {Number(item.stock_level)}
                                            </span>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.unit}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => openRestock(item)}
                                            className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 hover:text-amber-300 hover:bg-amber-500/20 hover:border-amber-500/40 hover:shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all tooltip-trigger"
                                            title="Restock"
                                        >
                                            <Plus size={16} />
                                        </button>
                                        <button 
                                            onClick={() => openIssue(item)}
                                            disabled={Number(item.stock_level) <= 0}
                                            className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/20 hover:border-indigo-500/40 hover:shadow-[0_0_15px_rgba(99,102,241,0.2)] transition-all disabled:opacity-30 tooltip-trigger"
                                            title="Issue to Kitchen"
                                        >
                                            <Utensils size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    )}
                    <Pagination 
                        currentPage={currentPage} 
                        totalItems={filteredItems.length} 
                        itemsPerPage={12}
                        onPageChange={setCurrentPage} 
                    />
                </div>
            )}
                </>
            )}

            {/* ADD MODAL */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsAddModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b border-white/5 bg-gradient-to-b from-white/5 to-transparent flex justify-between items-center rounded-t-3xl">
                            <h2 className="text-xl font-black text-white">Add Ration Item</h2>
                            <button onClick={() => setIsAddModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16}/></button>
                        </div>
                        <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="sm:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Item Name</label>
                                    <input required type="text" value={addForm.name} onChange={e => setAddForm({...addForm, name: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50" />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">SLRS Code (Auto if empty)</label>
                                    <input type="text" placeholder="e.g. SLRS-070" value={addForm.item_code} onChange={e => setAddForm({...addForm, item_code: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 font-mono text-xs placeholder-slate-600" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Category</label>
                                    <div className="relative group/select">
                                        <select value={addForm.category} onChange={e => setAddForm({...addForm, category: e.target.value, sub_category: subCategories[e.target.value][0]})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 appearance-none cursor-pointer hover:bg-black/60 transition-all outline-none">
                                            <option value="Dry Rations" className="bg-slate-900 text-white">Dry Rations</option>
                                            <option value="Fresh Rations" className="bg-slate-900 text-white">Fresh Rations</option>
                                            <option value="Spices" className="bg-slate-900 text-white">Spices</option>
                                            <option value="Mess Supplies" className="bg-slate-900 text-white">Mess Supplies</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within/select:text-amber-400 transition-colors" />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Sub Category</label>
                                    <div className="relative group/select">
                                        <select value={addForm.sub_category} onChange={e => setAddForm({...addForm, sub_category: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 appearance-none cursor-pointer hover:bg-black/60 transition-all outline-none">
                                            <option value="" disabled className="bg-slate-900 text-slate-400">Select Sub Category</option>
                                            {subCategories[addForm.category]?.map(sub => (
                                                <option key={sub} value={sub} className="bg-slate-900 text-white">{sub}</option>
                                            ))}
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within/select:text-amber-400 transition-colors" />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Unit</label>
                                    <div className="relative group/select">
                                        <select required value={addForm.unit} onChange={e => setAddForm({...addForm, unit: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 appearance-none cursor-pointer hover:bg-black/60 transition-all outline-none">
                                            <option value="Kg" className="bg-slate-900 text-white">Kg (Kilograms)</option>
                                            <option value="g" className="bg-slate-900 text-white">g (Grams)</option>
                                            <option value="L" className="bg-slate-900 text-white">L (Liters)</option>
                                            <option value="ml" className="bg-slate-900 text-white">ml (Milliliters)</option>
                                            <option value="Packets" className="bg-slate-900 text-white">Packets</option>
                                            <option value="Nos" className="bg-slate-900 text-white">Nos (Numbers)</option>
                                            <option value="Bottles" className="bg-slate-900 text-white">Bottles</option>
                                            <option value="Tins" className="bg-slate-900 text-white">Tins</option>
                                            <option value="Loaves" className="bg-slate-900 text-white">Loaves</option>
                                            <option value="Bunches" className="bg-slate-900 text-white">Bunches</option>
                                            <option value="Bundles" className="bg-slate-900 text-white">Bundles</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within/select:text-amber-400 transition-colors" />
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Initial Quantity Received</label>
                                <input required type="number" min="0.01" step="0.01" value={addForm.initial_quantity} onChange={e => setAddForm({...addForm, initial_quantity: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50" />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Description</label>
                                <textarea value={addForm.description} onChange={e => setAddForm({...addForm, description: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 min-h-[80px] resize-none"></textarea>
                            </div>
                            <button type="submit" disabled={saving} className="w-full py-4 mt-2 rounded-xl bg-amber-500 text-black font-black tracking-wide hover:bg-amber-400 transition-colors">
                                {saving ? <Loader2 className="animate-spin mx-auto" size={18}/> : 'Save Item'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* RESTOCK MODAL */}
            {isRestockModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsRestockModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b border-white/5 bg-gradient-to-b from-amber-500/10 to-transparent flex justify-between items-center rounded-t-3xl">
                            <div>
                                <h2 className="text-xl font-black text-white">Restock Rations</h2>
                                <p className="text-xs text-slate-400 mt-1">{selectedItem.name}</p>
                            </div>
                            <button onClick={() => setIsRestockModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16}/></button>
                        </div>
                        
                        <div className="p-6">
                            <form onSubmit={handleRestockSubmit} className="space-y-4">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Stock Received Amount</label>
                                    <div className="relative">
                                        <input required type="number" min="0.01" step="0.01" value={restockForm.amount} onChange={e => setRestockForm({...restockForm, amount: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 pr-12 text-lg font-mono" />
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">{selectedItem.unit}</span>
                                    </div>
                                </div>
                                <button type="submit" disabled={saving} className="w-full py-4 mt-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 font-black tracking-wide hover:bg-amber-500/20 transition-colors">
                                    {saving ? <Loader2 className="animate-spin mx-auto" size={18}/> : 'Confirm Restock'}
                                </button>
                            </form>

                            <div className="mt-8 border-t border-white/10 pt-4">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Active Batches (FIFO)</h3>
                                {selectedItem.batches && selectedItem.batches.length > 0 ? (
                                    <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                                        {selectedItem.batches.map((batch, idx) => (
                                            <div key={batch.id} className="flex justify-between items-center bg-black/30 border border-white/5 p-3 rounded-xl">
                                                <div className="text-[10px] font-medium text-slate-400">Batch #{idx+1} <span className="opacity-50">({new Date(batch.created_at).toLocaleDateString()})</span></div>
                                                <div className="text-sm font-black text-amber-400 font-mono">{Number(batch.remaining_quantity)} <span className="text-[9px] text-amber-500/50">{selectedItem.unit}</span></div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-[10px] text-slate-500 uppercase tracking-widest text-center py-4">No active batches</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ISSUE MODAL */}
            {isIssueModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsIssueModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b border-white/5 bg-gradient-to-b from-indigo-500/10 to-transparent flex justify-between items-center rounded-t-3xl">
                            <div>
                                <h2 className="text-xl font-black text-white">Issue to Kitchen</h2>
                                <p className="text-xs text-slate-400 mt-1">{selectedItem.name}</p>
                            </div>
                            <button onClick={() => setIsIssueModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16}/></button>
                        </div>
                        
                        <form onSubmit={handleIssueSubmit} className="p-6 space-y-4">
                            <div className="flex justify-between items-center mb-6 px-4 py-3 rounded-xl bg-black/40 border border-white/5">
                                <span className="text-xs font-bold text-slate-400 uppercase">Available</span>
                                <span className="text-lg font-black text-emerald-400 font-mono">{Number(selectedItem.stock_level)} <span className="text-[10px] text-emerald-500/50">{selectedItem.unit}</span></span>
                            </div>

                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Issue Quantity</label>
                                <input required type="number" min="0.01" step="0.01" max={selectedItem.stock_level} value={issueForm.quantity} onChange={e => setIssueForm({...issueForm, quantity: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-indigo-500/50 text-lg font-mono" />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Issue Date</label>
                                <input required type="date" value={issueForm.issued_date} onChange={e => setIssueForm({...issueForm, issued_date: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-indigo-500/50" />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Notes (Optional)</label>
                                <textarea value={issueForm.notes} onChange={e => setIssueForm({...issueForm, notes: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-indigo-500/50 resize-none h-20"></textarea>
                            </div>
                            <button type="submit" disabled={saving || Number(selectedItem.stock_level) <= 0 || Number(issueForm.quantity) <= 0 || Number(issueForm.quantity) > Number(selectedItem.stock_level)} className="w-full py-4 mt-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 font-black tracking-wide hover:bg-indigo-500/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed">
                                {saving ? <Loader2 className="animate-spin mx-auto" size={18}/> : 'Confirm Issue'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* EDIT MODAL */}
            {isEditModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsEditModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b border-white/5 bg-gradient-to-b from-white/5 to-transparent flex justify-between items-center rounded-t-3xl">
                            <h2 className="text-xl font-black text-white">Edit Ration Item</h2>
                            <button onClick={() => setIsEditModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16}/></button>
                        </div>
                        <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="sm:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Item Name</label>
                                    <input required type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50" />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">SLRS Code</label>
                                    <input type="text" placeholder="e.g. SLRS-001" value={editForm.item_code} onChange={e => setEditForm({...editForm, item_code: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 font-mono text-xs placeholder-slate-600" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Category</label>
                                    <div className="relative group/select">
                                        <select value={editForm.category} onChange={e => setEditForm({...editForm, category: e.target.value, sub_category: subCategories[e.target.value][0]})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 appearance-none cursor-pointer hover:bg-black/60 transition-all outline-none">
                                            <option value="Dry Rations" className="bg-slate-900 text-white">Dry Rations</option>
                                            <option value="Fresh Rations" className="bg-slate-900 text-white">Fresh Rations</option>
                                            <option value="Spices" className="bg-slate-900 text-white">Spices</option>
                                            <option value="Mess Supplies" className="bg-slate-900 text-white">Mess Supplies</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within/select:text-amber-400 transition-colors" />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Sub Category</label>
                                    <div className="relative group/select">
                                        <select value={editForm.sub_category} onChange={e => setEditForm({...editForm, sub_category: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 appearance-none cursor-pointer hover:bg-black/60 transition-all outline-none">
                                            <option value="" disabled className="bg-slate-900 text-slate-400">Select Sub Category</option>
                                            {subCategories[editForm.category]?.map(sub => (
                                                <option key={sub} value={sub} className="bg-slate-900 text-white">{sub}</option>
                                            ))}
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within/select:text-amber-400 transition-colors" />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Unit</label>
                                    <div className="relative group/select">
                                        <select required value={editForm.unit} onChange={e => setEditForm({...editForm, unit: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 appearance-none cursor-pointer hover:bg-black/60 transition-all outline-none">
                                            <option value="Kg" className="bg-slate-900 text-white">Kg (Kilograms)</option>
                                            <option value="g" className="bg-slate-900 text-white">g (Grams)</option>
                                            <option value="L" className="bg-slate-900 text-white">L (Liters)</option>
                                            <option value="ml" className="bg-slate-900 text-white">ml (Milliliters)</option>
                                            <option value="Packets" className="bg-slate-900 text-white">Packets</option>
                                            <option value="Nos" className="bg-slate-900 text-white">Nos (Numbers)</option>
                                            <option value="Bottles" className="bg-slate-900 text-white">Bottles</option>
                                            <option value="Tins" className="bg-slate-900 text-white">Tins</option>
                                            <option value="Loaves" className="bg-slate-900 text-white">Loaves</option>
                                            <option value="Bunches" className="bg-slate-900 text-white">Bunches</option>
                                            <option value="Bundles" className="bg-slate-900 text-white">Bundles</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within/select:text-amber-400 transition-colors" />
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Description</label>
                                <textarea value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white focus:border-amber-500/50 min-h-[80px] resize-none"></textarea>
                            </div>
                            <button type="submit" disabled={saving} className="w-full py-4 mt-2 rounded-xl bg-amber-500 text-black font-black tracking-wide hover:bg-amber-400 transition-colors">
                                {saving ? <Loader2 className="animate-spin mx-auto" size={18}/> : 'Save Changes'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* DELETE MODAL */}
            {isDeleteModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsDeleteModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-sm relative z-10 animate-in zoom-in-95 duration-300">
                        <div className="p-6 flex flex-col items-center text-center">
                            <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mb-4">
                                <AlertCircle size={32} />
                            </div>
                            <h2 className="text-xl font-black text-white mb-2">Delete Item?</h2>
                            <p className="text-sm text-slate-400 mb-6">Are you sure you want to delete <span className="font-bold text-white">{selectedItem.name}</span>? This action cannot be undone and will delete all associated batch records.</p>
                            
                            <div className="flex gap-3 w-full">
                                <button onClick={() => setIsDeleteModalOpen(false)} className="flex-1 py-3 rounded-xl bg-white/5 text-white font-bold hover:bg-white/10 transition-colors">
                                    Cancel
                                </button>
                                <button onClick={handleDeleteSubmit} disabled={saving} className="flex-1 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 font-black hover:bg-red-500/20 transition-colors">
                                    {saving ? <Loader2 className="animate-spin mx-auto" size={18}/> : 'Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
                </>
            )}
        </div>
    );
}
