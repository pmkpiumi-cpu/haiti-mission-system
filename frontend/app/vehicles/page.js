'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/axios';
import { useAlert } from '@/components/AlertProvider';
import { Car, Plus, Edit2, Trash2, ShieldAlert, Navigation, Clock, LogIn, LogOut, Wrench, Loader2, X, Search } from 'lucide-react';
import Pagination from '@/components/Pagination';

export default function VehiclePage() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    // Modal states
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isGateModalOpen, setIsGateModalOpen] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [saving, setSaving] = useState(false);
    const { showAlert, showConfirm } = useAlert();

    const emptyForm = { 
        vehicle_number: '', current_mileage: 0, next_service_mileage: 5000,
        chassis_number: '', engine_number: '', make: '', class_of_vehicle: '',
        type_of_body: '', colour: '', year_of_manufacture: ''
    };

    // Forms
    const [addForm, setAddForm] = useState(emptyForm);
    const [gateForm, setGateForm] = useState({ current_driver: '', destination: '', current_mileage: '' });

    useEffect(() => {
        fetchVehicles(true);
        const interval = setInterval(() => {
            fetchVehicles(false);
        }, 10000);
        return () => clearInterval(interval);
    }, []);

    const fetchVehicles = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const res = await api.get('/vehicles');
            setVehicles(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const handleAddVehicle = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post('/vehicles', addForm);
            setIsAddModalOpen(false);
            setAddForm(emptyForm);
            fetchVehicles();
            showAlert('Vehicle registered successfully.', 'success');
        } catch (e) {
            showAlert('Failed to register vehicle.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleGatePass = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const action = selectedVehicle.status === 'In' ? 'out' : 'in';
            await api.put(`/vehicles/${selectedVehicle.id}`, {
                action: action,
                ...gateForm
            });
            setIsGateModalOpen(false);
            fetchVehicles();
            showAlert('Gate pass recorded successfully.', 'success');
        } catch (e) {
            showAlert('Gate pass action failed.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (id) => {
        showConfirm('WARNING: Decommissioning this vehicle. Proceed?', async () => {
            try {
                await api.delete(`/vehicles/${id}`);
                fetchVehicles();
                showAlert('Vehicle decommissioned.', 'success');
            } catch (e) {
                showAlert('Failed to decommission vehicle.', 'error');
            }
        }, null, 'danger');
    };

    const isServiceDue = (current, next) => {
        if (!next) return false;
        return current >= next - 500; // Alert if within 500km of service
    };

    const filteredVehicles = vehicles.filter(v => 
        (v.vehicle_number?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (v.current_driver?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (v.destination?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    ).sort((a, b) => b.id - a.id);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery]);

    const paginatedVehicles = filteredVehicles.slice((currentPage - 1) * 10, currentPage * 10);

    return (
        <div className="space-y-8 animate-in fade-in duration-700 relative">
            
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel rounded-3xl p-6 md:px-8 border-b-0 border-r-0 border-l-amber-500/20">
                <div>
                    <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-amber-500/50 tracking-tight flex items-center gap-3">
                        <Car size={24} className="text-amber-500" />
                        Motorcade Command
                    </h1>
                    <p className="text-[11px] font-semibold tracking-[0.2em] text-slate-500 uppercase mt-2">Fleet Deployment & Logistics Tracking</p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative group w-full sm:w-auto">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-amber-500 transition-colors">
                            <Search size={16} />
                        </div>
                        <input
                            type="text"
                            placeholder="Search vehicles, drivers..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full sm:w-64 pl-11 pr-4 py-3 bg-black/40 border border-white/5 rounded-full text-white focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/50 text-sm tracking-wide shadow-inner transition-all placeholder:text-slate-600 outline-none"
                        />
                    </div>
                    <button 
                        onClick={() => setIsAddModalOpen(true)}
                        className="glass-button w-full sm:w-auto px-6 py-3 rounded-full font-bold tracking-[0.1em] text-xs uppercase flex justify-center items-center gap-2 text-amber-400 border-amber-500/30 hover:text-white hover:border-amber-500/50 whitespace-nowrap"
                    >
                        <Plus size={14} strokeWidth={2.5} /> Register Vehicle
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="animate-spin text-amber-500" size={32} /></div>
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 animate-in slide-in-from-bottom-4 duration-500">
                        {paginatedVehicles.map(v => (
                            <div key={v.id} className={`glass-panel rounded-3xl p-6 relative overflow-hidden group transition-all duration-300 ${v.status === 'Out' ? 'border-red-500/20' : 'border-emerald-500/20 hover:border-amber-500/30'}`}>
                                <div className={`absolute top-0 right-0 w-32 h-32 blur-[80px] rounded-full pointer-events-none ${v.status === 'Out' ? 'bg-red-500/10' : 'bg-emerald-500/10'}`}></div>
                                
                                {/* Card Header */}
                                <div className="flex justify-between items-start mb-6 relative z-10 border-b border-white/5 pb-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-900 to-black flex items-center justify-center border border-white/5 shadow-lg">
                                            <Car size={24} className={v.status === 'Out' ? 'text-slate-600' : 'text-amber-500'} strokeWidth={1.5} />
                                        </div>
                                        <div>
                                            <div className="text-xl font-black text-white tracking-widest">{v.vehicle_number}</div>
                                            <div className="flex items-center gap-2 mt-1">
                                                {v.status === 'Out' ? (
                                                    <span className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-red-500/10 text-red-500 font-bold uppercase text-[9px] tracking-[0.2em]">
                                                        <LogOut size={10} strokeWidth={2.5} /> Deployed Out
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-500 font-bold uppercase text-[9px] tracking-[0.2em]">
                                                        <LogIn size={10} strokeWidth={2.5} /> Base Locked (In)
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        {isServiceDue(v.current_mileage, v.next_service_mileage) && (
                                            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-400 font-bold uppercase text-[9px] tracking-[0.2em] shadow-[0_0_15px_rgba(245,158,11,0.2)] animate-pulse">
                                                <Wrench size={10} /> Maintenance Required
                                            </span>
                                        )}
                                        <div className="text-[10px] text-slate-500 font-mono tracking-widest uppercase">
                                            ODOMETER: {v.current_mileage} KM
                                        </div>
                                    </div>
                                </div>

                                {/* Vehicle Meta Data */}
                                <div className="mb-4 grid grid-cols-2 gap-y-2 text-[10px] text-slate-400 font-mono tracking-widest uppercase">
                                    {v.make && <div>Make: <span className="text-white">{v.make}</span></div>}
                                    {v.class_of_vehicle && <div>Class: <span className="text-white">{v.class_of_vehicle}</span></div>}
                                    {v.type_of_body && <div>Body: <span className="text-white">{v.type_of_body}</span></div>}
                                    {v.year_of_manufacture && <div>Year: <span className="text-white">{v.year_of_manufacture}</span></div>}
                                    {v.colour && <div>Color: <span className="text-white">{v.colour}</span></div>}
                                </div>

                                {/* Active Deployment Details */}
                                {v.status === 'Out' && (
                                    <div className="mb-6 p-5 rounded-2xl bg-black/40 border border-red-500/10 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 rounded-lg bg-white/5 text-slate-400"><Navigation size={14} /></div>
                                                <div>
                                                    <div className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-0.5">Destination</div>
                                                    <div className="text-xs font-semibold text-white">{v.destination}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 rounded-lg bg-white/5 text-slate-400"><Clock size={14} /></div>
                                                <div className="text-right">
                                                    <div className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-0.5">Departure Time</div>
                                                    <div className="text-xs font-semibold text-white font-mono">{new Date(v.last_out_time).toLocaleTimeString()}</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                                            <div className="text-[10px] font-bold text-red-500/70 uppercase tracking-[0.2em]">Authorized Driver:</div>
                                            <div className="text-xs font-black text-red-400 uppercase tracking-widest">{v.current_driver}</div>
                                        </div>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex gap-3 relative z-10">
                                    <button 
                                        onClick={() => { setSelectedVehicle(v); setGateForm({ current_driver: '', destination: '', current_mileage: v.current_mileage }); setIsGateModalOpen(true); }}
                                        className={`flex-1 py-4 rounded-xl font-black tracking-[0.2em] text-[10px] uppercase flex items-center justify-center gap-2 transition-all shadow-inner ${
                                            v.status === 'Out' 
                                            ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20' 
                                            : 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20'
                                        }`}
                                    >
                                        {v.status === 'Out' ? <><LogIn size={14}/> Authorize Gate In</> : <><LogOut size={14}/> Authorize Gate Out</>}
                                    </button>
                                    <button onClick={() => window.location.href = `/vehicles/${v.id}`} className="px-5 py-4 rounded-xl bg-amber-500/10 text-amber-500 hover:text-white hover:bg-amber-500/40 border border-amber-500/30 transition-all group flex items-center justify-center gap-2 w-full sm:w-auto">
                                        <Edit2 size={16} /> <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-widest">Profile</span>
                                    </button>
                                    <button onClick={() => handleDelete(v.id)} className="px-5 py-4 rounded-xl bg-white/5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 border border-white/5 hover:border-red-500/20 transition-all flex items-center justify-center">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <Pagination 
                        currentPage={currentPage} 
                        totalItems={filteredVehicles.length} 
                        itemsPerPage={10}
                        onPageChange={setCurrentPage} 
                    />
                </div>
            )}

            {/* Add Vehicle Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsAddModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl flex flex-col">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20"><Plus size={16} /></div>
                                Register Fleet Vehicle
                            </h2>
                            <button onClick={() => setIsAddModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <div className="p-8 overflow-y-auto max-h-[70vh]">
                            <form id="addForm" onSubmit={handleAddVehicle} className="space-y-5">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Registration Number *</label>
                                    <input type="text" required value={addForm.vehicle_number} onChange={e => setAddForm({...addForm, vehicle_number: e.target.value})} placeholder="e.g. WP ZB-0428" className="w-full px-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-amber-500/50 text-sm font-black tracking-widest uppercase shadow-inner" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Make</label>
                                        <input type="text" value={addForm.make} onChange={e => setAddForm({...addForm, make: e.target.value})} placeholder="e.g. TOYOTA" className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Class of Vehicle</label>
                                        <input type="text" value={addForm.class_of_vehicle} onChange={e => setAddForm({...addForm, class_of_vehicle: e.target.value})} placeholder="e.g. MOTOR LORRY" className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Type of Body</label>
                                        <input type="text" value={addForm.type_of_body} onChange={e => setAddForm({...addForm, type_of_body: e.target.value})} placeholder="e.g. CLOSED" className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Colour</label>
                                        <input type="text" value={addForm.colour} onChange={e => setAddForm({...addForm, colour: e.target.value})} placeholder="e.g. WHITE" className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Chassis Number</label>
                                        <input type="text" value={addForm.chassis_number} onChange={e => setAddForm({...addForm, chassis_number: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Engine Number</label>
                                        <input type="text" value={addForm.engine_number} onChange={e => setAddForm({...addForm, engine_number: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Year</label>
                                        <input type="number" value={addForm.year_of_manufacture} onChange={e => setAddForm({...addForm, year_of_manufacture: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Current KM</label>
                                        <input type="number" value={addForm.current_mileage} onChange={e => setAddForm({...addForm, current_mileage: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Next Service KM</label>
                                        <input type="number" value={addForm.next_service_mileage} onChange={e => setAddForm({...addForm, next_service_mileage: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                                    </div>
                                </div>
                            </form>
                        </div>
                        <div className="p-6 border-t border-white/10 flex justify-end gap-4 bg-black/20 rounded-b-3xl">
                            <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Cancel</button>
                            <button type="submit" form="addForm" disabled={saving} className="glass-button px-8 py-3 rounded-xl font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 border-amber-500/30 text-amber-400 hover:text-white">
                                {saving ? <Loader2 className="animate-spin" size={14}/> : 'Add to Fleet'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            

            {/* Gate Pass Modal */}
            {isGateModalOpen && selectedVehicle && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsGateModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl">
                        <div className="p-6 border-b border-white/10 text-center">
                            <div className="w-16 h-16 mx-auto rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center mb-4 shadow-inner">
                                {selectedVehicle.status === 'In' ? (
                                    <LogOut size={24} className="text-red-500" />
                                ) : (
                                    <LogIn size={24} className="text-emerald-500" />
                                )}
                            </div>
                            <h2 className="text-xl font-black text-white tracking-wide">
                                Gate Pass Approval: {selectedVehicle.status === 'In' ? 'OUT' : 'IN'}
                            </h2>
                            <p className="text-sm text-slate-400 mt-2 font-black tracking-widest uppercase">{selectedVehicle.vehicle_number}</p>
                        </div>
                        <div className="p-8">
                            <form id="gateForm" onSubmit={handleGatePass} className="space-y-5">
                                {selectedVehicle.status === 'In' && (
                                    <>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Authorized Driver *</label>
                                            <input type="text" required value={gateForm.current_driver} onChange={e => setGateForm({...gateForm, current_driver: e.target.value})} className="w-full px-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-red-500/50 text-sm tracking-wide shadow-inner" />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Destination *</label>
                                            <input type="text" required value={gateForm.destination} onChange={e => setGateForm({...gateForm, destination: e.target.value})} className="w-full px-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-red-500/50 text-sm tracking-wide shadow-inner" />
                                        </div>
                                    </>
                                )}
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Reading at Gate (KM) *</label>
                                    <input type="number" required value={gateForm.current_mileage} onChange={e => setGateForm({...gateForm, current_mileage: e.target.value})} className="w-full px-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-emerald-500/50 text-sm font-mono font-black shadow-inner" />
                                </div>
                            </form>
                        </div>
                        <div className="p-4 border-t border-white/10 flex gap-4 bg-black/20 rounded-b-3xl">
                            <button type="button" onClick={() => setIsGateModalOpen(false)} className="flex-1 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white bg-white/5">Cancel</button>
                            <button type="submit" form="gateForm" disabled={saving} className={`flex-1 py-3 rounded-xl font-black tracking-[0.1em] text-xs uppercase flex items-center justify-center gap-2 border shadow-[inset_0_0_15px_rgba(255,255,255,0.05)] ${selectedVehicle.status === 'In' ? 'bg-red-500/10 text-red-400 border-red-500/30' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'}`}>
                                {saving ? <Loader2 className="animate-spin" size={14}/> : 'Approve Gate Pass'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
