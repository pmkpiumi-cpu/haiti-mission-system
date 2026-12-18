'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/axios';
import { useAlert } from '@/components/AlertProvider';
import { Crosshair, Plus, Edit2, Trash2, Search, Target, CheckCircle2, XCircle, ArrowRightLeft, User, Loader2, X, ClipboardList } from 'lucide-react';
import Pagination from '@/components/Pagination';
import SearchableSelect from '@/components/SearchableSelect';

export default function ArmoryPage() {
    const [weapons, setWeapons] = useState([]);
    const [ammunition, setAmmunition] = useState([]);
    const [officers, setOfficers] = useState([]);
    const [weaponIssues, setWeaponIssues] = useState([]);
    const [activeTab, setActiveTab] = useState('weapons'); // weapons | ammo | issues
    const [isHydrated, setIsHydrated] = useState(false);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [searchQuery, setSearchQuery] = useState('');
    
    useEffect(() => {
        const saved = localStorage.getItem('armory_activeTab');
        if (saved) setActiveTab(saved);
        setIsHydrated(true);
    }, []);

    useEffect(() => {
        if (isHydrated) {
            localStorage.setItem('armory_activeTab', activeTab);
        }
    }, [activeTab, isHydrated]);

    const { showAlert, showConfirm } = useAlert();
    
    // Modal states
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
    const [isWeaponIssueModalOpen, setIsWeaponIssueModalOpen] = useState(false);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [selectedWeapon, setSelectedWeapon] = useState(null);
    const [selectedIssue, setSelectedIssue] = useState(null);
    const [saving, setSaving] = useState(false);

    // Forms
    const [addForm, setAddForm] = useState({
        type: '', category: 'Weapon', butt_number: '', serial_number: '', lot_number: '', stock: 0
    });
    const [issueForm, setIssueForm] = useState({ officer_id: '' });
    const [weaponIssueForm, setWeaponIssueForm] = useState({
        weapon_id: '', officer_id: '', ammo_issued: 0, notes: ''
    });
    const [returnForm, setReturnForm] = useState({ ammo_returned: 0 });

    useEffect(() => {
        if (!isHydrated) return;
        fetchData(true);
        const interval = setInterval(() => {
            fetchData(false);
        }, 10000);
        return () => clearInterval(interval);
    }, [isHydrated]);

    const fetchData = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const [wRes, aRes, oRes, iRes] = await Promise.all([
                api.get('/weapons?category=Weapon'),
                api.get('/weapons?category=Ammunition'),
                api.get('/officers').catch(() => ({ data: [] })),
                api.get('/weapon-issues').catch(() => ({ data: [] }))
            ]);
            setWeapons(wRes.data);
            setAmmunition(aRes.data);
            setOfficers(oRes.data);
            if (iRes && iRes.data) setWeaponIssues(iRes.data);
        } catch (e) {
            if (showLoading) {
                showAlert(e.response?.data?.message || 'Failed to load armory data.', 'error');
            }
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const handleAddAsset = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post('/weapons', addForm);
            setIsAddModalOpen(false);
            setAddForm({ type: '', category: 'Weapon', butt_number: '', serial_number: '', lot_number: '', stock: 0 });
            fetchData();
            showAlert('Asset registered successfully.', 'success');
        } catch (e) {
            showAlert('Failed to register asset. Check details.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleIssueReturn = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const action = selectedWeapon.is_issued ? 'return' : 'issue';
            await api.put(`/weapons/${selectedWeapon.id}`, {
                action: action,
                officer_id: action === 'issue' ? issueForm.officer_id : null
            });
            setIsIssueModalOpen(false);
            fetchData();
            showAlert(`Asset ${action === 'return' ? 'returned' : 'issued'} successfully.`, 'success');
        } catch (e) {
            showAlert('Action failed. Ensure an officer is selected.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleCreateWeaponIssue = async (e) => {
        e.preventDefault();
        if (!weaponIssueForm.weapon_id || !weaponIssueForm.officer_id) {
            showAlert('Please select both a weapon and an officer.', 'error');
            return;
        }
        setSaving(true);
        try {
            await api.post('/weapon-issues', weaponIssueForm);
            setIsWeaponIssueModalOpen(false);
            setWeaponIssueForm({ weapon_id: '', officer_id: '', ammo_issued: 0, notes: '' });
            fetchData();
            showAlert('Weapon issued successfully.', 'success');
        } catch (e) {
            showAlert('Failed to issue weapon.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleReturnWeaponIssue = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.put(`/weapon-issues/${selectedIssue.id}/return`, returnForm);
            setIsReturnModalOpen(false);
            setReturnForm({ ammo_returned: 0 });
            setSelectedIssue(null);
            fetchData();
            showAlert('Weapon returned successfully.', 'success');
        } catch (e) {
            showAlert('Failed to return weapon.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (id) => {
        showConfirm('WARNING: Destroying this armory record. Proceed?', async () => {
            try {
                await api.delete(`/weapons/${id}`);
                fetchData();
                showAlert('Armory record destroyed.', 'success');
            } catch (e) {
                showAlert('Failed to destroy record.', 'error');
            }
        }, null, 'danger');
    };

    const updateAmmoStock = async (id, newStock) => {
        try {
            await api.put(`/weapons/${id}`, { action: 'update_ammo', stock: newStock });
            fetchData();
        } catch (e) {}
    };

    const filteredWeapons = weapons.filter(w => 
        (w.type?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (w.serial_number?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (w.butt_number?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    ).sort((a, b) => b.id - a.id);

    const filteredAmmo = ammunition.filter(a => 
        (a.type?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (a.lot_number?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    ).sort((a, b) => b.id - a.id);

    const filteredIssues = weaponIssues.filter(i => 
        i.weapon?.serial_number?.toLowerCase().includes(searchQuery.toLowerCase()) || 
        i.officer?.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, activeTab]);

    const groupedWeapons = Object.values(filteredWeapons.reduce((acc, w) => {
        if (!acc[w.type]) acc[w.type] = { type: w.type, total: 0, issued: 0, weapons: [] };
        acc[w.type].total += 1;
        if (w.is_issued) acc[w.type].issued += 1;
        acc[w.type].weapons.push(w);
        return acc;
    }, {}));

    const paginatedWeapons = groupedWeapons.slice((currentPage - 1) * 10, currentPage * 10);
    const paginatedAmmo = filteredAmmo.slice((currentPage - 1) * 10, currentPage * 10);
    const paginatedIssues = filteredIssues.slice((currentPage - 1) * 10, currentPage * 10);

    return (
        <div className="space-y-8 animate-in fade-in duration-700 relative">
            
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel rounded-3xl p-6 md:px-8 border-b-0 border-r-0 border-l-red-500/20">
                <div>
                    <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-red-500/50 tracking-tight flex items-center gap-3">
                        <Crosshair size={24} className="text-red-500" />
                        Armory Operations
                    </h1>
                    <p className="text-[11px] font-semibold tracking-[0.2em] text-slate-500 uppercase mt-2">Classified Asset & Ordnance Tracking</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex bg-black/40 p-1 rounded-full border border-white/5">
                        <button 
                            onClick={() => setActiveTab('weapons')}
                            className={`px-6 py-2 rounded-full text-xs font-bold tracking-widest uppercase transition-all ${activeTab === 'weapons' ? 'bg-red-500/20 text-red-400 border border-red-500/30 shadow-[inset_0_0_15px_rgba(239,68,68,0.2)]' : 'text-slate-500 hover:text-white'}`}
                        >
                            Weapons
                        </button>
                        <button 
                            onClick={() => setActiveTab('ammo')}
                            className={`px-6 py-2 rounded-full text-xs font-bold tracking-widest uppercase transition-all ${activeTab === 'ammo' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-[inset_0_0_15px_rgba(245,158,11,0.2)]' : 'text-slate-500 hover:text-white'}`}
                        >
                            Ammunition
                        </button>
                        <button 
                            onClick={() => setActiveTab('issues')}
                            className={`px-6 py-2 rounded-full text-xs font-bold tracking-widest uppercase transition-all ${activeTab === 'issues' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30 shadow-[inset_0_0_15px_rgba(168,85,247,0.2)]' : 'text-slate-500 hover:text-white'}`}
                        >
                            Issues
                        </button>
                    </div>
                    {activeTab !== 'issues' ? (
                        <button 
                            onClick={() => { setAddForm({...addForm, category: activeTab === 'weapons' ? 'Weapon' : 'Ammunition'}); setIsAddModalOpen(true); }}
                            className="glass-button px-6 py-3 rounded-full font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 text-red-400 border-red-500/30 hover:text-white hover:border-red-500/50"
                        >
                            <Plus size={14} strokeWidth={2.5} /> Register Asset
                        </button>
                    ) : (
                        <button 
                            onClick={() => setIsWeaponIssueModalOpen(true)}
                            className="glass-button px-6 py-3 rounded-full font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 text-purple-400 border-purple-500/30 hover:text-white hover:border-purple-500/50"
                        >
                            <ArrowRightLeft size={14} strokeWidth={2.5} /> Issue Weapon
                        </button>
                    )}
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="animate-spin text-red-500" size={32} /></div>
            ) : (
                <div className="animate-in slide-in-from-bottom-4 duration-500">
                    
                    {/* Weapons Grid */}
                    {activeTab === 'weapons' && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {paginatedWeapons.map(group => (
                                    <div key={group.type} className="glass-panel rounded-3xl p-6 relative overflow-hidden group border-emerald-500/20 hover:border-purple-500/30 transition-all duration-300">
                                        <div className="absolute top-0 right-0 w-24 h-24 blur-[60px] rounded-full pointer-events-none bg-emerald-500/10"></div>
                                        
                                        <div className="flex justify-between items-start mb-6 relative z-10">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-900 to-black flex items-center justify-center border border-white/5 shadow-lg">
                                                    <Target size={20} className="text-slate-500" strokeWidth={1.5} />
                                                </div>
                                                <div>
                                                    <div className="text-sm font-black text-white tracking-wide">{group.type}</div>
                                                    <div className="text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase font-mono mt-1">Available: {group.total - group.issued} / {group.total}</div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-4 pt-4 border-t border-white/5 flex gap-2 relative z-10">
                                            <button 
                                                onClick={() => { 
                                                    setWeaponIssueForm({...weaponIssueForm, weapon_type: group.type, weapon_id: ''}); 
                                                    setIsWeaponIssueModalOpen(true); 
                                                }}
                                                className="flex-1 py-3 rounded-xl font-bold tracking-[0.1em] text-[10px] uppercase flex items-center justify-center gap-2 transition-all bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 border border-purple-500/20"
                                            >
                                                <ArrowRightLeft size={12} strokeWidth={2.5}/> Issue Weapon
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <Pagination 
                                currentPage={currentPage} 
                                totalItems={groupedWeapons.length} 
                                itemsPerPage={10} 
                                onPageChange={setCurrentPage}
                            />
                        </div>
                    )}

                    {/* Ammunition List */}
                    {activeTab === 'ammo' && (
                        <div className="glass-panel rounded-3xl overflow-hidden">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-white/10 bg-black/40">
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Ordnance Type</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Lot Number</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Available Stock</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-right">Adjust Stock</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {paginatedAmmo.map(a => (
                                        <tr key={a.id} className="hover:bg-white/[0.02] transition-colors group">
                                            <td className="px-8 py-6">
                                                <div className="text-sm font-bold text-white tracking-wide">{a.type}</div>
                                                <div className="text-[9px] text-amber-500 uppercase tracking-[0.2em] mt-1 font-bold">Live / Blank Rounds</div>
                                            </td>
                                            <td className="px-8 py-6 text-xs font-mono text-slate-400 tracking-widest">{a.lot_number || 'UNKNOWN'}</td>
                                            <td className="px-8 py-6">
                                                <div className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold font-mono shadow-[inset_0_0_10px_rgba(245,158,11,0.1)]">
                                                    {a.stock} RDS
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <div className="flex items-center justify-end gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => updateAmmoStock(a.id, a.stock - 10)} className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 font-bold border border-red-500/20">-10</button>
                                                    <button onClick={() => updateAmmoStock(a.id, a.stock + 50)} className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 font-bold border border-emerald-500/20">+50</button>
                                                    <button onClick={() => handleDelete(a.id)} className="w-8 h-8 rounded-lg bg-white/5 text-slate-500 hover:text-red-400 flex items-center justify-center"><Trash2 size={12}/></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <div className="p-4 border-t border-white/5">
                                <Pagination 
                                    currentPage={currentPage} 
                                    totalItems={filteredAmmo.length} 
                                    itemsPerPage={10}
                                    onPageChange={setCurrentPage} 
                                />
                            </div>
                        </div>
                    )}

                    {/* Weapon Issues List */}
                    {activeTab === 'issues' && (
                        <div className="glass-panel rounded-3xl overflow-hidden">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-white/10 bg-black/40">
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Weapon</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Officer</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Ammo Issued</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Status</th>
                                        <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {paginatedIssues.map(i => (
                                        <tr key={i.id} className="hover:bg-white/[0.02] transition-colors group">
                                            <td className="px-8 py-6">
                                                <div className="text-sm font-bold text-white tracking-wide">{i.weapon?.type || 'Unknown'}</div>
                                                <div className="text-[9px] text-slate-400 uppercase tracking-[0.2em] mt-1 font-bold">S/N: {i.weapon?.serial_number || 'N/A'}</div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="text-sm font-bold text-white tracking-wide">{i.officer?.rank} {i.officer?.name}</div>
                                                <div className="text-[9px] text-sky-400 font-mono uppercase tracking-[0.2em] mt-1 font-bold">{i.officer?.rg_number ? `RG: ${i.officer.rg_number}` : ''}</div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold font-mono shadow-[inset_0_0_10px_rgba(245,158,11,0.1)]">
                                                    {i.ammo_issued} RDS
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                {i.returned_at ? (
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 font-bold uppercase text-[8px] tracking-[0.2em]">
                                                        Returned
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-500 font-bold uppercase text-[8px] tracking-[0.2em]">
                                                        Issued
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                {!i.returned_at && (
                                                    <button onClick={() => { setSelectedIssue(i); setIsReturnModalOpen(true); }} className="px-4 py-2 rounded-xl font-bold tracking-[0.1em] text-[10px] uppercase bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all">
                                                        Return
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <div className="p-4 border-t border-white/5">
                                <Pagination 
                                    currentPage={currentPage} 
                                    totalItems={filteredIssues.length} 
                                    itemsPerPage={10}
                                    onPageChange={setCurrentPage} 
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Add Asset Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsAddModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl flex flex-col">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20"><Plus size={16} /></div>
                                Register {activeTab === 'weapons' ? 'Weapon' : 'Ammunition'}
                            </h2>
                            <button onClick={() => setIsAddModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <div className="p-6">
                            <form id="addForm" onSubmit={handleAddAsset} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Classification Type *</label>
                                    <input type="text" required value={addForm.type} onChange={e => setAddForm({...addForm, type: e.target.value})} placeholder={activeTab === 'weapons' ? "e.g. T-56 Assault Rifle" : "e.g. 5.56mm NATO"} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-red-500/50 text-sm" />
                                </div>
                                {activeTab === 'weapons' && (
                                    <>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Serial Number</label>
                                            <input type="text" value={addForm.serial_number} onChange={e => setAddForm({...addForm, serial_number: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-red-500/50 text-sm font-mono" />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Butt Number</label>
                                            <input type="text" value={addForm.butt_number} onChange={e => setAddForm({...addForm, butt_number: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-red-500/50 text-sm font-mono" />
                                        </div>
                                    </>
                                )}
                                {activeTab === 'ammo' && (
                                    <>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Lot Number</label>
                                            <input type="text" value={addForm.lot_number} onChange={e => setAddForm({...addForm, lot_number: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-red-500/50 text-sm font-mono" />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Initial Stock (Rounds)</label>
                                            <input type="number" value={addForm.stock} onChange={e => setAddForm({...addForm, stock: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-red-500/50 text-sm font-mono" />
                                        </div>
                                    </>
                                )}
                            </form>
                        </div>
                        <div className="p-6 border-t border-white/10 flex justify-end gap-4 bg-black/20 rounded-b-3xl">
                            <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Cancel</button>
                            <button type="submit" form="addForm" disabled={saving} className="glass-button px-8 py-3 rounded-xl font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 border-red-500/30 text-red-400 hover:text-white">
                                {saving ? <Loader2 className="animate-spin" size={14}/> : 'Register Asset'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Issue/Return Modal */}
            {isIssueModalOpen && selectedWeapon && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsIssueModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl">
                        <div className="p-6 border-b border-white/10 text-center">
                            <div className="w-16 h-16 mx-auto rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center mb-4 shadow-inner">
                                <ArrowRightLeft size={24} className={selectedWeapon.is_issued ? 'text-amber-500' : 'text-red-500'} />
                            </div>
                            <h2 className="text-xl font-black text-white tracking-wide">
                                {selectedWeapon.is_issued ? 'Return Asset to Armory' : 'Issue Asset to Personnel'}
                            </h2>
                            <p className="text-sm text-slate-400 mt-2 font-mono">{selectedWeapon.type} [S/N: {selectedWeapon.serial_number}]</p>
                        </div>
                        <div className="p-8">
                            <form id="issueForm" onSubmit={handleIssueReturn} className="space-y-6">
                                {!selectedWeapon.is_issued && (
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Select Assignee (Officer)</label>
                                        <select 
                                            required
                                            value={issueForm.officer_id}
                                            onChange={e => setIssueForm({...issueForm, officer_id: e.target.value})}
                                            className="w-full px-4 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-red-500/50 text-sm tracking-wide"
                                        >
                                            <option value="">-- SELECT PERSONNEL --</option>
                                            {officers.map(o => (
                                                <option key={o.id} value={o.id}>{o.rank} {o.rg_number ? `[RG: ${o.rg_number}] ` : ''}{o.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                {selectedWeapon.is_issued && (
                                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
                                        <div className="text-[10px] font-bold text-amber-500 uppercase tracking-[0.2em] mb-1">Currently Assigned To</div>
                                        <div className="text-lg font-semibold text-amber-400">{selectedWeapon.officer?.rank} {selectedWeapon.officer?.name}</div>
                                    </div>
                                )}
                            </form>
                        </div>
                        <div className="p-4 border-t border-white/10 flex gap-4 bg-black/20 rounded-b-3xl">
                            <button type="button" onClick={() => setIsIssueModalOpen(false)} className="flex-1 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white bg-white/5">Cancel</button>
                            <button type="submit" form="issueForm" disabled={saving} className={`flex-1 py-3 rounded-xl font-bold tracking-[0.1em] text-xs uppercase flex items-center justify-center gap-2 border ${selectedWeapon.is_issued ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30 hover:bg-red-500/20'}`}>
                                {saving ? <Loader2 className="animate-spin" size={14}/> : 'Confirm Protocol'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Weapon Issue Modal */}
            {isWeaponIssueModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsWeaponIssueModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl flex flex-col">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20"><ArrowRightLeft size={16} /></div>
                                Issue Weapon
                            </h2>
                            <button onClick={() => setIsWeaponIssueModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <div className="p-6">
                            <form id="weaponIssueForm" onSubmit={handleCreateWeaponIssue} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Select Weapon *</label>
                                    <SearchableSelect 
                                        options={weapons
                                            .filter(w => !w.is_issued && (!weaponIssueForm.weapon_type || w.type === weaponIssueForm.weapon_type))
                                            .map(w => ({
                                                value: w.id,
                                                label: `${w.type} [S/N: ${w.serial_number || 'N/A'}] [B/N: ${w.butt_number || 'N/A'}]`,
                                                searchString: `${w.type} ${w.serial_number || ''} ${w.butt_number || ''}`
                                            }))
                                        }
                                        value={weaponIssueForm.weapon_id}
                                        onChange={(val) => setWeaponIssueForm({...weaponIssueForm, weapon_id: val})}
                                        placeholder="-- SELECT WEAPON --"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Select Officer *</label>
                                    <SearchableSelect 
                                        options={officers.map(o => {
                                            const parts = (o.name || '').trim().split(/\s+/);
                                            const nameWithInitials = parts.length > 1 
                                                ? parts.slice(0, -1).map(p => p.charAt(0).toUpperCase() + '.').join('') + ' ' + parts[parts.length - 1]
                                                : o.name;
                                            return {
                                                value: o.id,
                                                label: `${nameWithInitials} | ${o.rank}${o.rg_number ? ` | RG: ${o.rg_number}` : ''}`,
                                                searchString: `${o.name || ''} ${o.rank || ''} ${o.rg_number || ''} ${o.passport_details || ''}`
                                            };
                                        })}
                                        value={weaponIssueForm.officer_id}
                                        onChange={(val) => setWeaponIssueForm({...weaponIssueForm, officer_id: val})}
                                        placeholder="-- SELECT OFFICER --"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Ammo Issued</label>
                                    <input type="number" value={weaponIssueForm.ammo_issued} onChange={e => setWeaponIssueForm({...weaponIssueForm, ammo_issued: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-purple-500/50 text-sm" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Notes</label>
                                    <textarea value={weaponIssueForm.notes} onChange={e => setWeaponIssueForm({...weaponIssueForm, notes: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-purple-500/50 text-sm h-20 resize-none"></textarea>
                                </div>
                            </form>
                        </div>
                        <div className="p-6 border-t border-white/10 flex justify-end gap-4 bg-black/20 rounded-b-3xl">
                            <button type="button" onClick={() => setIsWeaponIssueModalOpen(false)} className="px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Cancel</button>
                            <button type="submit" form="weaponIssueForm" disabled={saving} className="glass-button px-8 py-3 rounded-xl font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 border-purple-500/30 text-purple-400 hover:text-white">
                                {saving ? <Loader2 className="animate-spin" size={14}/> : 'Issue'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Weapon Return Modal */}
            {isReturnModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsReturnModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-sm relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl flex flex-col">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-black text-white tracking-wide">Return Weapon</h2>
                            <button onClick={() => setIsReturnModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16} /></button>
                        </div>
                        <div className="p-6">
                            <form id="returnForm" onSubmit={handleReturnWeaponIssue} className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Ammo Returned</label>
                                    <input type="number" required value={returnForm.ammo_returned} onChange={e => setReturnForm({...returnForm, ammo_returned: e.target.value})} className="w-full px-4 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:border-emerald-500/50 text-sm" />
                                </div>
                            </form>
                        </div>
                        <div className="p-6 border-t border-white/10 flex justify-end gap-4 bg-black/20 rounded-b-3xl">
                            <button type="button" onClick={() => setIsReturnModalOpen(false)} className="px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Cancel</button>
                            <button type="submit" form="returnForm" disabled={saving} className="glass-button px-8 py-3 rounded-xl font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 border-emerald-500/30 text-emerald-400 hover:text-white">
                                {saving ? <Loader2 className="animate-spin" size={14}/> : 'Return'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
