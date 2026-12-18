'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import api from '@/lib/axios';
import {
    Utensils, Droplet, Flame, Box, Package, Activity,
    CheckCircle2, AlertCircle, Clock, ArrowUpRight, Search,
    Zap, CarFront, Download, RefreshCw, ChevronRight,
    Plus, TrendingUp, History, Filter, Shield, Fuel,
    Calendar, Layers, Check, X, Loader2
} from 'lucide-react';

export default function MessFuelDashboardView() {
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'fuel' | 'mess'

    // Data States
    const [fuelLots, setFuelLots] = useState([]);
    const [fuelTransactions, setFuelTransactions] = useState([]);
    const [rationItems, setRationItems] = useState([]);
    const [rationHistory, setRationHistory] = useState([]);
    const [unRationsData, setUnRationsData] = useState({ items: [], stats: {} });
    const [unDeliveries, setUnDeliveries] = useState([]);
    const [targets, setTargets] = useState({ vehicles: [], generators: [] });

    // Filter & Search states for Stock lookup
    const [stockSearch, setStockSearch] = useState('');
    const [stockCategory, setStockCategory] = useState('ALL');

    // Quick Fuel Disburse Modal
    const [isDisburseOpen, setIsDisburseOpen] = useState(false);
    const [disburseSubmitting, setDisburseSubmitting] = useState(false);
    const [disburseError, setDisburseError] = useState('');
    const [disburseSuccess, setDisburseSuccess] = useState('');
    const [disburseForm, setDisburseForm] = useState({
        target_type: 'Vehicle',
        target_id: '',
        liters: '',
        date: new Date().toISOString().split('T')[0],
        current_mileage: '',
        running_hours_added: '',
        driver: '',
        notes: ''
    });

    // Excel Export State
    const [exportingExcel, setExportingExcel] = useState(false);

    useEffect(() => {
        fetchAllData(true);
        const interval = setInterval(() => fetchAllData(false), 15000);
        return () => clearInterval(interval);
    }, []);

    const fetchAllData = async (showInitialLoader = false) => {
        if (showInitialLoader) setLoading(true);
        else setRefreshing(true);

        try {
            const [
                lotsRes,
                txRes,
                slItemsRes,
                slHistoryRes,
                unItemsRes,
                unDelivRes,
                targetsRes
            ] = await Promise.all([
                api.get('/fuel/lots').catch(() => ({ data: [] })),
                api.get('/fuel/transactions').catch(() => ({ data: [] })),
                api.get('/ration-items').catch(() => ({ data: [] })),
                api.get('/ration-history').catch(() => ({ data: [] })),
                api.get('/un-rations/items').catch(() => ({ data: { items: [], stats: {} } })),
                api.get('/un-rations/deliveries').catch(() => ({ data: [] })),
                api.get('/fuel/targets').catch(() => ({ data: { vehicles: [], generators: [] } }))
            ]);

            setFuelLots(lotsRes.data || []);
            setFuelTransactions(txRes.data || []);
            setRationItems(slItemsRes.data || []);
            setRationHistory(slHistoryRes.data || []);
            setUnRationsData(unItemsRes.data || { items: [], stats: {} });
            setUnDeliveries(unDelivRes.data || []);
            setTargets(targetsRes.data || { vehicles: [], generators: [] });
        } catch (err) {
            console.error('Failed to load mess & fuel dashboard data', err);
        } finally {
            if (showInitialLoader) setLoading(false);
            setRefreshing(false);
        }
    };

    // Computed Fuel Metrics
    const fuelMetrics = useMemo(() => {
        const activeLots = fuelLots.filter(l => Number(l.quantity_remaining) > 0);
        const totalRemaining = activeLots.reduce((sum, l) => sum + Number(l.quantity_remaining || 0), 0);
        const dieselRemaining = activeLots
            .filter(l => (l.fuel_type || '').toLowerCase() === 'diesel')
            .reduce((sum, l) => sum + Number(l.quantity_remaining || 0), 0);
        const petrolRemaining = activeLots
            .filter(l => (l.fuel_type || '').toLowerCase() === 'petrol')
            .reduce((sum, l) => sum + Number(l.quantity_remaining || 0), 0);

        const totalDisbursed = fuelTransactions.reduce((sum, t) => sum + Number(t.liters || 0), 0);
        const vehicleTxCount = fuelTransactions.filter(t => t.reference_type === 'Vehicle').length;
        const generatorTxCount = fuelTransactions.filter(t => t.reference_type === 'Generator').length;

        return {
            totalRemaining: Math.round(totalRemaining * 100) / 100,
            dieselRemaining: Math.round(dieselRemaining * 100) / 100,
            petrolRemaining: Math.round(petrolRemaining * 100) / 100,
            activeLotsCount: activeLots.length,
            totalDisbursed: Math.round(totalDisbursed * 100) / 100,
            totalTxCount: fuelTransactions.length,
            vehicleTxCount,
            generatorTxCount
        };
    }, [fuelLots, fuelTransactions]);

    // Computed SL Rations Metrics
    const slMetrics = useMemo(() => {
        const totalItems = rationItems.length;
        const inStock = rationItems.filter(i => Number(i.current_stock) > 0).length;
        const outOfStock = totalItems - inStock;

        // Categories breakdown
        const cats = {};
        rationItems.forEach(i => {
            const c = (i.category || 'OTHER').toUpperCase();
            cats[c] = (cats[c] || 0) + 1;
        });

        return {
            totalItems,
            inStock,
            outOfStock,
            categories: cats
        };
    }, [rationItems]);

    // Computed UN Rations Metrics
    const unMetrics = useMemo(() => {
        const items = unRationsData.items || [];
        const stats = unRationsData.stats || {};
        const totalItems = stats.total_items ?? items.length;
        const inStockCount = stats.in_stock_count ?? items.filter(i => Number(i.stock_level) > 0).length;
        const neededCount = items.filter(i => i.is_needed === 1 || i.is_needed === true).length;

        return {
            totalItems,
            inStockCount,
            neededCount,
            deliveriesCount: unDeliveries.length
        };
    }, [unRationsData, unDeliveries]);

    // Filtered SL Items for Quick Lookup
    const filteredSlItems = useMemo(() => {
        let list = rationItems;
        if (stockCategory !== 'ALL') {
            list = list.filter(i => (i.category || '').toUpperCase() === stockCategory);
        }
        if (stockSearch.trim()) {
            const q = stockSearch.toLowerCase();
            list = list.filter(i => 
                (i.item_name || '').toLowerCase().includes(q) ||
                (i.slrs_code || '').toLowerCase().includes(q) ||
                (i.category || '').toLowerCase().includes(q)
            );
        }
        return list;
    }, [rationItems, stockCategory, stockSearch]);

    // Quick Fuel Disburse Submit
    const handleDisburseSubmit = async (e) => {
        e.preventDefault();
        setDisburseError('');
        setDisburseSuccess('');

        if (!disburseForm.target_id) {
            setDisburseError('Please select a target vehicle or generator.');
            return;
        }
        if (!disburseForm.liters || Number(disburseForm.liters) <= 0) {
            setDisburseError('Please enter a valid positive liter amount.');
            return;
        }

        setDisburseSubmitting(true);
        try {
            await api.post('/fuel/issue', disburseForm);
            setDisburseSuccess('Fuel disbursed successfully!');
            setTimeout(() => {
                setIsDisburseOpen(false);
                setDisburseSuccess('');
                setDisburseForm({
                    target_type: 'Vehicle',
                    target_id: '',
                    liters: '',
                    date: new Date().toISOString().split('T')[0],
                    current_mileage: '',
                    running_hours_added: '',
                    driver: '',
                    notes: ''
                });
            }, 1200);
            fetchAllData(false);
        } catch (err) {
            setDisburseError(err.response?.data?.message || 'Failed to disburse fuel. Please check available stock.');
        } finally {
            setDisburseSubmitting(false);
        }
    };

    // Download UN Excel Sheet
    const handleDownloadUnExcel = async () => {
        setExportingExcel(true);
        try {
            const res = await api.get('/un-rations/export-excel', {
                responseType: 'blob'
            });
            const filename = `RATION_REQUEST_UN_STOCK_${new Date().toISOString().split('T')[0]}.xlsx`;
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (err) {
            alert('Failed to download UN Excel export. Please try again.');
        } finally {
            setExportingExcel(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[500px] space-y-4">
                <Loader2 size={40} className="text-amber-500 animate-spin" />
                <p className="text-xs uppercase font-black tracking-widest text-slate-400">Loading Mess & Fuel Command Center...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* TOP HEADER SECTION */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 glass-panel rounded-3xl p-6 md:px-8 border-b-0 border-r-0 relative overflow-hidden bg-gradient-to-r from-amber-950/20 via-black/40 to-emerald-950/20">
                <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-amber-500/10 to-emerald-500/10 rounded-full blur-[100px] pointer-events-none"></div>

                <div className="flex items-center gap-5 relative z-10">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 via-emerald-600 to-teal-400 flex items-center justify-center text-black shadow-[0_0_35px_rgba(245,158,11,0.35)] border border-white/20">
                        <div className="flex items-center gap-1">
                            <Utensils size={22} className="text-black" />
                            <Droplet size={18} className="text-black fill-black" />
                        </div>
                    </div>
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="px-3 py-0.5 rounded-full text-[10px] font-black tracking-widest uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                MESS & FUEL COMMAND
                            </span>
                            <span className="px-3 py-0.5 rounded-full text-[10px] font-black tracking-widest uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                BASE SUPPLY DEPOT
                            </span>
                        </div>
                        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-emerald-200 tracking-tight">
                            Mess, Rations & Fuel Operations
                        </h1>
                        <p className="text-[11px] font-semibold tracking-[0.15em] text-slate-400 uppercase mt-1">
                            Sri Lanka Contingent Rations Reserve • UN Food Pipeline • Bulk Fuel Depots
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 relative z-10">
                    <button
                        onClick={() => setIsDisburseOpen(true)}
                        className="px-4 py-2.5 rounded-2xl font-bold tracking-[0.05em] text-xs uppercase flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-400 text-black hover:brightness-110 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all cursor-pointer font-black"
                    >
                        <Droplet size={16} className="fill-black" /> Quick Disburse Fuel
                    </button>

                    <Link
                        href="/mess"
                        className="glass-button px-4 py-2.5 rounded-2xl font-bold tracking-[0.05em] text-xs uppercase flex items-center gap-2 text-amber-300 hover:text-white border-amber-500/30 hover:border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all"
                    >
                        <Utensils size={15} /> Mess & Rations <ArrowUpRight size={14} />
                    </Link>

                    <Link
                        href="/fuel"
                        className="glass-button px-4 py-2.5 rounded-2xl font-bold tracking-[0.05em] text-xs uppercase flex items-center gap-2 text-emerald-300 hover:text-white border-emerald-500/30 hover:border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.2)] transition-all"
                    >
                        <Fuel size={15} /> Fuel Station <ArrowUpRight size={14} />
                    </Link>

                    <button
                        onClick={() => fetchAllData(false)}
                        disabled={refreshing}
                        className="p-2.5 rounded-2xl glass-button text-slate-400 hover:text-white border-white/10"
                        title="Refresh Data"
                    >
                        <RefreshCw size={16} className={refreshing ? 'animate-spin text-amber-400' : ''} />
                    </button>
                </div>
            </div>

            {/* PRIMARY KPI METRICS (4 CARDS) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 1. Bulk Fuel Reserve */}
                <div className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-[0_10px_40px_-10px_rgba(16,185,129,0.3)]">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                        <Droplet size={85} className="text-emerald-500" strokeWidth={1} />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 flex items-center justify-center bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                                <Droplet size={20} className="fill-emerald-400" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                                {fuelMetrics.activeLotsCount} Active Lots
                            </span>
                        </div>
                        <div className="mt-auto">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Depot Fuel Reserve</div>
                            <div className="text-3xl font-black text-white tracking-tight flex items-baseline gap-1.5">
                                {fuelMetrics.totalRemaining.toLocaleString()}
                                <span className="text-sm font-bold text-emerald-400 uppercase tracking-widest">Liters</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-2 font-medium flex items-center gap-3">
                                <span className="text-amber-400">Diesel: <strong className="text-white">{fuelMetrics.dieselRemaining.toLocaleString()} L</strong></span>
                                <span className="text-cyan-400">Petrol: <strong className="text-white">{fuelMetrics.petrolRemaining.toLocaleString()} L</strong></span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Fleet Fuel Disbursed */}
                <div className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:border-teal-500/40 hover:shadow-[0_10px_40px_-10px_rgba(20,184,166,0.3)]">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                        <Fuel size={85} className="text-teal-500" strokeWidth={1} />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 flex items-center justify-center bg-teal-500/20 border border-teal-500/30 rounded-xl text-teal-400 shadow-[0_0_15px_rgba(20,184,166,0.2)]">
                                <Activity size={20} />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-teal-500/10 text-teal-300 border border-teal-500/20">
                                {fuelMetrics.totalTxCount} Dispatches
                            </span>
                        </div>
                        <div className="mt-auto">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Total Fuel Disbursed</div>
                            <div className="text-3xl font-black text-teal-300 tracking-tight flex items-baseline gap-1.5">
                                {fuelMetrics.totalDisbursed.toLocaleString()}
                                <span className="text-sm font-bold text-teal-400 uppercase tracking-widest">Liters</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-2 font-medium flex items-center gap-3">
                                <span>Vehicles: <strong className="text-white">{fuelMetrics.vehicleTxCount}</strong></span>
                                <span>Generators: <strong className="text-white">{fuelMetrics.generatorTxCount}</strong></span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. Sri Lanka Contingent Stock */}
                <div className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:border-amber-500/40 hover:shadow-[0_10px_40px_-10px_rgba(245,158,11,0.3)]">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                        <Utensils size={85} className="text-amber-500" strokeWidth={1} />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 flex items-center justify-center bg-amber-500/20 border border-amber-500/30 rounded-xl text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                                <Utensils size={20} />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                                National Stock 🇱🇰
                            </span>
                        </div>
                        <div className="mt-auto">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Sri Lanka Contingent Stock</div>
                            <div className="text-3xl font-black text-amber-300 tracking-tight flex items-baseline gap-1.5">
                                {slMetrics.inStock}
                                <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">/ {slMetrics.totalItems} Items</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-2 font-medium flex items-center gap-2">
                                <span className="text-emerald-400 font-bold">{slMetrics.inStock} In Stock</span>
                                <span>•</span>
                                <span className={slMetrics.outOfStock > 0 ? 'text-rose-400 font-bold' : 'text-slate-500'}>
                                    {slMetrics.outOfStock} Zero Stock
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 4. UN Food Rations Pipeline */}
                <div className="group relative overflow-hidden glass-panel rounded-3xl p-6 transition-all duration-500 hover:-translate-y-1 hover:border-cyan-500/40 hover:shadow-[0_10px_40px_-10px_rgba(6,182,212,0.3)]">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity duration-500 group-hover:scale-110">
                        <Package size={85} className="text-cyan-500" strokeWidth={1} />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 flex items-center justify-center bg-cyan-500/20 border border-cyan-500/30 rounded-xl text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                                <Package size={20} />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                                PO 4500183660
                            </span>
                        </div>
                        <div className="mt-auto">
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">UN Food Rations Pipeline</div>
                            <div className="text-3xl font-black text-cyan-300 tracking-tight flex items-baseline gap-1.5">
                                {unMetrics.inStockCount}
                                <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">/ {unMetrics.totalItems} Items</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-2 font-medium flex items-center gap-2">
                                <span className="text-cyan-400 font-bold">{unMetrics.deliveriesCount} Delivery Lot</span>
                                <span>•</span>
                                <span className="text-amber-400 font-bold">{unMetrics.neededCount} Needed</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* NAVIGATION TABS WITHIN DASHBOARD */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2 p-1.5 rounded-2xl glass-panel border-white/5">
                    <button
                        onClick={() => setActiveTab('overview')}
                        className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                            activeTab === 'overview'
                                ? 'bg-gradient-to-r from-amber-500 to-emerald-500 text-black shadow-lg'
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <Layers size={14} /> Integrated Command Overview
                    </button>
                    <button
                        onClick={() => setActiveTab('fuel')}
                        className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                            activeTab === 'fuel'
                                ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <Fuel size={14} /> Fuel Station & Depot Storage
                    </button>
                    <button
                        onClick={() => setActiveTab('mess')}
                        className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                            activeTab === 'mess'
                                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <Utensils size={14} /> Mess & Food Rations Reserve
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={handleDownloadUnExcel}
                        disabled={exportingExcel}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-2 transition-all cursor-pointer"
                    >
                        {exportingExcel ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                        Export UN Matrix (.xlsx)
                    </button>
                </div>
            </div>

            {/* TAB 1: INTEGRATED OVERVIEW (DUAL COLUMN LAYOUT) */}
            {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* LEFT COLUMN: FUEL OPERATIONS */}
                    <div className="space-y-6">
                        {/* Depot Storage Status */}
                        <div className="glass-panel rounded-3xl p-6 border-white/10 space-y-5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                                        <Droplet size={18} className="fill-emerald-400" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-black text-white tracking-tight">Depot Storage Tanks (Fuel Lots)</h2>
                                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Active Bulk Reserves</p>
                                    </div>
                                </div>
                                <Link 
                                    href="/fuel" 
                                    className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-bold"
                                >
                                    Manage Lots <ChevronRight size={14} />
                                </Link>
                            </div>

                            {fuelLots.length === 0 ? (
                                <div className="py-8 text-center glass-panel rounded-2xl border-dashed border-white/10 p-6">
                                    <Droplet size={32} className="text-slate-600 mx-auto mb-2" />
                                    <p className="text-xs text-slate-300 font-bold">Depot storage is currently clean.</p>
                                    <p className="text-[10px] text-slate-500 mt-1">No active fuel lots recorded after dummy data cleanup.</p>
                                    <Link
                                        href="/fuel"
                                        className="inline-flex items-center gap-1.5 px-4 py-2 mt-4 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition-all"
                                    >
                                        <Plus size={14} /> Receive New Fuel Lot in Fuel Station
                                    </Link>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {fuelLots.map(lot => {
                                        const pct = lot.quantity_received > 0 
                                            ? Math.min(100, Math.round((lot.quantity_remaining / lot.quantity_received) * 100))
                                            : 0;
                                        const isDiesel = (lot.fuel_type || '').toLowerCase() === 'diesel';
                                        return (
                                            <div key={lot.id} className="p-4 rounded-2xl glass-panel border-white/5 hover:border-white/15 transition-all">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-2">
                                                        <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase ${
                                                            isDiesel ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                                        }`}>
                                                            {lot.fuel_type}
                                                        </span>
                                                        <span className="text-xs font-mono font-bold text-slate-300">
                                                            {lot.reference_no || `LOT #${lot.id}`}
                                                        </span>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-sm font-black text-white font-mono">{Number(lot.quantity_remaining).toLocaleString()} L</span>
                                                        <span className="text-[10px] text-slate-500 ml-1">/ {Number(lot.quantity_received).toLocaleString()} L</span>
                                                    </div>
                                                </div>

                                                {/* Percentage Bar */}
                                                <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-700 ${
                                                            pct > 40 ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : pct > 15 ? 'bg-amber-500' : 'bg-rose-500'
                                                        }`}
                                                        style={{ width: `${pct}%` }}
                                                    ></div>
                                                </div>
                                                <div className="flex items-center justify-between mt-2 text-[10px] text-slate-500">
                                                    <span>Recv: {lot.date_received}</span>
                                                    <span className="font-bold text-slate-400">{pct}% Remaining</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Recent Fuel Disbursements Ledger */}
                        <div className="glass-panel rounded-3xl p-6 border-white/10 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
                                        <Fuel size={18} />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-black text-white tracking-tight">Recent Fleet Fuel Issues</h2>
                                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Vehicles & Generators</p>
                                    </div>
                                </div>
                                <Link 
                                    href="/fuel" 
                                    className="text-xs text-teal-400 hover:text-teal-300 flex items-center gap-1 font-bold"
                                >
                                    Full Ledger <ChevronRight size={14} />
                                </Link>
                            </div>

                            {fuelTransactions.length === 0 ? (
                                <div className="py-8 text-center text-slate-500 text-xs">
                                    <Activity size={24} className="mx-auto mb-2 text-slate-600" />
                                    No fuel disbursements recorded yet.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {fuelTransactions.slice(0, 5).map(tx => (
                                        <div key={tx.id} className="p-3.5 rounded-2xl glass-panel border-white/5 flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                                    tx.reference_type === 'Vehicle' ? 'bg-blue-500/20 text-blue-400' : 'bg-amber-500/20 text-amber-400'
                                                }`}>
                                                    {tx.reference_type === 'Vehicle' ? <CarFront size={16} /> : <Zap size={16} />}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-white flex items-center gap-2">
                                                        <span>{tx.reference?.vehicle_number || tx.reference?.serial_number || `${tx.reference_type} #${tx.reference_id}`}</span>
                                                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/5 text-slate-400">{tx.fuel_type}</span>
                                                    </div>
                                                    <div className="text-[10px] text-slate-400">
                                                        {tx.issued_date} • {tx.driver ? `Driver: ${tx.driver}` : (tx.reference?.make || 'Fleet Unit')}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-sm font-black text-emerald-400 font-mono">
                                                    +{Number(tx.liters).toLocaleString()} L
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT COLUMN: MESS & RATIONS OPERATIONS */}
                    <div className="space-y-6">
                        {/* Sri Lanka Contingent Stock Quick Snapshot */}
                        <div className="glass-panel rounded-3xl p-6 border-white/10 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                                        <Utensils size={18} />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-black text-white tracking-tight">Sri Lanka Contingent Stock</h2>
                                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">National Reserve Items</p>
                                    </div>
                                </div>
                                <Link 
                                    href="/mess" 
                                    className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-bold"
                                >
                                    Open Roster <ChevronRight size={14} />
                                </Link>
                            </div>

                            {/* Category Counts Breakdown */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                {Object.entries(slMetrics.categories).map(([cat, count]) => (
                                    <div key={cat} className="p-3 rounded-2xl glass-panel border-white/5 text-center">
                                        <div className="text-[9px] font-bold text-slate-400 uppercase truncate">{cat}</div>
                                        <div className="text-lg font-black text-amber-400 mt-0.5">{count}</div>
                                        <div className="text-[9px] text-slate-500">items</div>
                                    </div>
                                ))}
                            </div>

                            {/* Recent Kitchen Deductions */}
                            <div className="space-y-2 mt-2">
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <History size={12} className="text-amber-400" />
                                    Latest Consumption Deductions
                                </div>
                                {rationHistory.slice(0, 5).map(h => (
                                    <div key={h.id} className="p-3 rounded-xl glass-panel border-white/5 flex items-center justify-between text-xs">
                                        <div>
                                            <div className="font-bold text-white flex items-center gap-2">
                                                <span>{h.item?.item_name || `Item #${h.ration_item_id}`}</span>
                                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 font-mono">
                                                    {h.item?.slrs_code || 'SLRS'}
                                                </span>
                                            </div>
                                            <div className="text-[10px] text-slate-400">
                                                Date: {h.issued_date} {h.notes ? `• ${h.notes}` : ''}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs font-black text-rose-400 font-mono">
                                                -{Number(h.quantity_deducted).toLocaleString()} {h.item?.unit || 'Nos'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* UN Food Rations Status & Matrix Banner */}
                        <div className="glass-panel rounded-3xl p-6 border-white/10 space-y-4 bg-gradient-to-br from-cyan-950/20 via-black/40 to-blue-950/20">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                                        <Box size={18} />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-black text-white tracking-tight">UN Food Rations Pipeline</h2>
                                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">PO 4500183660 Rations Return</p>
                                    </div>
                                </div>
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                    {unMetrics.inStockCount} In Stock
                                </span>
                            </div>

                            <p className="text-xs text-slate-300 leading-relaxed">
                                UN Food Rations are tracked according to the official UN Return Matrix, complete with frozen, chilled, and dry food storage categories and automated Excel reporting.
                            </p>

                            <div className="flex flex-wrap items-center gap-3 pt-2">
                                <Link
                                    href="/mess?source=un&tab=matrix"
                                    className="px-4 py-2.5 rounded-xl bg-cyan-500 text-black font-black text-xs hover:bg-cyan-400 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                                >
                                    <Layers size={14} /> Open Daily Matrix (A4 Landscape)
                                </Link>

                                <button
                                    onClick={handleDownloadUnExcel}
                                    disabled={exportingExcel}
                                    className="px-4 py-2.5 rounded-xl glass-button text-cyan-300 hover:text-white border-cyan-500/30 text-xs font-bold flex items-center gap-2"
                                >
                                    {exportingExcel ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                                    Download .xlsx Sheet
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: FUEL STATION & DEPOT STORAGE */}
            {activeTab === 'fuel' && (
                <div className="space-y-6">
                    {/* Fuel Lots Visualizer */}
                    <div className="glass-panel rounded-3xl p-6 border-white/10 space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-black text-white flex items-center gap-2">
                                    <Droplet size={20} className="text-emerald-400 fill-emerald-400" />
                                    Depot Fuel Lots (Storage Tanks)
                                </h2>
                                <p className="text-xs text-slate-400 mt-1">Live capacity, remaining volume and status of bulk fuel lots</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => setIsDisburseOpen(true)}
                                    className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-500 text-black hover:bg-emerald-400 transition-all flex items-center gap-2 cursor-pointer"
                                >
                                    <Droplet size={14} className="fill-black" /> Issue Fuel
                                </button>
                                <Link
                                    href="/fuel"
                                    className="glass-button px-4 py-2 rounded-xl text-xs font-bold text-emerald-300 hover:text-white border-emerald-500/30 flex items-center gap-1.5"
                                >
                                    Full Fuel Station <ArrowUpRight size={14} />
                                </Link>
                            </div>
                        </div>

                        {fuelLots.length === 0 ? (
                            <div className="py-12 text-center glass-panel rounded-2xl border-dashed border-white/10 p-8">
                                <Droplet size={40} className="text-slate-600 mx-auto mb-3" />
                                <h3 className="text-sm font-bold text-slate-300">No active storage lots in depot.</h3>
                                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                                    Receive a fresh bulk delivery lot in the Fuel Station module to monitor fuel reserves here.
                                </p>
                                <Link
                                    href="/fuel"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 mt-5 rounded-xl text-xs font-black bg-emerald-500 text-black hover:bg-emerald-400 transition-all shadow-lg"
                                >
                                    <Plus size={15} /> Receive New Fuel Lot
                                </Link>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                {fuelLots.map(lot => {
                                    const pct = lot.quantity_received > 0 
                                        ? Math.min(100, Math.round((lot.quantity_remaining / lot.quantity_received) * 100))
                                        : 0;
                                    const isDiesel = (lot.fuel_type || '').toLowerCase() === 'diesel';
                                    return (
                                        <div key={lot.id} className="p-5 rounded-2xl glass-panel border-white/10 hover:border-emerald-500/40 transition-all space-y-4">
                                            <div className="flex items-center justify-between">
                                                <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                                                    isDiesel ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                                }`}>
                                                    {lot.fuel_type}
                                                </span>
                                                <span className="text-[10px] font-mono text-slate-400">
                                                    Recv: {lot.date_received}
                                                </span>
                                            </div>

                                            <div>
                                                <div className="text-2xl font-black text-white font-mono">
                                                    {Number(lot.quantity_remaining).toLocaleString()} <span className="text-sm text-emerald-400 font-sans">L</span>
                                                </div>
                                                <div className="text-xs text-slate-400 mt-0.5">
                                                    Initial: {Number(lot.quantity_received).toLocaleString()} L ({lot.reference_no || `Lot #${lot.id}`})
                                                </div>
                                            </div>

                                            <div className="space-y-1.5">
                                                <div className="w-full h-3 rounded-full bg-white/5 overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-700 ${
                                                            pct > 40 ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : pct > 15 ? 'bg-amber-500' : 'bg-rose-500'
                                                        }`}
                                                        style={{ width: `${pct}%` }}
                                                    ></div>
                                                </div>
                                                <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                                                    <span>Depot Capacity</span>
                                                    <span>{pct}% Available</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Full Fuel Disbursements Ledger */}
                    <div className="glass-panel rounded-3xl p-6 border-white/10 space-y-4">
                        <h2 className="text-xl font-black text-white flex items-center gap-2">
                            <Activity size={20} className="text-teal-400" />
                            Recent Fleet Fueling Ledger
                        </h2>
                        {fuelTransactions.length === 0 ? (
                            <div className="py-8 text-center text-slate-500 text-xs">No fuel transactions logged.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider text-[10px]">
                                            <th className="py-3 px-4">Date</th>
                                            <th className="py-3 px-4">Target Unit</th>
                                            <th className="py-3 px-4">Type</th>
                                            <th className="py-3 px-4">Fuel Type</th>
                                            <th className="py-3 px-4">Liters</th>
                                            <th className="py-3 px-4">Driver / Operator</th>
                                            <th className="py-3 px-4">Notes</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {fuelTransactions.slice(0, 15).map(tx => (
                                            <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                                                <td className="py-3 px-4 font-mono text-slate-300">{tx.issued_date}</td>
                                                <td className="py-3 px-4 font-bold text-white">
                                                    {tx.reference?.vehicle_number || tx.reference?.serial_number || `${tx.reference_type} #${tx.reference_id}`}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                        tx.reference_type === 'Vehicle' ? 'bg-blue-500/20 text-blue-300' : 'bg-amber-500/20 text-amber-300'
                                                    }`}>
                                                        {tx.reference_type}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 font-mono text-slate-400">{tx.fuel_type}</td>
                                                <td className="py-3 px-4 font-black font-mono text-emerald-400">+{Number(tx.liters).toLocaleString()} L</td>
                                                <td className="py-3 px-4 text-slate-300">{tx.driver || '—'}</td>
                                                <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{tx.notes || '—'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 3: MESS & FOOD RATIONS RESERVE */}
            {activeTab === 'mess' && (
                <div className="space-y-6">
                    {/* Live Contingent Stock Search & Roster */}
                    <div className="glass-panel rounded-3xl p-6 border-white/10 space-y-6">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-black text-white flex items-center gap-2">
                                    <Utensils size={20} className="text-amber-400" />
                                    Sri Lanka Contingent Stock Inventory
                                </h2>
                                <p className="text-xs text-slate-400 mt-1">Live stock quantities across all national rations categories</p>
                            </div>
                            <Link
                                href="/mess"
                                className="glass-button px-4 py-2 rounded-xl text-xs font-bold text-amber-300 hover:text-white border-amber-500/30 flex items-center gap-1.5 self-start md:self-auto"
                            >
                                Open Full Mess Roster <ArrowUpRight size={14} />
                            </Link>
                        </div>

                        {/* Search & Category Tabs */}
                        <div className="flex flex-col sm:flex-row gap-3">
                            <div className="relative flex-1">
                                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                <input
                                    type="text"
                                    value={stockSearch}
                                    onChange={(e) => setStockSearch(e.target.value)}
                                    placeholder="Search rations by name, SLRS code (e.g. Rice, Sugar, SLRS-001)..."
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white placeholder-slate-500 text-xs focus:border-amber-500/50 focus:outline-none"
                                />
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                {['ALL', 'DRY RATIONS', 'FRESH RATIONS', 'SPICES', 'MESS SUPPLIES'].map(cat => (
                                    <button
                                        key={cat}
                                        onClick={() => setStockCategory(cat)}
                                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase transition-all ${
                                            stockCategory === cat
                                                ? 'bg-amber-500 text-black font-black'
                                                : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                                        }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Items Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {filteredSlItems.slice(0, 24).map(item => (
                                <div key={item.id} className="p-4 rounded-2xl glass-panel border-white/5 hover:border-amber-500/30 transition-all flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-bold border border-amber-500/20">
                                                {item.slrs_code || `SLRS-${item.id}`}
                                            </span>
                                            <span className="text-[9px] text-slate-500 uppercase truncate">
                                                {item.category}
                                            </span>
                                        </div>
                                        <h3 className="font-bold text-white text-sm line-clamp-1">{item.item_name}</h3>
                                        {item.weight_per_pack && (
                                            <p className="text-[10px] text-slate-400 mt-0.5">Weight: {item.weight_per_pack} kg/unit</p>
                                        )}
                                    </div>
                                    <div className="mt-3 pt-3 border-t border-white/5 flex items-baseline justify-between">
                                        <span className="text-[10px] text-slate-400 uppercase font-semibold">Available Stock</span>
                                        <span className={`text-sm font-black font-mono ${
                                            Number(item.current_stock) > 0 ? 'text-emerald-400' : 'text-rose-400'
                                        }`}>
                                            {Number(item.current_stock).toLocaleString()} <span className="text-[10px] font-normal text-slate-400">{item.unit || 'Nos'}</span>
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {filteredSlItems.length > 24 && (
                            <div className="text-center pt-2">
                                <Link
                                    href="/mess"
                                    className="text-xs text-amber-400 hover:text-amber-300 font-bold"
                                >
                                    View all {filteredSlItems.length} items in Mess & Rations module →
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* QUICK FUEL DISBURSE MODAL */}
            {isDisburseOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-black/80 backdrop-blur-md"
                        onClick={() => !disburseSubmitting && setIsDisburseOpen(false)}
                    ></div>
                    <div className="glass-panel border border-emerald-500/40 rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-200 overflow-hidden shadow-2xl">
                        {/* Header */}
                        <div className="p-6 border-b border-white/10 bg-gradient-to-r from-emerald-500/10 to-transparent flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                                    <Droplet size={20} className="fill-emerald-400" />
                                </div>
                                <div>
                                    <h3 className="font-black text-white text-base">Quick Fuel Disbursement</h3>
                                    <p className="text-[11px] text-slate-400">Issue Diesel / Petrol to Vehicle or Generator</p>
                                </div>
                            </div>
                            <button
                                onClick={() => !disburseSubmitting && setIsDisburseOpen(false)}
                                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleDisburseSubmit} className="p-6 space-y-4">
                            {disburseError && (
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2">
                                    <AlertCircle size={15} /> {disburseError}
                                </div>
                            )}
                            {disburseSuccess && (
                                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                                    <CheckCircle2 size={15} /> {disburseSuccess}
                                </div>
                            )}

                            {/* Target Type Selector */}
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setDisburseForm(prev => ({ ...prev, target_type: 'Vehicle', target_id: '' }))}
                                    className={`py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all border ${
                                        disburseForm.target_type === 'Vehicle'
                                            ? 'bg-blue-500/20 text-blue-300 border-blue-500/40 shadow-lg'
                                            : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10'
                                    }`}
                                >
                                    <CarFront size={16} /> Vehicle Fleet
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDisburseForm(prev => ({ ...prev, target_type: 'Generator', target_id: '' }))}
                                    className={`py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all border ${
                                        disburseForm.target_type === 'Generator'
                                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-lg'
                                            : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10'
                                    }`}
                                >
                                    <Zap size={16} /> Generator Unit
                                </button>
                            </div>

                            {/* Target Selector */}
                            <div>
                                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                    Select {disburseForm.target_type} *
                                </label>
                                <select
                                    required
                                    value={disburseForm.target_id}
                                    onChange={(e) => setDisburseForm(prev => ({ ...prev, target_id: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 text-white text-xs focus:border-emerald-500 focus:outline-none"
                                >
                                    <option value="">-- Choose {disburseForm.target_type} --</option>
                                    {disburseForm.target_type === 'Vehicle' ? (
                                        targets.vehicles?.map(v => (
                                            <option key={v.id} value={v.id}>
                                                {v.vehicle_number} - {v.make} ({v.fuel_type || 'Diesel'}) - Driver: {v.current_driver || 'N/A'}
                                            </option>
                                        ))
                                    ) : (
                                        targets.generators?.map(g => (
                                            <option key={g.id} value={g.id}>
                                                S/N: {g.serial_number} - {g.type} ({g.container_number || 'Main Depot'})
                                            </option>
                                        ))
                                    )}
                                </select>
                            </div>

                            {/* Liters & Date */}
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                        Fuel Liters (L) *
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        required
                                        placeholder="e.g. 50"
                                        value={disburseForm.liters}
                                        onChange={(e) => setDisburseForm(prev => ({ ...prev, liters: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 text-white text-xs focus:border-emerald-500 focus:outline-none font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                        Date *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={disburseForm.date}
                                        onChange={(e) => setDisburseForm(prev => ({ ...prev, date: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 text-white text-xs focus:border-emerald-500 focus:outline-none"
                                    />
                                </div>
                            </div>

                            {/* Driver / Operator & Mileage / Hours */}
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                        Driver / Operator
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Name / Service No"
                                        value={disburseForm.driver}
                                        onChange={(e) => setDisburseForm(prev => ({ ...prev, driver: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 text-white text-xs focus:border-emerald-500 focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                        {disburseForm.target_type === 'Vehicle' ? 'Current Mileage (km)' : 'Hours Added (hrs)'}
                                    </label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        placeholder="Optional"
                                        value={disburseForm.target_type === 'Vehicle' ? disburseForm.current_mileage : disburseForm.running_hours_added}
                                        onChange={(e) => setDisburseForm(prev => ({
                                            ...prev,
                                            [prev.target_type === 'Vehicle' ? 'current_mileage' : 'running_hours_added']: e.target.value
                                        }))}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 text-white text-xs focus:border-emerald-500 focus:outline-none font-mono"
                                    />
                                </div>
                            </div>

                            {/* Notes */}
                            <div>
                                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                    Operational Notes
                                </label>
                                <input
                                    type="text"
                                    placeholder="Duty assignment, escort mission, generator maintenance, etc."
                                    value={disburseForm.notes}
                                    onChange={(e) => setDisburseForm(prev => ({ ...prev, notes: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 text-white text-xs focus:border-emerald-500 focus:outline-none"
                                />
                            </div>

                            {/* Buttons */}
                            <div className="pt-3 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={disburseSubmitting}
                                    onClick={() => setIsDisburseOpen(false)}
                                    className="px-4 py-2.5 rounded-xl glass-button text-slate-400 hover:text-white text-xs font-bold"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={disburseSubmitting}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:opacity-50"
                                >
                                    {disburseSubmitting ? (
                                        <>
                                            <Loader2 size={15} className="animate-spin" /> Disbursing...
                                        </>
                                    ) : (
                                        <>
                                            <Check size={15} /> Confirm & Deduct Fuel
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
