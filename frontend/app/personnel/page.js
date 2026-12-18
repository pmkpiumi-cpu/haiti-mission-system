'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/axios';
import { useAlert } from '@/components/AlertProvider';
import { 
    Users, Search, Plus, Edit2, Trash2, ShieldCheck, AlertCircle, X, 
    Loader2, MapPin, Filter, ChevronDown, Eye, Power, PowerOff,
    Plane, Shield, Clock, ArrowRight, CheckCircle2, History,
    CheckSquare, Square, Building2, Compass, AlertTriangle, FileText, Calendar,
    Columns3, SlidersHorizontal, Sliders, Droplet, Book, CalendarClock, Home, UserCheck, Sparkles, Check, Phone, Hash
} from 'lucide-react';
import Link from 'next/link';
import Pagination from '@/components/Pagination';

// Column Configuration for Customizable Table View
export const COLUMN_CONFIG = [
    // Group 1: Personal Information
    { key: 'gsf_id', label: 'GSF ID', group: 'Personal Info', icon: Shield, desc: 'Assigned GSF identifier (e.g. P-0001)' },
    { key: 'rg_number', label: 'RG Number', group: 'Personal Info', icon: Hash, desc: 'Police / Regimental number' },
    { key: 'service_no', label: 'Service No', group: 'Personal Info', icon: FileText, desc: 'Police service number' },
    { key: 'rank', label: 'Military Rank', group: 'Personal Info', icon: ShieldCheck, desc: 'Full rank title' },
    { key: 'nic', label: 'NIC Number', group: 'Personal Info', icon: FileText, desc: 'National Identity Card' },
    { key: 'dob', label: 'DOB & Age', group: 'Personal Info', icon: Calendar, desc: 'Date of birth and current age' },
    { key: 'birthplace', label: 'Birthplace', group: 'Personal Info', icon: MapPin, desc: 'Hometown or birth location' },
    { key: 'blood_group', label: 'Blood Group', group: 'Personal Info', icon: Droplet, desc: 'ABO / Rh blood group' },
    { key: 'enlistment_date', label: 'Enlistment Date', group: 'Personal Info', icon: Calendar, desc: 'Service enlistment date' },
    { key: 'passport', label: 'Passport / Expiry', group: 'Personal Info', icon: Book, desc: 'Passport number and expiration date' },
    { key: 'address', label: 'Residential Address', group: 'Personal Info', icon: Home, desc: 'Home / Permanent address' },
    { key: 'contact', label: 'Phone / WhatsApp', group: 'Personal Info', icon: Phone, desc: 'WhatsApp or direct telephone' },
    { key: 'emergency', label: 'Next of Kin / Contact', group: 'Personal Info', icon: AlertCircle, desc: 'Next of kin & emergency contact' },
    { key: 'driving_license', label: 'Driving License', group: 'Personal Info', icon: FileText, desc: 'Driving license number' },

    // Group 2: Camp & Mission Station Data
    { key: 'party_arrival', label: 'Party & Arrival', group: 'Camp & Station Data', icon: Plane, desc: 'Advance Team / Main Body & Arrival status' },
    { key: 'location_stage', label: 'Mission Station & Stage', group: 'Camp & Station Data', icon: Building2, desc: 'Current Camp Station & Operational Stage' },
    { key: 'arrival_date', label: 'Haiti Arrival Date', group: 'Camp & Station Data', icon: Calendar, desc: 'Date arrived in Haiti' },
    { key: 'unit', label: 'Specialized Unit', group: 'Camp & Station Data', icon: Shield, desc: 'FPU, SWAT, or specialized unit' },
    { key: 'current_duty', label: 'Current Duty', group: 'Camp & Station Data', icon: Compass, desc: 'Operational task or duty' },
    { key: 'duty_status', label: 'Duty Status', group: 'Camp & Station Data', icon: ShieldCheck, desc: 'Active duty, on leave, or inactive' },

    // Group 3: Transfer & Movement Data
    { key: 'last_transfer', label: 'Latest Transfer Route', group: 'Transfer & Movements', icon: ArrowRight, desc: 'From Station → To Station path' },
    { key: 'last_transfer_date', label: 'Transfer Date', group: 'Transfer & Movements', icon: Calendar, desc: 'Date of most recent relocation' },
    { key: 'order_ref', label: 'Movement Order Ref', group: 'Transfer & Movements', icon: FileText, desc: 'Official order reference' },
    { key: 'total_movements', label: 'Transfer Logs Count', group: 'Transfer & Movements', icon: History, desc: 'Total movements count with history modal' },
];

const DEFAULT_COLUMNS = {
    gsf_id: true,
    rg_number: true,
    party_arrival: true,
    location_stage: true,
    unit: true,
    passport: true,
    duty_status: true,
};

const PRESETS = {
    default: {
        label: 'Default Roster',
        columns: { gsf_id: true, party_arrival: true, location_stage: true, unit: true, passport: true, duty_status: true }
    },
    personal_info: {
        label: '🪪 Personal Info',
        columns: { gsf_id: true, nic: true, dob: true, blood_group: true, contact: true, emergency: true, passport: true }
    },
    camp_data: {
        label: '🏢 Camp & Deployment',
        columns: { party_arrival: true, location_stage: true, arrival_date: true, unit: true, current_duty: true, duty_status: true }
    },
    transfers: {
        label: '🔄 Transfer History',
        columns: { location_stage: true, last_transfer: true, last_transfer_date: true, order_ref: true, total_movements: true }
    },
    all: {
        label: '🌟 Master (All Fields)',
        columns: COLUMN_CONFIG.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
    }
};

