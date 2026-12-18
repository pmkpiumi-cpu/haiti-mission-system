import { useState } from 'react';
import api from '@/lib/axios';
import { Settings, Loader2 } from 'lucide-react';

export default function MasterDataTab({ vehicle, onUpdate }) {
    const [editForm, setEditForm] = useState(vehicle);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);

    const handleEditVehicle = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        try {
            await api.put(`/vehicles/${vehicle.id}`, editForm);
            setMessage({ type: 'success', text: 'Vehicle details updated successfully.' });
            onUpdate();
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to update vehicle.' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-xl font-black text-white tracking-wide flex items-center gap-2">
                <Settings className="text-amber-500" /> Master Data
            </h2>

            {message && (
                <div className={`p-4 rounded-xl text-sm font-bold tracking-widest uppercase ${message.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                    {message.text}
                </div>
            )}

            <form onSubmit={handleEditVehicle} className="space-y-5">
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Registration Number *</label>
                    <input type="text" required value={editForm.vehicle_number || ''} onChange={e => setEditForm({...editForm, vehicle_number: e.target.value})} className="w-full px-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-amber-500/50 text-sm font-black tracking-widest uppercase shadow-inner" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Make</label>
                        <input type="text" value={editForm.make || ''} onChange={e => setEditForm({...editForm, make: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Class of Vehicle</label>
                        <input type="text" value={editForm.class_of_vehicle || ''} onChange={e => setEditForm({...editForm, class_of_vehicle: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Type of Body</label>
                        <input type="text" value={editForm.type_of_body || ''} onChange={e => setEditForm({...editForm, type_of_body: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Colour</label>
                        <input type="text" value={editForm.colour || ''} onChange={e => setEditForm({...editForm, colour: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Chassis Number</label>
                        <input type="text" value={editForm.chassis_number || ''} onChange={e => setEditForm({...editForm, chassis_number: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Engine Number</label>
                        <input type="text" value={editForm.engine_number || ''} onChange={e => setEditForm({...editForm, engine_number: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Year</label>
                        <input type="number" value={editForm.year_of_manufacture || ''} onChange={e => setEditForm({...editForm, year_of_manufacture: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Fuel Type</label>
                        <select value={editForm.fuel_type || 'Diesel'} onChange={e => setEditForm({...editForm, fuel_type: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm shadow-inner">
                            <option className="bg-[#0f0f13]" value="Diesel">Diesel</option>
                            <option className="bg-[#0f0f13]" value="Petrol">Petrol</option>
                        </select>
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Current KM</label>
                        <input type="number" value={editForm.current_mileage || 0} onChange={e => setEditForm({...editForm, current_mileage: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Next Service KM</label>
                        <input type="number" value={editForm.next_service_mileage || ''} onChange={e => setEditForm({...editForm, next_service_mileage: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-amber-500/50 text-sm font-mono shadow-inner" />
                    </div>
                </div>

                <div className="pt-4 flex justify-end">
                    <button type="submit" disabled={saving} className="glass-button px-8 py-3 rounded-xl font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 border-amber-500/30 text-amber-400 hover:text-white">
                        {saving ? <Loader2 className="animate-spin" size={14}/> : 'Save Changes'}
                    </button>
                </div>
            </form>
        </div>
    );
}
