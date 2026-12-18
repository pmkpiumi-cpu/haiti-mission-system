'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
    Fuel, Plus, FileText, Droplet, Activity, Loader2, X, 
    ClipboardList, CarFront, Zap, CheckCircle2, AlertCircle, 
    Calendar, Gauge, User, Search, ArrowRight, ShieldCheck, ChevronRight, Trash2
} from 'lucide-react';
import api from '@/lib/axios';
import { useAlert } from '@/components/AlertProvider';

export default function FuelPage() {
    const [lots, setLots] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [targets, setTargets] = useState({ vehicles: [], generators: [] });
    const [loading, setLoading] = useState(true);
    const { showAlert } = useAlert();

    // Bowser Lot Modal
    const [isLotModalOpen, setIsLotModalOpen] = useState(false);
    const [lotForm, setLotForm] = useState({ 
        date_received: new Date().toISOString().split('T')[0], 
        fuel_type: 'Diesel', 
        reference_no: '', 
        quantity_received: '', 
        unit_price: '' 
    });
    const [savingLot, setSavingLot] = useState(false);

    // Fuel Issue Modal
    const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
    const [issueForm, setIssueForm] = useState({
        target_type: 'Vehicle', // 'Vehicle' | 'Generator'
        target_id: '',
        liters: '',
        date: new Date().toISOString().split('T')[0],
        current_mileage: '',
        running_hours_added: '',
        driver: '',
        notes: ''
    });
    const [savingIssue, setSavingIssue] = useState(false);

    // Ledger Filter & Search
    const [ledgerFilter, setLedgerFilter] = useState('ALL'); // 'ALL' | 'Vehicle' | 'Generator'
    const [ledgerSearch, setLedgerSearch] = useState('');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [lotsRes, txRes, targetsRes] = await Promise.all([
                api.get('/fuel/lots'),
                api.get('/fuel/transactions'),
                api.get('/fuel/targets').catch(() => ({ data: { vehicles: [], generators: [] } }))
            ]);
            setLots(lotsRes.data || []);
            setTransactions(txRes.data || []);
            setTargets(targetsRes.data || { vehicles: [], generators: [] });
        } catch (e) {
            showAlert('Failed to fetch fuel data.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleAddLot = async (e) => {
        e.preventDefault();
        setSavingLot(true);
        try {
            await api.post('/fuel/lots', lotForm);
            setIsLotModalOpen(false);
            setLotForm({ 
                date_received: new Date().toISOString().split('T')[0], 
                fuel_type: 'Diesel', 
                reference_no: '', 
                quantity_received: '', 
                unit_price: '' 
            });
            await fetchData();
            showAlert('Fuel lot added successfully from Bowser.', 'success');
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to add fuel lot.', 'error');
        } finally {
            setSavingLot(false);
        }
    };

    const handleDeleteLot = async (lotId, refNo) => {
        if (!confirm(`Are you sure you want to delete Fuel Lot "${refNo || lotId}"? This will also remove any ledger records referencing this lot.`)) {
            return;
        }
        try {
            await api.delete(`/fuel/lots/${lotId}`);
            await fetchData();
            showAlert('Fuel lot removed successfully.', 'success');
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to delete fuel lot.', 'error');
        }
    };

    const openIssueModal = (defaultType = 'Vehicle') => {
        const firstTargetId = defaultType === 'Vehicle' 
            ? (targets.vehicles[0]?.id || '') 
            : (targets.generators[0]?.id || '');
        
        const selectedV = defaultType === 'Vehicle' ? targets.vehicles.find(v => v.id === firstTargetId) : null;

        setIssueForm({
            target_type: defaultType,
            target_id: firstTargetId,
            liters: '',
            date: new Date().toISOString().split('T')[0],
            current_mileage: selectedV?.current_mileage || '',
            running_hours_added: '',
            driver: selectedV?.current_driver || '',
            notes: ''
        });
        setIsIssueModalOpen(true);
    };

    const handleTargetTypeChange = (type) => {
        const firstId = type === 'Vehicle' 
            ? (targets.vehicles[0]?.id || '') 
            : (targets.generators[0]?.id || '');
        
        const selectedV = type === 'Vehicle' ? targets.vehicles.find(v => v.id === firstId) : null;

        setIssueForm(prev => ({
            ...prev,
            target_type: type,
            target_id: firstId,
            current_mileage: selectedV?.current_mileage || '',
            driver: selectedV?.current_driver || '',
            running_hours_added: '',
        }));
    };

    const handleTargetSelect = (id) => {
        const numId = Number(id);
        if (issueForm.target_type === 'Vehicle') {
            const v = targets.vehicles.find(item => item.id === numId);
            setIssueForm(prev => ({
                ...prev,
                target_id: id,
                current_mileage: v?.current_mileage || '',
                driver: v?.current_driver || prev.driver
            }));
        } else {
            setIssueForm(prev => ({
                ...prev,
                target_id: id
            }));
        }
    };

    const handleIssueSubmit = async (e) => {
        e.preventDefault();
        if (!issueForm.target_id) {
            showAlert('Please select a target vehicle or generator.', 'error');
            return;
        }
        if (!issueForm.liters || Number(issueForm.liters) <= 0) {
            showAlert('Please specify valid fuel quantity in liters.', 'error');
            return;
        }

        setSavingIssue(true);
        try {
            const res = await api.post('/fuel/issue', issueForm);
            setIsIssueModalOpen(false);
            await fetchData();
            showAlert(res.data?.message || 'Fuel successfully disbursed and ledger updated.', 'success');
        } catch (e) {
            showAlert(e.response?.data?.message || 'Failed to issue fuel.', 'error');
        } finally {
            setSavingIssue(false);
        }
    };

    const totalDiesel = useMemo(() => {
        return Math.round(lots.filter(l => l.fuel_type === 'Diesel').reduce((sum, l) => sum + (Number(l.quantity_remaining) || 0), 0) * 100) / 100;
    }, [lots]);

    const totalPetrol = useMemo(() => {
        return Math.round(lots.filter(l => l.fuel_type === 'Petrol').reduce((sum, l) => sum + (Number(l.quantity_remaining) || 0), 0) * 100) / 100;
    }, [lots]);

    const activeVehicle = useMemo(() => {
        if (issueForm.target_type !== 'Vehicle') return null;
        return targets.vehicles.find(v => v.id === Number(issueForm.target_id));
    }, [targets.vehicles, issueForm.target_type, issueForm.target_id]);

    const activeGenerator = useMemo(() => {
        if (issueForm.target_type !== 'Generator') return null;
        return targets.generators.find(g => g.id === Number(issueForm.target_id));
    }, [targets.generators, issueForm.target_type, issueForm.target_id]);

    const activeRequiredFuelType = useMemo(() => {
        if (issueForm.target_type === 'Vehicle') {
            return activeVehicle?.fuel_type || 'Diesel';
        }
        return 'Diesel';
    }, [issueForm.target_type, activeVehicle]);

    const currentAvailableStock = useMemo(() => {
        return activeRequiredFuelType === 'Petrol' ? totalPetrol : totalDiesel;
    }, [activeRequiredFuelType, totalDiesel, totalPetrol]);

    const filteredTransactions = useMemo(() => {
        return transactions.filter(tx => {
            if (ledgerFilter !== 'ALL' && tx.reference_type !== ledgerFilter) {
                return false;
            }
            if (!ledgerSearch.trim()) return true;
            const q = ledgerSearch.toLowerCase();
            const refNumber = tx.reference_type === 'Vehicle' 
                ? (tx.reference?.vehicle_number || '') 
                : (tx.reference?.serial_number || '');
            const lotRef = tx.fuel_lot?.reference_no || '';
            const driver = tx.reference?.current_driver || '';
            return refNumber.toLowerCase().includes(q) || 
                   lotRef.toLowerCase().includes(q) || 
                   driver.toLowerCase().includes(q) ||
                   tx.issued_date.includes(q);
        });
    }, [transactions, ledgerFilter, ledgerSearch]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="animate-spin text-amber-500" size={36} />
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-6 glass-panel rounded-3xl p-6 sm:p-8 border-b-0 border-r-0 border-l-amber-500/30">
                <div className="flex items-center gap-5">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.2)] shrink-0">
                        <Fuel size={32} strokeWidth={1.75} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                Mission Depot
                            </span>
                            <span className="text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase">
                                Fuel Station & Disbursement
                            </span>
                        </div>
                        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-amber-200 tracking-tight mt-1">
                            Fuel Station Management
                        </h1>
                        <p className="text-xs text-slate-400 mt-1">
                            Direct fuel disbursement ledger for UN/Contingent Vehicles & Base Power Generators
                        </p>
                    </div>
                </div>

                {/* Main Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button 
                        onClick={() => openIssueModal('Vehicle')}
                        className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2.5 transition-all shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:shadow-[0_0_35px_rgba(245,158,11,0.55)] transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                    >
                        <Fuel size={17} strokeWidth={2.5} />
                        Issue Fuel (Disburse)
                    </button>
                    <button 
                        onClick={() => setIsLotModalOpen(true)}
                        className="px-5 py-3 bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white border border-white/10 hover:border-white/20 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                    >
                        <Plus size={16} strokeWidth={2.5} />
                        Receive Fuel (Bowser)
                    </button>
                </div>
            </div>

            {/* Quick Stock Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-blue-950/40 via-black to-black border border-blue-500/30 rounded-3xl p-6 sm:p-7 relative overflow-hidden group shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                    <div className="absolute -right-6 -top-6 text-blue-500/10 group-hover:text-blue-500/20 transition-all duration-500 group-hover:scale-110">
                        <Droplet size={140} />
                    </div>
                    <div className="relative z-10 flex flex-col h-full justify-between">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[11px] font-black text-blue-400 tracking-[0.2em] uppercase px-3 py-1 bg-blue-500/10 rounded-xl border border-blue-500/20">
                                Diesel Depot Reserve
                            </span>
                            <span className="text-xs text-slate-400 font-medium">Vehicles & Generators</span>
                        </div>
                        <div>
                            <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
                                {totalDiesel.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                                <span className="text-xl sm:text-2xl text-blue-400 font-bold ml-2">Liters</span>
                            </h2>
                            <p className="text-xs text-slate-500 mt-2 font-medium">
                                Active in {lots.filter(l => l.fuel_type === 'Diesel' && l.status === 'Active').length} active storage lot(s)
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-emerald-950/40 via-black to-black border border-emerald-500/30 rounded-3xl p-6 sm:p-7 relative overflow-hidden group shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                    <div className="absolute -right-6 -top-6 text-emerald-500/10 group-hover:text-emerald-500/20 transition-all duration-500 group-hover:scale-110">
                        <Droplet size={140} />
                    </div>
                    <div className="relative z-10 flex flex-col h-full justify-between">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[11px] font-black text-emerald-400 tracking-[0.2em] uppercase px-3 py-1 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                                Petrol Depot Reserve
                            </span>
                            <span className="text-xs text-slate-400 font-medium">Vehicles & Equipment</span>
                        </div>
                        <div>
                            <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
                                {totalPetrol.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                                <span className="text-xl sm:text-2xl text-emerald-400 font-bold ml-2">Liters</span>
                            </h2>
                            <p className="text-xs text-slate-500 mt-2 font-medium">
                                Active in {lots.filter(l => l.fuel_type === 'Petrol' && l.status === 'Active').length} active storage lot(s)
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Inventory Lots & Issue Ledger */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Active Fuel Lots (Inventory) */}
                <div className="glass-panel rounded-3xl p-6 flex flex-col h-[650px] border-white/10">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-black text-white flex items-center gap-2.5 tracking-wide">
                            <FileText size={18} className="text-blue-400" /> 
                            Fuel Lots (Depot Storage)
                        </h2>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2.5 py-1 bg-white/5 rounded-lg border border-white/10">
                            FIFO Tracking
                        </span>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
                        {lots.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-slate-500 py-16">
                                <Droplet size={48} className="opacity-20 mb-3" />
                                <p className="text-sm font-bold uppercase tracking-wider">No Fuel Lots Registered</p>
                                <p className="text-xs text-slate-600 mt-1">Receive bowsers to populate depot reserve.</p>
                            </div>
                        ) : (
                            lots.map(lot => {
                                const percent = lot.quantity_received > 0 ? (lot.quantity_remaining / lot.quantity_received) * 100 : 0;
                                return (
                                    <div key={lot.id} className={`p-4 rounded-2xl border transition-all ${
                                        lot.status === 'Active' 
                                            ? 'bg-white/[0.03] hover:bg-white/[0.05] border-white/10' 
                                            : 'bg-black/40 border-white/5 opacity-50'
                                    }`}>
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider ${
                                                        lot.fuel_type === 'Diesel' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                                    }`}>
                                                        {lot.fuel_type}
                                                    </span>
                                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                                        lot.status === 'Active' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-700/50 text-slate-400'
                                                    }`}>
                                                        {lot.status}
                                                    </span>
                                                </div>
                                                <h3 className="text-white font-bold mt-2 text-sm tracking-wide">
                                                    Ref: <span className="font-mono text-amber-300">{lot.reference_no || 'N/A'}</span>
                                                </h3>
                                                <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                                                    <Calendar size={12} className="text-slate-500" />
                                                    Received: {lot.date_received}
                                                </p>
                                            </div>
                                            <div className="text-right flex flex-col items-end">
                                                <div className="flex items-center gap-1.5">
                                                    <div className="text-base font-black font-mono text-white">
                                                        {Number(lot.quantity_remaining).toLocaleString()}L 
                                                        <span className="text-xs text-slate-500 font-normal"> / {Number(lot.quantity_received).toLocaleString()}L</span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteLot(lot.id, lot.reference_no)}
                                                        className="p-1 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                                        title="Delete Lot"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                                <div className="text-xs text-slate-400 mt-0.5">@ ${Number(lot.unit_price).toFixed(2)}/L</div>
                                            </div>
                                        </div>

                                        {/* Progress bar */}
                                        <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden mt-3 border border-white/5">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                    percent > 50 ? 'bg-gradient-to-r from-blue-500 to-cyan-400' : percent > 20 ? 'bg-amber-500' : 'bg-red-500'
                                                }`}
                                                style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Issue Ledger */}
                <div className="glass-panel rounded-3xl p-6 flex flex-col h-[650px] border-white/10">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
                        <h2 className="text-lg font-black text-white flex items-center gap-2.5 tracking-wide">
                            <Activity size={18} className="text-amber-400" /> 
                            Fuel Issue Ledger
                        </h2>
                        
                        {/* Target filter pills */}
                        <div className="flex items-center gap-1 p-1 bg-black/50 rounded-xl border border-white/10 text-[10px] font-bold">
                            <button
                                onClick={() => setLedgerFilter('ALL')}
                                className={`px-2.5 py-1 rounded-lg uppercase tracking-wider transition-all ${ledgerFilter === 'ALL' ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'}`}
                            >
                                All ({transactions.length})
                            </button>
                            <button
                                onClick={() => setLedgerFilter('Vehicle')}
                                className={`px-2.5 py-1 rounded-lg uppercase tracking-wider transition-all ${ledgerFilter === 'Vehicle' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                            >
                                Vehicles
                            </button>
                            <button
                                onClick={() => setLedgerFilter('Generator')}
                                className={`px-2.5 py-1 rounded-lg uppercase tracking-wider transition-all ${ledgerFilter === 'Generator' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white'}`}
                            >
                                Generators
                            </button>
                        </div>
                    </div>

                    {/* Search inside ledger */}
                    <div className="relative mb-4">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                            <Search size={14} />
                        </div>
                        <input
                            type="text"
                            placeholder="Search ledger by vehicle number, generator, lot ref, driver..."
                            value={ledgerSearch}
                            onChange={(e) => setLedgerSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-amber-500/50"
                        />
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                        {filteredTransactions.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-slate-500 py-16">
                                <Fuel size={48} className="opacity-20 mb-3" />
                                <p className="text-sm font-bold uppercase tracking-wider">No Disbursements Logged</p>
                                <p className="text-xs text-slate-600 mt-1">Disburse fuel to vehicles or generators to record transactions.</p>
                            </div>
                        ) : (
                            filteredTransactions.map(tx => (
                                <div key={tx.id} className="flex items-center justify-between p-4 bg-white/[0.02] hover:bg-white/5 rounded-2xl border border-white/5 transition-all">
                                    <div className="flex items-center gap-3.5">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                            tx.reference_type === 'Vehicle' 
                                                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' 
                                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                        }`}>
                                            {tx.reference_type === 'Vehicle' ? <CarFront size={18} /> : <Zap size={18} />}
                                        </div>
                                        <div>
                                            <p className="text-sm font-black text-white flex items-center gap-2">
                                                {tx.reference_type === 'Vehicle' ? (
                                                    <span className="tracking-wide">{tx.reference?.vehicle_number || 'Unknown Vehicle'}</span>
                                                ) : (
                                                    <span className="tracking-wide">Gen #{tx.reference?.serial_number || 'Generator'}</span>
                                                )}
                                                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                                    tx.reference_type === 'Vehicle' ? 'bg-blue-500/20 text-blue-300' : 'bg-yellow-500/20 text-yellow-300'
                                                }`}>
                                                    {tx.reference_type}
                                                </span>
                                            </p>
                                            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
                                                <span>{tx.issued_date}</span>
                                                <span>•</span>
                                                <span>Lot: <strong className="text-slate-300 font-mono">{tx.fuel_lot?.reference_no || 'N/A'}</strong></span>
                                                {tx.reference?.current_driver && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="text-slate-400">{tx.reference.current_driver}</span>
                                                    </>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-lg font-black font-mono text-red-400">
                                            -{Number(tx.quantity_issued).toLocaleString()}L
                                        </div>
                                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                                            {tx.fuel_lot?.fuel_type || 'Fuel'}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* MODAL 1: ISSUE FUEL TO VEHICLE OR GENERATOR */}
            {isIssueModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0f0f13] border border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                                    <Fuel size={20} />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black text-white tracking-wide">
                                        Disburse Fuel
                                    </h2>
                                    <p className="text-[11px] text-slate-400 font-medium">Issue fuel to mission vehicles or generators</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsIssueModalOpen(false)} 
                                className="p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-6">
                            {/* Target Type Toggle */}
                            <div className="grid grid-cols-2 p-1.5 bg-black/60 rounded-2xl border border-white/10 gap-1.5 mb-5">
                                <button
                                    type="button"
                                    onClick={() => handleTargetTypeChange('Vehicle')}
                                    className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                                        issueForm.target_type === 'Vehicle'
                                            ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                                    }`}
                                >
                                    <CarFront size={16} /> Vehicle (වාහන)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleTargetTypeChange('Generator')}
                                    className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                                        issueForm.target_type === 'Generator'
                                            ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                                    }`}
                                >
                                    <Zap size={16} /> Generator (ජනක යන්ත්‍ර)
                                </button>
                            </div>

                            <form onSubmit={handleIssueSubmit} className="space-y-4">
                                {/* Target Select */}
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                                        Select {issueForm.target_type} *
                                    </label>
                                    <select
                                        required
                                        value={issueForm.target_id}
                                        onChange={(e) => handleTargetSelect(e.target.value)}
                                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:outline-none focus:border-amber-500/50 cursor-pointer shadow-inner"
                                    >
                                        <option value="" disabled>-- Select a {issueForm.target_type} --</option>
                                        {issueForm.target_type === 'Vehicle' ? (
                                            targets.vehicles.map(v => (
                                                <option key={v.id} value={v.id} className="bg-[#0f0f13]">
                                                    {v.vehicle_number} — {v.make || 'Vehicle'} ({v.fuel_type || 'Diesel'}) {v.current_driver ? `• Driver: ${v.current_driver}` : ''}
                                                </option>
                                            ))
                                        ) : (
                                            targets.generators.map(g => (
                                                <option key={g.id} value={g.id} className="bg-[#0f0f13]">
                                                    Gen #{g.serial_number} — {g.type || 'Standard'} {g.container_number ? `(${g.container_number})` : ''} • {g.total_running_hours || 0} hrs
                                                </option>
                                            ))
                                        )}
                                    </select>
                                </div>

                                {/* Active Selection Preview Badge */}
                                <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                                            activeRequiredFuelType === 'Petrol' 
                                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                                                : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                        }`}>
                                            Requires {activeRequiredFuelType}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-slate-400">Available Depot Stock: </span>
                                        <strong className={`font-mono text-sm ${currentAvailableStock > 0 ? 'text-white' : 'text-red-400'}`}>
                                            {currentAvailableStock.toLocaleString()} L
                                        </strong>
                                    </div>
                                </div>

                                {/* Liters & Date */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                                            Quantity to Disburse (L) *
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                step="0.1"
                                                min="0.1"
                                                max={currentAvailableStock > 0 ? currentAvailableStock : 0}
                                                required
                                                placeholder="e.g. 50"
                                                value={issueForm.liters}
                                                onChange={(e) => setIssueForm({...issueForm, liters: e.target.value})}
                                                className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:outline-none focus:border-amber-500/50 shadow-inner font-mono font-bold"
                                            />
                                            <span className="absolute right-3.5 top-3.5 text-xs font-bold text-slate-500 pointer-events-none">Liters</span>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                                            Disbursement Date *
                                        </label>
                                        <input
                                            type="date"
                                            required
                                            value={issueForm.date}
                                            onChange={(e) => setIssueForm({...issueForm, date: e.target.value})}
                                            className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:outline-none focus:border-amber-500/50 shadow-inner"
                                        />
                                    </div>
                                </div>

                                {/* Vehicle-specific Fields */}
                                {issueForm.target_type === 'Vehicle' && (
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                                                Current Odometer (KM)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="e.g. 45200"
                                                value={issueForm.current_mileage}
                                                onChange={(e) => setIssueForm({...issueForm, current_mileage: e.target.value})}
                                                className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:outline-none focus:border-amber-500/50 shadow-inner"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                                                Driver / Receiving Officer
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Driver Name"
                                                value={issueForm.driver}
                                                onChange={(e) => setIssueForm({...issueForm, driver: e.target.value})}
                                                className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:outline-none focus:border-amber-500/50 shadow-inner"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Generator-specific Fields */}
                                {issueForm.target_type === 'Generator' && (
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                                            Running Hours Added (optional)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            min="0"
                                            placeholder="e.g. 12.5 (hours operated since last fuel)"
                                            value={issueForm.running_hours_added}
                                            onChange={(e) => setIssueForm({...issueForm, running_hours_added: e.target.value})}
                                            className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:outline-none focus:border-amber-500/50 shadow-inner"
                                        />
                                    </div>
                                )}

                                {/* Notes */}
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                                        Remarks / Authorization Note (optional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Routine convoy fueling / Base power top-up"
                                        value={issueForm.notes}
                                        onChange={(e) => setIssueForm({...issueForm, notes: e.target.value})}
                                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:outline-none focus:border-amber-500/50 shadow-inner"
                                    />
                                </div>

                                {/* Modal Actions */}
                                <div className="pt-3 flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setIsIssueModalOpen(false)}
                                        className="flex-1 px-4 py-3.5 rounded-2xl border border-white/10 text-slate-300 hover:text-white text-xs font-bold uppercase tracking-wider hover:bg-white/5 transition-colors cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={savingIssue || currentAvailableStock <= 0}
                                        className="flex-1 px-4 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-black uppercase tracking-wider transition-all disabled:opacity-50 flex justify-center items-center gap-2 shadow-[0_0_20px_rgba(245,158,11,0.4)] cursor-pointer"
                                    >
                                        {savingIssue ? (
                                            <>
                                                <Loader2 className="animate-spin" size={16} />
                                                <span>Disbursing...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Fuel size={16} />
                                                <span>Confirm Disburse</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 2: RECEIVE BOWSER FUEL LOT */}
            {isLotModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0f0f13] border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                            <h2 className="text-lg font-black text-white flex items-center gap-2 tracking-wide">
                                <Plus size={18} className="text-blue-500" /> Receive Fuel Lot (Bowser)
                            </h2>
                            <button 
                                onClick={() => setIsLotModalOpen(false)} 
                                className="p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <div className="p-6">
                            <form onSubmit={handleAddLot} className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Date Received *</label>
                                        <input 
                                            type="date" 
                                            required 
                                            value={lotForm.date_received} 
                                            onChange={e => setLotForm({...lotForm, date_received: e.target.value})} 
                                            className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:border-blue-500/50 focus:outline-none shadow-inner" 
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Fuel Type *</label>
                                        <select 
                                            required 
                                            value={lotForm.fuel_type} 
                                            onChange={e => setLotForm({...lotForm, fuel_type: e.target.value})} 
                                            className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:border-blue-500/50 focus:outline-none shadow-inner cursor-pointer"
                                        >
                                            <option className="bg-[#0f0f13]" value="Diesel">Diesel</option>
                                            <option className="bg-[#0f0f13]" value="Petrol">Petrol</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Reference / Bowser No</label>
                                    <input 
                                        type="text" 
                                        value={lotForm.reference_no} 
                                        onChange={e => setLotForm({...lotForm, reference_no: e.target.value})} 
                                        className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:border-blue-500/50 focus:outline-none shadow-inner" 
                                        placeholder="BOWSER-2026-01" 
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Quantity (L) *</label>
                                        <input 
                                            type="number" 
                                            step="0.1" 
                                            min="1" 
                                            required 
                                            value={lotForm.quantity_received} 
                                            onChange={e => setLotForm({...lotForm, quantity_received: e.target.value})} 
                                            className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:border-blue-500/50 focus:outline-none shadow-inner font-mono font-bold" 
                                            placeholder="5000"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Unit Price ($/L) *</label>
                                        <input 
                                            type="number" 
                                            step="0.01" 
                                            min="0" 
                                            required 
                                            value={lotForm.unit_price} 
                                            onChange={e => setLotForm({...lotForm, unit_price: e.target.value})} 
                                            className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-2xl text-white text-sm focus:border-blue-500/50 focus:outline-none shadow-inner font-mono" 
                                            placeholder="1.25"
                                        />
                                    </div>
                                </div>
                                <div className="pt-3 flex gap-3">
                                    <button 
                                        type="button" 
                                        onClick={() => setIsLotModalOpen(false)} 
                                        className="flex-1 px-4 py-3.5 rounded-2xl border border-white/10 text-slate-300 hover:text-white text-xs font-bold uppercase tracking-wider hover:bg-white/5 transition-colors cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        type="submit" 
                                        disabled={savingLot} 
                                        className="flex-1 px-4 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-wider transition-all disabled:opacity-50 flex justify-center items-center gap-2 shadow-[0_0_20px_rgba(37,99,235,0.4)] cursor-pointer"
                                    >
                                        {savingLot ? <Loader2 className="animate-spin" size={16} /> : 'Add Lot'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
