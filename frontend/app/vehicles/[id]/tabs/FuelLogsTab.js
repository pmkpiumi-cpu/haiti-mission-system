import { useState } from 'react';
import api from '@/lib/axios';
import { Fuel, Loader2, Plus, AlertCircle, Pencil, Trash2 } from 'lucide-react';

export default function FuelLogsTab({ vehicle, onUpdate }) {
    const [isAdding, setIsAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({
        date: new Date().toISOString().split('T')[0],
        liters: '',
        fuel_type: 'Diesel',
        current_mileage: vehicle.current_mileage || '',
        driver: vehicle.current_driver || '',
        notes: ''
    });

    const resetForm = () => {
        setForm({
            date: new Date().toISOString().split('T')[0],
            liters: '',
            fuel_type: 'Diesel',
            current_mileage: vehicle.current_mileage || '',
            driver: vehicle.current_driver || '',
            notes: ''
        });
        setEditingId(null);
        setIsAdding(false);
    };

    const handleEdit = (log) => {
        setForm({
            date: new Date(log.date).toISOString().split('T')[0],
            liters: log.liters,
            fuel_type: log.fuel_type || 'Diesel',
            current_mileage: log.current_mileage,
            driver: log.driver || '',
            notes: log.notes || ''
        });
        setEditingId(log.id);
        setIsAdding(true);
    };

    const handleDelete = async (logId) => {
        if (!window.confirm("Are you sure you want to delete this fuel log?")) return;
        try {
            await api.delete(`/vehicles/${vehicle.id}/fuel/${logId}`);
            onUpdate();
        } catch (error) {
            console.error(error);
            alert("Failed to delete fuel log.");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editingId) {
                await api.put(`/vehicles/${vehicle.id}/fuel/${editingId}`, form);
            } else {
                await api.post(`/vehicles/${vehicle.id}/fuel`, form);
            }
            resetForm();
            onUpdate();
        } catch (error) {
            const msg = error.response?.data?.message || "Failed to save fuel log.";
            alert(msg);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-white tracking-wide flex items-center gap-2">
                    <Fuel className="text-amber-500" /> Fuel Logbook
                </h2>
                {!isAdding && (
                    <button onClick={() => setIsAdding(true)} className="glass-button px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest text-amber-400 border-amber-500/30 hover:text-white flex items-center gap-2">
                        <Plus size={14} /> Add Log
                    </button>
                )}
            </div>

            {isAdding && (
                <form onSubmit={handleSubmit} className="p-6 bg-black/40 border border-white/5 rounded-2xl space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Date *</label>
                            <input type="date" required value={form.date} onChange={e => setForm({...form, date: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Liters *</label>
                            <input type="number" step="0.01" required value={form.liters} onChange={e => setForm({...form, liters: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Fuel Type (From Vehicle Profile)</label>
                            <input type="text" readOnly value={vehicle.fuel_type || 'Diesel'} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-slate-500 text-sm cursor-not-allowed" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Odometer (KM) *</label>
                            <input type="number" required value={form.current_mileage} onChange={e => setForm({...form, current_mileage: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Driver Name</label>
                            <input type="text" value={form.driver} onChange={e => setForm({...form, driver: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1 lg:col-span-2">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Notes</label>
                            <input type="text" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 mt-6">
                        <button type="button" onClick={resetForm} className="px-4 py-2 rounded-lg text-slate-400 hover:text-white font-bold text-xs uppercase transition-colors">
                            Cancel
                        </button>
                        <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-amber-500/20 text-amber-400 font-bold text-xs uppercase hover:bg-amber-500/40 flex items-center gap-2">
                            {saving ? <Loader2 className="animate-spin" size={14}/> : (editingId ? 'Update Log' : 'Save Log')}
                        </button>
                    </div>
                </form>
            )}

            <div className="overflow-x-auto rounded-2xl border border-white/5">
                <table className="w-full text-left text-sm text-slate-300">
                    <thead className="text-[10px] uppercase bg-black/40 text-slate-500 font-black tracking-widest">
                        <tr>
                            <th className="px-6 py-4">Date</th>
                            <th className="px-6 py-4">Liters</th>
                            <th className="px-6 py-4">Type</th>
                            <th className="px-6 py-4">Odometer</th>
                            <th className="px-6 py-4">Driver</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {vehicle.fuel_logs?.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="px-6 py-8 text-center text-slate-500">
                                    <AlertCircle className="mx-auto mb-2 opacity-50" size={24} />
                                    No fuel logs found.
                                </td>
                            </tr>
                        ) : (
                            vehicle.fuel_logs?.map((log) => (
                                <tr key={log.id} className="hover:bg-white/5 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">{new Date(log.date).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 font-mono text-amber-400">{log.liters} L</td>
                                    <td className="px-6 py-4 text-xs font-bold uppercase">{log.fuel_type || 'Diesel'}</td>
                                    <td className="px-6 py-4 font-mono">{log.current_mileage} km</td>
                                    <td className="px-6 py-4">{log.driver || '-'}</td>
                                    <td className="px-6 py-4 text-right space-x-2">
                                        <button onClick={() => handleEdit(log)} className="p-2 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-amber-400/10 transition-colors">
                                            <Pencil size={16} />
                                        </button>
                                        <button onClick={() => handleDelete(log.id)} className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition-colors">
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
