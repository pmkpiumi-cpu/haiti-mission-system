'use client';
import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { useAlert } from '@/components/AlertProvider';
import { Users, UserPlus, ArrowLeft, Loader2, Save, Fingerprint, Medal, User as UserIcon, Briefcase, MapPin, Droplet, Book, Phone, Heart, IdCard, Home as HomeIcon, Calendar, CalendarCheck, CalendarClock, Shield, ChevronDown, Check, Edit2, Plane } from 'lucide-react';
import { useRef } from 'react';
import api from '@/lib/axios';
import Link from 'next/link';

const CustomSelect = ({ value, onChange, options, placeholder, icon, iconColor, focusColor, searchable = false }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const selectRef = useRef(null);

    useEffect(() => {
        if (!isOpen) setSearchQuery('');
    }, [isOpen]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (selectRef.current && !selectRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find(opt => opt.value === value);
    const filteredOptions = searchable 
        ? options.filter(opt => opt.label.toLowerCase().includes(searchQuery.toLowerCase()))
        : options;

    return (
        <div className="relative" ref={selectRef}>
            <div className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none ${iconColor}`}>
                {icon}
            </div>
            <div 
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full pl-11 pr-10 py-4 bg-black/40 border ${isOpen ? focusColor : 'border-white/5'} rounded-2xl text-white text-sm shadow-inner cursor-pointer transition-all duration-300 flex items-center justify-between group hover:bg-black/60`}
            >
                <span className={selectedOption ? (focusColor.includes('red') ? 'text-red-400 font-bold' : 'text-white') : 'text-slate-500'}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <ChevronDown size={16} className={`text-slate-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : 'group-hover:text-white'}`} />
            </div>
            
            {isOpen && (
                <div className="absolute z-50 w-full mt-2 bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    {searchable && (
                        <div className="p-2 border-b border-white/5 sticky top-0 bg-slate-900/95 z-10">
                            <input 
                                type="text"
                                autoFocus
                                placeholder="Search rank..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className={`w-full bg-black/40 border border-white/5 rounded-xl px-3 py-2 text-sm text-white focus:outline-none ${focusColor}`}
                            />
                        </div>
                    )}
                    <div className="max-h-60 overflow-y-auto p-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full">
                        {filteredOptions.length > 0 ? filteredOptions.map((option) => (
                            <div 
                                key={option.value}
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                }}
                                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all duration-200 ${value === option.value ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                            >
                                <span className={`text-sm ${value === option.value ? 'font-bold' : 'font-medium'}`}>{option.label}</span>
                                {value === option.value && <Check size={16} className={focusColor.split(' ')[0].replace('focus:border-', 'text-').replace('/50', '')} />}
                            </div>
                        )) : (
                            <div className="p-3 text-center text-slate-500 text-sm">No results found</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default function EditPersonnel({ params }) {
    const unwrappedParams = use(params);
    const router = useRouter();
    const { showAlert } = useAlert();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        service_number: '',
        gsf_id: '',
        rank: '',
        name: '',
        date_of_birth: '',
        date_of_enlistment: '',
        unit: '',
        nic: '',
        address: '',
        blood_group: '',
        passport_details: '',
        passport_expiry: '',
        whatsapp_number: '',
        emergency_contact: '',
        birthplace: '',
        contingent_party: 'Main Body',
        deployment_status: 'Pending Arrival',
        arrival_date: '',
        current_location: 'Sri Lanka (Home Base)',
        operational_stage: 'Awaiting Deployment'
    });

    const unitOptions = [
        { value: 'FPU', label: 'FPU (Formed Police Unit)' },
        { value: 'SWAT', label: 'SWAT (Special Weapons And Tactics)' }
    ];

    const rankOptions = [
        { value: 'Senior Superintendent of Police', label: 'Senior Superintendent of Police (SSP)' },
        { value: 'Superintendent of Police', label: 'Superintendent of Police (SP)' },
        { value: 'Asst. Superintendent of Police', label: 'Asst. Superintendent of Police (ASP)' },
        { value: 'Chief Inspector of Police', label: 'Chief Inspector of Police (CI)' },
        { value: 'Inspector of Police', label: 'Inspector of Police (IP)' },
        { value: 'Sub Inspector of Police', label: 'Sub Inspector of Police (SI)' },
        { value: 'Police Sergeant', label: 'Police Sergeant (PS)' },
        { value: 'Police Constable', label: 'Police Constable (PC)' },
        { value: 'Police Sergeant Driver', label: 'Police Sergeant Driver (PSD)' },
        { value: 'Police Constable Driver', label: 'Police Constable Driver (PCD)' },
        { value: 'Women Chief Inspector of Police', label: 'Women Chief Inspector of Police (WCI)' },
        { value: 'Women Inspector of Police', label: 'Women Inspector of Police (WIP)' },
        { value: 'Women Sub Inspector of Police', label: 'Women Sub Inspector of Police (WSI)' },
        { value: 'Women Police Sergeant', label: 'Women Police Sergeant (WPS)' },
        { value: 'Women Police Constable', label: 'Women Police Constable (WPC)' }
    ];

    const bloodGroupOptions = [
        { value: 'A+', label: 'A+' },
        { value: 'A-', label: 'A-' },
        { value: 'B+', label: 'B+' },
        { value: 'B-', label: 'B-' },
        { value: 'O+', label: 'O+' },
        { value: 'O-', label: 'O-' },
        { value: 'AB+', label: 'AB+' },
        { value: 'AB-', label: 'AB-' }
    ];

    useEffect(() => {
        fetchOfficer();
    }, [unwrappedParams.id]);

    const fetchOfficer = async () => {
        try {
            const res = await api.get(`/officers/${unwrappedParams.id}`);
            const data = res.data;
            setFormData({
                service_number: data.service_number || '',
                gsf_id: data.gsf_id || '',
                rank: data.rank || '',
                name: data.name || '',
                date_of_birth: data.date_of_birth || '',
                date_of_enlistment: data.date_of_enlistment || '',
                unit: data.unit || '',
                nic: (data.nic || '').replace(/[="']/g, '').trim(),
                address: data.address || '',
                blood_group: data.blood_group || '',
                passport_details: data.passport_details || '',
                passport_expiry: data.passport_expiry || '',
                whatsapp_number: data.whatsapp_number || '',
                emergency_contact: data.emergency_contact || '',
                birthplace: data.birthplace || '',
                contingent_party: data.contingent_party || 'Main Body',
                deployment_status: data.deployment_status || 'Pending Arrival',
                arrival_date: data.arrival_date || '',
                current_location: data.current_location || 'Sri Lanka (Home Base)',
                operational_stage: data.operational_stage || 'Awaiting Deployment'
            });
        } catch (e) {
            console.error('Failed to fetch officer', e);
            showAlert('Failed to load officer details.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const cleanNic = (formData.nic || '').replace(/[="']/g, '').trim();
        if (cleanNic !== '') {
            const nicRegex = /^([0-9]{9}[vVxX]|[0-9]{12})$/;
            if (!nicRegex.test(cleanNic)) {
                showAlert('Invalid NIC format. Please enter a valid Sri Lankan NIC (9 digits + V/X or 12 digits).', 'error');
                return;
            }
        }

        setSaving(true);
        try {
            await api.put(`/officers/${unwrappedParams.id}`, {
                ...formData,
                nic: cleanNic === '' ? null : cleanNic
            });
            showAlert('Officer details updated.', 'success');
            router.push('/personnel');
        } catch (e) {
            showAlert('Failed to update officer data. Please check inputs.', 'error');
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-40">
                <Loader2 className="animate-spin text-blue-500" size={40} />
            </div>
        );
    }

    return (
        <div className="animate-in fade-in duration-700 relative pb-10">
            
            <div className="glass-panel rounded-3xl overflow-hidden relative shadow-2xl">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 blur-[100px] rounded-full pointer-events-none mix-blend-screen"></div>
                
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 md:p-8 md:px-10 border-b border-white/5 bg-black/20">
                    <div>
                        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-blue-500/50 tracking-tight flex items-center gap-3">
                            <Edit2 size={24} className="text-blue-500" />
                            Update Personnel
                        </h1>
                        <p className="text-[11px] font-semibold tracking-[0.2em] text-slate-500 uppercase mt-2">Modify Identity Node</p>
                    </div>
                    <Link 
                        href="/personnel"
                        className="glass-button px-6 py-3 rounded-full font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 text-slate-400 border-white/10 hover:text-white"
                    >
                        <ArrowLeft size={14} strokeWidth={2.5} /> Return to Registry
                    </Link>
                </div>

                <form onSubmit={handleSubmit} className="relative z-10">
                    <div className="p-8 md:p-10 space-y-10">
                        
                        {/* Core Identity Section */}
                        <div className="space-y-6">
                            <h2 className="text-xs font-black tracking-[0.2em] text-blue-500 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                <Users size={14}/> Core Identity Parameters
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                                <div className="space-y-2 col-span-1 md:col-span-2 xl:col-span-4">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Full Legal Name *</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-blue-500/80"><UserIcon size={16} /></div>
                                        <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value.toUpperCase()})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-blue-500/50 text-sm shadow-inner" placeholder="e.g. JOHN DOE" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">NIC (National Identity Card)</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-purple-500/80"><IdCard size={16} /></div>
                                        <input type="text" value={formData.nic} onChange={e => setFormData({...formData, nic: e.target.value.replace(/[="']/g, '').toUpperCase()})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-purple-500/50 text-sm font-mono tracking-wider shadow-inner" placeholder="e.g. 199012345678" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Date of Birth</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-pink-500/80"><Calendar size={16} /></div>
                                        <input type="date" value={formData.date_of_birth} onChange={e => setFormData({...formData, date_of_birth: e.target.value})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-pink-500/50 text-sm font-mono tracking-wider shadow-inner [color-scheme:dark]" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Date of Enlistment</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-lime-500/80"><CalendarCheck size={16} /></div>
                                        <input type="date" value={formData.date_of_enlistment} onChange={e => setFormData({...formData, date_of_enlistment: e.target.value})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-lime-500/50 text-sm font-mono tracking-wider shadow-inner [color-scheme:dark]" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Birthplace</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-rose-500/80"><MapPin size={16} /></div>
                                        <input type="text" value={formData.birthplace} onChange={e => setFormData({...formData, birthplace: e.target.value})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-rose-500/50 text-sm shadow-inner" placeholder="e.g. COLOMBO" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Specialized Unit</label>
                                    <CustomSelect 
                                        value={formData.unit} 
                                        onChange={(val) => setFormData({...formData, unit: val})}
                                        options={unitOptions}
                                        placeholder="SELECT UNIT"
                                        icon={<Shield size={16} />}
                                        iconColor="text-yellow-500/80"
                                        focusColor="border-yellow-500/50"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Military Rank *</label>
                                    <CustomSelect 
                                        value={formData.rank} 
                                        onChange={(val) => setFormData({...formData, rank: val})}
                                        options={rankOptions}
                                        placeholder="SELECT RANK"
                                        icon={<Medal size={16} />}
                                        iconColor="text-amber-500/80"
                                        focusColor="border-amber-500/50"
                                        searchable={true}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Service Number</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-indigo-500/80"><Fingerprint size={16} /></div>
                                        <input type="text" value={formData.service_number} onChange={e => setFormData({...formData, service_number: e.target.value})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-indigo-500/50 text-sm font-mono tracking-wider shadow-inner" placeholder="e.g. S-123456" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-amber-500 uppercase tracking-[0.2em] ml-1">GSF ID Number</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-amber-500/80"><Shield size={16} /></div>
                                        <input type="text" value={formData.gsf_id} onChange={e => setFormData({...formData, gsf_id: e.target.value.toUpperCase()})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-amber-500/20 rounded-2xl text-white focus:border-amber-500/50 text-sm font-mono tracking-wider shadow-inner" placeholder="e.g. P-0001" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Passport Details</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-cyan-500/80"><Book size={16} /></div>
                                        <input type="text" value={formData.passport_details} onChange={e => setFormData({...formData, passport_details: e.target.value.toUpperCase()})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-cyan-500/50 text-sm font-mono tracking-wider shadow-inner" placeholder="e.g. N1234567" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Passport Expiry</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-sky-500/80"><CalendarClock size={16} /></div>
                                        <input type="date" value={formData.passport_expiry} onChange={e => setFormData({...formData, passport_expiry: e.target.value})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-sky-500/50 text-sm font-mono tracking-wider shadow-inner [color-scheme:dark]" />
                                    </div>
                                </div>

                                <div className="space-y-2 col-span-1 md:col-span-2 xl:col-span-4">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Residential Address</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-teal-500/80"><HomeIcon size={16} /></div>
                                        <input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-teal-500/50 text-sm shadow-inner" placeholder="e.g. 123 Main St, City" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Mission Deployment & Stations */}
                        <div className="space-y-6">
                            <h2 className="text-xs font-black tracking-[0.2em] text-amber-500 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                <Plane size={14}/> Contingent Deployment & Mission Station
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Contingent Party / Team</label>
                                    <select 
                                        value={formData.contingent_party} 
                                        onChange={e => setFormData({...formData, contingent_party: e.target.value})}
                                        className="w-full px-4 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-amber-500/50 text-sm shadow-inner cursor-pointer"
                                    >
                                        <option value="Advance Team">Advance Team (Haiti)</option>
                                        <option value="Main Body">Main Body (Home Base / Pending)</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Haiti Arrival Status</label>
                                    <select 
                                        value={formData.deployment_status} 
                                        onChange={e => setFormData({...formData, deployment_status: e.target.value})}
                                        className="w-full px-4 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-amber-500/50 text-sm shadow-inner cursor-pointer"
                                    >
                                        <option value="Arrived in Haiti">Arrived in Haiti</option>
                                        <option value="Pending Arrival">Pending Arrival (Sri Lanka)</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Current Mission Station</label>
                                    <select 
                                        value={formData.current_location} 
                                        onChange={e => {
                                            const loc = e.target.value;
                                            let stage = 'Base Operations';
                                            if (loc === 'Port-au-Prince') stage = 'Induction Training';
                                            if (loc === 'Gonaïves') stage = 'Forward Detachment';
                                            if (loc === 'Sri Lanka (Home Base)') stage = 'Awaiting Deployment';
                                            setFormData({...formData, current_location: loc, operational_stage: stage});
                                        }}
                                        className="w-full px-4 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-amber-500/50 text-sm shadow-inner cursor-pointer"
                                    >
                                        <option value="Estrella UN HQ">Estrella UN HQ</option>
                                        <option value="Port-au-Prince">Port-au-Prince</option>
                                        <option value="Gonaïves">Gonaïves</option>
                                        <option value="Sri Lanka (Home Base)">Sri Lanka (Home Base)</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Operational Stage</label>
                                    <select 
                                        value={formData.operational_stage} 
                                        onChange={e => setFormData({...formData, operational_stage: e.target.value})}
                                        className="w-full px-4 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-amber-500/50 text-sm shadow-inner cursor-pointer"
                                    >
                                        <option value="Base Operations">Base Operations</option>
                                        <option value="Induction Training">Induction Training</option>
                                        <option value="Forward Detachment">Forward Detachment</option>
                                        <option value="Awaiting Deployment">Awaiting Deployment</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Medical & Emergency */}
                        <div className="space-y-6">
                            <h2 className="text-xs font-black tracking-[0.2em] text-blue-500 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                Medical & Emergency Info
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Blood Group</label>
                                    <CustomSelect 
                                        value={formData.blood_group} 
                                        onChange={(val) => setFormData({...formData, blood_group: val})}
                                        options={bloodGroupOptions}
                                        placeholder="SELECT BLOOD GROUP"
                                        icon={<Droplet size={16} />}
                                        iconColor="text-red-500/80"
                                        focusColor="border-red-500/50 text-red-400"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Emergency Contact Number</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-orange-500/80"><Phone size={16} /></div>
                                        <input type="text" value={formData.emergency_contact} onChange={e => setFormData({...formData, emergency_contact: e.target.value})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-orange-500/50 text-sm font-mono shadow-inner" placeholder="e.g. +1 234 567 8900" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">WhatsApp Number</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-green-500/80">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                                <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232"/>
                                            </svg>
                                        </div>
                                        <input type="text" value={formData.whatsapp_number} onChange={e => setFormData({...formData, whatsapp_number: e.target.value})} className="w-full pl-11 pr-5 py-4 bg-black/40 border border-white/5 rounded-2xl text-white focus:border-green-500/50 text-sm font-mono shadow-inner" placeholder="e.g. +1 234 567 8900" />
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                    
                    {/* Footer Actions */}
                    <div className="p-8 border-t border-white/5 bg-black/40 flex flex-col md:flex-row items-center justify-end gap-6">
                        <div className="flex items-center gap-4 w-full md:w-auto">
                            <Link href="/personnel" className="w-full md:w-auto text-center px-8 py-4 rounded-2xl text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-colors">
                                Cancel
                            </Link>
                            <button type="submit" disabled={saving} className="w-full md:w-auto glass-button px-10 py-4 rounded-2xl font-black tracking-[0.2em] text-xs uppercase flex items-center justify-center gap-3 border-blue-500/30 text-blue-400 hover:text-white hover:border-blue-500/50 hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all">
                                {saving ? <Loader2 className="animate-spin" size={16}/> : <Save size={16}/>} 
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