export default function PersonnelPage() {
    const [officers, setOfficers] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    // Quick View Tab: 'all', 'advance', 'main_body', 'port_au_prince', 'estrella', 'gonaiwes', 'movements_log'
    const [activeTab, setActiveTab] = useState('all');

    // Advanced Filters
    const [showFilters, setShowFilters] = useState(false);
    const [filterParty, setFilterParty] = useState('');
    const [filterRank, setFilterRank] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterUnit, setFilterUnit] = useState('');
    const [filterBloodGroup, setFilterBloodGroup] = useState('');
    const [filterLocation, setFilterLocation] = useState('');
    const [quickUpdatingId, setQuickUpdatingId] = useState(null);

    // Multi-Select State for Bulk Actions
    const [selectedIds, setSelectedIds] = useState([]);

    // Modals
    const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
    const [isRelocateModalOpen, setIsRelocateModalOpen] = useState(false);
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);

    // Customizable Columns State & Persistent Storage
    const [visibleColumns, setVisibleColumns] = useState(DEFAULT_COLUMNS);

    useEffect(() => {
        try {
            const saved = localStorage.getItem('personnel_table_columns_v1');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && typeof parsed === 'object') {
                    setVisibleColumns(parsed);
                }
            }
        } catch (e) {
            console.error('Failed to load column settings', e);
        }
    }, []);

    const updateVisibleColumns = (newCols) => {
        setVisibleColumns(newCols);
        try {
            localStorage.setItem('personnel_table_columns_v1', JSON.stringify(newCols));
        } catch (e) {
            console.error('Failed to save column settings', e);
        }
    };

    const toggleColumn = (colKey) => {
        const next = { ...visibleColumns, [colKey]: !visibleColumns[colKey] };
        updateVisibleColumns(next);
    };

    const applyPreset = (presetKey) => {
        if (PRESETS[presetKey]) {
            updateVisibleColumns(PRESETS[presetKey].columns);
        }
    };

    const isPresetActive = (presetKey) => {
        const target = PRESETS[presetKey]?.columns;
        if (!target) return false;
        const targetKeys = Object.keys(target).filter(k => target[k]);
        const activeKeys = Object.keys(visibleColumns).filter(k => visibleColumns[k]);
        if (targetKeys.length !== activeKeys.length) return false;
        return targetKeys.every(k => visibleColumns[k]);
    };

    const toggleGroup = (groupName, enable) => {
        const next = { ...visibleColumns };
        COLUMN_CONFIG.filter(c => c.group === groupName).forEach(c => {
            next[c.key] = enable;
        });
        updateVisibleColumns(next);
    };

    const selectAllColumns = () => {
        const next = {};
        COLUMN_CONFIG.forEach(c => { next[c.key] = true; });
        updateVisibleColumns(next);
    };

    const deselectAllColumns = () => {
        updateVisibleColumns({});
    };

    const resetDefaultColumns = () => {
        updateVisibleColumns(DEFAULT_COLUMNS);
    };

    const activeColumnCount = Object.values(visibleColumns).filter(Boolean).length;

    // Selected Officer for Single Actions
    const [activeOfficer, setActiveOfficer] = useState(null);
    const [officerMovements, setOfficerMovements] = useState([]);
    const [loadingMovements, setLoadingMovements] = useState(false);

    // All Contingent Movements Log
    const [allMovements, setAllMovements] = useState([]);
    const [movementsPagination, setMovementsPagination] = useState({ current_page: 1, total: 0, last_page: 1 });
    const [movementsLoading, setMovementsLoading] = useState(false);

    // Edit Movement Modal State
    const [isEditMovementModalOpen, setIsEditMovementModalOpen] = useState(false);
    const [selectedMovement, setSelectedMovement] = useState(null);
    const [movementEditForm, setMovementEditForm] = useState({
        movement_date: '',
        order_reference: '',
        notes: ''
    });

    // Batch Estrella Movement Date State
    const [isBatchDateModalOpen, setIsBatchDateModalOpen] = useState(false);
    const [batchDateForm, setBatchDateForm] = useState({
        movement_date: '2026-09-22',
        order_reference: 'Chalk 1',
        notes: 'Advance Team batch deployment to Estrella UN HQ'
    });

    const [saving, setSaving] = useState(false);
    const { showAlert, showConfirm } = useAlert();

    // Batch Form State
    const initialBatchForm = {
        contingent_party: 'Advance Team',
        deployment_status: 'Arrived in Haiti',
        arrival_date: '2026-09-15',
        current_location: 'Estrella UN HQ',
        operational_stage: 'Base Operations',
        record_movement: true,
        movement_type: 'Advance Team Deployment',
        notes: ''
    };
    const [batchForm, setBatchForm] = useState(initialBatchForm);

    // Single Relocate Form State
    const initialRelocateForm = {
        to_location: 'Estrella UN HQ',
        movement_date: new Date().toISOString().split('T')[0],
        movement_type: 'Relocation Transfer',
        operational_stage: 'Base Operations',
        order_reference: '',
        notes: ''
    };
    const [relocateForm, setRelocateForm] = useState(initialRelocateForm);

    const fetchData = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const [officersRes, statsRes] = await Promise.all([
                api.get(`/officers${searchQuery ? `?search=${searchQuery}` : ''}`),
                api.get('/officers/stats/deployment').catch(() => ({ data: null }))
            ]);
            setOfficers(officersRes.data || []);
            if (statsRes && statsRes.data) {
                setStats(statsRes.data);
            }
        } catch (e) {
            console.error('Failed to fetch personnel data', e);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const fetchAllMovements = async (page = 1) => {
        setMovementsLoading(true);
        try {
            const res = await api.get(`/officers/movements/all?page=${page}`);
            setAllMovements(res.data?.data || []);
            setMovementsPagination({
                current_page: res.data?.current_page || 1,
                total: res.data?.total || 0,
                last_page: res.data?.last_page || 1
            });
        } catch (e) {
            console.error('Failed to load contingent movements', e);
        } finally {
            setMovementsLoading(false);
        }
    };

    useEffect(() => {
        fetchData(true);
        const interval = setInterval(() => {
            fetchData(false);
        }, 12000);
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchQuery]);

    useEffect(() => {
        if (activeTab === 'movements_log') {
            fetchAllMovements(1);
        }
    }, [activeTab]);

    const handleDelete = (id) => {
        showConfirm('Are you sure you want to terminate this record? This action cannot be undone.', async () => {
            try {
                await api.delete(`/officers/${id}`);
                fetchData(false);
                showAlert('Personnel record terminated.', 'success');
            } catch (e) {
                showAlert('Failed to delete personnel record.', 'error');
            }
        });
    };

    const handleToggleStatus = async (id, currentStatus) => {
        const action = currentStatus ? 'deactivate' : 'activate';
        showConfirm(`Are you sure you want to ${action} this officer?`, async () => {
            try {
                await api.patch(`/officers/${id}/toggle-status`);
                fetchData(false);
                showAlert(`Officer ${action}d successfully.`, 'success');
            } catch (e) {
                showAlert(`Failed to ${action} officer.`, 'error');
            }
        });
    };

    // Open Single Officer Relocate Modal
    const openRelocateModal = (officer) => {
        setActiveOfficer(officer);
        // Default destination logic based on where they currently are
        let nextLoc = 'Estrella UN HQ';
        let nextStage = 'Base Operations';
        if (officer.current_location === 'Port-au-Prince') {
            nextLoc = 'Estrella UN HQ';
            nextStage = 'Base Operations';
        } else if (officer.current_location === 'Estrella UN HQ') {
            nextLoc = 'Gonaïves';
            nextStage = 'Forward Detachment';
        }

        setRelocateForm({
            to_location: nextLoc,
            movement_date: new Date().toISOString().split('T')[0],
            movement_type: 'Relocation Transfer',
            operational_stage: nextStage,
            order_reference: '',
            notes: `Transfer from ${officer.current_location || 'Sri Lanka'} to ${nextLoc}`
        });
        setIsRelocateModalOpen(true);
    };

    // Submit Single Officer Relocation
    const handleRelocateSubmit = async (e) => {
        e.preventDefault();
        if (!activeOfficer) return;
        setSaving(true);
        try {
            const res = await api.post(`/officers/${activeOfficer.id}/relocate`, relocateForm);
            showAlert(res.data?.message || 'Officer transferred successfully!', 'success');
            setIsRelocateModalOpen(false);
            setActiveOfficer(null);
            fetchData(false);
            if (activeTab === 'movements_log') fetchAllMovements(movementsPagination.current_page);
        } catch (err) {
            showAlert(err.response?.data?.message || 'Failed to transfer officer location.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Open Single Officer History Modal
    const openHistoryModal = async (officer) => {
        setActiveOfficer(officer);
        setIsHistoryModalOpen(true);
        setLoadingMovements(true);
        try {
            const res = await api.get(`/officers/${officer.id}/movements`);
            setOfficerMovements(res.data || []);
        } catch (err) {
            console.error('Failed to fetch movement history', err);
            setOfficerMovements([]);
        } finally {
            setLoadingMovements(false);
        }
    };

    // Handle Bulk Deployment Submit
    const handleBatchSubmit = async (e) => {
        e.preventDefault();
        if (selectedIds.length === 0) {
            showAlert('Please select at least one officer to update.', 'warning');
            return;
        }

        setSaving(true);
        try {
            const res = await api.post('/officers/batch-deployment', {
                officer_ids: selectedIds,
                ...batchForm
            });
            showAlert(res.data?.message || `Successfully updated ${selectedIds.length} officers!`, 'success');
            setIsBatchModalOpen(false);
            setSelectedIds([]);
            fetchData(false);
            if (activeTab === 'movements_log') fetchAllMovements(1);
        } catch (err) {
            showAlert(err.response?.data?.message || 'Failed to apply batch deployment.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Instant 1-Click Dropdown Change for a Single Officer
    const handleQuickPartyChange = async (officer, newParty) => {
        setQuickUpdatingId(officer.id);
        const oldParty = officer.contingent_party || 'Main Body';
        const isNowAdvance = (newParty === 'Advance Team');
        
        // Optimistic UI update
        setOfficers(prev => prev.map(o => {
            if (o.id !== officer.id) return o;
            return {
                ...o,
                contingent_party: newParty,
                deployment_status: isNowAdvance ? 'Arrived in Haiti' : 'Pending Arrival',
                current_location: isNowAdvance 
                    ? (o.current_location && o.current_location !== 'Sri Lanka (Home Base)' ? o.current_location : 'Estrella UN HQ')
                    : 'Sri Lanka (Home Base)',
                operational_stage: isNowAdvance
                    ? (o.operational_stage && o.operational_stage !== 'Awaiting Deployment' ? o.operational_stage : 'Base Operations')
                    : 'Awaiting Deployment',
                arrival_date: isNowAdvance ? (o.arrival_date || '2026-09-15') : null
            };
        }));

        try {
            const res = await api.patch(`/officers/${officer.id}/party`, {
                contingent_party: newParty
            });
            showAlert(res.data?.message || `Officer marked as ${newParty}!`, 'success');
            api.get('/officers/stats/deployment').then(r => setStats(r.data)).catch(() => {});
        } catch (err) {
            setOfficers(prev => prev.map(o => o.id === officer.id ? { ...o, contingent_party: oldParty } : o));
            showAlert(err.response?.data?.message || 'Failed to update contingent party.', 'error');
        } finally {
            setQuickUpdatingId(null);
        }
    };

    // Instant Batch Party Assignment (Advance Team or Main Body)
    const handleQuickBatchParty = async (party) => {
        if (selectedIds.length === 0) return;
        const isAdv = (party === 'Advance Team');
        setSaving(true);
        try {
            const res = await api.post('/officers/batch-deployment', {
                officer_ids: selectedIds,
                contingent_party: party,
                deployment_status: isAdv ? 'Arrived in Haiti' : 'Pending Arrival',
                arrival_date: isAdv ? '2026-09-15' : null,
                current_location: isAdv ? 'Estrella UN HQ' : 'Sri Lanka (Home Base)',
                operational_stage: isAdv ? 'Base Operations' : 'Awaiting Deployment',
                record_movement: isAdv,
                movement_type: isAdv ? 'Advance Team Deployment' : 'Reassigned to Main Body',
                notes: isAdv ? 'Assigned to Advance Team' : 'Reassigned to Main Body'
            });
            showAlert(res.data?.message || `Successfully marked ${selectedIds.length} officers as ${party}!`, 'success');
            setSelectedIds([]);
            fetchData(false);
        } catch (err) {
            showAlert(err.response?.data?.message || `Failed to mark officers as ${party}.`, 'error');
        } finally {
            setSaving(false);
        }
    };

    // Open Single Movement Edit Modal
    const openEditMovementModal = (m) => {
        setSelectedMovement(m);
        setMovementEditForm({
            movement_date: m.movement_date ? String(m.movement_date).split('T')[0] : '2026-09-22',
            order_reference: m.order_reference || '',
            notes: m.notes || ''
        });
        setIsEditMovementModalOpen(true);
    };

    // Save Single Movement Changes
    const handleEditMovementSubmit = async (e) => {
        if (e) e.preventDefault();
        if (!selectedMovement) return;
        setSaving(true);
        try {
            const res = await api.patch(`/officers/movements/${selectedMovement.id}`, movementEditForm);
            showAlert(res.data?.message || 'Movement record updated successfully!', 'success');
            setIsEditMovementModalOpen(false);
            fetchAllMovements(movementsPagination.current_page);
            if (activeOfficer) {
                api.get(`/officers/${activeOfficer.id}/movements`).then(r => setOfficerMovements(r.data || [])).catch(() => {});
            }
        } catch (err) {
            showAlert(err.response?.data?.message || 'Failed to update movement record.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Save Batch Estrella Movement Date Changes
    const handleBatchDateSubmit = async (e) => {
        if (e) e.preventDefault();
        if (selectedIds.length === 0) return;
        setSaving(true);
        try {
            const res = await api.post('/officers/movements/batch-update-date', {
                officer_ids: selectedIds,
                from_location: 'Port-au-Prince',
                to_location: 'Estrella UN HQ',
                ...batchDateForm
            });
            showAlert(res.data?.message || `Updated Estrella arrival date for ${selectedIds.length} officers!`, 'success');
            setIsBatchDateModalOpen(false);
            setSelectedIds([]);
            fetchData(false);
            if (activeTab === 'movements_log') fetchAllMovements(1);
        } catch (err) {
            showAlert(err.response?.data?.message || 'Failed to update batch movement dates.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Selection Handlers
    const toggleSelectOfficer = (id) => {
        setSelectedIds(prev => 
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const selectAllOnCurrentPage = () => {
        const pageIds = paginatedOfficers.map(o => o.id);
        const allSelected = pageIds.every(id => selectedIds.includes(id));
        if (allSelected) {
            setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)));
        } else {
            setSelectedIds(prev => Array.from(new Set([...prev, ...pageIds])));
        }
    };

    const selectAllFiltered = () => {
        const allIds = filteredOfficers.map(o => o.id);
        setSelectedIds(allIds);
    };

    const clearSelection = () => {
        setSelectedIds([]);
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
        'Women Sub Inspector': 'Women Sub Inspector',
        'Women Sub Inspector of Police': 'Women Sub Inspector of Police',
        'WCI': 'Women Chief Inspector (WCI)',
        'Women Chief Inspector': 'Women Chief Inspector',
        'Women Chief Inspector of Police': 'Women Chief Inspector of Police',
        'WIP': 'Women Inspector of Police (WIP)',
        'Women Inspector of Police': 'Women Inspector of Police',
        'PSD': 'Police Sergeant Driver (PSD)',
        'Police Sergeant Driver': 'Police Sergeant Driver',
        'PCD': 'Police Constable Driver (PCD)',
        'Police Constable Driver': 'Police Constable Driver',
        'SM': 'Sergeant Major (SM)',
        'SMD': 'Sergeant Major Driver (SMD)',
        'Sergeant Major Driver': 'Sergeant Major Driver',
        'Technical Police Sergeant': 'Technical Police Sergeant',
        'DR/ASP': 'Medical Officer (DR/ASP)',
    };

    // Filtering logic
    const filteredOfficers = officers.filter(officer => {
        // Tab Filters
        if (activeTab === 'advance' && officer.contingent_party !== 'Advance Team') return false;
        if (activeTab === 'main_body' && officer.contingent_party === 'Advance Team') return false;
        if (activeTab === 'port_au_prince' && officer.current_location !== 'Port-au-Prince') return false;
        if (activeTab === 'estrella' && officer.current_location !== 'Estrella UN HQ') return false;
        if (activeTab === 'gonaiwes' && officer.current_location !== 'Gonaïves') return false;

        // Custom Filters
        if (filterRank) {
            const orank = (officer.rank || '').toLowerCase().trim();
            const frankRaw = filterRank.toLowerCase().trim();
            const rankAlias = {
                'women chief inspector of police': 'wci',
                'women inspector of police': 'wip',
                'women sub inspector of police': 'wsi',
                'women police sergeant': 'wps',
                'women police constable': 'wpc',
            };
            const frankCode = frankRaw.match(/\(([^)]+)\)/)?.[1] || rankAlias[frankRaw] || frankRaw;
            const mapped = (rankMap[officer.rank] || '').toLowerCase().trim();
            if (orank !== frankRaw && orank !== frankCode && mapped !== frankRaw && mapped !== frankCode) return false;
        }
        if (filterStatus === 'on_leave' && !officer.on_leave) return false;
        if (filterStatus === 'active' && (officer.on_leave || officer.is_active === false)) return false;
        if (filterStatus === 'inactive' && officer.is_active !== false) return false;
        if (filterUnit && officer.unit !== filterUnit) return false;
        if (filterBloodGroup && officer.blood_group !== filterBloodGroup) return false;
        if (filterLocation && officer.current_location !== filterLocation) return false;
        if (filterParty === 'advance' && officer.contingent_party !== 'Advance Team') return false;
        if (filterParty === 'main_body' && officer.contingent_party === 'Advance Team') return false;

        return true;
    }).sort((a, b) => b.id - a.id);

    // Reset pagination to page 1 when any filter or search changes
    const filterKey = `${searchQuery}|${activeTab}|${filterParty}|${filterRank}|${filterStatus}|${filterUnit}|${filterBloodGroup}|${filterLocation}`;
    useEffect(() => {
        setCurrentPage(1);
    }, [filterKey]);

    const paginatedOfficers = filteredOfficers.slice((currentPage - 1) * 10, currentPage * 10);

    const getNameWithInitials = (fullName) => {
        if (!fullName) return '';
        const parts = fullName.trim().split(/\s+/);
        if (parts.length === 1) return parts[0];
        const lastName = parts.pop();
        const initials = parts.map(part => part.charAt(0).toUpperCase() + '.').join(' ');
        return `${initials} ${lastName}`;
    };

    // Location Badge Helper
    const getLocationBadge = (location, stage) => {
        if (location === 'Port-au-Prince') {
            return (
                <div className="flex flex-col">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20 w-fit">
                        <MapPin size={11} className="text-amber-400" /> Port-au-Prince
                    </span>
                    <span className="text-[10px] text-amber-400/80 mt-0.5 ml-1 font-medium">
                        {stage || 'Induction Training'}
                    </span>
                </div>
            );
        }
        if (location === 'Estrella UN HQ') {
            return (
                <div className="flex flex-col">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 w-fit">
                        <Building2 size={11} className="text-cyan-400" /> Estrella UN HQ
                    </span>
                    <span className="text-[10px] text-cyan-400/80 mt-0.5 ml-1 font-medium">
                        {stage || 'Base Operations'}
                    </span>
                </div>
            );
        }
        if (location === 'Gonaïves') {
            return (
                <div className="flex flex-col">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-fuchsia-500/10 text-fuchsia-300 border border-fuchsia-500/20 w-fit">
                        <Compass size={11} className="text-fuchsia-400" /> Gonaïves
                    </span>
                    <span className="text-[10px] text-fuchsia-400/80 mt-0.5 ml-1 font-medium">
                        {stage || 'Forward Detachment'}
                    </span>
                </div>
            );
        }
        return (
            <div className="flex flex-col">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700 w-fit">
                    <MapPin size={10} className="text-slate-500" /> {location || 'Sri Lanka (Home Base)'}
                </span>
                <span className="text-[9px] text-slate-500 mt-0.5 ml-1">
                    {stage || 'Awaiting Deployment'}
                </span>
            </div>
        );
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-700 relative pb-20">
            
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel rounded-3xl p-6 md:px-8 border-b-0 border-r-0">
                <div>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600/30 to-indigo-600/20 border border-blue-500/30 flex items-center justify-center shadow-lg shadow-blue-500/20">
                            <Users size={20} className="text-blue-400" />
                        </div>
                        <div>
                            <h1 className="text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-slate-400 tracking-tight">
                                Personnel Registry & Mission Deployments
                            </h1>
                            <p className="text-[11px] font-semibold tracking-[0.2em] text-slate-500 uppercase mt-1">
                                Contingent Roster • Advance Team • Haiti Deployments • Movement Tracking
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                    <button 
                        onClick={() => {
                            if (activeTab === 'movements_log') {
                                setActiveTab('all');
                            } else {
                                setActiveTab('movements_log');
                            }
                        }}
                        className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all flex items-center gap-2 ${
                            activeTab === 'movements_log'
                            ? 'bg-purple-600 text-white border-purple-500 shadow-lg shadow-purple-600/30'
                            : 'bg-purple-600/10 hover:bg-purple-600/20 text-purple-300 border-purple-500/30'
                        }`}
                    >
                        <History size={14} />
                        {activeTab === 'movements_log' ? 'Back to Roster' : 'Mission Movement Log'}
                    </button>

                    <Link 
                        href="/personnel/register"
                        className="glass-button px-5 py-2.5 rounded-xl font-bold tracking-wider text-xs uppercase flex items-center gap-2 text-blue-400 border-blue-500/30 hover:text-white"
                    >
                        <Plus size={14} strokeWidth={2.5} /> Register Officer
                    </Link>
                </div>
            </div>

            {/* Top Situational KPI Ribbon */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {/* 1. Total Contingent */}
                <div 
                    onClick={() => setActiveTab('all')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        activeTab === 'all' 
                        ? 'bg-blue-600/20 border-blue-500 shadow-lg shadow-blue-500/20' 
                        : 'bg-black/40 border-white/5 hover:border-white/10 hover:bg-white/[0.02]'
                    }`}
                >
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
                        <span>Total Contingent</span>
                        <Users size={14} className="text-blue-400" />
                    </div>
                    <div className="text-2xl font-black text-white mt-1">
                        {stats?.total || officers.length}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Full Mission Nominal Roll</div>
                </div>

                {/* 2. Advance Team */}
                <div 
                    onClick={() => setActiveTab('advance')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        activeTab === 'advance' 
                        ? 'bg-amber-600/20 border-amber-500 shadow-lg shadow-amber-500/20' 
                        : 'bg-black/40 border-white/5 hover:border-white/10 hover:bg-white/[0.02]'
                    }`}
                >
                    <div className="text-[10px] font-bold text-amber-400 uppercase tracking-widest flex items-center justify-between">
                        <span>Advance Team</span>
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                    </div>
                    <div className="text-2xl font-black text-amber-300 mt-1">
                        {stats?.advance_team || officers.filter(o => o.contingent_party === 'Advance Team').length}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-semibold mt-1">Arrived in Haiti</div>
                </div>

                {/* 3. Main Body */}
                <div 
                    onClick={() => setActiveTab('main_body')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        activeTab === 'main_body' 
                        ? 'bg-indigo-600/20 border-indigo-500 shadow-lg shadow-indigo-500/20' 
                        : 'bg-black/40 border-white/5 hover:border-white/10 hover:bg-white/[0.02]'
                    }`}
                >
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
                        <span>Main Body</span>
                        <Shield size={14} className="text-indigo-400" />
                    </div>
                    <div className="text-2xl font-black text-slate-300 mt-1">
                        {stats?.main_body || officers.filter(o => o.contingent_party !== 'Advance Team').length}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Pending Arrival (SL)</div>
                </div>

                {/* 4. Port-au-Prince */}
                <div 
                    onClick={() => setActiveTab('port_au_prince')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        activeTab === 'port_au_prince' 
                        ? 'bg-amber-600/20 border-amber-500 shadow-lg shadow-amber-500/20' 
                        : 'bg-black/40 border-white/5 hover:border-white/10 hover:bg-white/[0.02]'
                    }`}
                >
                    <div className="text-[10px] font-bold text-amber-400 uppercase tracking-widest flex items-center justify-between">
                        <span>Port-au-Prince</span>
                        <MapPin size={14} className="text-amber-400" />
                    </div>
                    <div className="text-2xl font-black text-white mt-1">
                        {stats?.locations?.['Port-au-Prince'] ?? officers.filter(o => o.current_location === 'Port-au-Prince').length}
                    </div>
                    <div className="text-[10px] text-amber-400/80 mt-1">Induction Training</div>
                </div>

                {/* 5. Estrella UN HQ */}
                <div 
                    onClick={() => setActiveTab('estrella')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        activeTab === 'estrella' 
                        ? 'bg-cyan-600/20 border-cyan-500 shadow-lg shadow-cyan-500/20' 
                        : 'bg-black/40 border-white/5 hover:border-white/10 hover:bg-white/[0.02]'
                    }`}
                >
                    <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest flex items-center justify-between">
                        <span>Estrella UN HQ</span>
                        <Building2 size={14} className="text-cyan-400" />
                    </div>
                    <div className="text-2xl font-black text-white mt-1">
                        {stats?.locations?.['Estrella UN HQ'] ?? officers.filter(o => o.current_location === 'Estrella UN HQ').length}
                    </div>
                    <div className="text-[10px] text-cyan-400/80 mt-1">Base Operations</div>
                </div>

                {/* 6. Gonaïves */}
                <div 
                    onClick={() => setActiveTab('gonaiwes')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        activeTab === 'gonaiwes' 
                        ? 'bg-fuchsia-600/20 border-fuchsia-500 shadow-lg shadow-fuchsia-500/20' 
                        : 'bg-black/40 border-white/5 hover:border-white/10 hover:bg-white/[0.02]'
                    }`}
                >
                    <div className="text-[10px] font-bold text-fuchsia-400 uppercase tracking-widest flex items-center justify-between">
                        <span>Gonaïves</span>
                        <Compass size={14} className="text-fuchsia-400" />
                    </div>
                    <div className="text-2xl font-black text-white mt-1">
                        {stats?.locations?.['Gonaïves'] ?? officers.filter(o => o.current_location === 'Gonaïves').length}
                    </div>
                    <div className="text-[10px] text-fuchsia-400/80 mt-1">Forward Detachment</div>
                </div>
            </div>

            {/* If Contingent Movements Log Tab is Active */}
            {activeTab === 'movements_log' ? (
                <div className="glass-panel rounded-3xl p-6 border border-white/5 space-y-4">
                    <div className="flex items-center justify-between border-b border-white/10 pb-4">
                        <div>
                            <h2 className="text-lg font-bold text-white flex items-center gap-2">
                                <History size={18} className="text-purple-400" />
                                Contingent Movement & Relocation Log
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Real-time chronological audit trail of all officer relocations between Haiti mission stations.
                            </p>
                        </div>
                        <button 
                            onClick={() => fetchAllMovements(movementsPagination.current_page)}
                            className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 text-slate-300 transition-colors"
                        >
                            Refresh Log
                        </button>
                    </div>

                    {movementsLoading ? (
                        <div className="py-20 flex justify-center">
                            <Loader2 className="animate-spin text-purple-400" size={32} />
                        </div>
                    ) : allMovements.length === 0 ? (
                        <div className="py-16 text-center text-slate-400">
                            <History size={32} className="mx-auto text-slate-600 mb-2" />
                            <div className="font-bold text-white">No Movement Records Found</div>
                            <p className="text-xs text-slate-500 mt-1">
                                Use the "Batch Deployment" or "Transfer Station" actions in the roster to assign initial stations and transfers.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="border-b border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-500">
                                            <th className="py-3 px-4">Effective Date</th>
                                            <th className="py-3 px-4">Officer Details</th>
                                            <th className="py-3 px-4">Movement Route</th>
                                            <th className="py-3 px-4">Operational Stage</th>
                                            <th className="py-3 px-4">Type / Order Ref</th>
                                            <th className="py-3 px-4">Notes</th>
                                            <th className="py-3 px-4 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5 text-slate-300">
                                        {allMovements.map(m => (
                                            <tr key={m.id} className="hover:bg-white/[0.02]">
                                                <td className="py-3 px-4 font-mono text-purple-400 font-bold whitespace-nowrap">
                                                    {m.movement_date ? String(m.movement_date).split('T')[0] : 'N/A'}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="font-bold text-white">{m.officer?.name || 'N/A'}</div>
                                                    <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                                                        <span className="text-amber-400 font-semibold">{m.officer?.rank}</span>
                                                        {m.officer?.rg_number && (
                                                            <>
                                                                <span>•</span>
                                                                <span className="font-mono text-sky-400">RG: {m.officer.rg_number}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-slate-400">{m.from_location || 'Sri Lanka'}</span>
                                                        <ArrowRight size={12} className="text-purple-400" />
                                                        <span className="font-bold text-white">{m.to_location}</span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/5 text-slate-200">
                                                        {m.operational_stage || 'General'}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="font-medium text-slate-300">{m.movement_type || 'Transfer'}</div>
                                                    {m.order_reference && (
                                                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">Ref: {m.order_reference}</div>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-slate-400 max-w-xs truncate">
                                                    {m.notes || '-'}
                                                </td>
                                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                                    <button
                                                        onClick={() => openEditMovementModal(m)}
                                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 transition-all inline-flex items-center gap-1.5"
                                                        title="Edit movement date and details"
                                                    >
                                                        <Calendar size={12} /> Edit Date
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Movement Log Pagination */}
                            {movementsPagination.last_page > 1 && (
                                <div className="p-4 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
                                    <div className="text-xs text-slate-400">
                                        Showing Page <span className="font-bold text-white">{movementsPagination.current_page}</span> of <span className="font-bold text-white">{movementsPagination.last_page}</span> ({movementsPagination.total} total movement milestones)
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            disabled={movementsPagination.current_page <= 1}
                                            onClick={() => fetchAllMovements(movementsPagination.current_page - 1)}
                                            className="px-3 py-1.5 rounded-xl text-xs font-bold uppercase bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-white transition-colors"
                                        >
                                            Previous
                                        </button>
                                        <span className="text-xs font-mono text-purple-400 px-2 font-bold">
                                            {movementsPagination.current_page} / {movementsPagination.last_page}
                                        </span>
                                        <button
                                            disabled={movementsPagination.current_page >= movementsPagination.last_page}
                                            onClick={() => fetchAllMovements(movementsPagination.current_page + 1)}
                                            className="px-3 py-1.5 rounded-xl text-xs font-bold uppercase bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-white transition-colors"
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            ) : (
                <>
                    {/* Filter and Search Bar */}
                    <div className="glass-panel rounded-3xl relative overflow-hidden border-blue-500/10 transition-all duration-300">
                        {/* Tab Switcher Pills */}
                        <div className="px-6 pt-5 pb-3 border-b border-white/5 flex items-center gap-2 overflow-x-auto custom-scrollbar">
                            <button
                                onClick={() => setActiveTab('all')}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                                    activeTab === 'all'
                                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                All Personnel ({stats?.total || officers.length})
                            </button>
                            <button
                                onClick={() => setActiveTab('advance')}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                    activeTab === 'advance'
                                    ? 'bg-amber-500 text-black font-black shadow-md shadow-amber-500/30'
                                    : 'text-amber-400/80 hover:text-amber-300 hover:bg-amber-500/10'
                                }`}
                            >
                                ⚡ Advance Team ({stats?.advance_team || officers.filter(o => o.contingent_party === 'Advance Team').length})
                            </button>
                            <button
                                onClick={() => setActiveTab('main_body')}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                    activeTab === 'main_body'
                                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                🛡️ Main Body ({stats?.main_body || officers.filter(o => o.contingent_party !== 'Advance Team').length})
                            </button>
                            <button
                                onClick={() => setActiveTab('port_au_prince')}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                    activeTab === 'port_au_prince'
                                    ? 'bg-amber-600/30 text-amber-300 border border-amber-500/50'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                📍 Port-au-Prince ({stats?.locations?.['Port-au-Prince'] ?? officers.filter(o => o.current_location === 'Port-au-Prince').length})
                            </button>
                            <button
                                onClick={() => setActiveTab('estrella')}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                    activeTab === 'estrella'
                                    ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/50'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                🏢 Estrella UN HQ ({stats?.locations?.['Estrella UN HQ'] ?? officers.filter(o => o.current_location === 'Estrella UN HQ').length})
                            </button>
                            <button
                                onClick={() => setActiveTab('gonaiwes')}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                    activeTab === 'gonaiwes'
                                    ? 'bg-fuchsia-600/30 text-fuchsia-300 border border-fuchsia-500/50'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                🚨 Gonaïves ({stats?.locations?.['Gonaïves'] ?? officers.filter(o => o.current_location === 'Gonaïves').length})
                            </button>
                        </div>

                        {/* Search Bar */}
                        <div className="p-4 md:p-6 flex flex-col lg:flex-row gap-4 relative z-10">
                            <div className="relative flex-1">
                                <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-500">
                                    <Search size={16} strokeWidth={2} />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search by Name, GSF ID (e.g. P-0001), Service Number, Passport, Station..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-12 pr-4 py-3.5 bg-black/40 border border-white/5 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 transition-all text-sm tracking-wide shadow-inner"
                                />
                            </div>
                            
                            <button 
                                onClick={() => setShowFilters(!showFilters)}
                                className={`px-6 py-3.5 rounded-2xl border flex items-center justify-center gap-2 transition-all duration-300 font-bold tracking-widest text-xs uppercase ${
                                    showFilters 
                                    ? 'bg-blue-500/20 border-blue-500/50 text-blue-400 shadow-[inset_0_0_20px_rgba(59,130,246,0.2)]' 
                                    : 'bg-black/40 border-white/5 text-slate-400 hover:text-white hover:border-white/20 hover:bg-white/[0.02]'
                                }`}
                            >
                                <Filter size={14} /> 
                                Filters {Object.values({filterParty, filterRank, filterStatus, filterUnit, filterBloodGroup, filterLocation}).filter(Boolean).length > 0 && (
                                    <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] ml-1">
                                        {Object.values({filterParty, filterRank, filterStatus, filterUnit, filterBloodGroup, filterLocation}).filter(Boolean).length}
                                    </span>
                                )}
                            </button>

                            {/* Customize Columns Button */}
                            <button 
                                onClick={() => setIsColumnModalOpen(true)}
                                className="px-5 py-3.5 rounded-2xl border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 hover:text-white flex items-center justify-center gap-2 transition-all duration-300 font-bold tracking-widest text-xs uppercase cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.15)] shrink-0"
                                title="Customize table columns (Personal info, Camp data, Transfer history)"
                            >
                                <Columns3 size={15} className="text-purple-400" />
                                <span>Columns</span>
                                <span className="px-2 py-0.5 rounded-full bg-purple-500/30 text-purple-200 text-[10px] font-mono font-black ml-0.5">
                                    {activeColumnCount}
                                </span>
                            </button>
                        </div>

                        {/* Expandable Filter Panel */}
                        <div className={`transition-all duration-500 ease-in-out ${showFilters ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'} overflow-hidden bg-black/20 border-t border-white/5`}>
                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Contingent Party</label>
                                    <div className="relative">
                                        <select 
                                            value={filterParty} 
                                            onChange={(e) => setFilterParty(e.target.value)}
                                            className="w-full pl-4 pr-10 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:outline-none focus:border-blue-500/50 transition-all text-xs appearance-none cursor-pointer font-bold tracking-widest uppercase text-slate-400 hover:text-white"
                                        >
                                            <option value="">All Parties</option>
                                            <option value="advance">⚡ Advance Team</option>
                                            <option value="main_body">🛡️ Main Body</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Station Location</label>
                                    <div className="relative">
                                        <select 
                                            value={filterLocation} 
                                            onChange={(e) => setFilterLocation(e.target.value)}
                                            className="w-full pl-4 pr-10 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:outline-none focus:border-blue-500/50 transition-all text-xs appearance-none cursor-pointer font-bold tracking-widest uppercase text-slate-400 hover:text-white"
                                        >
                                            <option value="">All Locations</option>
                                            <option value="Port-au-Prince">Port-au-Prince</option>
                                            <option value="Estrella UN HQ">Estrella UN HQ</option>
                                            <option value="Gonaïves">Gonaïves</option>
                                            <option value="Sri Lanka (Home Base)">Sri Lanka (Home Base)</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Unit</label>
                                    <div className="relative">
                                        <select 
                                            value={filterUnit} 
                                            onChange={(e) => setFilterUnit(e.target.value)}
                                            className="w-full pl-4 pr-10 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:outline-none focus:border-blue-500/50 transition-all text-xs appearance-none cursor-pointer font-bold tracking-widest uppercase text-slate-400 hover:text-white"
                                        >
                                            <option value="">All Units</option>
                                            <option value="FPU">FPU</option>
                                            <option value="SWAT">SWAT</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Rank</label>
                                    <div className="relative">
                                        <select 
                                            value={filterRank} 
                                            onChange={(e) => setFilterRank(e.target.value)}
                                            className="w-full pl-4 pr-10 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:outline-none focus:border-blue-500/50 transition-all text-xs appearance-none cursor-pointer font-bold tracking-widest uppercase text-slate-400 hover:text-white"
                                        >
                                            <option value="">All Ranks</option>
                                            <option value="SSP">SSP</option>
                                            <option value="SP">SP</option>
                                            <option value="ASP">ASP</option>
                                            <option value="CI">CI</option>
                                            <option value="IP">IP</option>
                                            <option value="SI">SI</option>
                                            <option value="PS">PS</option>
                                            <option value="PC">PC</option>
                                            <option value="Women Chief Inspector of Police">Women Chief Inspector of Police (WCI)</option>
                                            <option value="Women Inspector of Police">Women Inspector of Police (WIP)</option>
                                            <option value="Women Sub Inspector of Police">Women Sub Inspector of Police (WSI)</option>
                                            <option value="Women Police Sergeant">Women Police Sergeant (WPS)</option>
                                            <option value="Women Police Constable">Women Police Constable (WPC)</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Status</label>
                                    <div className="relative">
                                        <select 
                                            value={filterStatus} 
                                            onChange={(e) => setFilterStatus(e.target.value)}
                                            className="w-full pl-4 pr-10 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:outline-none focus:border-blue-500/50 transition-all text-xs appearance-none cursor-pointer font-bold tracking-widest uppercase text-slate-400 hover:text-white"
                                        >
                                            <option value="">All Status</option>
                                            <option value="active">Active</option>
                                            <option value="on_leave">On Leave</option>
                                            <option value="inactive">Inactive</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Blood Group</label>
                                    <div className="relative">
                                        <select 
                                            value={filterBloodGroup} 
                                            onChange={(e) => setFilterBloodGroup(e.target.value)}
                                            className="w-full pl-4 pr-10 py-3 bg-black/40 border border-white/5 rounded-xl text-white focus:outline-none focus:border-blue-500/50 transition-all text-xs appearance-none cursor-pointer font-bold tracking-widest uppercase text-slate-400 hover:text-white"
                                        >
                                            <option value="">All Types</option>
                                            <option value="A+">A+</option>
                                            <option value="A-">A-</option>
                                            <option value="B+">B+</option>
                                            <option value="B-">B-</option>
                                            <option value="O+">O+</option>
                                            <option value="O-">O-</option>
                                            <option value="AB+">AB+</option>
                                            <option value="AB-">AB-</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                    </div>
                                </div>
                            </div>
                            
                            <div className="px-6 py-4 border-t border-white/5 flex justify-end">
                                <button 
                                    onClick={() => {
                                        setFilterParty('');
                                        setFilterLocation('');
                                        setFilterUnit('');
                                        setFilterRank('');
                                        setFilterStatus('');
                                        setFilterBloodGroup('');
                                    }}
                                    className="text-[10px] font-bold tracking-[0.2em] text-slate-500 hover:text-white uppercase transition-colors"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        </div>

                        {/* Quick Column Presets Bar */}
                        <div className="px-6 py-3 bg-black/30 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1 shrink-0 mr-1">
                                    <SlidersHorizontal size={13} className="text-purple-400" /> View Presets:
                                </span>
                                <button
                                    onClick={() => applyPreset('default')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                        isPresetActive('default') 
                                            ? 'bg-purple-600 text-white border-purple-500 shadow-sm shadow-purple-600/40' 
                                            : 'bg-white/5 text-slate-400 border-white/5 hover:text-white hover:bg-white/10'
                                    }`}
                                >
                                    Default Roster
                                </button>
                                <button
                                    onClick={() => applyPreset('personal_info')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 ${
                                        isPresetActive('personal_info') 
                                            ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-600/40' 
                                            : 'bg-white/5 text-slate-400 border-white/5 hover:text-white hover:bg-white/10'
                                    }`}
                                >
                                    <span>🪪 Personal Info</span>
                                </button>
                                <button
                                    onClick={() => applyPreset('camp_data')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 ${
                                        isPresetActive('camp_data') 
                                            ? 'bg-amber-600 text-white border-amber-500 shadow-sm shadow-amber-600/40' 
                                            : 'bg-white/5 text-slate-400 border-white/5 hover:text-white hover:bg-white/10'
                                    }`}
                                >
                                    <span>🏢 Camp & Station</span>
                                </button>
                                <button
                                    onClick={() => applyPreset('transfers')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 ${
                                        isPresetActive('transfers') 
                                            ? 'bg-cyan-600 text-white border-cyan-500 shadow-sm shadow-cyan-600/40' 
                                            : 'bg-white/5 text-slate-400 border-white/5 hover:text-white hover:bg-white/10'
                                    }`}
                                >
                                    <span>🔄 Transfer History</span>
                                </button>
                                <button
                                    onClick={() => applyPreset('all')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 ${
                                        isPresetActive('all') 
                                            ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-600/40' 
                                            : 'bg-white/5 text-slate-400 border-white/5 hover:text-white hover:bg-white/10'
                                    }`}
                                >
                                    <span>🌟 Master (All Fields)</span>
                                </button>
                            </div>

                            <button
                                onClick={() => setIsColumnModalOpen(true)}
                                className="px-3.5 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 hover:text-white border border-purple-500/30 flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ml-auto"
                            >
                                <Columns3 size={13} className="text-purple-400" />
                                <span>Customize Columns ({activeColumnCount})</span>
                                <ChevronDown size={13} />
                            </button>
                        </div>
                    </div>

                    {/* Floating Batch Action Toolbar */}
                    {selectedIds.length > 0 && (
                        <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-950/90 via-indigo-950/90 to-slate-900/90 border border-violet-500/40 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4 animate-in slide-in-from-bottom-3 duration-300">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-violet-600/30 border border-violet-500/40 flex items-center justify-center text-violet-300 font-bold">
                                    {selectedIds.length}
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-white flex items-center gap-2">
                                        <span>{selectedIds.length} Officer(s) Selected</span>
                                        <span className="text-xs text-violet-400">• Ready for Batch Action</span>
                                    </div>
                                    <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                                        <button onClick={selectAllFiltered} className="hover:text-white underline">
                                            Select all {filteredOfficers.length} filtered
                                        </button>
                                        <span>|</span>
                                        <button onClick={clearSelection} className="text-red-400 hover:text-red-300 underline">
                                            Deselect All
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2.5 flex-wrap">
                                <button
                                    onClick={() => handleQuickBatchParty('Advance Team')}
                                    disabled={saving}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-black shadow-lg shadow-amber-500/30 transition-all flex items-center gap-1.5 disabled:opacity-50"
                                    title="Immediately mark selected officers as Advance Team (Arrived in Haiti)"
                                >
                                    <Plane size={14} className="text-black" />
                                    Mark as Advance Team ({selectedIds.length})
                                </button>

                                <button
                                    onClick={() => handleQuickBatchParty('Main Body')}
                                    disabled={saving}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center gap-1.5 disabled:opacity-50"
                                    title="Immediately mark selected officers as Main Body (Pending Arrival in SL)"
                                >
                                    <Shield size={14} className="text-slate-400" />
                                    Mark as Main Body ({selectedIds.length})
                                </button>

                                <button
                                    onClick={() => setIsBatchDateModalOpen(true)}
                                    disabled={saving}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg shadow-cyan-600/30 transition-all flex items-center gap-1.5 disabled:opacity-50"
                                    title="Set specific Port-au-Prince to Estrella UN HQ arrival date for this batch"
                                >
                                    <Calendar size={14} />
                                    Estrella Arrival Date ({selectedIds.length})
                                </button>

                                <button
                                    onClick={() => {
                                        setIsBatchModalOpen(true);
                                    }}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-lg shadow-violet-600/30 transition-all flex items-center gap-1.5"
                                    title="Open detailed station, arrival date, and transfer order dialog"
                                >
                                    <MapPin size={14} />
                                    Custom Station / Details
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Personnel Table */}
                    {loading ? (
                        <div className="flex justify-center items-center py-20">
                            <Loader2 className="animate-spin text-blue-500" size={32} />
                        </div>
                    ) : (
                        <div className="glass-panel rounded-3xl overflow-hidden shadow-2xl border border-white/5 relative">
                            <div className="absolute inset-0 bg-gradient-to-b from-blue-900/10 to-transparent pointer-events-none"></div>
                            <div className="overflow-x-auto relative z-10 custom-scrollbar rounded-2xl border border-white/5 bg-black/20">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-black/60 border-b border-white/10">
                                            <th className="py-3.5 px-3 w-10 text-center">
                                                <button 
                                                    type="button"
                                                    onClick={selectAllOnCurrentPage}
                                                    title="Select / Deselect Page"
                                                    className="p-1 rounded text-slate-400 hover:text-white"
                                                >
                                                    {paginatedOfficers.length > 0 && paginatedOfficers.every(o => selectedIds.includes(o.id)) ? (
                                                        <CheckSquare size={16} className="text-violet-400" />
                                                    ) : (
                                                        <Square size={16} />
                                                    )}
                                                </button>
                                            </th>
                                            {/* Main Column 1: Officer Identity */}
                                            <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-slate-400 uppercase min-w-[210px]">
                                                Officer Identity
                                            </th>

                                            {/* Dynamic Columns: Personal Info */}
                                            {visibleColumns.gsf_id && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-amber-400 uppercase whitespace-nowrap">GSF ID</th>
                                            )}
                                            {visibleColumns.service_no && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-indigo-400 uppercase whitespace-nowrap">Service No</th>
                                            )}
                                            {visibleColumns.rank && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-amber-500 uppercase whitespace-nowrap">Rank</th>
                                            )}
                                            {visibleColumns.nic && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-purple-400 uppercase whitespace-nowrap">NIC Number</th>
                                            )}
                                            {visibleColumns.dob && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-pink-400 uppercase whitespace-nowrap">DOB & Age</th>
                                            )}
                                            {visibleColumns.birthplace && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-rose-400 uppercase whitespace-nowrap">Birthplace</th>
                                            )}
                                            {visibleColumns.blood_group && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-red-400 uppercase text-center whitespace-nowrap">Blood Group</th>
                                            )}
                                            {visibleColumns.enlistment_date && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-lime-400 uppercase whitespace-nowrap">Enlistment Date</th>
                                            )}
                                            {visibleColumns.passport && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-cyan-400 uppercase whitespace-nowrap">Passport / Expiry</th>
                                            )}
                                            {visibleColumns.address && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-teal-400 uppercase whitespace-nowrap">Address</th>
                                            )}
                                            {visibleColumns.contact && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-emerald-400 uppercase whitespace-nowrap">Phone / WhatsApp</th>
                                            )}
                                            {visibleColumns.emergency && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-orange-400 uppercase whitespace-nowrap">Emergency / Kin</th>
                                            )}
                                            {visibleColumns.driving_license && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-slate-400 uppercase whitespace-nowrap">Driving License</th>
                                            )}

                                            {/* Dynamic Columns: Camp & Station Data */}
                                            {visibleColumns.party_arrival && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-slate-400 uppercase whitespace-nowrap">Party & Arrival</th>
                                            )}
                                            {visibleColumns.location_stage && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-slate-400 uppercase whitespace-nowrap">Mission Station / Stage</th>
                                            )}
                                            {visibleColumns.arrival_date && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-emerald-400 uppercase whitespace-nowrap">Haiti Arrival Date</th>
                                            )}
                                            {visibleColumns.unit && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-yellow-400 uppercase whitespace-nowrap">Unit</th>
                                            )}
                                            {visibleColumns.current_duty && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-blue-400 uppercase whitespace-nowrap">Current Duty</th>
                                            )}
                                            {visibleColumns.duty_status && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-slate-400 uppercase text-center whitespace-nowrap">Status</th>
                                            )}

                                            {/* Dynamic Columns: Transfer & Movement Data */}
                                            {visibleColumns.last_transfer && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-cyan-400 uppercase whitespace-nowrap">Latest Transfer</th>
                                            )}
                                            {visibleColumns.last_transfer_date && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-amber-400 uppercase whitespace-nowrap">Transfer Date</th>
                                            )}
                                            {visibleColumns.order_ref && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-violet-400 uppercase whitespace-nowrap">Order Ref</th>
                                            )}
                                            {visibleColumns.total_movements && (
                                                <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-purple-400 uppercase text-center whitespace-nowrap">Transfer History</th>
                                            )}

                                            {/* Main Column 2: Actions */}
                                            <th className="py-3.5 px-4 text-[10px] font-black tracking-[0.15em] text-slate-400 uppercase text-right whitespace-nowrap min-w-[200px]">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {paginatedOfficers.map(officer => {
                                            const isSelected = selectedIds.includes(officer.id);
                                            const isAdvance = officer.contingent_party === 'Advance Team';
                                            const isArrived = officer.deployment_status === 'Arrived in Haiti';

                                            return (
                                                <tr key={officer.id} className={`transition-colors group ${isSelected ? 'bg-violet-950/20' : 'hover:bg-white/[0.03]'}`}>
                                                    {/* Checkbox */}
                                                    <td className="py-3 px-3 text-center">
                                                        <input 
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => toggleSelectOfficer(officer.id)}
                                                            className="w-4 h-4 rounded border-white/20 bg-black/40 text-violet-600 focus:ring-violet-500 cursor-pointer"
                                                        />
                                                    </td>

                                                    {/* Main Column 1: Officer Identity */}
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-900/40 to-black flex items-center justify-center border border-white/10 shadow-sm group-hover:border-blue-500/30 transition-colors shrink-0">
                                                                <Users size={15} className="text-blue-400" />
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <div className="text-xs font-bold text-white tracking-wide group-hover:text-blue-400 transition-colors whitespace-nowrap">
                                                                    {getNameWithInitials(officer.name)}
                                                                </div>
                                                                <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5 whitespace-nowrap">
                                                                    <span className="font-bold text-amber-500">{rankMap[officer.rank] || officer.rank}</span>
                                                                    {officer.rg_number && (
                                                                        <>
                                                                            <span className="text-slate-600">|</span>
                                                                            <span className="px-1.5 py-0.2 rounded font-mono font-bold text-[9px] bg-sky-500/20 text-sky-300 border border-sky-500/30">
                                                                                RG: {officer.rg_number}
                                                                            </span>
                                                                        </>
                                                                    )}
                                                                    {officer.gsf_id && (
                                                                        <>
                                                                            <span className="text-slate-600">|</span>
                                                                            <span className="px-1.5 py-0.2 rounded font-mono font-black text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                                                                GSF: {officer.gsf_id}
                                                                            </span>
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Dynamic Cells: Personal Info */}
                                                    {visibleColumns.gsf_id && (
                                                        <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                                                            {officer.gsf_id ? (
                                                                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.2)]">
                                                                    {officer.gsf_id}
                                                                </span>
                                                            ) : (
                                                                <span className="text-slate-600">—</span>
                                                            )}
                                                        </td>
                                                    )}

                                                    {visibleColumns.rg_number && (
                                                        <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                                                            {officer.rg_number ? (
                                                                <span className="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 font-bold border border-sky-500/30 shadow-[0_0_8px_rgba(56,189,248,0.2)]">
                                                                    {officer.rg_number}
                                                                </span>
                                                            ) : (
                                                                <span className="text-slate-600">—</span>
                                                            )}
                                                        </td>
                                                    )}

                                                    {visibleColumns.service_no && (
                                                        <td className="py-3 px-4 font-mono text-xs text-indigo-300 font-bold whitespace-nowrap">
                                                            {officer.service_number || '—'}
                                                        </td>
                                                    )}

                                                    {visibleColumns.rank && (
                                                        <td className="py-3 px-4 text-xs text-amber-400 font-bold whitespace-nowrap">
                                                            {rankMap[officer.rank] || officer.rank || '—'}
                                                        </td>
                                                    )}

                                                    {visibleColumns.nic && (
                                                        <td className="py-3 px-4 font-mono text-xs text-purple-300 whitespace-nowrap">
                                                            {officer.nic ? String(officer.nic).replace(/^[= "'s]+|['"s]+$/g, '') : '—'}
                                                        </td>
                                                    )}

                                                    {visibleColumns.dob && (
                                                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                                                            <div className="font-mono text-slate-200">{officer.date_of_birth || '—'}</div>
                                                            {officer.date_of_birth && (
                                                                <div className="text-[10px] text-slate-500">
                                                                    {Math.floor((new Date() - new Date(officer.date_of_birth)) / (365.25 * 24 * 60 * 60 * 1000))} yrs
                                                                </div>
                                                            )}
                                                        </td>
                                                    )}

                                                    {visibleColumns.birthplace && (
                                                        <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
                                                            {officer.birthplace || '—'}
                                                        </td>
                                                    )}

                                                    {visibleColumns.blood_group && (
                                                        <td className="py-3 px-4 text-xs text-center whitespace-nowrap">
                                                            {officer.blood_group ? (
                                                                <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-bold text-[11px]">
                                                                    {officer.blood_group}
                                                                </span>
                                                            ) : <span className="text-slate-600">—</span>}
                                                        </td>
                                                    )}

                                                    {visibleColumns.enlistment_date && (
                                                        <td className="py-3 px-4 font-mono text-xs text-lime-400 whitespace-nowrap">
                                                            {officer.date_of_enlistment || '—'}
                                                        </td>
                                                    )}

                                                    {visibleColumns.passport && (
                                                        <td className="py-3 px-4 whitespace-nowrap">
                                                            <div className="text-xs font-mono tracking-wider text-cyan-300 font-semibold">
                                                                {officer.passport_details || '—'}
                                                            </div>
                                                            {officer.passport_expiry && (
                                                                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                                                    Exp: {officer.passport_expiry}
                                                                </div>
                                                            )}
                                                        </td>
                                                    )}

                                                    {visibleColumns.address && (
                                                        <td className="py-3 px-4 text-xs text-slate-300 max-w-[180px] truncate" title={officer.address}>
                                                            {officer.address || '—'}
                                                        </td>
                                                    )}

                                                    {visibleColumns.contact && (
                                                        <td className="py-3 px-4 text-xs font-mono text-emerald-400 whitespace-nowrap">
                                                            {officer.whatsapp_number || '—'}
                                                        </td>
                                                    )}

                                                    {visibleColumns.emergency && (
                                                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                                                            <div className="text-slate-300 font-medium">{officer.next_of_kin || '—'}</div>
                                                            {officer.emergency_contact && (
                                                                <div className="text-[10px] font-mono text-rose-400 mt-0.5">
                                                                    {officer.emergency_contact}
                                                                </div>
                                                            )}
                                                        </td>
                                                    )}

                                                    {visibleColumns.driving_license && (
                                                        <td className="py-3 px-4 font-mono text-xs text-slate-300 whitespace-nowrap">
                                                            {officer.driving_license_no || '—'}
                                                        </td>
                                                    )}

                                                    {/* Dynamic Cells: Camp & Station Data */}
                                                    {visibleColumns.party_arrival && (
                                                        <td className="py-3 px-4 whitespace-nowrap">
                                                            <div className="flex flex-col gap-1">
                                                                <div className="relative inline-block w-fit">
                                                                    <select
                                                                        value={officer.contingent_party || 'Main Body'}
                                                                        onChange={(e) => handleQuickPartyChange(officer, e.target.value)}
                                                                        disabled={quickUpdatingId === officer.id}
                                                                        className={`pl-2 pr-6 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border cursor-pointer transition-all appearance-none ${
                                                                            isAdvance
                                                                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                                                                                : 'bg-black/40 text-slate-400 border-white/10 hover:border-white/20 hover:text-white'
                                                                        }`}
                                                                        title="Click to switch between Advance Team and Main Body"
                                                                    >
                                                                        <option value="Main Body" className="bg-slate-900 text-slate-300">🛡️ Main Body</option>
                                                                        <option value="Advance Team" className="bg-slate-900 text-amber-300 font-bold">⚡ Advance Team</option>
                                                                    </select>
                                                                    <ChevronDown size={11} className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                                                                </div>

                                                                <div className="text-[9px] ml-0.5">
                                                                    {isArrived ? (
                                                                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                                                                            <CheckCircle2 size={10} /> Arrived in Haiti
                                                                        </span>
                                                                    ) : (
                                                                        <span className="text-slate-500 font-medium">Pending Arrival (SL)</span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                    )}

                                                    {/* Mission Station / Stage */}
                                                    {visibleColumns.location_stage && (
                                                        <td className="py-3 px-4 whitespace-nowrap">
                                                            {getLocationBadge(officer.current_location, officer.operational_stage)}
                                                        </td>
                                                    )}

                                                    {visibleColumns.arrival_date && (
                                                        <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                                                            {officer.arrival_date ? (
                                                                <span className="text-emerald-300 font-bold">{officer.arrival_date}</span>
                                                            ) : (
                                                                <span className="text-slate-500 italic">Pending Arrival</span>
                                                            )}
                                                        </td>
                                                    )}

                                                    {/* Unit */}
                                                    {visibleColumns.unit && (
                                                        <td className="py-3 px-4 whitespace-nowrap">
                                                            <span className="text-xs font-bold text-slate-300">{officer.unit || '—'}</span>
                                                        </td>
                                                    )}

                                                    {/* Current Duty */}
                                                    {visibleColumns.current_duty && (
                                                        <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
                                                            {officer.current_duty || 'General Contingent Duty'}
                                                        </td>
                                                    )}

                                                    {/* Status */}
                                                    {visibleColumns.duty_status && (
                                                        <td className="py-3 px-4 text-center whitespace-nowrap">
                                                            <div className="flex flex-col items-center gap-1">
                                                                {officer.is_active === false ? (
                                                                    <span className="inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 font-bold uppercase text-[9px] tracking-[0.15em]">
                                                                        <PowerOff size={10} strokeWidth={2.5} /> Inactive
                                                                    </span>
                                                                ) : officer.on_leave ? (
                                                                    <span className="inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 font-bold uppercase text-[9px] tracking-[0.15em]">
                                                                        <AlertCircle size={10} strokeWidth={2.5} /> On Leave
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 font-bold uppercase text-[9px] tracking-[0.15em] shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                                                                        <ShieldCheck size={10} strokeWidth={2.5} /> Active
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                    )}

                                                    {/* Dynamic Cells: Transfer & Movement Data */}
                                                    {visibleColumns.last_transfer && (
                                                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                                                            {officer.movements && officer.movements.length > 0 ? (
                                                                <div className="flex items-center gap-1.5 font-medium text-slate-200">
                                                                    <span className="text-slate-400">{officer.movements[0].from_location || '—'}</span>
                                                                    <ArrowRight size={12} className="text-amber-400 shrink-0" />
                                                                    <span className="text-cyan-300 font-bold">{officer.movements[0].to_location || '—'}</span>
                                                                </div>
                                                            ) : (
                                                                <span className="text-slate-500 italic">Initial Base</span>
                                                            )}
                                                        </td>
                                                    )}

                                                    {visibleColumns.last_transfer_date && (
                                                        <td className="py-3 px-4 font-mono text-xs text-amber-300 whitespace-nowrap">
                                                            {officer.movements?.[0]?.movement_date ? String(officer.movements[0].movement_date).split('T')[0] : (officer.arrival_date || '—')}
                                                        </td>
                                                    )}

                                                    {visibleColumns.order_ref && (
                                                        <td className="py-3 px-4 font-mono text-xs text-violet-300 whitespace-nowrap">
                                                            {officer.movements?.[0]?.order_reference || '—'}
                                                        </td>
                                                    )}

                                                    {visibleColumns.total_movements && (
                                                        <td className="py-3 px-4 text-center whitespace-nowrap">
                                                            <button
                                                                onClick={() => openHistoryModal(officer)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 border border-purple-500/20 transition-all cursor-pointer"
                                                                title="Click to view all movements"
                                                            >
                                                                <History size={12} />
                                                                <span>{officer.movements?.length || 0} Logs</span>
                                                            </button>
                                                        </td>
                                                    )}

                                                    {/* Main Column 2: Actions */}
                                                    <td className="py-3 px-4 text-right whitespace-nowrap">
                                                        <div className="flex items-center justify-end gap-1">
                                                            {/* Quick Transfer Station */}
                                                            <button 
                                                                onClick={() => openRelocateModal(officer)}
                                                                className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 hover:border-amber-500/40 transition-all"
                                                                title="Transfer Mission Station"
                                                            >
                                                                <MapPin size={13} />
                                                            </button>

                                                            {/* View Movement History */}
                                                            <button 
                                                                onClick={() => openHistoryModal(officer)}
                                                                className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 border border-purple-500/20 hover:border-purple-500/40 transition-all"
                                                                title="Movement & Transfer History"
                                                            >
                                                                <History size={13} />
                                                            </button>

                                                            <Link href={`/personnel/${officer.id}/view`} className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/10 hover:border-cyan-500/30 transition-all" title="View Profile">
                                                                <Eye size={13} />
                                                            </Link>

                                                            <Link href={`/personnel/${officer.id}/edit`} className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/10 hover:border-blue-500/30 transition-all" title="Edit Profile">
                                                                <Edit2 size={13} />
                                                            </Link>

                                                            <button 
                                                                onClick={() => handleToggleStatus(officer.id, officer.is_active !== false)} 
                                                                className={`p-1.5 rounded-lg transition-all border ${officer.is_active !== false ? 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border-amber-500/10 hover:border-amber-500/30' : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border-emerald-500/10 hover:border-emerald-500/30'}`}
                                                                title={officer.is_active !== false ? 'Deactivate Officer' : 'Activate Officer'}
                                                            >
                                                                {officer.is_active !== false ? <PowerOff size={13} /> : <Power size={13} />}
                                                            </button>

                                                            <button onClick={() => handleDelete(officer.id)} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/10 hover:border-red-500/30 transition-all" title="Delete">
                                                                <Trash2 size={13} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {filteredOfficers.length === 0 && (
                                            <tr>
                                                <td colSpan={2 + activeColumnCount} className="py-12 text-center text-slate-500 text-sm tracking-wide">
                                                    No personnel matching current filters found.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination 
                                currentPage={currentPage} 
                                totalItems={filteredOfficers.length} 
                                itemsPerPage={10}
                                onPageChange={setCurrentPage} 
                            />
                        </div>
                    )}
                </>
            )}

            {/* MODAL 1: Batch Deployment Assignment */}
            {isBatchModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0e111a] border border-white/10 rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-violet-900/30 to-black">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-violet-600/30 border border-violet-500/40 flex items-center justify-center text-violet-300">
                                    <MapPin size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white">
                                        Batch Deployment Assignment
                                    </h3>
                                    <p className="text-xs text-violet-300 font-semibold mt-0.5">
                                        Applying updates to {selectedIds.length} Selected Officer(s)
                                    </p>
                                </div>
                            </div>
                            <button onClick={() => setIsBatchModalOpen(false)} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                                <X size={18} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleBatchSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
                            {/* Contingent Party */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Contingent Party / Team</label>
                                <select 
                                    value={batchForm.contingent_party}
                                    onChange={e => setBatchForm({...batchForm, contingent_party: e.target.value})}
                                    className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                >
                                    <option value="Advance Team">Advance Team (Haiti)</option>
                                    <option value="Main Body">Main Body (Home Base / Pending)</option>
                                </select>
                            </div>

                            {/* Deployment Status */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Haiti Arrival Status</label>
                                    <select 
                                        value={batchForm.deployment_status}
                                        onChange={e => setBatchForm({...batchForm, deployment_status: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    >
                                        <option value="Arrived in Haiti">Arrived in Haiti</option>
                                        <option value="Pending Arrival">Pending Arrival (Sri Lanka)</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Arrival Date in Haiti</label>
                                    <input 
                                        type="date"
                                        value={batchForm.arrival_date}
                                        onChange={e => setBatchForm({...batchForm, arrival_date: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    />
                                </div>
                            </div>

                            {/* Current Location & Stage */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mission Station / Location</label>
                                    <select 
                                        value={batchForm.current_location}
                                        onChange={e => {
                                            const loc = e.target.value;
                                            let autoStage = 'Base Operations';
                                            if (loc === 'Port-au-Prince') autoStage = 'Induction Training';
                                            if (loc === 'Gonaïves') autoStage = 'Forward Detachment';
                                            if (loc === 'Sri Lanka (Home Base)') autoStage = 'Awaiting Deployment';
                                            setBatchForm({...batchForm, current_location: loc, operational_stage: autoStage});
                                        }}
                                        className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    >
                                        <option value="Estrella UN HQ">Estrella UN HQ</option>
                                        <option value="Port-au-Prince">Port-au-Prince</option>
                                        <option value="Gonaïves">Gonaïves</option>
                                        <option value="Sri Lanka (Home Base)">Sri Lanka (Home Base)</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Operational Stage</label>
                                    <select 
                                        value={batchForm.operational_stage}
                                        onChange={e => setBatchForm({...batchForm, operational_stage: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-violet-500"
                                    >
                                        <option value="Base Operations">Base Operations</option>
                                        <option value="Induction Training">Induction Training</option>
                                        <option value="Forward Detachment">Forward Detachment</option>
                                        <option value="Awaiting Deployment">Awaiting Deployment</option>
                                    </select>
                                </div>
                            </div>

                            {/* Movement Type & Record Movement Checkbox */}
                            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                    <input 
                                        type="checkbox"
                                        checked={batchForm.record_movement}
                                        onChange={e => setBatchForm({...batchForm, record_movement: e.target.checked})}
                                        className="w-4 h-4 rounded text-violet-600 focus:ring-violet-500 border-white/20 bg-black/40"
                                    />
                                    <span className="text-xs font-semibold text-slate-200">
                                        Log Movement History for All Selected Officers
                                    </span>
                                </label>

                                {batchForm.record_movement && (
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Movement Description / Type</label>
                                        <input 
                                            type="text"
                                            value={batchForm.movement_type}
                                            onChange={e => setBatchForm({...batchForm, movement_type: e.target.value})}
                                            placeholder="e.g. Advance Team Deployment / Transfer to Estrella HQ"
                                            className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-violet-500"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Notes */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Deployment Notes (Optional)</label>
                                <textarea 
                                    rows="2"
                                    value={batchForm.notes}
                                    onChange={e => setBatchForm({...batchForm, notes: e.target.value})}
                                    placeholder="e.g. Completed induction at Port-au-Prince, reported for duties at Estrella HQ..."
                                    className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-violet-500 resize-none"
                                />
                            </div>

                            {/* Submit Bar */}
                            <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsBatchModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={saving}
                                    className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white flex items-center gap-2 shadow-lg shadow-violet-600/30"
                                >
                                    {saving && <Loader2 size={14} className="animate-spin" />}
                                    Apply to {selectedIds.length} Officers
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: Single Officer Station Relocation */}
            {isRelocateModalOpen && activeOfficer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0e111a] border border-white/10 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-amber-950/30 to-black">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-amber-600/30 border border-amber-500/40 flex items-center justify-center text-amber-300">
                                    <MapPin size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white">
                                        Transfer Mission Station
                                    </h3>
                                    <p className="text-xs text-amber-300 font-semibold mt-0.5">
                                        {activeOfficer.rank} {activeOfficer.name}
                                    </p>
                                </div>
                            </div>
                            <button onClick={() => setIsRelocateModalOpen(false)} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                                <X size={18} />
                            </button>
                        </div>

                        {/* Body */}
                        <form onSubmit={handleRelocateSubmit} className="p-6 space-y-4">
                            {/* Current vs New Location */}
                            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between gap-3">
                                <div>
                                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Current Station</div>
                                    <div className="text-sm font-bold text-slate-300 mt-0.5">
                                        {activeOfficer.current_location || 'Sri Lanka (Home Base)'}
                                    </div>
                                </div>
                                <ArrowRight size={18} className="text-amber-400 shrink-0" />
                                <div className="text-right">
                                    <div className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">New Station</div>
                                    <div className="text-sm font-bold text-white mt-0.5">
                                        {relocateForm.to_location}
                                    </div>
                                </div>
                            </div>

                            {/* Destination Select */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Destination Station *</label>
                                <select 
                                    value={relocateForm.to_location}
                                    onChange={e => {
                                        const loc = e.target.value;
                                        let stage = 'Base Operations';
                                        if (loc === 'Port-au-Prince') stage = 'Induction Training';
                                        if (loc === 'Gonaïves') stage = 'Forward Detachment';
                                        setRelocateForm({...relocateForm, to_location: loc, operational_stage: stage});
                                    }}
                                    className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500"
                                >
                                    <option value="Estrella UN HQ">Estrella UN HQ (Base Operations)</option>
                                    <option value="Gonaïves">Gonaïves (Forward Detachment)</option>
                                    <option value="Port-au-Prince">Port-au-Prince (Induction Training)</option>
                                    <option value="Sri Lanka (Home Base)">Sri Lanka (Home Base)</option>
                                </select>
                            </div>

                            {/* Date & Operational Stage */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Transfer Date *</label>
                                    <input 
                                        type="date"
                                        required
                                        value={relocateForm.movement_date}
                                        onChange={e => setRelocateForm({...relocateForm, movement_date: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Operational Stage</label>
                                    <select 
                                        value={relocateForm.operational_stage}
                                        onChange={e => setRelocateForm({...relocateForm, operational_stage: e.target.value})}
                                        className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500"
                                    >
                                        <option value="Base Operations">Base Operations</option>
                                        <option value="Forward Detachment">Forward Detachment</option>
                                        <option value="Induction Training">Induction Training</option>
                                        <option value="Special Assignment">Special Assignment</option>
                                    </select>
                                </div>
                            </div>

                            {/* Order Reference */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Movement Order / Ref (Optional)</label>
                                <input 
                                    type="text"
                                    placeholder="e.g. HQ-TRANSFER-2026/04"
                                    value={relocateForm.order_reference}
                                    onChange={e => setRelocateForm({...relocateForm, order_reference: e.target.value})}
                                    className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500"
                                />
                            </div>

                            {/* Notes */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Transfer Notes</label>
                                <textarea 
                                    rows="2"
                                    placeholder="Reason for transfer, convoy details, assigned duties..."
                                    value={relocateForm.notes}
                                    onChange={e => setRelocateForm({...relocateForm, notes: e.target.value})}
                                    className="w-full px-4 py-2 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 resize-none"
                                />
                            </div>

                            {/* Buttons */}
                            <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsRelocateModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={saving}
                                    className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-black font-black flex items-center gap-2 shadow-lg shadow-amber-500/30"
                                >
                                    {saving && <Loader2 size={14} className="animate-spin text-black" />}
                                    Confirm Relocation
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: Single Officer Movement History Timeline */}
            {isHistoryModalOpen && activeOfficer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0e111a] border border-white/10 rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-purple-950/30 to-black">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300">
                                    <History size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white">
                                        Movement & Transfer History
                                    </h3>
                                    <p className="text-xs text-purple-300 font-semibold mt-0.5">
                                        {activeOfficer.rank} {activeOfficer.name} ({activeOfficer.service_number || activeOfficer.passport_details})
                                    </p>
                                </div>
                            </div>
                            <button onClick={() => setIsHistoryModalOpen(false)} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                                <X size={18} />
                            </button>
                        </div>

                        {/* Body / Timeline */}
                        <div className="p-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                            {/* Current Summary Banner */}
                            <div className="mb-6 p-4 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
                                <div>
                                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Current Station</div>
                                    <div className="text-base font-black text-white mt-0.5">
                                        {activeOfficer.current_location || 'Sri Lanka (Home Base)'}
                                    </div>
                                    <div className="text-xs text-slate-400 mt-0.5">
                                        Stage: {activeOfficer.operational_stage || 'Awaiting Deployment'}
                                    </div>
                                </div>
                                <div>
                                    {activeOfficer.contingent_party === 'Advance Team' ? (
                                        <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                            Advance Team
                                        </span>
                                    ) : (
                                        <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-slate-800 text-slate-400 border border-slate-700">
                                            Main Body
                                        </span>
                                    )}
                                </div>
                            </div>

                            {loadingMovements ? (
                                <div className="py-12 flex justify-center">
                                    <Loader2 className="animate-spin text-purple-400" size={28} />
                                </div>
                            ) : officerMovements.length === 0 ? (
                                <div className="py-12 text-center text-slate-400 space-y-2">
                                    <History size={32} className="mx-auto text-slate-600" />
                                    <div className="font-bold text-white">No Relocation History Recorded</div>
                                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                                        This officer has not been transferred between stations yet, or initial movement was not logged.
                                    </p>
                                    <div className="pt-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsHistoryModalOpen(false);
                                                openRelocateModal(activeOfficer);
                                            }}
                                            className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-amber-500 text-black hover:bg-amber-400 shadow-md"
                                        >
                                            Transfer Station Now
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/10">
                                    {officerMovements.map((m, idx) => (
                                        <div key={m.id} className="relative">
                                            {/* Dot */}
                                            <div className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-[#0e111a] border-2 border-purple-500 flex items-center justify-center">
                                                <div className="w-1.5 h-1.5 rounded-full bg-purple-400"></div>
                                            </div>

                                            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                                                <div className="flex items-center justify-between text-xs">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono text-purple-400 font-bold">
                                                            {m.movement_date ? String(m.movement_date).split('T')[0] : 'N/A'}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditMovementModal(m)}
                                                            className="text-[10px] text-purple-400 hover:text-purple-300 underline font-semibold flex items-center gap-1"
                                                        >
                                                            <Calendar size={11} /> Edit Date
                                                        </button>
                                                    </div>
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/5 text-slate-300">
                                                        {m.movement_type || 'Transfer'}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-2 text-sm">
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
                                                    <div className="text-xs text-slate-400 pt-1 border-t border-white/5">
                                                        {m.notes}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-white/10 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setIsHistoryModalOpen(false)}
                                className="px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 text-white"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 4: Edit Single Movement Date & Details */}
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
                            {/* Officer Banner */}
                            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 text-xs">
                                <div className="text-slate-500 font-medium">Officer:</div>
                                <div className="text-sm font-bold text-white mt-0.5">
                                    {selectedMovement.officer?.rank} {selectedMovement.officer?.name}
                                </div>
                                <div className="text-[11px] font-mono text-indigo-400 mt-0.5">
                                    {selectedMovement.officer?.service_number || selectedMovement.officer?.passport_details}
                                </div>
                            </div>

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
                                    Select the exact date when this officer arrived or transferred.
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
                                    placeholder="e.g. Batch 1, Flight A, HQ-EST-ESTAB/01"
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
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500/60 resize-none text-xs"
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
                                    disabled={saving}
                                    className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 flex items-center gap-2 disabled:opacity-50"
                                >
                                    {saving && <Loader2 size={14} className="animate-spin" />}
                                    Save Date
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 5: Batch Update Estrella UN HQ Arrival Date */}
            {isBatchDateModalOpen && selectedIds.length > 0 && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0e111a] border border-cyan-500/30 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-cyan-950/40 via-blue-950/20 to-black">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-cyan-600/30 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
                                    <Calendar size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white">
                                        Batch Estrella Arrival Date
                                    </h3>
                                    <p className="text-xs text-cyan-300 font-semibold mt-0.5">
                                        Port-au-Prince ➔ Estrella UN HQ ({selectedIds.length} Officers)
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsBatchDateModalOpen(false)} 
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleBatchDateSubmit} className="p-6 space-y-5">
                            <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/20 text-xs text-slate-300">
                                <p className="font-semibold text-cyan-200">
                                    ⚡ Multiple Batch / Cohort Deployment
                                </p>
                                <p className="text-[11px] text-slate-400 mt-1">
                                    Use this to assign the specific date when this cohort of {selectedIds.length} Advance Team officers arrived at Estrella UN HQ from Port-au-Prince.
                                </p>
                            </div>

                            {/* Movement Date */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    Estrella Arrival Date *
                                </label>
                                <input
                                    type="date"
                                    value={batchDateForm.movement_date}
                                    onChange={(e) => setBatchDateForm(prev => ({ ...prev, movement_date: e.target.value }))}
                                    required
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500/60 font-mono"
                                />
                            </div>

                            {/* Batch Reference */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    Batch / Chalk Reference
                                </label>
                                <input
                                    type="text"
                                    value={batchDateForm.order_reference}
                                    onChange={(e) => setBatchDateForm(prev => ({ ...prev, order_reference: e.target.value }))}
                                    placeholder="e.g. Batch 1, Chalk 01, Convoy A"
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500/60 font-mono"
                                />
                            </div>

                            {/* Remarks */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    Remarks / Notes
                                </label>
                                <textarea
                                    value={batchDateForm.notes}
                                    onChange={(e) => setBatchDateForm(prev => ({ ...prev, notes: e.target.value }))}
                                    rows={2}
                                    placeholder="e.g. First cohort deployed from Port-au-Prince after induction."
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500/60 resize-none"
                                />
                            </div>

                            {/* Actions */}
                            <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsBatchDateModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 text-slate-300"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg shadow-cyan-600/30 flex items-center gap-2 disabled:opacity-50"
                                >
                                    {saving && <Loader2 size={14} className="animate-spin" />}
                                    Update Batch Date
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 6: Column Customization Modal */}
            {isColumnModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-[#0e111a] border border-purple-500/30 rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-purple-950/40 via-indigo-950/20 to-black shrink-0">
                            <div className="flex items-center gap-3.5">
                                <div className="w-11 h-11 rounded-2xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300 shadow-[0_0_20px_rgba(168,85,247,0.3)]">
                                    <Columns3 size={22} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-lg font-black text-white tracking-wide">
                                            Customize Table Columns
                                        </h3>
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                            {activeColumnCount} of {COLUMN_CONFIG.length} Active
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        Personalize your Personnel Registry view. <span className="text-indigo-400 font-medium">Officer Identity</span> &amp; <span className="text-indigo-400 font-medium">Actions</span> remain pinned.
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsColumnModalOpen(false)} 
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Presets Toolbar */}
                        <div className="px-6 py-3.5 bg-black/40 border-b border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mr-1">
                                    <SlidersHorizontal size={13} className="text-purple-400" /> Presets:
                                </span>
                                {Object.entries(PRESETS).map(([key, preset]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => applyPreset(key)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                            isPresetActive(key)
                                                ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-600/40'
                                                : 'bg-white/5 text-slate-300 border-white/10 hover:text-white hover:bg-white/10'
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={selectAllColumns}
                                    className="px-2.5 py-1 text-[11px] font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
                                >
                                    Select All
                                </button>
                                <span className="text-slate-600">•</span>
                                <button
                                    type="button"
                                    onClick={deselectAllColumns}
                                    className="px-2.5 py-1 text-[11px] font-bold text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                                >
                                    Deselect All
                                </button>
                                <span className="text-slate-600">•</span>
                                <button
                                    type="button"
                                    onClick={resetDefaultColumns}
                                    className="px-2.5 py-1 text-[11px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                                >
                                    Reset Default
                                </button>
                            </div>
                        </div>

                        {/* Scrollable Column Selector Body */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                            {[
                                { 
                                    name: 'Personal Info', 
                                    icon: Shield, 
                                    badge: '13 Fields', 
                                    accent: 'purple',
                                    title: '🪪 Personal Information & Identity Records' 
                                },
                                { 
                                    name: 'Camp & Station Data', 
                                    icon: Building2, 
                                    badge: '6 Fields', 
                                    accent: 'blue',
                                    title: '🏢 Camp Deployment & Mission Station Records' 
                                },
                                { 
                                    name: 'Transfer & Movements', 
                                    icon: ArrowRight, 
                                    badge: '4 Fields', 
                                    accent: 'cyan',
                                    title: '🔄 Movement History & Relocation Tracking' 
                                }
                            ].map((group) => {
                                const groupCols = COLUMN_CONFIG.filter(c => c.group === group.name);
                                const activeInGroup = groupCols.filter(c => visibleColumns[c.key]).length;
                                const isAllInGroup = activeInGroup === groupCols.length;

                                return (
                                    <div key={group.name} className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3.5">
                                        {/* Group Header */}
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2.5">
                                                <h4 className="text-xs font-black uppercase tracking-wider text-white">
                                                    {group.title}
                                                </h4>
                                                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white/5 text-slate-400 border border-white/5">
                                                    {activeInGroup} / {groupCols.length}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 text-xs">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleGroup(group.name, !isAllInGroup)}
                                                    className="text-[10px] font-bold text-purple-400 hover:text-purple-300 cursor-pointer uppercase tracking-wider"
                                                >
                                                    {isAllInGroup ? 'Deselect Group' : 'Select All in Group'}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Grid of Columns */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                                            {groupCols.map((col) => {
                                                const IconComp = col.icon;
                                                const isChecked = !!visibleColumns[col.key];

                                                return (
                                                    <div
                                                        key={col.key}
                                                        onClick={() => toggleColumn(col.key)}
                                                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex items-start gap-3 select-none ${
                                                            isChecked
                                                                ? 'bg-purple-950/25 border-purple-500/40 text-white shadow-[0_0_15px_rgba(168,85,247,0.1)]'
                                                                : 'bg-black/30 border-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200'
                                                        }`}
                                                    >
                                                        <div className="mt-0.5 shrink-0">
                                                            {isChecked ? (
                                                                <CheckSquare size={16} className="text-purple-400" />
                                                            ) : (
                                                                <Square size={16} className="text-slate-600" />
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-1.5">
                                                                <IconComp size={13} className={isChecked ? 'text-purple-300' : 'text-slate-500'} />
                                                                <span className="text-xs font-bold truncate">
                                                                    {col.label}
                                                                </span>
                                                            </div>
                                                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                                                {col.desc}
                                                            </p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}

                            {/* Core Columns Notice */}
                            <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-500/20 flex items-start gap-3 text-xs text-indigo-300">
                                <ShieldCheck size={18} className="text-indigo-400 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <div className="font-bold text-white flex items-center gap-2">
                                        <span>Core Master Columns</span>
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">Always Included</span>
                                    </div>
                                    <p className="text-[11px] text-slate-400">
                                        <strong className="text-slate-200">Officer Identity</strong> (Left) and <strong className="text-slate-200">Actions</strong> (Right) serve as permanent anchors for every record. All chosen custom columns adjust cleanly in full view with zero clipping or overlapping.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-5 border-t border-white/10 bg-black/60 flex items-center justify-between shrink-0">
                            <div className="text-xs text-slate-400">
                                Showing <span className="font-mono font-bold text-purple-300">{activeColumnCount}</span> selected column{activeColumnCount === 1 ? '' : 's'} + 2 fixed columns
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsColumnModalOpen(false)}
                                    className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30 cursor-pointer flex items-center gap-2"
                                >
                                    <Check size={14} />
                                    <span>Apply &amp; Close View</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
