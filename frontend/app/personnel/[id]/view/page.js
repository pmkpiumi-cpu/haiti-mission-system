'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import Link from 'next/link';
import { 
    ArrowLeft, Loader2, Users, User as UserIcon, IdCard, Calendar, 
    CalendarCheck, Shield, Medal, Fingerprint, Book, CalendarClock, 
    Home as HomeIcon, Droplet, Phone, Edit2, MapPin, FileText, 
    Activity, Upload, Plus, Download, History, Plane, Building2, 
    Compass, ArrowRight, X 
} from 'lucide-react';

export default function ViewPersonnel() {
    const params = useParams();
    const [officer, setOfficer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('general');
    
    // Documents State
    const [documents, setDocuments] = useState([]);
    const [docType, setDocType] = useState('');
    const [docFile, setDocFile] = useState(null);
    const [docUploading, setDocUploading] = useState(false);
    
    // Medical State
    const [medicalRecords, setMedicalRecords] = useState([]);
    const [medType, setMedType] = useState('');
    const [medDate, setMedDate] = useState('');
    const [medNextDue, setMedNextDue] = useState('');
    const [medNotes, setMedNotes] = useState('');
    const [medSubmitting, setMedSubmitting] = useState(false);

    // Edit Movement State
    const [isEditMovementModalOpen, setIsEditMovementModalOpen] = useState(false);
    const [selectedMovement, setSelectedMovement] = useState(null);
    const [movementEditForm, setMovementEditForm] = useState({
        movement_date: '',
        order_reference: '',
        notes: ''
    });
    const [savingMovement, setSavingMovement] = useState(false);

    const openEditMovementModal = (m) => {
        setSelectedMovement(m);
        setMovementEditForm({
            movement_date: m.movement_date ? String(m.movement_date).split('T')[0] : '2026-09-22',
            order_reference: m.order_reference || '',
            notes: m.notes || ''
        });
        setIsEditMovementModalOpen(true);
    };

    const handleEditMovementSubmit = async (e) => {
        if (e) e.preventDefault();
        if (!selectedMovement) return;
        setSavingMovement(true);
        try {
            await api.patch(`/officers/movements/${selectedMovement.id}`, movementEditForm);
            setIsEditMovementModalOpen(false);
            fetchOfficer();
        } catch (err) {
            console.error('Failed to update movement date', err);
        } finally {
            setSavingMovement(false);
        }
    };

    useEffect(() => {
        fetchOfficer();
        fetchDocuments();
        fetchMedical();
    }, [params.id]);

    const fetchOfficer = async () => {
        try {
            const res = await api.get(`/officers/${params.id}`);
            setOfficer(res.data);
        } catch (e) {
            console.error('Failed to fetch officer', e);
        } finally {
            setLoading(false);
        }
    };
    
    const fetchDocuments = async () => {
        try {
            const res = await api.get(`/officers/${params.id}/documents`);
            setDocuments(res.data);
        } catch (e) {
            console.error('Failed to fetch documents', e);
        }
    };

    const fetchMedical = async () => {
        try {
            const res = await api.get(`/officers/${params.id}/medical`);
            setMedicalRecords(res.data);
        } catch (e) {
            console.error('Failed to fetch medical records', e);
        }
    };

    const handleDocUpload = async (e) => {
        e.preventDefault();
        if (!docType || !docFile) return;
        setDocUploading(true);
        try {
            const formData = new FormData();
            formData.append('document_type', docType);
            formData.append('file', docFile);
            await api.post(`/officers/${params.id}/documents`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setDocType('');
            setDocFile(null);
            fetchDocuments();
            const fileInput = document.getElementById('docFileInput');
            if (fileInput) fileInput.value = '';
        } catch (e) {
            console.error('Failed to upload document', e);
        } finally {
            setDocUploading(false);
        }
    };

    const handleMedSubmit = async (e) => {
        e.preventDefault();
        if (!medType || !medDate) return;
        setMedSubmitting(true);
        try {
            await api.post(`/officers/${params.id}/medical`, {
                type: medType,
                date_administered: medDate,
                next_due_date: medNextDue,
                notes: medNotes
            });
            setMedType('');
            setMedDate('');
            setMedNextDue('');
            setMedNotes('');
            fetchMedical();
        } catch (e) {
            console.error('Failed to add medical record', e);
        } finally {
            setMedSubmitting(false);
        }
    };

    const rankMap = {
        'SSP': 'Senior Superintendent of Police (SSP)',
        'SP': 'Superintendent of Police (SP)',
        'ASP': 'Asst. Superintendent of Police (ASP)',
        'CI': 'Chief Inspector (CI)',
        'Chief Inspector of Police': 'Chief Inspector of Police',
        'IP': 'Inspector of Police (IP)',
        'Inspector of Police': 'Inspector of Police',
        'SI': 'Sub Inspector (SI)',
        'Sub Inspector of Police': 'Sub Inspector of Police',
        'PS': 'Police Sergeant (PS)',
        'Police Sergeant': 'Police Sergeant',
        'PC': 'Police Constable (PC)',
        'Police Constable': 'Police Constable',
        'WPC': 'Women Police Constable (WPC)',
        'Women Police Constable': 'Women Police Constable',
        'WPS': 'Women Police Sergeant (WPS)',
        'Women Police Sergeant': 'Women Police Sergeant',
        'WSI': 'Women Sub Inspector (WSI)',
        'Women Sub Inspector of Police': 'Women Sub Inspector of Police',
        'WIP': 'Women Inspector of Police (WIP)',
        'Women Inspector of Police': 'Women Inspector of Police',
        'WCI': 'Women Chief Inspector (WCI)',
        'Women Chief Inspector of Police': 'Women Chief Inspector of Police',
        'PSD': 'Police Sergeant Driver (PSD)',
        'Police Sergeant Driver': 'Police Sergeant Driver',
        'PCD': 'Police Constable Driver (PCD)',
        'Police Constable Driver': 'Police Constable Driver',
        'SM': 'Sergeant Major (SM)',
        'SMD': 'Sergeant Major Driver (SMD)',
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-40">
                <Loader2 className="animate-spin text-blue-500" size={40} />
            </div>
        );
    }

    if (!officer) {
        return (
            <div className="text-center py-40 text-slate-400">
                <h2>Officer profile not found.</h2>
                <Link href="/personnel" className="text-blue-500 hover:underline mt-4 inline-block">Return to Registry</Link>
            </div>
        );
    }

    const DetailItem = ({ label, value, icon, color }) => (
        <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">{label}</label>
            <div className="relative">
                <div className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none ${color}`}>{icon}</div>
                <div className="w-full pl-11 pr-5 py-4 bg-black/20 border border-white/5 rounded-2xl text-white text-sm shadow-inner font-medium">
                    {value || <span className="text-slate-600 italic">Not Provided</span>}
                </div>
            </div>
        </div>
    );

    return (
        <div className="animate-in fade-in duration-700 relative pb-10">
            <div className="glass-panel rounded-3xl overflow-hidden relative shadow-2xl">
                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 blur-[100px] rounded-full pointer-events-none mix-blend-screen"></div>
                
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 md:p-8 md:px-10 border-b border-white/5 bg-black/20">
                    <div>
                        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-purple-500/50 tracking-tight flex items-center gap-3">
                            <Users size={24} className="text-purple-500" />
                            Personnel Profile
                        </h1>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                            <span className="text-[11px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                                {officer.name} - {officer.service_number || officer.passport_details}
                            </span>
                            {officer.gsf_id && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 tracking-wider font-mono shadow-[0_0_10px_rgba(245,158,11,0.2)]">
                                    GSF ID: {officer.gsf_id}
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link 
                            href={`/personnel/${officer.id}/edit`}
                            className="glass-button px-6 py-3 rounded-full font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 text-blue-400 border-blue-500/30 hover:text-white"
                        >
                            <Edit2 size={14} strokeWidth={2.5} /> Edit Profile
                        </Link>
                        <Link 
                            href="/personnel"
                            className="glass-button px-6 py-3 rounded-full font-bold tracking-[0.1em] text-xs uppercase flex items-center gap-2 text-slate-400 border-white/10 hover:text-white"
                        >
                            <ArrowLeft size={14} strokeWidth={2.5} /> Return
                        </Link>
                    </div>
                </div>
                
                {/* Tabs */}
                <div className="flex border-b border-white/5 px-6 md:px-10 mt-4 overflow-x-auto no-scrollbar">
                    <button 
                        onClick={() => setActiveTab('general')}
                        className={`flex items-center gap-2 px-6 py-4 font-bold text-xs uppercase tracking-widest whitespace-nowrap transition-colors ${activeTab === 'general' ? 'text-purple-400 border-b-2 border-purple-500' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        <UserIcon size={16} /> General Info
                    </button>
                    <button 
                        onClick={() => setActiveTab('deployments')}
                        className={`flex items-center gap-2 px-6 py-4 font-bold text-xs uppercase tracking-widest whitespace-nowrap transition-colors ${activeTab === 'deployments' ? 'text-amber-400 border-b-2 border-amber-500' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        <Plane size={16} /> Mission & Movements
                    </button>
                    <button 
                        onClick={() => setActiveTab('documents')}
                        className={`flex items-center gap-2 px-6 py-4 font-bold text-xs uppercase tracking-widest whitespace-nowrap transition-colors ${activeTab === 'documents' ? 'text-blue-400 border-b-2 border-blue-500' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        <FileText size={16} /> Documents
                    </button>
                    <button 
                        onClick={() => setActiveTab('medical')}
                        className={`flex items-center gap-2 px-6 py-4 font-bold text-xs uppercase tracking-widest whitespace-nowrap transition-colors ${activeTab === 'medical' ? 'text-red-400 border-b-2 border-red-500' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        <Activity size={16} /> Medical
                    </button>
                </div>

                <div className="p-8 md:p-10 space-y-10 relative z-10">
                    {/* General Info Tab */}
                    {activeTab === 'general' && (
                        <div className="space-y-10 animate-in fade-in duration-500">
                            {/* Core Identity Section */}
                            <div className="space-y-6">
                                <h2 className="text-xs font-black tracking-[0.2em] text-purple-500 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                    <UserIcon size={14}/> Core Identity Parameters
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                                    <div className="col-span-1 md:col-span-2 xl:col-span-4">
                                        <DetailItem label="Full Legal Name" value={officer.name} icon={<UserIcon size={16} />} color="text-purple-500/80" />
                                    </div>
                                    <DetailItem label="NIC (National Identity Card)" value={officer.nic ? officer.nic.replace(/[="']/g, '').trim() : '-'} icon={<IdCard size={16} />} color="text-purple-500/80" />
                                    <DetailItem label="Date of Birth" value={officer.date_of_birth} icon={<Calendar size={16} />} color="text-pink-500/80" />
                                    <DetailItem label="Birthplace" value={officer.birthplace} icon={<MapPin size={16} />} color="text-rose-500/80" />
                                    <DetailItem label="Date of Enlistment" value={officer.date_of_enlistment} icon={<CalendarCheck size={16} />} color="text-lime-500/80" />
                                    <DetailItem label="Specialized Unit" value={officer.unit} icon={<Shield size={16} />} color="text-yellow-500/80" />
                                    <DetailItem label="Military Rank" value={rankMap[officer.rank] || officer.rank} icon={<Medal size={16} />} color="text-amber-500/80" />
                                    <DetailItem label="Service Number" value={officer.service_number} icon={<Fingerprint size={16} />} color="text-indigo-500/80" />
                                    <DetailItem label="GSF ID Number" value={officer.gsf_id} icon={<Shield size={16} />} color="text-amber-400" />
                                    <DetailItem label="Passport Details" value={officer.passport_details} icon={<Book size={16} />} color="text-cyan-500/80" />
                                    <DetailItem label="Passport Expiry" value={officer.passport_expiry} icon={<CalendarClock size={16} />} color="text-sky-500/80" />
                                    
                                    <div className="col-span-1 md:col-span-2 xl:col-span-4">
                                        <DetailItem label="Residential Address" value={officer.address} icon={<HomeIcon size={16} />} color="text-teal-500/80" />
                                    </div>
                                </div>
                            </div>

                            {/* Operational Status */}
                            <div className="space-y-6">
                                <h2 className="text-xs font-black tracking-[0.2em] text-blue-500 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                    <Shield size={14}/> Operational Status
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <DetailItem label="Current Duty" value={officer.current_duty} icon={<Shield size={16} />} color="text-blue-500/80" />
                                    <DetailItem label="Current Location" value={officer.current_location} icon={<MapPin size={16} />} color="text-blue-500/80" />
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Duty Status</label>
                                        <div className="w-full h-[54px] bg-black/20 border border-white/5 rounded-2xl flex items-center px-5 shadow-inner">
                                            {officer.on_leave ? (
                                                <span className="text-amber-500 font-bold uppercase tracking-widest text-xs flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div> On Leave
                                                </span>
                                            ) : (
                                                <span className="text-emerald-500 font-bold uppercase tracking-widest text-xs flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div> Active Duty
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Emergency Contact Info */}
                            <div className="space-y-6">
                                <h2 className="text-xs font-black tracking-[0.2em] text-red-500 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                    <Phone size={14}/> Emergency Contact Info
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <DetailItem label="Blood Group" value={officer.blood_group} icon={<Droplet size={16} />} color="text-red-500/80" />
                                    <DetailItem label="Emergency Contact" value={officer.emergency_contact} icon={<Phone size={16} />} color="text-orange-500/80" />
                                    <DetailItem label="WhatsApp Number" value={officer.whatsapp_number} icon={<Phone size={16} />} color="text-green-500/80" />
                                    <div className="col-span-1 md:col-span-3">
                                        <DetailItem label="Next of Kin" value={officer.next_of_kin} icon={<Users size={16} />} color="text-pink-500/80" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Mission Deployments & Movements Tab */}
                    {activeTab === 'deployments' && (
                        <div className="space-y-10 animate-in fade-in duration-500">
                            {/* Current Deployment Status Cards */}
                            <div className="space-y-6">
                                <h2 className="text-xs font-black tracking-[0.2em] text-amber-500 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                    <Plane size={14}/> Current Mission Deployment Status
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                    <div className="bg-black/20 border border-white/5 p-5 rounded-2xl">
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Contingent Party</div>
                                        <div className="text-base font-black text-amber-400 mt-1">
                                            {officer.contingent_party || 'Main Body'}
                                        </div>
                                    </div>
                                    <div className="bg-black/20 border border-white/5 p-5 rounded-2xl">
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Haiti Arrival Status</div>
                                        <div className="text-base font-black text-emerald-400 mt-1">
                                            {officer.deployment_status || 'Pending Arrival'}
                                        </div>
                                        {officer.arrival_date && (
                                            <div className="text-xs text-slate-400 mt-1">Arrived: {officer.arrival_date}</div>
                                        )}
                                    </div>
                                    <div className="bg-black/20 border border-white/5 p-5 rounded-2xl">
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Current Mission Station</div>
                                        <div className="text-base font-black text-white mt-1 flex items-center gap-1.5">
                                            <MapPin size={16} className="text-amber-400" />
                                            {officer.current_location || 'Sri Lanka (Home Base)'}
                                        </div>
                                    </div>
                                    <div className="bg-black/20 border border-white/5 p-5 rounded-2xl">
                                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Operational Stage</div>
                                        <div className="text-base font-black text-indigo-400 mt-1">
                                            {officer.operational_stage || 'Awaiting Deployment'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Movement & Transfer Timeline */}
                            <div className="space-y-6">
                                <h3 className="text-xs font-black tracking-[0.2em] text-purple-400 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                    <History size={14}/> Station Movement & Relocation Timeline
                                </h3>

                                {(!officer.movements || officer.movements.length === 0) ? (
                                    <div className="text-center py-10 text-slate-500 text-sm italic bg-black/20 border border-white/5 rounded-2xl">
                                        No historical station transfers recorded for this officer yet.
                                    </div>
                                ) : (
                                    <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/10">
                                        {officer.movements.map((m) => (
                                            <div key={m.id} className="relative">
                                                <div className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-[#0e111a] border-2 border-purple-500 flex items-center justify-center">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-purple-400"></div>
                                                </div>

                                                <div className="p-5 rounded-2xl bg-black/30 border border-white/5 space-y-2">
                                                    <div className="flex items-center justify-between text-xs">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono text-purple-400 font-bold">
                                                                {m.movement_date ? String(m.movement_date).split('T')[0] : 'N/A'}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditMovementModal(m)}
                                                                className="text-[10px] text-purple-400 hover:text-purple-300 underline font-semibold flex items-center gap-1 ml-1"
                                                                title="Edit date and order details for this milestone"
                                                            >
                                                                <Calendar size={11} /> Edit Date
                                                            </button>
                                                        </div>
                                                        <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-white/5 text-slate-300">
                                                            {m.movement_type || 'Transfer'}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center gap-2 text-sm font-semibold">
                                                        <span className="text-slate-400">{m.from_location || 'Sri Lanka'}</span>
                                                        <ArrowRight size={14} className="text-purple-400 shrink-0" />
                                                        <span className="font-bold text-white">{m.to_location}</span>
                                                    </div>

                                                    {m.operational_stage && (
                                                        <div className="text-xs text-slate-400">
                                                            <span className="text-slate-500 font-medium">Stage:</span> {m.operational_stage}
                                                        </div>
                                                    )}

                                                    {m.order_reference && (
                                                        <div className="text-xs text-slate-400 font-mono">
                                                            <span className="text-slate-500 font-sans">Order Ref:</span> {m.order_reference}
                                                        </div>
                                                    )}

                                                    {m.notes && (
                                                        <div className="text-xs text-slate-400 pt-2 border-t border-white/5 italic">
                                                            {m.notes}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Documents Tab */}
                    {activeTab === 'documents' && (
                        <div className="space-y-10 animate-in fade-in duration-500">
                            <div className="glass-panel p-6 rounded-2xl border border-white/10 bg-black/20">
                                <h3 className="text-sm font-bold text-blue-400 mb-4 flex items-center gap-2">
                                    <Upload size={16} /> Upload New Document
                                </h3>
                                <form onSubmit={handleDocUpload} className="flex flex-col md:flex-row gap-4 items-end">
                                    <div className="flex-1 w-full space-y-2">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Document Type</label>
                                        <input 
                                            type="text" 
                                            value={docType}
                                            onChange={(e) => setDocType(e.target.value)}
                                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors"
                                            placeholder="e.g. ID Scan, Certification"
                                            required
                                        />
                                    </div>
                                    <div className="flex-1 w-full space-y-2">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">File</label>
                                        <input 
                                            id="docFileInput"
                                            type="file" 
                                            onChange={(e) => setDocFile(e.target.files[0])}
                                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-500/20 file:text-blue-400 hover:file:bg-blue-500/30"
                                            required
                                        />
                                    </div>
                                    <button 
                                        type="submit" 
                                        disabled={docUploading || !docType || !docFile}
                                        className="h-[46px] px-6 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-colors flex items-center justify-center min-w-[120px]"
                                    >
                                        {docUploading ? <Loader2 size={16} className="animate-spin" /> : 'Upload'}
                                    </button>
                                </form>
                            </div>

                            <div className="space-y-4">
                                <h3 className="text-xs font-black tracking-[0.2em] text-slate-400 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                    <FileText size={14}/> Attached Documents
                                </h3>
                                {documents.length === 0 ? (
                                    <div className="text-center py-10 text-slate-500 text-sm italic">No documents uploaded yet.</div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {documents.map((doc) => (
                                            <div key={doc.id} className="bg-black/20 border border-white/5 p-4 rounded-2xl flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                                                        <FileText size={18} />
                                                    </div>
                                                    <div>
                                                        <h4 className="text-white text-sm font-bold">{doc.document_type}</h4>
                                                        <p className="text-slate-500 text-xs mt-0.5">{doc.file_name}</p>
                                                    </div>
                                                </div>
                                                <a 
                                                    href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/storage/${doc.file_path}`} 
                                                    target="_blank" 
                                                    rel="noreferrer"
                                                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                                                >
                                                    <Download size={16} />
                                                </a>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Medical Tab */}
                    {activeTab === 'medical' && (
                        <div className="space-y-10 animate-in fade-in duration-500">
                            <div className="glass-panel p-6 rounded-2xl border border-white/10 bg-black/20">
                                <h3 className="text-sm font-bold text-red-400 mb-4 flex items-center gap-2">
                                    <Plus size={16} /> Add Medical Entry
                                </h3>
                                <form onSubmit={handleMedSubmit} className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Record Type / Vaccine</label>
                                            <input 
                                                type="text" 
                                                value={medType}
                                                onChange={(e) => setMedType(e.target.value)}
                                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-red-500 transition-colors"
                                                placeholder="e.g. Yellow Fever, Cholera, Dental"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Date Administered</label>
                                            <input 
                                                type="date" 
                                                value={medDate}
                                                onChange={(e) => setMedDate(e.target.value)}
                                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 transition-colors [color-scheme:dark]"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Next Due Date (Optional)</label>
                                            <input 
                                                type="date" 
                                                value={medNextDue}
                                                onChange={(e) => setMedNextDue(e.target.value)}
                                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 transition-colors [color-scheme:dark]"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Notes / Medical Officer Remarks</label>
                                        <textarea 
                                            rows="2"
                                            value={medNotes}
                                            onChange={(e) => setMedNotes(e.target.value)}
                                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-red-500 transition-colors resize-none"
                                            placeholder="Batch number, clinic name, reactions..."
                                        />
                                    </div>
                                    <div className="flex justify-end">
                                        <button 
                                            type="submit" 
                                            disabled={medSubmitting || !medType || !medDate}
                                            className="px-6 py-3 bg-red-500 hover:bg-red-600 disabled:bg-red-500/50 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-colors flex items-center gap-2"
                                        >
                                            {medSubmitting && <Loader2 size={14} className="animate-spin" />}
                                            Save Entry
                                        </button>
                                    </div>
                                </form>
                            </div>

                            <div className="space-y-4">
                                <h3 className="text-xs font-black tracking-[0.2em] text-slate-400 uppercase flex items-center gap-3 border-b border-white/5 pb-4">
                                    <Activity size={14}/> Medical History
                                </h3>
                                {medicalRecords.length === 0 ? (
                                    <div className="text-center py-10 text-slate-500 text-sm italic">No medical records found.</div>
                                ) : (
                                    <div className="space-y-3">
                                        {medicalRecords.map((record, idx) => (
                                            <div key={idx} className="bg-black/20 border border-white/5 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                <div className="flex items-start gap-4">
                                                    <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center text-red-400 shrink-0 mt-1">
                                                        <Activity size={20} />
                                                    </div>
                                                    <div>
                                                        <p className="text-white font-bold text-sm">{record.type}</p>
                                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                                                            <p className="text-slate-400 text-xs flex items-center gap-1">
                                                                <Calendar size={12} className="text-slate-500" /> 
                                                                Administered: <span className="text-slate-300">{record.date_administered}</span>
                                                            </p>
                                                            {record.next_due_date && (
                                                                <p className="text-slate-400 text-xs flex items-center gap-1">
                                                                    <CalendarClock size={12} className="text-red-400" /> 
                                                                    Due Next: <span className="text-red-400 font-medium">{record.next_due_date}</span>
                                                                </p>
                                                            )}
                                                        </div>
                                                        {record.notes && (
                                                            <p className="text-slate-500 text-xs mt-2 italic bg-black/30 p-2 rounded-lg border border-white/5">
                                                                {record.notes}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                </div>
            </div>

            {/* Modal: Edit Movement Date & Details */}
            {isEditMovementModalOpen && selectedMovement && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0e111a] border border-white/10 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-purple-950/40 via-indigo-950/20 to-black">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300">
                                    <Calendar size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white">
                                        Edit Movement Date
                                    </h3>
                                    <p className="text-xs text-purple-300 font-semibold mt-0.5">
                                        {selectedMovement.from_location} ➔ {selectedMovement.to_location}
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsEditMovementModalOpen(false)} 
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleEditMovementSubmit} className="p-6 space-y-5">
                            {/* Movement Date */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    Effective Movement Date *
                                </label>
                                <input
                                    type="date"
                                    value={movementEditForm.movement_date}
                                    onChange={(e) => setMovementEditForm(prev => ({ ...prev, movement_date: e.target.value }))}
                                    required
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500/60 font-mono"
                                />
                                <p className="text-[10px] text-slate-500">
                                    Set the actual date when the officer moved to this station.
                                </p>
                            </div>

                            {/* Order Reference */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    Order / Flight / Batch Reference
                                </label>
                                <input
                                    type="text"
                                    value={movementEditForm.order_reference}
                                    onChange={(e) => setMovementEditForm(prev => ({ ...prev, order_reference: e.target.value }))}
                                    placeholder="e.g. Batch 1, Chalk A, HQ-EST-ESTAB/01"
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500/60 font-mono"
                                />
                            </div>

                            {/* Notes */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    Remarks / Notes
                                </label>
                                <textarea
                                    value={movementEditForm.notes}
                                    onChange={(e) => setMovementEditForm(prev => ({ ...prev, notes: e.target.value }))}
                                    rows={3}
                                    placeholder="Add any specific operational details about this movement..."
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500/60 resize-none"
                                />
                            </div>

                            {/* Actions */}
                            <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsEditMovementModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 text-slate-300"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingMovement}
                                    className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 flex items-center gap-2 disabled:opacity-50"
                                >
                                    {savingMovement && <Loader2 size={14} className="animate-spin" />}
                                    Save Date
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
