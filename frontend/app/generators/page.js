'use client';

import { useState, useEffect } from 'react';
import { Zap, Plus, Settings, Fuel, Loader2, X, Clock, BatteryCharging } from 'lucide-react';
import api from '@/lib/axios';
import { useAlert } from '@/components/AlertProvider';

export default function GeneratorsPage() {
    const [generators, setGenerators] = useState([]);
    const [loading, setLoading] = useState(true);
    const { showAlert } = useAlert();
    const [selectedGenerator, setSelectedGenerator] = useState(null);

    // Modals
    const [isLogModalOpen, setIsLogModalOpen] = useState(false);
    const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);

    // Forms
    const [logForm, setLogForm] = useState({ date: new Date().toISOString().split('T')[0], running_hours_added: 0, fuel_issued_liters: 0, notes: '' });
    const [serviceForm, setServiceForm] = useState({ service_date: new Date().toISOString().split('T')[0], hours_at_service: 0, description: '', performed_by: '' });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchGenerators();
    }, []);

    const fetchGenerators = async () => {
        try {
            const res = await api.get('/generators');
            setGenerators(res.data);
            if (selectedGenerator) {
                const updated = res.data.find(g => g.id === selectedGenerator.id);
                setSelectedGenerator(updated);
            }
        } catch (e) {
            showAlert('Failed to fetch generators.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleAddLog = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post(`/generators/${selectedGenerator.id}/logs`, logForm);
            setIsLogModalOpen(false);
            setLogForm({ date: new Date().toISOString().split('T')[0], running_hours_added: 0, fuel_issued_liters: 0, notes: '' });
            fetchGenerators();
            showAlert('Log added successfully.', 'success');
        } catch (e) {
            const msg = e.response?.data?.message || 'Failed to add log.';
            showAlert(msg, 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleAddService = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post(`/generators/${selectedGenerator.id}/services`, serviceForm);
            setIsServiceModalOpen(false);
            setServiceForm({ service_date: new Date().toISOString().split('T')[0], hours_at_service: 0, description: '', performed_by: '' });
            fetchGenerators();
            showAlert('Service recorded successfully.', 'success');
        } catch (e) {
            showAlert('Failed to record service.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleStatusChange = async (genId, status) => {
        try {
            await api.put(`/generators/${genId}/status`, { status });
            fetchGenerators();
            showAlert('Status updated.', 'success');
        } catch (e) {
            showAlert('Failed to update status.', 'error');
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="animate-spin text-blue-500" size={32} />
            </div>
        );
    }

    return (
        <>
            <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-black tracking-tighter text-white mb-2 flex items-center gap-3">
                            <Zap className="text-yellow-500" size={32} />
                            Generators
                        </h1>
                        <p className="text-sm text-slate-400 font-medium tracking-wide">Manage fuel, hours, and maintenance</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1 space-y-4">
                        {generators.map(gen => {
                            const hoursRemaining = gen.next_service_hours - gen.total_running_hours;
                            const isWarning = hoursRemaining < 50 && hoursRemaining > 0;
                            const isOverdue = hoursRemaining <= 0;
                            
                            return (
                                <div 
                                    key={gen.id}
                                    onClick={() => setSelectedGenerator(gen)}
                                    className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                                        selectedGenerator?.id === gen.id 
                                        ? 'bg-yellow-500/10 border-yellow-500/50' 
                                        : 'bg-black/40 border-white/5 hover:border-white/20'
                                    }`}
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <h3 className="text-white font-bold text-lg">{gen.serial_number}</h3>
                                            <p className="text-xs text-slate-400">{gen.type}</p>
                                        </div>
                                        <select 
                                            value={gen.status}
                                            onChange={(e) => {
                                                e.stopPropagation();
                                                handleStatusChange(gen.id, e.target.value);
                                            }}
                                            className={`text-xs px-2 py-1 rounded-lg border focus:outline-none ${
                                                gen.status === 'Operational' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20' :
                                                gen.status === 'Under Maintenance' ? 'bg-orange-500/20 text-orange-400 border-orange-500/20' :
                                                'bg-red-500/20 text-red-400 border-red-500/20'
                                            }`}
                                        >
                                            <option className="bg-[#0f0f13]" value="Operational">Operational</option>
                                            <option className="bg-[#0f0f13]" value="Under Maintenance">Under Maintenance</option>
                                            <option className="bg-[#0f0f13]" value="Faulty">Faulty</option>
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 mt-4">
                                        <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                                            <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Total Hours</div>
                                            <div className="text-lg text-white font-mono">{gen.total_running_hours}h</div>
                                        </div>
                                        <div className={`p-3 rounded-xl border ${
                                            isOverdue ? 'bg-red-500/10 border-red-500/20' : 
                                            isWarning ? 'bg-orange-500/10 border-orange-500/20' : 
                                            'bg-black/40 border-white/5'
                                        }`}>
                                            <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Next Service In</div>
                                            <div className={`text-lg font-mono ${
                                                isOverdue ? 'text-red-400' : isWarning ? 'text-orange-400' : 'text-emerald-400'
                                            }`}>
                                                {hoursRemaining}h
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="lg:col-span-2">
                        {selectedGenerator ? (
                            <div className="bg-black/40 border border-white/5 rounded-3xl p-6">
                                <div className="flex justify-between items-center mb-6 border-b border-white/5 pb-6">
                                    <div>
                                        <h2 className="text-xl font-bold text-white mb-1">Generator Logs</h2>
                                        <p className="text-sm text-slate-400">{selectedGenerator.serial_number} - {selectedGenerator.type}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => setIsLogModalOpen(true)}
                                            className="px-4 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-500 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors"
                                        >
                                            <Fuel size={16} /> Log Fuel/Hours
                                        </button>
                                        <button 
                                            onClick={() => {
                                                setServiceForm({...serviceForm, hours_at_service: selectedGenerator.total_running_hours});
                                                setIsServiceModalOpen(true);
                                            }}
                                            className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors"
                                        >
                                            <Settings size={16} /> Record Service
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    {selectedGenerator.logs && selectedGenerator.logs.length > 0 ? (
                                        <div className="space-y-3">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Recent Daily Logs</h3>
                                            {selectedGenerator.logs.slice(0, 5).map(log => (
                                                <div key={log.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
                                                    <div className="flex items-center gap-4">
                                                        <div className="bg-yellow-500/10 p-2 rounded-lg text-yellow-500">
                                                            <BatteryCharging size={18} />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-white font-medium">{log.date}</p>
                                                            <p className="text-xs text-slate-400">{log.notes || 'No notes'}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-sm font-bold text-white">{log.fuel_issued_liters}L Fuel</div>
                                                        <div className="text-xs text-slate-400">+{log.running_hours_added}h Run Time</div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8 text-slate-500 text-sm">No daily logs recorded yet.</div>
                                    )}

                                    {selectedGenerator.services && selectedGenerator.services.length > 0 && (
                                        <div className="space-y-3 pt-6 border-t border-white/5">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Service History</h3>
                                            {selectedGenerator.services.map(srv => (
                                                <div key={srv.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
                                                    <div className="flex items-center gap-4">
                                                        <div className="bg-emerald-500/10 p-2 rounded-lg text-emerald-500">
                                                            <Settings size={18} />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-white font-medium">{srv.service_date} <span className="text-slate-500 ml-2">@ {srv.hours_at_service}h</span></p>
                                                            <p className="text-xs text-slate-400">{srv.description} - {srv.performed_by}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-black/40 border border-white/5 rounded-3xl p-12 flex flex-col items-center justify-center text-center">
                                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center text-slate-600 mb-4">
                                    <Zap size={24} />
                                </div>
                                <h3 className="text-lg font-bold text-white mb-2">Select a Generator</h3>
                                <p className="text-sm text-slate-400 max-w-sm">Choose a generator from the list to view its logs, issue fuel, or record a maintenance service.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {isLogModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#0f0f13] border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                            <h2 className="text-lg font-bold text-white flex items-center gap-2"><Fuel size={18} className="text-yellow-500" /> Log Fuel & Hours</h2>
                            <button onClick={() => setIsLogModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <div className="p-6">
                            <form onSubmit={handleAddLog} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Date</label>
                                    <input type="date" required value={logForm.date} onChange={e => setLogForm({...logForm, date: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-yellow-500/50 text-sm focus:outline-none" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Running Hours Added</label>
                                        <input type="number" step="0.1" min="0" required value={logForm.running_hours_added} onChange={e => setLogForm({...logForm, running_hours_added: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-yellow-500/50 text-sm focus:outline-none" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Fuel Issued (L)</label>
                                        <input type="number" step="0.1" min="0" required value={logForm.fuel_issued_liters} onChange={e => setLogForm({...logForm, fuel_issued_liters: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-yellow-500/50 text-sm focus:outline-none" />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Notes</label>
                                    <textarea value={logForm.notes} onChange={e => setLogForm({...logForm, notes: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-yellow-500/50 text-sm h-24 resize-none focus:outline-none" placeholder="Any issues observed..."></textarea>
                                </div>
                                <div className="pt-4 flex gap-3">
                                    <button type="button" onClick={() => setIsLogModalOpen(false)} className="flex-1 px-4 py-3 rounded-xl border border-white/10 text-white text-sm font-bold hover:bg-white/5 transition-colors">CANCEL</button>
                                    <button type="submit" disabled={saving} className="flex-1 px-4 py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black text-sm font-bold transition-all disabled:opacity-50 flex justify-center items-center">
                                        {saving ? <Loader2 className="animate-spin" size={16} /> : 'SAVE LOG'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {isServiceModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#0f0f13] border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                            <h2 className="text-lg font-bold text-white flex items-center gap-2"><Settings size={18} className="text-emerald-500" /> Record Service</h2>
                            <button onClick={() => setIsServiceModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <div className="p-6">
                            <form onSubmit={handleAddService} className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Service Date</label>
                                        <input type="date" required value={serviceForm.service_date} onChange={e => setServiceForm({...serviceForm, service_date: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-emerald-500/50 text-sm focus:outline-none" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Current Hours</label>
                                        <input type="number" step="0.1" required value={serviceForm.hours_at_service} onChange={e => setServiceForm({...serviceForm, hours_at_service: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-emerald-500/50 text-sm focus:outline-none" />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Performed By</label>
                                    <input type="text" value={serviceForm.performed_by} onChange={e => setServiceForm({...serviceForm, performed_by: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-emerald-500/50 text-sm focus:outline-none" placeholder="Mechanic Name/Company" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Description</label>
                                    <textarea required value={serviceForm.description} onChange={e => setServiceForm({...serviceForm, description: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-emerald-500/50 text-sm h-24 resize-none focus:outline-none" placeholder="Oil change, filters replaced..."></textarea>
                                </div>
                                <div className="pt-4 flex gap-3">
                                    <button type="button" onClick={() => setIsServiceModalOpen(false)} className="flex-1 px-4 py-3 rounded-xl border border-white/10 text-white text-sm font-bold hover:bg-white/5 transition-colors">CANCEL</button>
                                    <button type="submit" disabled={saving} className="flex-1 px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-bold transition-all disabled:opacity-50 flex justify-center items-center">
                                        {saving ? <Loader2 className="animate-spin" size={16} /> : 'SAVE SERVICE'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
