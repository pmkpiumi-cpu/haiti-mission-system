import { useState } from 'react';
import api from '@/lib/axios';
import { Clock, Loader2, Plus, AlertCircle, LogOut, CheckCircle2 } from 'lucide-react';

export default function DutiesTab({ vehicle, onUpdate }) {
    const [isAdding, setIsAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [completing, setCompleting] = useState(null);
    const [form, setForm] = useState({
        departure_time: new Date().toISOString().slice(0, 16),
        driver: '',
        destination: '',
        purpose: '',
        start_mileage: vehicle.current_mileage || ''
    });
    const [completeForm, setCompleteForm] = useState({
        arrival_time: new Date().toISOString().slice(0, 16),
        end_mileage: ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post(`/vehicles/${vehicle.id}/duty`, form);
            setIsAdding(false);
            onUpdate();
        } catch (error) {
            console.error(error);
            alert("Failed to authorize duty.");
        } finally {
            setSaving(false);
        }
    };

    const handleComplete = async (dutyId, e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.put(`/vehicles/${vehicle.id}/duty/${dutyId}/complete`, completeForm);
            setCompleting(null);
            onUpdate();
        } catch (error) {
            console.error(error);
            alert("Failed to complete duty.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-white tracking-wide flex items-center gap-2">
                    <Clock className="text-amber-500" /> Logbook & Duties
                </h2>
                {!isAdding && vehicle.status !== 'Out' && (
                    <button onClick={() => setIsAdding(true)} className="glass-button px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest text-amber-400 border-amber-500/30 hover:text-white flex items-center gap-2">
                        <Plus size={14} /> New Deployment
                    </button>
                )}
            </div>

            {isAdding && (
                <form onSubmit={handleSubmit} className="p-6 bg-amber-500/10 border border-amber-500/20 rounded-2xl space-y-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 text-amber-500/5 rotate-12 pointer-events-none"><LogOut size={120} strokeWidth={3}/></div>
                    <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Departure Time *</label>
                            <input type="datetime-local" required value={form.departure_time} onChange={e => setForm({...form, departure_time: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Driver *</label>
                            <input type="text" required value={form.driver} onChange={e => setForm({...form, driver: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Destination *</label>
                            <input type="text" required value={form.destination} onChange={e => setForm({...form, destination: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Start Odometer (KM) *</label>
                            <input type="number" required value={form.start_mileage} onChange={e => setForm({...form, start_mileage: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1 md:col-span-2">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Purpose / Mission</label>
                            <input type="text" value={form.purpose} onChange={e => setForm({...form, purpose: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-2 relative z-10">
                        <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white uppercase">Cancel</button>
                        <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-amber-500/20 text-amber-400 font-bold text-xs uppercase hover:bg-amber-500/40 border border-amber-500/50 flex items-center gap-2 shadow-lg">
                            {saving ? <Loader2 className="animate-spin" size={14}/> : 'Authorize Gate Out'}
                        </button>
                    </div>
                </form>
            )}

            <div className="space-y-4">
                {vehicle.duties?.length === 0 ? (
                    <div className="px-6 py-10 text-center text-slate-500 border border-white/5 rounded-2xl">
                        <AlertCircle className="mx-auto mb-2 opacity-50" size={24} />
                        No duties recorded.
                    </div>
                ) : (
                    vehicle.duties?.map((duty) => (
                        <div key={duty.id} className={`p-5 rounded-2xl border ${!duty.arrival_time ? 'bg-amber-500/5 border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.1)]' : 'bg-black/20 border-white/5'} flex flex-col gap-4 transition-all`}>
                            <div className="flex flex-col md:flex-row justify-between gap-4">
                                <div className="space-y-2 flex-1">
                                    <div className="flex items-center gap-3">
                                        {!duty.arrival_time ? (
                                            <span className="px-2 py-1 rounded bg-amber-500/20 text-amber-400 text-[10px] font-black uppercase tracking-widest border border-amber-500/30 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span> ACTIVE</span>
                                        ) : (
                                            <span className="px-2 py-1 rounded bg-slate-500/20 text-slate-400 text-[10px] font-black uppercase tracking-widest border border-slate-500/30">COMPLETED</span>
                                        )}
                                        <h3 className="text-white font-bold text-lg">{duty.destination}</h3>
                                    </div>
                                    <div className="text-sm text-slate-400">Driver: <span className="text-amber-400 font-mono">{duty.driver}</span></div>
                                    {duty.purpose && <div className="text-sm text-slate-400">Purpose: <span className="text-white">{duty.purpose}</span></div>}
                                </div>

                                <div className="flex flex-col text-sm text-slate-400 gap-1 md:items-end">
                                    <div><span className="font-bold text-slate-500 uppercase tracking-widest text-[10px] mr-2">OUT</span> {new Date(duty.departure_time).toLocaleString()} ({duty.start_mileage} km)</div>
                                    {duty.arrival_time ? (
                                        <div><span className="font-bold text-slate-500 uppercase tracking-widest text-[10px] mr-2">IN</span> {new Date(duty.arrival_time).toLocaleString()} ({duty.end_mileage} km)</div>
                                    ) : (
                                        <div className="text-amber-500/70 font-mono text-xs">Waiting for return...</div>
                                    )}
                                    {duty.arrival_time && duty.end_mileage && (
                                        <div className="text-amber-400 font-bold mt-1">Distance: {duty.end_mileage - duty.start_mileage} km</div>
                                    )}
                                </div>
                            </div>
                            
                            {!duty.arrival_time && (
                                <div className="border-t border-amber-500/20 pt-4 mt-2">
                                    {completing === duty.id ? (
                                        <form onSubmit={(e) => handleComplete(duty.id, e)} className="flex items-end gap-4 bg-black/40 p-4 rounded-xl border border-white/5">
                                            <div className="space-y-1 flex-1">
                                                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Arrival Time *</label>
                                                <input type="datetime-local" required value={completeForm.arrival_time} onChange={e => setCompleteForm({...completeForm, arrival_time: e.target.value})} className="w-full px-3 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                                            </div>
                                            <div className="space-y-1 flex-1">
                                                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">End Odometer *</label>
                                                <input type="number" required value={completeForm.end_mileage} onChange={e => setCompleteForm({...completeForm, end_mileage: e.target.value})} className="w-full px-3 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                                            </div>
                                            <div className="flex gap-2">
                                                <button type="button" onClick={() => setCompleting(null)} className="px-3 py-2 text-xs font-bold text-slate-400 hover:text-white uppercase">Cancel</button>
                                                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold text-xs uppercase hover:bg-emerald-500/40 border border-emerald-500/50 flex items-center gap-2">
                                                    {saving ? <Loader2 className="animate-spin" size={14}/> : <><CheckCircle2 size={14} /> Log Arrival</>}
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <button onClick={() => setCompleting(duty.id)} className="text-xs font-bold uppercase tracking-widest text-emerald-400 hover:text-emerald-300 flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                            Log Arrival
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
