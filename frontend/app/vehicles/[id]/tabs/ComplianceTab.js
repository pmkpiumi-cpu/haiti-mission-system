import { useState } from 'react';
import api from '@/lib/axios';
import { Shield, Loader2, Plus, AlertCircle, FileText } from 'lucide-react';

export default function ComplianceTab({ vehicle, onUpdate }) {
    const [isAdding, setIsAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        type: 'Insurance',
        document_number: '',
        issue_date: '',
        expiry_date: '',
        notes: ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post(`/vehicles/${vehicle.id}/document`, form);
            setIsAdding(false);
            onUpdate();
        } catch (error) {
            console.error(error);
            alert("Failed to add document log.");
        } finally {
            setSaving(false);
        }
    };

    const getExpiryStatus = (dateString) => {
        const days = Math.ceil((new Date(dateString) - new Date()) / (1000 * 60 * 60 * 24));
        if (days < 0) return { label: 'EXPIRED', color: 'bg-red-500/20 text-red-400 border-red-500/30' };
        if (days < 30) return { label: `EXPIRING (${days}d)`, color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' };
        return { label: 'VALID', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' };
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-white tracking-wide flex items-center gap-2">
                    <Shield className="text-amber-500" /> Compliance & Documents
                </h2>
                {!isAdding && (
                    <button onClick={() => setIsAdding(true)} className="glass-button px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest text-amber-400 border-amber-500/30 hover:text-white flex items-center gap-2">
                        <Plus size={14} /> Add Record
                    </button>
                )}
            </div>

            {isAdding && (
                <form onSubmit={handleSubmit} className="p-6 bg-black/40 border border-white/5 rounded-2xl space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Document Type *</label>
                            <select required value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm">
                                <option value="Insurance">Insurance</option>
                                <option value="Revenue License">Revenue License</option>
                                <option value="Emission Test">Emission Test</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Document / Reference Number</label>
                            <input type="text" value={form.document_number} onChange={e => setForm({...form, document_number: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Issue Date</label>
                            <input type="date" value={form.issue_date} onChange={e => setForm({...form, issue_date: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Expiry Date *</label>
                            <input type="date" required value={form.expiry_date} onChange={e => setForm({...form, expiry_date: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" />
                        </div>
                        <div className="space-y-1 md:col-span-2">
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Notes / Company</label>
                            <input type="text" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} className="w-full px-4 py-2 bg-black/40 border border-white/5 rounded-lg text-white text-sm" placeholder="e.g. Ceylinco VIP..." />
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white uppercase">Cancel</button>
                        <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-amber-500/20 text-amber-400 font-bold text-xs uppercase hover:bg-amber-500/40 flex items-center gap-2">
                            {saving ? <Loader2 className="animate-spin" size={14}/> : 'Save Document'}
                        </button>
                    </div>
                </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vehicle.documents?.length === 0 ? (
                    <div className="md:col-span-2 px-6 py-10 text-center text-slate-500 border border-white/5 rounded-2xl">
                        <AlertCircle className="mx-auto mb-2 opacity-50" size={24} />
                        No compliance documents recorded.
                    </div>
                ) : (
                    vehicle.documents?.map((doc) => {
                        const status = getExpiryStatus(doc.expiry_date);
                        return (
                            <div key={doc.id} className="p-5 rounded-2xl bg-black/20 border border-white/5 relative overflow-hidden group hover:bg-white/5 transition-all">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-400 border border-white/10">
                                            <FileText size={18} />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-white tracking-wide">{doc.type}</h3>
                                            {doc.document_number && <p className="text-xs text-slate-500 font-mono">{doc.document_number}</p>}
                                        </div>
                                    </div>
                                    <div className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded border ${status.color}`}>
                                        {status.label}
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Issued</div>
                                        <div className="text-slate-300">{doc.issue_date ? new Date(doc.issue_date).toLocaleDateString() : '-'}</div>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Expires</div>
                                        <div className="text-white font-bold">{new Date(doc.expiry_date).toLocaleDateString()}</div>
                                    </div>
                                </div>
                                {doc.notes && (
                                    <div className="mt-4 pt-3 border-t border-white/5 text-xs text-slate-400">
                                        {doc.notes}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
