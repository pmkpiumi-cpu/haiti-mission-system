import { useState } from 'react';
import api from '@/lib/axios';
import { Wrench, Loader2, Plus, AlertCircle, Settings } from 'lucide-react';

export default function MaintenanceTab({ vehicle, onUpdate }) {
    const [isAdding, setIsAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        date: new Date().toISOString().split('T')[0],
        type: 'Service',
        description: '',
        cost: '',
        garage: '',
        current_mileage: vehicle.current_mileage || '',
        next_due_mileage: vehicle.next_service_mileage || ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post(`/vehicles/${vehicle.id}/service`, form);
            setIsAdding(false);
            onUpdate();
        } catch (error) {
            console.error(error);
            alert("Failed to add maintenance log.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-white tracking-wide flex items-center gap-2">
                    <Wrench className="text-amber-500" /> Maintenance & Repairs
                </h2>
                {!isAdding && (
                    <button onClick={() => setIsAdding(true)} className="glass-button px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest text-amber-400 border-amber-500/30 hover:text-white flex items-center gap-2">
                        <Plus size={14} /> Log Maintenance
                    </button>
                )}
            </div>

            {isAdding && (
                <form onSubmit={handleSubmit} className="p-6 bg-black/40 border border-white/5 rounded-2xl space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Date *</label>
                            <input type="date" required value={form.date} onChange={e => setForm({...form, date: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Type *</label>
                            <select required value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm">
                                <option value="Service">Routine Service</option>
                                <option value="Repair">Repair / Part Replacement</option>
                                <option value="Breakdown">Breakdown</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                    </div>
                    
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Description of Work *</label>
                        <textarea required value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-lg text-white text-sm min-h-[80px]" placeholder="Replaced brake pads, oil change..." />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Cost (LKR) *</label>
                            <input type="number" step="0.01" required value={form.cost} onChange={e => setForm({...form, cost: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Garage / Mechanic</label>
                            <input type="text" value={form.garage} onChange={e => setForm({...form, garage: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Odometer (KM) *</label>
                            <input type="number" required value={form.current_mileage} onChange={e => setForm({...form, current_mileage: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Next Due (KM)</label>
                            <input type="number" value={form.next_due_mileage} onChange={e => setForm({...form, next_due_mileage: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" placeholder="For services" />
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white uppercase">Cancel</button>
                        <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-amber-500/20 text-amber-400 font-bold text-xs uppercase hover:bg-amber-500/40 flex items-center gap-2">
                            {saving ? <Loader2 className="animate-spin" size={14}/> : 'Save Log'}
                        </button>
                    </div>
                </form>
            )}

            <div className="space-y-4">
                {!vehicle.service_repairs || vehicle.service_repairs.length === 0 ? (
                    <div className="px-6 py-10 text-center text-slate-500 border border-white/5 rounded-2xl">
                        <AlertCircle className="mx-auto mb-2 opacity-50" size={24} />
                        No maintenance records found.
                    </div>
                ) : (
                    vehicle.service_repairs.map((item) => (
                        <div key={item.id} className="p-5 rounded-2xl bg-black/20 border border-white/5 flex flex-col md:flex-row gap-4 justify-between group hover:bg-white/5 transition-all">
                            <div className="flex gap-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${item.type === 'Service' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : item.type === 'Breakdown' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'}`}>
                                    <Settings size={20} className={item.type === 'Service' ? 'animate-[spin_4s_linear_infinite]' : ''}/>
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className={`text-[10px] font-black tracking-widest uppercase px-2 py-0.5 rounded ${item.type === 'Service' ? 'bg-emerald-500/20 text-emerald-300' : item.type === 'Breakdown' ? 'bg-red-500/20 text-red-300' : 'bg-blue-500/20 text-blue-300'}`}>
                                            {item.type}
                                        </span>
                                        <span className="text-sm font-bold text-white">{new Date(item.date).toLocaleDateString()}</span>
                                    </div>
                                    <p className="text-slate-300 text-sm">{item.description}</p>
                                    <div className="text-[11px] text-slate-500 mt-2 flex gap-3">
                                        <span>📍 {item.garage || 'Unknown Garage'}</span>
                                        <span>⏱ {item.current_mileage} km</span>
                                    </div>
                                </div>
                            </div>
                            <div className="text-right flex flex-col justify-center">
                                <div className="text-lg font-black text-amber-400">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'LKR' }).format(item.cost)}</div>
                                {item.next_due_mileage && <div className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Next: {item.next_due_mileage} km</div>}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
