'use client';
import React, { useState, useEffect, useMemo, Fragment } from 'react';
import { 
    Package, Box, Search, Plus, Calendar, Edit2, Loader2, 
    ArrowRightLeft, X, AlertCircle, History, ChevronDown, ChevronRight, ChevronUp, ChevronLeft,
    Trash2, CheckCircle2, FileSpreadsheet, ShieldAlert,
    TrendingDown, Clock, Truck, ShieldCheck, Download, 
    Eye, EyeOff, Lock, KeyRound, Filter, Layers, Utensils, Snowflake, Sun, ThermometerSnowflake,
    UploadCloud, FileText, Sparkles, BarChart3
} from 'lucide-react';
import api from '@/lib/axios';
import { useAlert } from '@/components/AlertProvider';
import RationsReportCenter from '@/components/RationsReportCenter';

export default function UnRationsManager({ onOpenReports }) {
    const { showAlert, showConfirm } = useAlert();
    const [items, setItems] = useState([]);
    const [stats, setStats] = useState({ total_items: 0, in_stock_count: 0, not_needed_count: 0, total_stock_qty: 0 });
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'matrix' | 'deliveries' | 'history'
    
    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All'); // 'All' | 'Ambient' | 'Chilled' | 'Frozen'
    const [selectedNeedStatus, setSelectedNeedStatus] = useState('all'); // 'all' | 'needed' | 'not_needed'
    const [expandedSubRows, setExpandedSubRows] = useState({});

    const toggleSubRow = (id) => {
        setExpandedSubRows(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Deliveries
    const [deliveries, setDeliveries] = useState([]);
    const [deliveryLoading, setDeliveryLoading] = useState(false);
    const [deliverySearchQuery, setDeliverySearchQuery] = useState('');
    const [deliveryStatusFilter, setDeliveryStatusFilter] = useState('All'); // 'All' | 'Received' | 'Incoming'
    const [expandedDeliveries, setExpandedDeliveries] = useState({});
    const [deliveryItemSearch, setDeliveryItemSearch] = useState({});
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deliveryToDelete, setDeliveryToDelete] = useState(null);
    const [deletingDelivery, setDeletingDelivery] = useState(false);

    // History
    const [historyIssues, setHistoryIssues] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    
    // History Edit & Delete state (Protected by Super Admin Password)
    const [isEditHistoryModalOpen, setIsEditHistoryModalOpen] = useState(false);
    const [selectedHistoryIssue, setSelectedHistoryIssue] = useState(null);
    const [editHistoryForm, setEditHistoryForm] = useState({
        quantity: '',
        issued_date: '',
        notes: '',
        admin_password: '',
    });
    const [showAdminPassword, setShowAdminPassword] = useState(false);
    const [savingHistoryEdit, setSavingHistoryEdit] = useState(false);
    const [historyEditError, setHistoryEditError] = useState('');

    const [isDeleteHistoryModalOpen, setIsDeleteHistoryModalOpen] = useState(false);
    const [historyToDelete, setHistoryToDelete] = useState(null);
    const [deleteAdminPassword, setDeleteAdminPassword] = useState('');
    const [showDeleteAdminPassword, setShowDeleteAdminPassword] = useState(false);
    const [deletingHistory, setDeletingHistory] = useState(false);
    const [historyDeleteError, setHistoryDeleteError] = useState('');

    // History View, Presets & Accordion State
    const [historyViewMode, setHistoryViewMode] = useState('item'); // 'item' | 'date' | 'table'
    const [historySearchQuery, setHistorySearchQuery] = useState('');
    const [historyCategory, setHistoryCategory] = useState('All');
    const [historyDatePreset, setHistoryDatePreset] = useState('all');
    const [historyStartDate, setHistoryStartDate] = useState('');
    const [historyEndDate, setHistoryEndDate] = useState('');
    const [expandedHistoryGroups, setExpandedHistoryGroups] = useState({});

    const handleHistoryPresetChange = (preset) => {
        setHistoryDatePreset(preset);
        const today = new Date();
        if (preset === 'all') {
            setHistoryStartDate('');
            setHistoryEndDate('');
        } else if (preset === 'deductionPeriod') {
            setHistoryStartDate('2026-11-05');
            setHistoryEndDate('2026-11-14');
        } else if (preset === 'nov2026') {
            setHistoryStartDate('2026-11-01');
            setHistoryEndDate('2026-11-30');
        } else if (preset === 'last7') {
            const past7 = new Date();
            past7.setDate(today.getDate() - 7);
            setHistoryStartDate(past7.toISOString().split('T')[0]);
            setHistoryEndDate(today.toISOString().split('T')[0]);
        } else if (preset === 'last30') {
            const past30 = new Date();
            past30.setDate(today.getDate() - 30);
            setHistoryStartDate(past30.toISOString().split('T')[0]);
            setHistoryEndDate(today.toISOString().split('T')[0]);
        }
    };

    const toggleHistoryGroup = (key) => {
        setExpandedHistoryGroups(prev => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    const expandAllHistory = (keys) => {
        const next = {};
        keys.forEach(k => { next[k] = true; });
        setExpandedHistoryGroups(next);
    };

    const collapseAllHistory = () => {
        setExpandedHistoryGroups({});
    };

    // Filtered History Issues
    const filteredHistoryIssues = useMemo(() => {
        return historyIssues.filter(iss => {
            const matchSearch = !historySearchQuery.trim() || (
                (iss.item?.name || '').toLowerCase().includes(historySearchQuery.toLowerCase()) ||
                (iss.item?.unrs_code || '').toLowerCase().includes(historySearchQuery.toLowerCase()) ||
                (iss.item?.subs_unrs || '').toLowerCase().includes(historySearchQuery.toLowerCase()) ||
                (iss.notes || '').toLowerCase().includes(historySearchQuery.toLowerCase()) ||
                (iss.item?.category || '').toLowerCase().includes(historySearchQuery.toLowerCase())
            );
            const matchCat = historyCategory === 'All' || iss.item?.category === historyCategory;
            const dateStr = iss.issued_date ? String(iss.issued_date).split('T')[0] : '';
            const matchStart = !historyStartDate || (dateStr && dateStr >= historyStartDate);
            const matchEnd = !historyEndDate || (dateStr && dateStr <= historyEndDate);
            return matchSearch && matchCat && matchStart && matchEnd;
        });
    }, [historyIssues, historySearchQuery, historyCategory, historyStartDate, historyEndDate]);

    // History Summary KPI Stats
    const historyStats = useMemo(() => {
        const totalRecords = filteredHistoryIssues.length;
        const totalQty = filteredHistoryIssues.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
        const uniqueItems = new Set(filteredHistoryIssues.map(i => i.un_ration_item_id || i.item?.id)).size;
        
        const itemTotals = {};
        filteredHistoryIssues.forEach(i => {
            const name = i.item?.name || 'Unknown';
            itemTotals[name] = (itemTotals[name] || 0) + Number(i.quantity || 0);
        });
        let topItem = { name: 'None', quantity: 0 };
        Object.entries(itemTotals).forEach(([name, qty]) => {
            if (qty > topItem.quantity) topItem = { name, quantity: qty };
        });

        return {
            totalRecords,
            totalQty: Number(totalQty.toFixed(2)),
            uniqueItems,
            topItem
        };
    }, [filteredHistoryIssues]);

    // Group By Item (for Item View)
    const historyItemsGrouped = useMemo(() => {
        const map = {};
        filteredHistoryIssues.forEach(iss => {
            const id = iss.un_ration_item_id || iss.item?.id || 'unknown';
            if (!map[id]) {
                map[id] = {
                    id,
                    unrs_code: iss.item?.unrs_code || '',
                    name: iss.item?.name || 'Unknown Item',
                    category: iss.item?.category || 'General',
                    sub_category: iss.item?.sub_category || '',
                    unit: iss.item?.unit || 'Units',
                    currentStock: iss.item?.stock_level ?? 0,
                    totalIssued: 0,
                    issueCount: 0,
                    records: []
                };
            }
            map[id].totalIssued += Number(iss.quantity || 0);
            map[id].issueCount += 1;
            map[id].records.push(iss);
        });

        Object.values(map).forEach(item => {
            item.records.sort((a, b) => {
                const dateA = a.issued_date ? String(a.issued_date).split('T')[0] : '';
                const dateB = b.issued_date ? String(b.issued_date).split('T')[0] : '';
                if (dateB !== dateA) return dateB.localeCompare(dateA);
                return (b.id || 0) - (a.id || 0);
            });
        });

        return Object.values(map).sort((a, b) => b.totalIssued - a.totalIssued);
    }, [filteredHistoryIssues]);

    // Group By Date (for Daily Log View)
    const historyDatesGrouped = useMemo(() => {
        const map = {};
        filteredHistoryIssues.forEach(iss => {
            const date = iss.issued_date ? String(iss.issued_date).split('T')[0] : 'No Date';
            if (!map[date]) {
                map[date] = {
                    date,
                    totalQuantity: 0,
                    itemsCount: 0,
                    records: []
                };
            }
            map[date].totalQuantity += Number(iss.quantity || 0);
            map[date].itemsCount += 1;
            map[date].records.push(iss);
        });
        return Object.values(map).sort((a, b) => b.date.localeCompare(a.date));
    }, [filteredHistoryIssues]);

    // Matrix
    const [matrixData, setMatrixData] = useState(null);
    const [matrixLoading, setMatrixLoading] = useState(false);
    const [matrixFilterConsumedOnly, setMatrixFilterConsumedOnly] = useState(false);
    const [matrixSearchQuery, setMatrixSearchQuery] = useState('');
    const [matrixCategoryFilter, setMatrixCategoryFilter] = useState('All');

    // Filter & Export Modal
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [exportFilterType, setExportFilterType] = useState('all'); // 'all' | 'delivery' | 'monthly' | 'custom_dates'
    const [exportDeliveryMode, setExportDeliveryMode] = useState('single'); // 'single' | 'range'
    const [exportDeliveryId, setExportDeliveryId] = useState('');
    const [exportFromDeliveryId, setExportFromDeliveryId] = useState('');
    const [exportToDeliveryId, setExportToDeliveryId] = useState('');
    const [exportMonth, setExportMonth] = useState('2026-11');
    const [exportStartDate, setExportStartDate] = useState('2026-11-16');
    const [exportEndDate, setExportEndDate] = useState('2026-11-29');
    const [activeMatrixFilter, setActiveMatrixFilter] = useState(null);

    // Upload Delivery Note PDF
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [uploadFile, setUploadFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadResult, setUploadResult] = useState(null);

    // Modals
    const [selectedItem, setSelectedItem] = useState(null);
    const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
    const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    // Forms
    const [issueForm, setIssueForm] = useState({ quantity: 1, issued_date: new Date().toISOString().split('T')[0], notes: '' });
    const [restockForm, setRestockForm] = useState({ amount: 1 });
    const [addForm, setAddForm] = useState({ unrs_code: '', subs_unrs: '', name: '', category: 'Ambient', unit: 'KG', packing_size: '1KG', stock_level: 0, is_needed: true });

    // Fetch items
    const fetchItems = async () => {
        setLoading(true);
        try {
            const res = await api.get('/un-rations/items');
            setItems(res.data.items || []);
            setStats(res.data.stats || {});
        } catch (error) {
            console.error('Failed to fetch UN ration items:', error);
        } finally {
            setLoading(false);
        }
    };

    // Fetch Deliveries with Search and Filter
    const fetchDeliveries = async (search = deliverySearchQuery, status = deliveryStatusFilter) => {
        setDeliveryLoading(true);
        try {
            const params = {};
            if (search && search.trim()) params.search = search.trim();
            if (status && status !== 'All') params.status = status;
            const res = await api.get('/un-rations/deliveries', { params });
            setDeliveries(res.data || []);
        } catch (error) {
            console.error('Failed to fetch UN deliveries:', error);
        } finally {
            setDeliveryLoading(false);
        }
    };

    // Toggle Delivery Details Expand
    const toggleDeliveryExpand = (delId) => {
        setExpandedDeliveries(prev => ({
            ...prev,
            [delId]: !prev[delId]
        }));
    };

    // Handle Delete Delivery
    const handleDeleteDeliveryClick = (del) => {
        setDeliveryToDelete(del);
        setIsDeleteModalOpen(true);
    };

    const confirmDeleteDelivery = async () => {
        if (!deliveryToDelete) return;
        setDeletingDelivery(true);
        try {
            const res = await api.delete(`/un-rations/deliveries/${deliveryToDelete.id}`);
            setIsDeleteModalOpen(false);
            setDeliveryToDelete(null);
            await fetchDeliveries(deliverySearchQuery, deliveryStatusFilter);
            await fetchItems();
            await fetchMatrix();
            showAlert(res.data?.message || 'Delivery Note successfully deleted and stock reverted.', 'success');
        } catch (error) {
            console.error('Failed to delete delivery:', error);
            showAlert(error.response?.data?.message || 'Failed to delete delivery', 'error');
        } finally {
            setDeletingDelivery(false);
        }
    };

    // Fetch History
    const fetchHistory = async () => {
        setHistoryLoading(true);
        try {
            const res = await api.get('/un-rations/history');
            setHistoryIssues(res.data || []);
        } catch (error) {
            console.error('Failed to fetch UN history:', error);
        } finally {
            setHistoryLoading(false);
        }
    };

    // Open Edit History Modal
    const openEditHistoryModal = (issue) => {
        setSelectedHistoryIssue(issue);
        setEditHistoryForm({
            quantity: issue.quantity !== undefined ? Number(issue.quantity) : '',
            issued_date: issue.issued_date ? String(issue.issued_date).split('T')[0] : '',
            notes: issue.notes || '',
            admin_password: '',
        });
        setHistoryEditError('');
        setShowAdminPassword(false);
        setIsEditHistoryModalOpen(true);
    };

    // Submit Edit History (Requires Super Admin Password)
    const handleEditHistorySubmit = async (e) => {
        e.preventDefault();
        if (!selectedHistoryIssue) return;
        if (!editHistoryForm.admin_password) {
            setHistoryEditError('Super Admin Password is required to authorize editing.');
            return;
        }

        setSavingHistoryEdit(true);
        setHistoryEditError('');
        try {
            const res = await api.put(`/un-rations/history/${selectedHistoryIssue.id}`, editHistoryForm);
            setIsEditHistoryModalOpen(false);
            setSelectedHistoryIssue(null);
            await fetchHistory();
            await fetchItems();
            if (activeTab === 'matrix') fetchMatrix();
            showAlert(res.data?.message || 'UN consumption record updated successfully and stock adjusted.', 'success');
        } catch (err) {
            setHistoryEditError(err.response?.data?.message || 'Failed to update consumption record. Please verify password.');
        } finally {
            setSavingHistoryEdit(false);
        }
    };

    // Open Delete History Modal
    const openDeleteHistoryModal = (issue) => {
        setHistoryToDelete(issue);
        setDeleteAdminPassword('');
        setHistoryDeleteError('');
        setShowDeleteAdminPassword(false);
        setIsDeleteHistoryModalOpen(true);
    };

    // Submit Delete History (Requires Super Admin Password)
    const handleDeleteHistorySubmit = async (e) => {
        e.preventDefault();
        if (!historyToDelete) return;
        if (!deleteAdminPassword) {
            setHistoryDeleteError('Super Admin Password is required to delete this record.');
            return;
        }

        setDeletingHistory(true);
        setHistoryDeleteError('');
        try {
            const res = await api.delete(`/un-rations/history/${historyToDelete.id}`, {
                data: { admin_password: deleteAdminPassword }
            });
            setIsDeleteHistoryModalOpen(false);
            setHistoryToDelete(null);
            await fetchHistory();
            await fetchItems();
            if (activeTab === 'matrix') fetchMatrix();
            showAlert(res.data?.message || 'UN consumption record deleted and stock restored.', 'success');
        } catch (err) {
            setHistoryDeleteError(err.response?.data?.message || 'Failed to delete record. Please check password.');
        } finally {
            setDeletingHistory(false);
        }
    };

    // Fetch Matrix
    const fetchMatrix = async (customParams = null) => {
        setMatrixLoading(true);
        try {
            const params = customParams !== null ? customParams : (activeMatrixFilter || {});
            const res = await api.get('/un-rations/report-matrix', { params });
            setMatrixData(res.data || null);
        } catch (error) {
            console.error('Failed to fetch UN matrix:', error);
        } finally {
            setMatrixLoading(false);
        }
    };

    // Auto-select first/last deliveries for export filters
    useEffect(() => {
        if (deliveries && deliveries.length > 0) {
            if (!exportDeliveryId) setExportDeliveryId(String(deliveries[0].id));
            if (!exportFromDeliveryId) setExportFromDeliveryId(String(deliveries[0].id));
            if (!exportToDeliveryId) setExportToDeliveryId(String(deliveries[deliveries.length - 1].id));
        }
    }, [deliveries]);

    const [receivingId, setReceivingId] = useState(null);

    // Confirm Delivery Receipt
    const handleReceiveDelivery = async (deliveryId) => {
        if (!confirm('Are you sure you want to confirm receipt of this delivery? This will add all delivery line items into available stock.')) return;
        setReceivingId(deliveryId);
        try {
            await api.post(`/un-rations/deliveries/${deliveryId}/receive`);
            await fetchDeliveries();
            await fetchItems();
            showAlert('Delivery marked as received and stock updated successfully!', 'success');
        } catch (error) {
            console.error('Failed to receive delivery:', error);
            showAlert(error.response?.data?.message || 'Failed to receive delivery', 'error');
        } finally {
            setReceivingId(null);
        }
    };

    useEffect(() => {
        fetchItems();
        fetchDeliveries();
    }, []);

    useEffect(() => {
        if (activeTab === 'deliveries') fetchDeliveries(deliverySearchQuery, deliveryStatusFilter);
        if (activeTab === 'history') fetchHistory();
        if (activeTab === 'matrix') fetchMatrix();
    }, [activeTab]);

    useEffect(() => {
        if (activeTab === 'deliveries') {
            const delayTimer = setTimeout(() => {
                fetchDeliveries(deliverySearchQuery, deliveryStatusFilter);
            }, 300);
            return () => clearTimeout(delayTimer);
        }
    }, [deliverySearchQuery, deliveryStatusFilter]);

    // Toggle Needed
    const handleToggleNeeded = async (itemId) => {
        try {
            const res = await api.patch(`/un-rations/items/${itemId}/toggle-needed`);
            setItems(prev => prev.map(item => item.id === itemId ? res.data.item : item));
            setStats(prev => ({
                ...prev,
                not_needed_count: res.data.item.is_needed ? prev.not_needed_count - 1 : prev.not_needed_count + 1
            }));
            showAlert(`Status updated: ${res.data.item.is_needed ? 'Marked as Needed' : 'Marked as Not Needed'}`, 'info');
        } catch (error) {
            console.error('Failed to toggle needed status:', error);
            showAlert('Failed to update needed status', 'error');
        }
    };

    // Handle Issue Submit
    const handleIssueSubmit = async (e) => {
        e.preventDefault();
        if (!selectedItem) return;
        setSaving(true);
        try {
            const res = await api.post(`/un-rations/items/${selectedItem.id}/issue`, {
                quantity: parseFloat(issueForm.quantity),
                issued_date: issueForm.issued_date,
                notes: issueForm.notes
            });
            setIsIssueModalOpen(false);
            fetchItems();
            showAlert('UN Rations issued to kitchen successfully!', 'success');
        } catch (error) {
            showAlert(error.response?.data?.message || 'Failed to issue rations', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Handle Restock Submit
    const handleRestockSubmit = async (e) => {
        e.preventDefault();
        if (!selectedItem) return;
        setSaving(true);
        try {
            await api.put(`/un-rations/items/${selectedItem.id}`, {
                action: 'restock',
                amount: parseFloat(restockForm.amount)
            });
            setIsRestockModalOpen(false);
            fetchItems();
            showAlert('UN item restocked successfully!', 'success');
        } catch (error) {
            showAlert(error.response?.data?.message || 'Failed to restock', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Handle Add Submit
    const handleAddSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post('/un-rations/items', addForm);
            setIsAddModalOpen(false);
            setAddForm({ unrs_code: '', subs_unrs: '', name: '', category: 'Ambient', unit: 'KG', packing_size: '1KG', stock_level: 0, is_needed: true });
            fetchItems();
            showAlert('UN Ration item created successfully!', 'success');
        } catch (error) {
            showAlert(error.response?.data?.message || 'Failed to create item', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Filtered Items
    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
            const matchesNeed = selectedNeedStatus === 'all' 
                ? true 
                : selectedNeedStatus === 'needed' ? item.is_needed : !item.is_needed;
            
            const q = searchQuery.toLowerCase();
            const matchesSearch = !q || 
                item.name.toLowerCase().includes(q) || 
                item.unrs_code.toLowerCase().includes(q) ||
                (item.subs_unrs && item.subs_unrs.toLowerCase().includes(q));

            return matchesCat && matchesNeed && matchesSearch;
        });
    }, [items, selectedCategory, selectedNeedStatus, searchQuery]);

    // Total Consumed Items Count in Matrix
    const totalConsumedItemsCount = useMemo(() => {
        if (!matrixData?.issues_map) return 0;
        return Object.keys(matrixData.issues_map).filter(id => 
            Object.values(matrixData.issues_map[id] || {}).some(v => Number(v) > 0)
        ).length;
    }, [matrixData]);

    // Matrix Items filtered by Search, Consumed-Only toggle, and Category
    const displayMatrixItems = useMemo(() => {
        if (!matrixData || !matrixData.items) return [];
        return matrixData.items.filter(it => {
            if (matrixFilterConsumedOnly) {
                const itemIssues = matrixData.issues_map?.[it.id] || {};
                const hasIssues = Object.values(itemIssues).some(v => Number(v) > 0);
                if (!hasIssues) return false;
            }
            if (matrixCategoryFilter !== 'All' && it.category !== matrixCategoryFilter) {
                return false;
            }
            if (matrixSearchQuery.trim()) {
                const q = matrixSearchQuery.toLowerCase().trim();
                const nameMatch = (it.name || '').toLowerCase().includes(q);
                const codeMatch = String(it.unrs_code || '').toLowerCase().includes(q);
                const subsMatch = String(it.subs_unrs || '').toLowerCase().includes(q);
                if (!nameMatch && !codeMatch && !subsMatch) return false;
            }
            return true;
        });
    }, [matrixData, matrixFilterConsumedOnly, matrixCategoryFilter, matrixSearchQuery]);

    // Build query params for report export or preview
    const getExportParams = (type = exportFilterType) => {
        const params = { filter_type: type };
        if (type === 'delivery') {
            if (exportDeliveryMode === 'single') {
                params.delivery_id = exportDeliveryId;
            } else {
                params.from_delivery_id = exportFromDeliveryId;
                params.to_delivery_id = exportToDeliveryId;
            }
        } else if (type === 'monthly') {
            params.month = exportMonth;
        } else if (type === 'custom_dates') {
            params.start_date = exportStartDate;
            params.end_date = exportEndDate;
        }
        return params;
    };

    // Download Excel with Filter Support
    const [exporting, setExporting] = useState(false);
    const handleDownloadExcel = async (overrideParams = null) => {
        setExporting(true);
        try {
            const params = overrideParams || getExportParams();
            const res = await api.get('/un-rations/export-excel', {
                params,
                responseType: 'blob'
            });

            // Derive sensible filename based on filter
            let filename = `RATION_REQUEST_UN_STOCK_${new Date().toISOString().split('T')[0]}`;
            if (params.filter_type === 'delivery') {
                if (params.delivery_id) {
                    const matchDel = deliveries.find(d => String(d.id) === String(params.delivery_id));
                    filename += `_NOTE_${matchDel ? matchDel.delivery_note_no : params.delivery_id}`;
                } else if (params.from_delivery_id && params.to_delivery_id) {
                    const dFrom = deliveries.find(d => String(d.id) === String(params.from_delivery_id));
                    const dTo = deliveries.find(d => String(d.id) === String(params.to_delivery_id));
                    filename += `_NOTE_${dFrom ? dFrom.delivery_note_no : params.from_delivery_id}_TO_${dTo ? dTo.delivery_note_no : params.to_delivery_id}`;
                }
            } else if (params.filter_type === 'monthly' && params.month) {
                filename += `_MONTH_${params.month.replace('-', '_')}`;
            } else if (params.filter_type === 'custom_dates' && params.start_date && params.end_date) {
                filename += `_${params.start_date.replace(/-/g, '')}_TO_${params.end_date.replace(/-/g, '')}`;
            }
            filename += '.xlsx';

            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
            setIsExportModalOpen(false);
        } catch (error) {
            console.error('Failed to export Excel report:', error);
            showAlert('Failed to export Excel report. Please ensure you are logged in.', 'error');
        } finally {
            setExporting(false);
        }
    };

    const handleApplyMatrixFilter = async () => {
        const params = getExportParams();
        setActiveMatrixFilter(params);
        setActiveTab('matrix');
        setIsExportModalOpen(false);
        await fetchMatrix(params);
    };

    const handleResetMatrixFilter = async () => {
        setActiveMatrixFilter(null);
        setExportFilterType('all');
        await fetchMatrix({});
    };

    // Toggle Sample Lot 2 for demonstration & testing
    const [seedingSample, setSeedingSample] = useState(false);
    const hasSampleLot2 = deliveries.some(d => d.delivery_note_no === 'P0626-0000007955');

    const handleToggleSampleLot2 = async () => {
        setSeedingSample(true);
        try {
            if (hasSampleLot2) {
                await api.delete('/un-rations/delete-sample-lot2');
                showAlert('Sample Lot 2 deleted successfully!', 'info');
            } else {
                await api.post('/un-rations/seed-sample-lot2');
                showAlert('Sample Lot 2 seeded successfully!', 'success');
            }
            await fetchDeliveries();
            await fetchItems();
            if (activeTab === 'matrix') await fetchMatrix();
        } catch (error) {
            showAlert(error.response?.data?.message || 'Failed to update sample lot', 'error');
        } finally {
            setSeedingSample(false);
        }
    };

    // Upload & Parse Delivery Note PDF
    const handleUploadSubmit = async (e) => {
        e.preventDefault();
        if (!uploadFile) return;

        const formData = new FormData();
        formData.append('pdf', uploadFile);

        setUploading(true);
        try {
            const res = await api.post('/un-rations/upload-delivery-pdf', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            setUploadResult(res.data);
            await fetchItems();
            await fetchDeliveries();
            if (activeTab === 'matrix') await fetchMatrix();
            showAlert('Delivery Note PDF uploaded and parsed successfully!', 'success');
        } catch (error) {
            console.error('Failed to upload delivery PDF:', error);
            showAlert(error.response?.data?.message || 'Failed to upload and parse delivery PDF', 'error');
        } finally {
            setUploading(false);
        }
    };

    const getCategoryIcon = (category) => {
        if (category === 'Frozen') return <Snowflake size={16} className="text-cyan-400" />;
        if (category === 'Chilled') return <ThermometerSnowflake size={16} className="text-blue-400" />;
        return <Sun size={16} className="text-amber-400" />;
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* TOP UN BRANDED HEADER */}
            <div className="glass-panel rounded-3xl p-6 border-b-0 border-r-0 border-l-cyan-500/40 flex flex-col xl:flex-row xl:items-center justify-between gap-6 shadow-2xl relative overflow-hidden bg-gradient-to-r from-blue-950/20 via-black/40 to-cyan-950/20">
                <div className="absolute -right-20 -top-20 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

                <div className="flex items-center gap-5 relative z-10">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_30px_rgba(6,182,212,0.25)]">
                        <Box size={32} strokeWidth={1.75} />
                    </div>

                    <div>
                        <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                UN Food Rations
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-white/5 text-slate-400 border border-white/10">
                                Order #4500183660
                            </span>
                        </div>
                        <h1 className="text-2xl xl:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-cyan-200 tracking-tight mt-1">
                            UN Rations Management
                        </h1>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Contract: <strong className="text-slate-300 font-mono">PD/C0045/26</strong> • Unit: <strong className="text-slate-300">Swat Police Unit (GON LKASWT01)</strong>
                        </p>
                    </div>
                </div>

                {/* TAB SWITCHER & EXCEL BUTTON */}
                <div className="flex flex-wrap items-center gap-3 relative z-10">
                    <div className="flex p-1.5 glass-panel rounded-2xl border-white/10 bg-black/50">
                        <button
                            onClick={() => setActiveTab('inventory')}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all ${
                                activeTab === 'inventory'
                                    ? 'bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <Package size={15} />
                            Rations Roster
                        </button>
                        <button
                            onClick={() => setActiveTab('matrix')}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all ${
                                activeTab === 'matrix'
                                    ? 'bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <FileSpreadsheet size={15} />
                            Ration Request Matrix
                        </button>
                        <button
                            onClick={() => setActiveTab('deliveries')}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all ${
                                activeTab === 'deliveries'
                                    ? 'bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <Truck size={15} />
                            Deliveries (PO)
                        </button>
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all ${
                                activeTab === 'history'
                                    ? 'bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <History size={15} />
                            History
                        </button>
                        <button
                            onClick={() => {
                                if (onOpenReports) onOpenReports();
                                else setActiveTab('reports');
                            }}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all ${
                                activeTab === 'reports'
                                    ? 'bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <FileSpreadsheet size={15} />
                            Reports Center (Daily / Weekly / Monthly)
                        </button>
                    </div>

                    <button
                        onClick={() => { setUploadFile(null); setUploadResult(null); setIsUploadModalOpen(true); }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/30 font-bold text-xs transition-all shadow-[0_0_20px_rgba(6,182,212,0.2)] cursor-pointer"
                        title="Upload a new UN Delivery Note PDF to update stock"
                    >
                        <UploadCloud size={16} />
                        Upload Delivery PDF
                    </button>

                    <button
                        onClick={() => setIsExportModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30 font-bold text-xs transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] cursor-pointer"
                        title="Download UN Ration Request Excel Report with custom filters"
                    >
                        <Filter size={15} />
                        Export .xlsx Report
                    </button>
                </div>
            </div>

            {/* UN KPI STATS CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-panel rounded-2xl p-4 border-l-2 border-l-cyan-500 bg-gradient-to-b from-cyan-500/[0.05] to-transparent">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span className="text-[10px] font-black uppercase tracking-widest">Total UN Items</span>
                        <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400"><Package size={15} /></div>
                    </div>
                    <div className="text-2xl font-black text-white font-mono">{stats.total_items}</div>
                    <div className="text-[10px] text-slate-500 mt-1">Full UN standard catalog</div>
                </div>

                <div className="glass-panel rounded-2xl p-4 border-l-2 border-l-emerald-500 bg-gradient-to-b from-emerald-500/[0.05] to-transparent">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span className="text-[10px] font-black uppercase tracking-widest">In Stock (Active)</span>
                        <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400"><CheckCircle2 size={15} /></div>
                    </div>
                    <div className="text-2xl font-black text-emerald-400 font-mono">{stats.in_stock_count}</div>
                    <div className="text-[10px] text-slate-500 mt-1">
                        {stats.in_stock_count > 0 ? 'Received from PO 4500183660' : 'Awaiting Delivery (Arriving Tomorrow)'}
                    </div>
                </div>

                <div className="glass-panel rounded-2xl p-4 border-l-2 border-l-amber-500 bg-gradient-to-b from-amber-500/[0.05] to-transparent">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span className="text-[10px] font-black uppercase tracking-widest">Not Needed Items</span>
                        <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400"><ShieldAlert size={15} /></div>
                    </div>
                    <div className="text-2xl font-black text-amber-400 font-mono">{stats.not_needed_count}</div>
                    <div className="text-[10px] text-slate-500 mt-1">Marked in Sheet 2 (Not required)</div>
                </div>

                <div className="glass-panel rounded-2xl p-4 border-l-2 border-l-indigo-500 bg-gradient-to-b from-indigo-500/[0.05] to-transparent">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                        <span className="text-[10px] font-black uppercase tracking-widest">Active Delivery Note</span>
                        <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400"><Truck size={15} /></div>
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                        <span className="text-sm font-black text-indigo-300 font-mono truncate">
                            {deliveries[0]?.delivery_note_no || 'P0626-0000007942'}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                            (deliveries[0]?.status || 'Received') === 'Received'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                        }`}>
                            {deliveries[0]?.status || 'Received'}
                        </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                        Feeding: {deliveries[0]?.feeding_strength || 90} • Meal Period {deliveries[0]?.meal_period || 6}
                    </div>
                </div>
            </div>

            {/* TAB 1: UN RATIONS ROSTER */}
            {activeTab === 'inventory' && (
                <div className="space-y-4">
                    {/* Filter & Search Bar */}
                    <div className="glass-panel rounded-2xl p-4 border-white/5 flex flex-col lg:flex-row items-center justify-between gap-4">
                        <div className="relative w-full lg:w-96">
                            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by UNRS Code (e.g. 1101) or Item Name..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-11 pr-4 py-2 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 text-xs focus:border-cyan-500/50 focus:outline-none"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                            {/* Category Filter */}
                            <div className="flex items-center p-1 bg-black/40 rounded-xl border border-white/5 text-[11px]">
                                {['All', 'Ambient', 'Chilled', 'Frozen'].map(cat => (
                                    <button
                                        key={cat}
                                        onClick={() => setSelectedCategory(cat)}
                                        className={`px-3 py-1 rounded-lg font-bold transition-all ${
                                            selectedCategory === cat ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-white'
                                        }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>

                            {/* Need Filter */}
                            <div className="flex items-center p-1 bg-black/40 rounded-xl border border-white/5 text-[11px]">
                                <button
                                    onClick={() => setSelectedNeedStatus('all')}
                                    className={`px-3 py-1 rounded-lg font-bold transition-all ${selectedNeedStatus === 'all' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}
                                >
                                    All Items
                                </button>
                                <button
                                    onClick={() => setSelectedNeedStatus('needed')}
                                    className={`px-3 py-1 rounded-lg font-bold transition-all ${selectedNeedStatus === 'needed' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-white'}`}
                                >
                                    Needed
                                </button>
                                <button
                                    onClick={() => setSelectedNeedStatus('not_needed')}
                                    className={`px-3 py-1 rounded-lg font-bold transition-all ${selectedNeedStatus === 'not_needed' ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:text-white'}`}
                                >
                                    Not Needed ({stats.not_needed_count})
                                </button>
                            </div>

                            <button
                                onClick={() => setIsAddModalOpen(true)}
                                className="px-4 py-2 rounded-xl bg-cyan-500 text-black font-black text-xs hover:bg-cyan-400 transition-all flex items-center gap-1.5"
                            >
                                <Plus size={15} /> Add UN Item
                            </button>
                        </div>
                    </div>

                    {/* Table View of UN Items */}
                    <div className="glass-panel rounded-2xl border-white/5 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="text-[10px] font-black uppercase tracking-widest text-slate-500 border-b border-white/5 bg-black/40">
                                        <th className="py-3 pl-4">UNRS Code</th>
                                        <th className="py-3">SUBS. UNRS</th>
                                        <th className="py-3">Material Description</th>
                                        <th className="py-3">Storage Section</th>
                                        <th className="py-3">Unit / Packing</th>
                                        <th className="py-3 text-right">Available Stock</th>
                                        <th className="py-3 text-center">Status</th>
                                        <th className="py-3 pr-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 font-mono">
                                    {loading ? (
                                        <tr>
                                            <td colSpan="8" className="py-12 text-center text-slate-500 font-sans">
                                                <Loader2 size={24} className="animate-spin mx-auto mb-2 text-cyan-400" />
                                                Loading UN Rations Catalog...
                                            </td>
                                        </tr>
                                    ) : filteredItems.length === 0 ? (
                                        <tr>
                                            <td colSpan="8" className="py-12 text-center text-slate-500 font-sans">
                                                No UN ration items match the filter criteria.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredItems.map(item => (
                                            <Fragment key={item.id}>
                                            <tr className={`hover:bg-white/[0.02] transition-colors ${item.subs_unrs ? 'bg-purple-950/10' : ''}`}>
                                                <td className="py-3 pl-4 font-black">
                                                    <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                                                        {item.unrs_code}
                                                    </span>
                                                </td>
                                                <td className="py-3 font-mono">
                                                    {item.subs_unrs ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleSubRow(item.id)}
                                                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 text-purple-300 font-black text-[11px] transition-colors cursor-pointer"
                                                            title="Click to view sub UN items and quantities"
                                                        >
                                                            {expandedSubRows[item.id] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                                            {item.subs_unrs}
                                                        </button>
                                                    ) : (
                                                        <span className="text-slate-600 text-xs">—</span>
                                                    )}
                                                </td>
                                                <td className="py-3 font-sans">
                                                    {item.subs_unrs ? (
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-purple-400 font-mono text-sm leading-none">↳</span>
                                                            <div>
                                                                <div className="font-bold text-white text-xs">{item.name}</div>
                                                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-300 font-mono">
                                                                    Sub of {item.unrs_code}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="font-bold text-white max-w-xs truncate block">{item.name}</span>
                                                    )}
                                                </td>
                                                <td className="py-3 font-sans">
                                                    <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-300">
                                                        {getCategoryIcon(item.category)}
                                                        {item.category}
                                                    </span>
                                                </td>
                                                <td className="py-3 text-slate-400 font-sans">
                                                    {item.unit} <span className="opacity-50 text-[10px]">({item.packing_size || '1' + item.unit})</span>
                                                </td>
                                                <td className="py-3 text-right">
                                                    <span className={`text-base font-black ${item.stock_level > 0 ? 'text-emerald-400' : 'text-slate-600'}`}>
                                                        {Number(item.stock_level).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500 ml-1">{item.unit}</span>
                                                </td>
                                                <td className="py-3 text-center font-sans">
                                                    {item.is_needed ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                            Needed
                                                        </span>
                                                    ) : (
                                                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20" title="Item listed in not needed sheet">
                                                            Not Needed
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 pr-4 text-right font-sans">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            onClick={() => { setSelectedItem(item); setIsIssueModalOpen(true); }}
                                                            disabled={item.stock_level <= 0}
                                                            className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/30 transition-all disabled:opacity-30 disabled:pointer-events-none"
                                                            title="Issue to Kitchen"
                                                        >
                                                            <Utensils size={14} />
                                                        </button>
                                                        <button
                                                            onClick={() => { setSelectedItem(item); setIsRestockModalOpen(true); }}
                                                            className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/30 transition-all"
                                                            title="Restock"
                                                        >
                                                            <Plus size={14} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleToggleNeeded(item.id)}
                                                            className={`p-1.5 rounded-lg border transition-all text-[10px] font-bold ${
                                                                item.is_needed
                                                                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                                                                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                                            }`}
                                                            title={item.is_needed ? 'Mark as Not Needed' : 'Mark as Needed'}
                                                        >
                                                            {item.is_needed ? 'Exclude' : 'Include'}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                            {item.subs_unrs && expandedSubRows[item.id] && (
                                                <tr className="bg-purple-950/20 border-t border-purple-500/20">
                                                    <td colSpan="8" className="px-6 py-3">
                                                        <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 mb-2">
                                                            Sub UN Items for {item.unrs_code} ({item.name})
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                                            {String(item.subs_unrs).split(',').map(s => s.trim()).filter(Boolean).map(subCode => {
                                                                const subItem = items.find(i => String(i.unrs_code) === subCode);
                                                                return (
                                                                    <div key={subCode} className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-slate-900/80 border border-purple-500/20">
                                                                        <div className="min-w-0">
                                                                            <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono font-bold text-[11px] mr-2">
                                                                                {subCode}
                                                                            </span>
                                                                            <span className="text-xs text-slate-200 font-sans truncate">
                                                                                {subItem ? subItem.name : 'Not in catalog'}
                                                                            </span>
                                                                        </div>
                                                                        <div className="text-right shrink-0 font-mono">
                                                                            {subItem ? (
                                                                                <>
                                                                                    <span className={`text-sm font-black ${subItem.stock_level > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                                                                                        {Number(subItem.stock_level).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                                                    </span>
                                                                                    <span className="text-[10px] text-slate-400 ml-1">{subItem.unit}</span>
                                                                                </>
                                                                            ) : (
                                                                                <span className="text-[10px] text-slate-500">—</span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                            </Fragment>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: UN RATION REQUEST MATRIX (Matching RATION REQUEST.xlsx) */}
            {activeTab === 'matrix' && (
                <div className="space-y-4">
                    <div className="glass-panel rounded-2xl p-5 border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-950/30 to-black/30">
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-lg font-black text-white">UN Ration Request & Daily Return Matrix</h3>
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                    Format: RATION REQUEST( not need these items).xlsx
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">
                                Horizontal itemized distribution sheet matching UN standard logistics return format
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                onClick={handleToggleSampleLot2}
                                disabled={seedingSample}
                                className={`px-4 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 border ${
                                    hasSampleLot2
                                        ? 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
                                        : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/20'
                                }`}
                            >
                                {seedingSample ? (
                                    <Loader2 size={15} className="animate-spin" />
                                ) : hasSampleLot2 ? (
                                    <>
                                        <Trash2 size={15} /> Remove Sample Lot 2
                                    </>
                                ) : (
                                    <>
                                        <Plus size={15} /> + Add Sample Lot 2 (Test)
                                    </>
                                )}
                            </button>
                            <button
                                onClick={() => setIsExportModalOpen(true)}
                                className="px-4 py-2.5 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30 font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                            >
                                <Filter size={15} /> Filter / Export Options
                            </button>
                            <button
                                onClick={() => handleDownloadExcel()}
                                disabled={exporting}
                                className="px-5 py-2.5 rounded-xl bg-emerald-500 text-black font-black text-xs hover:bg-emerald-400 disabled:opacity-50 transition-all flex items-center gap-2 cursor-pointer"
                            >
                                {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                                Download .xlsx Sheet
                            </button>
                        </div>
                    </div>

                    {/* ACTIVE FILTER BANNER (IF FILTER APPLIED) */}
                    {activeMatrixFilter && activeMatrixFilter.filter_type !== 'all' && (
                        <div className="p-3 px-4 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5">
                                <Filter size={15} className="text-cyan-400 shrink-0" />
                                <span className="text-slate-300">
                                    Active Filter:
                                    <strong className="text-cyan-300 ml-1.5 font-mono">
                                        {activeMatrixFilter.filter_type === 'delivery' && (
                                            activeMatrixFilter.delivery_id
                                                ? `Delivery Note: ${deliveries.find(d => String(d.id) === String(activeMatrixFilter.delivery_id))?.delivery_note_no || activeMatrixFilter.delivery_id}`
                                                : `Delivery Notes: ${deliveries.find(d => String(d.id) === String(activeMatrixFilter.from_delivery_id))?.delivery_note_no || activeMatrixFilter.from_delivery_id} → ${deliveries.find(d => String(d.id) === String(activeMatrixFilter.to_delivery_id))?.delivery_note_no || activeMatrixFilter.to_delivery_id}`
                                        )}
                                        {activeMatrixFilter.filter_type === 'monthly' && `Month: ${activeMatrixFilter.month}`}
                                        {activeMatrixFilter.filter_type === 'custom_dates' && `Between: ${activeMatrixFilter.start_date} → ${activeMatrixFilter.end_date}`}
                                    </strong>
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handleDownloadExcel(activeMatrixFilter)}
                                    disabled={exporting}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 font-bold border border-emerald-500/30 flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Download size={13} /> Export This Filter (.xlsx)
                                </button>
                                <button
                                    onClick={handleResetMatrixFilter}
                                    className="px-3 py-1.5 rounded-lg bg-white/10 text-slate-300 hover:text-white hover:bg-white/20 font-bold flex items-center gap-1 cursor-pointer"
                                >
                                    <X size={13} /> Clear Filter
                                </button>
                            </div>
                        </div>
                    )}

                    {matrixLoading ? (
                        <div className="py-20 text-center glass-panel rounded-2xl border-white/5">
                            <Loader2 size={32} className="animate-spin mx-auto mb-3 text-cyan-400" />
                            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Generating Live Matrix Report...</p>
                        </div>
                    ) : matrixData && (
                        <div className="space-y-3">
                            {/* MATRIX QUICK FILTER & SEARCH BAR */}
                            <div className="p-3.5 rounded-2xl glass-panel border-white/10 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                                <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
                                    {/* Live Search Input */}
                                    <div className="relative flex-1 min-w-[220px] max-w-md">
                                        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400" />
                                        <input
                                            type="text"
                                            value={matrixSearchQuery}
                                            onChange={(e) => setMatrixSearchQuery(e.target.value)}
                                            placeholder="Search item name or UNRS code (e.g. 4152, Juice, Coffee)..."
                                            className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all font-sans"
                                        />
                                        {matrixSearchQuery && (
                                            <button
                                                onClick={() => setMatrixSearchQuery('')}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                                            >
                                                <X size={13} />
                                            </button>
                                        )}
                                    </div>

                                    {/* Category Filter Pills */}
                                    <div className="flex items-center gap-1 bg-slate-950/60 p-1 rounded-xl border border-white/5 text-[11px]">
                                        {['All', 'Ambient', 'Chilled', 'Frozen'].map(cat => (
                                            <button
                                                key={cat}
                                                onClick={() => setMatrixCategoryFilter(cat)}
                                                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                                                    matrixCategoryFilter === cat
                                                        ? 'bg-cyan-500 text-black shadow-sm'
                                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                                }`}
                                            >
                                                {cat}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* View Mode Toggle */}
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setMatrixFilterConsumedOnly(false)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                            !matrixFilterConsumedOnly
                                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                                                : 'bg-white/5 text-slate-400 border-transparent hover:text-white hover:bg-white/10'
                                        }`}
                                    >
                                        All Catalog ({matrixData.items.length})
                                    </button>
                                    <button
                                        onClick={() => setMatrixFilterConsumedOnly(true)}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border flex items-center gap-1.5 ${
                                            matrixFilterConsumedOnly
                                                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                                                : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20 shadow-sm'
                                        }`}
                                    >
                                        <span className={`w-2 h-2 rounded-full ${matrixFilterConsumedOnly ? 'bg-slate-950' : 'bg-amber-400 animate-pulse'}`}></span>
                                        <span>Issued / Consumed Only ({totalConsumedItemsCount})</span>
                                    </button>
                                </div>
                            </div>

                            {/* Proactive Notice when 9 items were issued but user is viewing all 162 items */}
                            {totalConsumedItemsCount > 0 && !matrixFilterConsumedOnly && (
                                <div className="p-3 px-4 rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-transparent border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                                    <div className="flex items-center gap-2.5">
                                        <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300">
                                            <CheckCircle2 size={16} />
                                        </span>
                                        <span className="text-slate-200">
                                            <strong className="text-amber-300 font-bold">{totalConsumedItemsCount} Items</strong> have kitchen deductions recorded in this cycle. UN catalog has {matrixData.items.length} items total.
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => setMatrixFilterConsumedOnly(true)}
                                        className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <span>Show {totalConsumedItemsCount} Issued Items Side-by-Side</span>
                                        <span>→</span>
                                    </button>
                                </div>
                            )}

                            {/* TABLE PANEL */}
                            <div className="glass-panel rounded-2xl border-white/5 p-4 overflow-hidden">
                                <div className="overflow-x-auto max-h-[700px] custom-scrollbar border border-white/10 rounded-xl">
                                    <table className="w-full text-xs font-mono border-collapse whitespace-nowrap">
                                        <thead className="sticky top-0 z-20 bg-slate-900 border-b border-white/10">
                                            <tr>
                                                <th className="p-3 bg-slate-950 sticky left-0 z-30 font-black text-cyan-400 border-r border-white/10 uppercase tracking-widest min-w-[200px]">
                                                    FIELDS ({displayMatrixItems.length} ITEMS)
                                                </th>
                                                {displayMatrixItems.map(it => {
                                                    const isIssued = Object.values(matrixData.issues_map[it.id] || {}).some(v => Number(v) > 0);
                                                    return (
                                                        <th key={it.id} className={`p-2.5 font-bold border-r border-white/5 text-center min-w-[140px] transition-colors ${
                                                            isIssued ? 'bg-amber-500/10 hover:bg-amber-500/15' : 'hover:bg-white/[0.02]'
                                                        }`}>
                                                            {isIssued && (
                                                                <div className="flex items-center justify-center mb-1">
                                                                    <span className="px-1.5 py-0.2 rounded text-[8px] bg-amber-500 text-slate-950 font-black tracking-wider uppercase shadow-[0_0_8px_rgba(245,158,11,0.5)]">
                                                                        ISSUED
                                                                    </span>
                                                                </div>
                                                            )}
                                                            <div className={`truncate text-[11px] ${isIssued ? 'text-amber-200 font-black' : 'text-white'}`} title={it.name}>
                                                                {it.name}
                                                            </div>
                                                            <div className="text-[10px] font-mono mt-0.5 flex items-center justify-center gap-1.5">
                                                                <span className={`${isIssued ? 'text-amber-400 font-black' : 'text-cyan-400 font-bold'}`}>{it.unrs_code}</span>
                                                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-white/10 text-slate-300 font-sans font-medium uppercase">{it.unit || 'KG'}</span>
                                                            </div>
                                                        </th>
                                                    );
                                                })}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {displayMatrixItems.length === 0 ? (
                                                <tr>
                                                    <td colSpan={100} className="p-10 text-center text-slate-400 font-sans">
                                                        <p className="text-sm font-bold text-slate-300 mb-1">No items match your filter criteria.</p>
                                                        <p className="text-xs text-slate-500">Try adjusting your search query or reset the filters.</p>
                                                        <button
                                                            onClick={() => {
                                                                setMatrixSearchQuery('');
                                                                setMatrixCategoryFilter('All');
                                                                setMatrixFilterConsumedOnly(false);
                                                            }}
                                                            className="mt-3 px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold text-xs hover:bg-cyan-500/30 border border-cyan-500/30"
                                                        >
                                                            Reset Filters
                                                        </button>
                                                    </td>
                                                </tr>
                                            ) : (() => {
                                                const cyclesList = matrixData.cycles && matrixData.cycles.length > 0
                                                    ? matrixData.cycles
                                                    : [{
                                                        delivery_id: 1,
                                                        delivery_note_no: 'P0626-0000007942',
                                                        delivery_date: '2026-11-16',
                                                        meal_period: '6',
                                                        dates: matrixData.dates || []
                                                    }];

                                                let prevBalances = {};

                                                return cyclesList.map((cyc, cIdx) => {
                                                    const itemStats = {};
                                                    matrixData.items.forEach(it => {
                                                        const prevBal = cIdx > 0 
                                                            ? (prevBalances[it.id] !== undefined ? prevBalances[it.id] : Number(cyc.bf_stocks?.[it.id] || 0))
                                                            : Number(cyc.bf_stocks?.[it.id] || 0);

                                                        const initial = cyc.initial_stocks && cyc.initial_stocks[it.id] !== undefined
                                                            ? Number(cyc.initial_stocks[it.id])
                                                            : (cIdx === 0 && (!cyc.bf_stocks || Object.keys(cyc.bf_stocks).length === 0) ? Number(it.stock_level) : 0);

                                                        let consumption = 0;
                                                        if (cyc.dates) {
                                                            cyc.dates.forEach(d => {
                                                                consumption += Number(matrixData.issues_map[it.id]?.[d] || 0);
                                                            });
                                                        }

                                                        const totalStock = prevBal + initial;
                                                        const balance = totalStock - consumption;

                                                        itemStats[it.id] = { initial, prevBal, totalStock, consumption, balance };
                                                    });

                                                    // Update running balance for next cycle
                                                    matrixData.items.forEach(it => {
                                                        prevBalances[it.id] = itemStats[it.id].balance;
                                                    });

                                                    return (
                                                        <React.Fragment key={cyc.delivery_id || cIdx}>
                                                            {/* Row 1: Balance Brought Forward (B/F) */}
                                                            <tr className="bg-slate-900/80 font-bold border-t border-indigo-500/30">
                                                                <td className="p-2.5 pl-3 bg-slate-950 sticky left-0 z-10 font-bold text-indigo-400 border-r border-white/10 uppercase tracking-wider">
                                                                    BALANCE BROUGHT FORWARD (B/F)
                                                                </td>
                                                                {displayMatrixItems.map(it => (
                                                                    <td key={it.id} className="p-2.5 text-center text-indigo-300 font-mono border-r border-white/5">
                                                                        {itemStats[it.id].prevBal.toFixed(2)}
                                                                    </td>
                                                                ))}
                                                            </tr>

                                                            {/* Row 2: Initial Stock */}
                                                            <tr className="bg-amber-950/20 font-bold border-t border-amber-500/20">
                                                                <td className="p-2.5 pl-3 bg-slate-950 sticky left-0 z-10 font-bold text-amber-400 border-r border-white/10 uppercase tracking-wider">
                                                                    INITIAL STOCK
                                                                </td>
                                                                {displayMatrixItems.map(it => (
                                                                    <td key={it.id} className="p-2.5 text-center text-amber-400 font-mono border-r border-white/5">
                                                                        {itemStats[it.id].initial.toFixed(2)}
                                                                    </td>
                                                                ))}
                                                            </tr>

                                                            {/* Row 3: Total Stock */}
                                                            <tr className="bg-cyan-950/25 font-bold border-t border-cyan-500/30">
                                                                <td className="p-2.5 pl-3 bg-slate-950 sticky left-0 z-10 font-bold text-cyan-300 border-r border-white/10 uppercase tracking-wider">
                                                                    TOTAL STOCK
                                                                </td>
                                                                {displayMatrixItems.map(it => (
                                                                    <td key={it.id} className="p-2.5 text-center text-cyan-300 font-black font-mono border-r border-white/5">
                                                                        {itemStats[it.id].totalStock.toFixed(2)}
                                                                    </td>
                                                                ))}
                                                            </tr>

                                                            {/* Daily 14 Days Rows */}
                                                            {cyc.dates && cyc.dates.length > 0 ? (
                                                                cyc.dates.map(date => (
                                                                    <tr key={date} className="hover:bg-white/[0.02]">
                                                                        <td className="p-2 pl-3 bg-slate-950 sticky left-0 z-10 font-bold text-slate-300 border-r border-white/10">
                                                                            {date}
                                                                        </td>
                                                                        {displayMatrixItems.map(it => {
                                                                            const val = matrixData.issues_map[it.id]?.[date] || 0;
                                                                            return (
                                                                                <td key={it.id} className={`p-2 text-center border-r border-white/5 font-mono ${
                                                                                    val > 0 
                                                                                        ? 'bg-amber-500/20 text-amber-300 font-black shadow-[inset_0_0_8px_rgba(245,158,11,0.2)]' 
                                                                                        : 'text-slate-600'
                                                                                }`}>
                                                                                    {val > 0 ? (
                                                                                        <span className="inline-block px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-400/40 font-black">
                                                                                            {val.toFixed(2)}
                                                                                        </span>
                                                                                    ) : '—'}
                                                                                </td>
                                                                            );
                                                                        })}
                                                                    </tr>
                                                                ))
                                                            ) : (
                                                                <tr>
                                                                    <td className="p-3 pl-3 bg-slate-950 sticky left-0 z-10 text-slate-500">NO DEDUCTIONS</td>
                                                                    <td colSpan={displayMatrixItems.length} className="p-3 text-center text-slate-500 font-sans italic">
                                                                        14-day daily consumption deductions will appear row by row here.
                                                                    </td>
                                                                </tr>
                                                            )}

                                                            {/* Total Consumption Row */}
                                                            <tr className="bg-amber-950/20 font-bold border-t border-amber-500/30">
                                                                <td className="p-2.5 pl-3 bg-slate-950 sticky left-0 z-10 font-bold text-amber-300 border-r border-white/10">
                                                                    TOTAL CONSUMPTION
                                                                </td>
                                                                {displayMatrixItems.map(it => {
                                                                    const cons = itemStats[it.id].consumption;
                                                                    return (
                                                                        <td key={it.id} className={`p-2.5 text-center border-r border-white/5 font-mono ${
                                                                            cons > 0 ? 'bg-amber-500/25 text-amber-300 font-black text-sm' : 'text-amber-300/40'
                                                                        }`}>
                                                                            {cons.toFixed(2)}
                                                                        </td>
                                                                    );
                                                                })}
                                                            </tr>

                                                            {/* Closing Balance Row */}
                                                            <tr className={`font-black border-t-2 ${
                                                                cIdx === cyclesList.length - 1
                                                                    ? 'bg-amber-950/40 border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.15)]'
                                                                    : 'bg-purple-950/30 border-purple-500/50'
                                                            }`}>
                                                                <td className="p-3 pl-3 bg-slate-950 sticky left-0 z-10 font-black border-r border-white/10">
                                                                    {cIdx === cyclesList.length - 1 ? (
                                                                        <div className="flex items-center gap-1.5 text-amber-300">
                                                                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                                                                            <span>FINAL CLOSING BALANCE</span>
                                                                        </div>
                                                                    ) : (
                                                                        <span className="text-purple-300">CLOSING BALANCE</span>
                                                                    )}
                                                                </td>
                                                                {displayMatrixItems.map(it => (
                                                                    <td key={it.id} className={`p-3 text-center text-sm border-r border-white/5 font-black ${
                                                                        cIdx === cyclesList.length - 1
                                                                            ? 'text-amber-300 bg-amber-500/10'
                                                                            : 'text-purple-300'
                                                                    }`}>
                                                                        {itemStats[it.id].balance.toFixed(2)}
                                                                    </td>
                                                                ))}
                                                            </tr>
                                                        </React.Fragment>
                                                    );
                                                });
                                            })()}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Sheet 2 Preview (Not Needed Items) */}
                                <div className="mt-6 pt-6 border-t border-white/10">
                                    <h4 className="text-sm font-bold text-amber-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <ShieldAlert size={16} />
                                        Sheet 2: Not Needed Items ({matrixData.not_needed.length} items)
                                    </h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                                        {matrixData.not_needed.map((nn, idx) => (
                                            <div key={nn.id} className="p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-center justify-between text-xs">
                                                <div>
                                                    <span className="text-[10px] text-slate-500 mr-2">#{idx+1}</span>
                                                    <span className="font-bold text-white font-mono">{nn.unrs_code}</span>
                                                    <div className="text-[11px] text-slate-300 truncate max-w-[150px]">{nn.name}</div>
                                                </div>
                                                <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-500/20 text-amber-300">Excluded</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 3: INWARD DELIVERIES (PO 4500183660) */}
            {activeTab === 'deliveries' && (
                <div className="space-y-5">
                    {/* Top Action Banner */}
                    <div className="glass-panel rounded-2xl p-4 border border-cyan-500/30 bg-gradient-to-r from-cyan-950/30 via-slate-900/50 to-blue-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                                <UploadCloud size={20} />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-white">Import Incoming UN Delivery Note</h4>
                                <p className="text-xs text-slate-400">Upload GCC Services Delivery Note PDF (e.g. 4500183660.pdf) to automatically extract headers and credit stock</p>
                            </div>
                        </div>
                        <button
                            onClick={() => { setUploadFile(null); setUploadResult(null); setIsUploadModalOpen(true); }}
                            className="px-4 py-2 rounded-xl bg-cyan-500 text-black font-black text-xs hover:bg-cyan-400 transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center gap-2 self-start sm:self-auto cursor-pointer"
                        >
                            <UploadCloud size={15} /> Upload PDF Delivery Note
                        </button>
                    </div>

                    {/* Search and Filters Bar */}
                    <div className="glass-panel rounded-2xl p-4 border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="relative flex-1 max-w-md">
                            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by Delivery Note #, Order #, Unit, Location, Filename..."
                                value={deliverySearchQuery}
                                onChange={(e) => setDeliverySearchQuery(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                            />
                            {deliverySearchQuery && (
                                <button
                                    onClick={() => setDeliverySearchQuery('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-1">Status:</span>
                            {['All', 'Received', 'Incoming'].map((st) => (
                                <button
                                    key={st}
                                    onClick={() => setDeliveryStatusFilter(st)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        deliveryStatusFilter === st
                                            ? 'bg-cyan-500 text-black shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                                            : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white border border-white/5'
                                    }`}
                                >
                                    {st}
                                </button>
                            ))}
                        </div>
                    </div>

                    {deliveryLoading ? (
                        <div className="py-20 text-center glass-panel rounded-2xl border-white/5">
                            <Loader2 size={32} className="animate-spin mx-auto mb-3 text-cyan-400" />
                            <p className="text-xs text-slate-400">Loading delivery notes...</p>
                        </div>
                    ) : deliveries.length === 0 ? (
                        <div className="py-16 text-center glass-panel rounded-2xl border-white/5">
                            <Truck size={32} className="mx-auto mb-2 text-slate-500" />
                            <p className="text-white font-bold">No deliveries found</p>
                            <p className="text-xs text-slate-400 mt-1">Try clearing your search query or upload a Delivery Note PDF.</p>
                        </div>
                    ) : (
                        (() => {
                            const dateGroups = [];
                            const byDate = new Map();
                            deliveries.forEach(d => {
                                const dateKey = d.delivery_date ? String(d.delivery_date).split('T')[0] : 'Unknown';
                                if (!byDate.has(dateKey)) {
                                    const arr = [];
                                    byDate.set(dateKey, arr);
                                    dateGroups.push({ dateKey, items: arr });
                                }
                                byDate.get(dateKey).push(d);
                            });
                            return dateGroups.map(({ dateKey, items: groupDels }) => {
                                const sorted = [...groupDels].sort((a, b) => (b.items?.length || 0) - (a.items?.length || 0));
                                const del = sorted[0];
                                const subDeliveries = sorted.slice(1);
                                const isExpanded = !!expandedDeliveries[del.id];
                                const itemFilter = (deliveryItemSearch[del.id] || '').toLowerCase();
                                const filteredItems = (del.items || []).filter(it => 
                                    !itemFilter || 
                                    (it.item_description && it.item_description.toLowerCase().includes(itemFilter)) ||
                                    (it.unrs_code && String(it.unrs_code).toLowerCase().includes(itemFilter)) ||
                                    (it.subs_unrs && String(it.subs_unrs).toLowerCase().includes(itemFilter))
                                );

                                return (
                                <div key={del.id} className="glass-panel rounded-3xl border-white/10 p-6 space-y-4 hover:border-cyan-500/20 transition-all">
                                    {/* Card Header */}
                                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/5">
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2.5">
                                                <span className="text-lg font-black text-white font-mono tracking-tight">
                                                    DELIVERY NOTE: {del.delivery_note_no}
                                                </span>
                                                {subDeliveries.length > 0 && (
                                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                                        +{subDeliveries.length} Same-Day Note{subDeliveries.length > 1 ? 's' : ''} ({dateKey})
                                                    </span>
                                                )}
                                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                                    del.status === 'Received'
                                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                                        : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 animate-pulse'
                                                }`}>
                                                    {del.status === 'Incoming' ? 'Incoming (Pending)' : del.status}
                                                </span>
                                                {del.pdf_filename && (
                                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-blue-500/10 text-blue-300 border border-blue-500/20 flex items-center gap-1">
                                                        <FileText size={10} /> {del.pdf_filename}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-400">
                                                Final Order: <strong className="text-white font-mono">{del.order_no}</strong> • Delivery Date: <strong className="text-white">{del.delivery_date ? String(del.delivery_date).split('T')[0] : '—'}</strong>
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2.5">
                                            {del.status !== 'Received' && (
                                                <button
                                                    onClick={() => handleReceiveDelivery(del.id)}
                                                    disabled={receivingId === del.id}
                                                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-black font-black text-xs hover:bg-emerald-400 disabled:opacity-50 transition-all shadow-[0_0_15px_rgba(16,185,129,0.3)] cursor-pointer"
                                                    title="Confirm receipt of this delivery and add items to stock"
                                                >
                                                    {receivingId === del.id ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                                                    {receivingId === del.id ? 'Receiving...' : 'Confirm Stock Receipt'}
                                                </button>
                                            )}

                                            {/* Delete / Revert Delivery Button */}
                                            <button
                                                onClick={() => handleDeleteDeliveryClick(del)}
                                                disabled={deletingDelivery}
                                                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 font-bold text-xs hover:bg-red-500 hover:text-white transition-all cursor-pointer"
                                                title="Delete this delivery note and revert received stock"
                                            >
                                                <Trash2 size={13} />
                                                <span>Delete & Revert Stock</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* 2-Column UN Delivery Note Header Metadata (Exact Match with GCC PDF) */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-black/40 border border-white/5 text-xs font-sans">
                                        {/* Left Column */}
                                        <div className="space-y-2 border-b md:border-b-0 md:border-r border-white/5 pb-3 md:pb-0 md:pr-4">
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">UNIT NAME:</span>
                                                <span className="font-bold text-white text-right">{del.unit_name || 'Swat Police Unit'}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">DELIVERY LOCATION:</span>
                                                <span className="font-mono text-cyan-300 text-right">{del.delivery_location || '3510 [GON LKASWT01]'}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">MEAL PERIOD:</span>
                                                <span className="font-mono text-white text-right">{del.meal_period || '6 [16 Nov 2026]'}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">MEAL WEEK:</span>
                                                <span className="font-mono text-white text-right">{del.meal_week || '1 [16 Nov 2026]'}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">FINAL FOOD ORDER NO:</span>
                                                <span className="font-mono font-bold text-amber-300 text-right">{del.order_no || '4500183660'}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">SALES ORDER NO:</span>
                                                <span className="font-mono text-white text-right">{del.sales_order_no || del.order_no || '4500183660'}</span>
                                            </div>
                                        </div>

                                        {/* Right Column */}
                                        <div className="space-y-2 md:pl-2">
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">DELIVERY NOTE NO:</span>
                                                <span className="font-mono font-black text-cyan-400 text-right">{del.delivery_note_no}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">DELIVERY DATE:</span>
                                                <span className="font-bold text-white text-right">{del.delivery_date ? String(del.delivery_date).split('T')[0] : '—'}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">MODE OF DELIVERY:</span>
                                                <span className="font-bold text-cyan-200 text-right">{del.mode_of_delivery || 'Water'}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">FEEDING STRENGTH:</span>
                                                <span className="font-mono font-bold text-emerald-400 text-right">{del.feeding_strength || 90} Personnel</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1 border-b border-white/5">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">SERVICE REQUEST NO:</span>
                                                <span className="font-mono text-slate-300 text-right">{del.service_request_no || '—'}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-1">
                                                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">UN CONTRACT NO:</span>
                                                <span className="font-mono text-white text-right">{del.contract_no || 'PD/C0045/26'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Quick Summary & Items Toggle */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                                        <div className="flex items-center gap-4 text-xs text-slate-400">
                                            <span>
                                                Line Items: <strong className="text-cyan-400 font-mono text-sm">{del.items?.length || del.total_items_count || 0}</strong>
                                            </span>
                                            <span>•</span>
                                            <span>
                                                Total Qty Received: <strong className="text-emerald-400 font-mono text-sm">
                                                    {(del.total_qty_received 
                                                        ? Number(del.total_qty_received) 
                                                        : (del.items || []).reduce((s, it) => s + Number(it.qty_received || 0), 0)
                                                    ).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </strong>
                                            </span>
                                        </div>

                                        <button
                                            onClick={() => toggleDeliveryExpand(del.id)}
                                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-bold text-xs transition-all border border-white/10 cursor-pointer self-start sm:self-auto"
                                        >
                                            <Eye size={13} />
                                            <span>{isExpanded ? 'Hide Line Items' : `View Line Items (${del.items?.length || 0})`}</span>
                                            <ChevronDown size={14} className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                        </button>
                                    </div>

                                    {/* Expandable Line Items Table */}
                                    {isExpanded && (
                                        <div className="space-y-3 pt-2 border-t border-white/5 animate-in fade-in duration-200">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="relative flex-1 max-w-xs">
                                                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                                    <input
                                                        type="text"
                                                        placeholder="Filter line items by UNRS or name..."
                                                        value={deliveryItemSearch[del.id] || ''}
                                                        onChange={(e) => setDeliveryItemSearch(prev => ({ ...prev, [del.id]: e.target.value }))}
                                                        className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                                                    />
                                                </div>
                                                <span className="text-[11px] text-slate-500 font-mono">
                                                    Showing {filteredItems.length} of {del.items?.length || 0} items
                                                </span>
                                            </div>

                                            <div className="overflow-x-auto max-h-96 custom-scrollbar border border-white/5 rounded-2xl">
                                                <table className="w-full text-left text-xs font-mono">
                                                    <thead className="bg-black/60 sticky top-0 text-[10px] uppercase tracking-wider text-slate-500 border-b border-white/5">
                                                        <tr>
                                                            <th className="py-2.5 pl-3">UNRS</th>
                                                            <th className="py-2.5">Sub. UNRS</th>
                                                            <th className="py-2.5 font-sans">Description</th>
                                                            <th className="py-2.5 font-sans">Section</th>
                                                            <th className="py-2.5 text-right">Qty Sent</th>
                                                            <th className="py-2.5 text-right">Qty Received</th>
                                                            <th className="py-2.5 pr-3 text-right">UOM</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-white/5">
                                                        {filteredItems.map((it) => (
                                                            <tr key={it.id} className="hover:bg-white/[0.02]">
                                                                <td className="py-2 pl-3 font-bold text-cyan-400">{it.unrs_code}</td>
                                                                <td className="py-2 text-slate-400">{it.subs_unrs || '—'}</td>
                                                                <td className="py-2 font-sans font-bold text-white truncate max-w-xs">{it.item_description}</td>
                                                                <td className="py-2 font-sans text-slate-300">{it.section}</td>
                                                                <td className="py-2 text-right text-slate-300">{Number(it.qty_sent).toFixed(2)}</td>
                                                                <td className="py-2 text-right font-black text-emerald-400">{Number(it.qty_received).toFixed(2)}</td>
                                                                <td className="py-2 pr-3 text-right text-slate-500">{it.uom}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                    {subDeliveries.length > 0 && (
                                        <div className="pt-3 border-t border-purple-500/20 space-y-2">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
                                                Linked Same-Day Delivery Notes ({dateKey})
                                            </div>
                                            {subDeliveries.map(sub => {
                                                const isSubExpanded = !!expandedDeliveries[sub.id];
                                                return (
                                                    <div key={sub.id} className="rounded-2xl bg-purple-950/20 border border-purple-500/20 p-4 space-y-2">
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="text-sm font-black text-white font-mono">
                                                                    DELIVERY NOTE: {sub.delivery_note_no}
                                                                </span>
                                                                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                                                    {sub.status}
                                                                </span>
                                                                <span className="text-xs text-slate-400">
                                                                    Line Items: <strong className="text-cyan-400 font-mono">{sub.items?.length || 0}</strong>
                                                                </span>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => setExpandedDeliveries(prev => ({ ...prev, [sub.id]: !prev[sub.id] }))}
                                                                className="px-3 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 text-xs font-bold flex items-center gap-1 transition-colors"
                                                            >
                                                                {isSubExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                                                {isSubExpanded ? 'Hide Items' : 'View Items'}
                                                            </button>
                                                        </div>
                                                        {isSubExpanded && (
                                                            <div className="overflow-x-auto pt-2">
                                                                <table className="w-full text-left text-xs">
                                                                    <thead>
                                                                        <tr className="text-slate-400 border-b border-white/10">
                                                                            <th className="py-1.5 pl-2">UNRS</th>
                                                                            <th className="py-1.5">Description</th>
                                                                            <th className="py-1.5 text-right">Qty Sent</th>
                                                                            <th className="py-1.5 pr-2 text-right">UOM</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody className="divide-y divide-white/5 font-mono">
                                                                        {(sub.items || []).map(it => (
                                                                            <tr key={it.id} className="hover:bg-white/[0.02]">
                                                                                <td className="py-1.5 pl-2 text-cyan-400 font-bold">{it.unrs_code}</td>
                                                                                <td className="py-1.5 font-sans text-slate-200">{it.item_description}</td>
                                                                                <td className="py-1.5 text-right font-black text-emerald-400">{Number(it.qty_sent).toFixed(2)}</td>
                                                                                <td className="py-1.5 pr-2 text-right text-slate-500">{it.uom}</td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        });
                        })()
                    )}
                </div>
            )}

            {/* TAB 4: UN CONSUMPTION HISTORY */}
            {activeTab === 'history' && (
                <div className="space-y-4">
                    {/* HISTORY HEADER & VIEW MODE SELECTOR */}
                    <div className="glass-panel rounded-3xl p-6 border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-3">
                                <h3 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
                                    <History size={20} className="text-cyan-400" />
                                    UN Daily Consumption Logs
                                </h3>
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                                    Historical Roster
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">
                                Historical logs, kitchen deductions & issue timeline across UN Standard Ration packs
                            </p>
                        </div>

                        {/* VIEW MODE SELECTOR */}
                        <div className="flex items-center p-1.5 glass-panel rounded-2xl border-white/10 bg-black/40 self-start md:self-auto">
                            <button
                                type="button"
                                onClick={() => setHistoryViewMode('item')}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black tracking-wide transition-all ${
                                    historyViewMode === 'item'
                                        ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <Package size={14} />
                                By Item
                            </button>
                            <button
                                type="button"
                                onClick={() => setHistoryViewMode('date')}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black tracking-wide transition-all ${
                                    historyViewMode === 'date'
                                        ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <Calendar size={14} />
                                Daily Log
                            </button>
                            <button
                                type="button"
                                onClick={() => setHistoryViewMode('table')}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black tracking-wide transition-all ${
                                    historyViewMode === 'table'
                                        ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <Layers size={14} />
                                Flat Table
                            </button>
                        </div>
                    </div>

                    {/* OVERVIEW STATS CARDS */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-cyan-500 bg-gradient-to-b from-cyan-500/[0.05] to-transparent">
                            <div className="flex items-center justify-between text-slate-400 mb-2">
                                <span className="text-[10px] font-black uppercase tracking-widest">Total Issued Records</span>
                                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400"><Clock size={16} /></div>
                            </div>
                            <div className="text-3xl font-black text-white font-mono">{historyStats.totalRecords}</div>
                            <div className="text-[11px] text-slate-500 mt-1 font-medium">Logged issue transactions</div>
                        </div>

                        <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-amber-500 bg-gradient-to-b from-amber-500/[0.05] to-transparent">
                            <div className="flex items-center justify-between text-slate-400 mb-2">
                                <span className="text-[10px] font-black uppercase tracking-widest">Total Quantity Issued</span>
                                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400"><TrendingDown size={16} /></div>
                            </div>
                            <div className="text-3xl font-black text-amber-300 font-mono">-{historyStats.totalQty}</div>
                            <div className="text-[11px] text-slate-500 mt-1 font-medium">Aggregated units disbursed</div>
                        </div>

                        <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-emerald-500 bg-gradient-to-b from-emerald-500/[0.05] to-transparent">
                            <div className="flex items-center justify-between text-slate-400 mb-2">
                                <span className="text-[10px] font-black uppercase tracking-widest">Distinct Items Active</span>
                                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400"><Package size={16} /></div>
                            </div>
                            <div className="text-3xl font-black text-emerald-400 font-mono">{historyStats.uniqueItems}</div>
                            <div className="text-[11px] text-slate-500 mt-1 font-medium">Items with logged deductions</div>
                        </div>

                        <div className="glass-panel rounded-2xl p-5 border-l-2 border-l-purple-500 bg-gradient-to-b from-purple-500/[0.05] to-transparent">
                            <div className="flex items-center justify-between text-slate-400 mb-2">
                                <span className="text-[10px] font-black uppercase tracking-widest">Top Issued Item</span>
                                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400"><Sparkles size={16} /></div>
                            </div>
                            <div className="text-lg font-black text-purple-300 truncate font-mono">{historyStats.topItem.name}</div>
                            <div className="text-[11px] text-slate-400 mt-1 font-mono">
                                {historyStats.topItem.quantity.toLocaleString()} issued
                            </div>
                        </div>
                    </div>

                    {/* FILTER & SEARCH BAR */}
                    <div className="glass-panel rounded-3xl p-5 border-white/5 space-y-4">
                        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                            {/* Search Input */}
                            <div className="relative w-full lg:w-96">
                                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search by item name, UNRS code (e.g. UNRS-001), category..."
                                    value={historySearchQuery}
                                    onChange={(e) => setHistorySearchQuery(e.target.value)}
                                    className="w-full pl-11 pr-4 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 text-xs focus:border-cyan-500/50 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all font-sans"
                                />
                            </div>

                            {/* Category Filter Pills */}
                            <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0">
                                {['All', 'Ambient', 'Chilled', 'Frozen'].map(cat => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setHistoryCategory(cat)}
                                        className={`px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                                            historyCategory === cat
                                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                                                : 'text-slate-400 hover:text-white bg-white/5 border border-transparent'
                                        }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Quick Date Presets & Custom Date Pickers */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/5 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mr-1">Period:</span>
                                <button
                                    type="button"
                                    onClick={() => handleHistoryPresetChange('all')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${historyDatePreset === 'all' ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'}`}
                                >
                                    All Time
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleHistoryPresetChange('deductionPeriod')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${historyDatePreset === 'deductionPeriod' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-400 hover:text-white'}`}
                                >
                                    Nov 05 – Nov 14 (Special Period)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleHistoryPresetChange('nov2026')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${historyDatePreset === 'nov2026' ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'}`}
                                >
                                    November 2026
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleHistoryPresetChange('last7')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${historyDatePreset === 'last7' ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'}`}
                                >
                                    Last 7 Days
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleHistoryPresetChange('last30')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${historyDatePreset === 'last30' ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'}`}
                                >
                                    Last 30 Days
                                </button>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Range:</span>
                                <input
                                    type="date"
                                    value={historyStartDate}
                                    onChange={(e) => { setHistoryStartDate(e.target.value); setHistoryDatePreset('custom'); }}
                                    className="px-2.5 py-1 bg-black/40 border border-white/10 rounded-lg text-white text-[11px] focus:border-cyan-500/50 outline-none"
                                />
                                <span className="text-slate-600">→</span>
                                <input
                                    type="date"
                                    value={historyEndDate}
                                    onChange={(e) => { setHistoryEndDate(e.target.value); setHistoryDatePreset('custom'); }}
                                    className="px-2.5 py-1 bg-black/40 border border-white/10 rounded-lg text-white text-[11px] focus:border-cyan-500/50 outline-none"
                                />
                                {(historyStartDate || historyEndDate) && (
                                    <button
                                        type="button"
                                        onClick={() => { setHistoryStartDate(''); setHistoryEndDate(''); setHistoryDatePreset('all'); }}
                                        className="text-[10px] text-cyan-400 hover:underline font-bold ml-1"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* MAIN CONTENT AREA */}
                    {historyLoading ? (
                        <div className="py-24 text-center glass-panel rounded-3xl border-white/5">
                            <Loader2 size={32} className="animate-spin mx-auto text-cyan-400 mb-2" />
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading UN consumption records...</p>
                        </div>
                    ) : filteredHistoryIssues.length === 0 ? (
                        <div className="glass-panel rounded-3xl p-16 flex flex-col items-center justify-center text-center border-dashed border border-white/10">
                            <div className="w-16 h-16 rounded-full bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-4">
                                <Clock size={28} />
                            </div>
                            <h3 className="text-lg font-bold text-white mb-1">No Consumption Records Found</h3>
                            <p className="text-xs text-slate-400 max-w-md mb-6">
                                No UN ration issues match your selected search or date criteria. Try resetting your filters to view all entries.
                            </p>
                            <button
                                type="button"
                                onClick={() => { setHistorySearchQuery(''); setHistoryCategory('All'); handleHistoryPresetChange('all'); }}
                                className="px-5 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-bold text-xs hover:bg-cyan-500/30 transition-all cursor-pointer"
                            >
                                Reset All Filters
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* ACCORDION CONTROLS */}
                            <div className="flex items-center justify-between px-2 text-xs text-slate-400">
                                <span className="font-semibold">
                                    Showing {filteredHistoryIssues.length} entries in{' '}
                                    <span className="text-amber-400 font-bold uppercase">{historyViewMode} view</span>
                                </span>
                                {historyViewMode !== 'table' && (
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (historyViewMode === 'item') expandAllHistory(historyItemsGrouped.map(i => i.id));
                                                if (historyViewMode === 'date') expandAllHistory(historyDatesGrouped.map(d => d.date));
                                            }}
                                            className="hover:text-white font-medium transition-colors cursor-pointer"
                                        >
                                            Expand All
                                        </button>
                                        <span>•</span>
                                        <button
                                            type="button"
                                            onClick={collapseAllHistory}
                                            className="hover:text-white font-medium transition-colors cursor-pointer"
                                        >
                                            Collapse All
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* 1. VIEW MODE: BY ITEM (ITEM VIEW) */}
                            {historyViewMode === 'item' && (
                                <div className="space-y-3">
                                    {historyItemsGrouped.map(item => {
                                        const isExpanded = !!expandedHistoryGroups[item.id];
                                        return (
                                            <div key={item.id} className="glass-panel rounded-2xl border-white/5 overflow-hidden transition-all duration-300 hover:border-amber-500/20">
                                                <div 
                                                    onClick={() => toggleHistoryGroup(item.id)}
                                                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                                                            <Package size={20} />
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                {item.unrs_code && (
                                                                    <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm" title="UN Ration Scale Code">
                                                                        {item.unrs_code}
                                                                    </span>
                                                                )}
                                                                <h3 className="text-base font-black text-white">{item.name}</h3>
                                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/5 text-slate-400 border border-white/10 uppercase">
                                                                    {item.category}
                                                                </span>
                                                                {item.sub_category && (
                                                                    <span className="text-[9px] font-semibold text-amber-400/80">
                                                                        {item.sub_category}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                                                                <span>{item.issueCount} issue events</span>
                                                                <span>•</span>
                                                                <span>Available Stock: <strong className="text-emerald-400 font-mono">{Number(item.currentStock).toLocaleString()} {item.unit}</strong></span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-6 justify-between md:justify-end shrink-0">
                                                        <div className="text-right">
                                                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Deducted</div>
                                                            <div className="text-xl font-black text-amber-400 font-mono">
                                                                -{Number(item.totalIssued).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                                <span className="text-xs font-bold text-amber-500/70 ml-1">{item.unit}</span>
                                                            </div>
                                                        </div>
                                                        <div className="p-2 rounded-xl bg-white/5 text-slate-400 group-hover:text-white transition-colors">
                                                            {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* EXPANDED ITEM DEDUCTIONS LIST */}
                                                {isExpanded && (
                                                    <div className="border-t border-white/5 bg-black/40 p-4 animate-in slide-in-from-top-2 duration-200">
                                                        <div className="overflow-x-auto">
                                                            <table className="w-full text-left text-xs">
                                                                <thead>
                                                                    <tr className="text-[10px] font-bold uppercase tracking-widest text-slate-500 border-b border-white/5">
                                                                        <th className="pb-2.5 pl-2">Issue Date</th>
                                                                        <th className="pb-2.5">Quantity Deducted</th>
                                                                        <th className="pb-2.5">Unit</th>
                                                                        <th className="pb-2.5">Notes</th>
                                                                        <th className="pb-2.5">Logged Time</th>
                                                                        <th className="pb-2.5 pr-2 text-right">Actions</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody className="divide-y divide-white/5 font-mono">
                                                                    {item.records.map((rec) => (
                                                                        <tr key={rec.id} className="hover:bg-white/[0.02] text-slate-300 group">
                                                                            <td className="py-2.5 pl-2 font-bold text-white flex items-center gap-2 whitespace-nowrap">
                                                                                <Calendar size={13} className="text-amber-500" />
                                                                                {rec.issued_date ? String(rec.issued_date).split('T')[0] : '—'}
                                                                            </td>
                                                                            <td className="py-2.5 text-amber-400 font-bold text-sm">
                                                                                -{Number(rec.quantity).toFixed(2)}
                                                                            </td>
                                                                            <td className="py-2.5 text-slate-400">{item.unit}</td>
                                                                            <td className="py-2.5 font-sans text-slate-400 italic">
                                                                                {rec.notes || '—'}
                                                                            </td>
                                                                            <td className="py-2.5 text-[10px] text-slate-500 font-sans whitespace-nowrap">
                                                                                {rec.created_at ? new Date(rec.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                                                            </td>
                                                                            <td className="py-2.5 pr-2 text-right font-sans whitespace-nowrap">
                                                                                <div className="flex items-center justify-end gap-1.5">
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => openEditHistoryModal(rec)}
                                                                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition-all inline-flex items-center gap-1 cursor-pointer shadow-sm hover:shadow-amber-500/20"
                                                                                        title="Edit date, quantity or notes (Super Admin Password required)"
                                                                                    >
                                                                                        <Edit2 size={12} />
                                                                                        <span>Edit</span>
                                                                                    </button>
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => openDeleteHistoryModal(rec)}
                                                                                        className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all cursor-pointer"
                                                                                        title="Delete record and restore stock (Super Admin Password required)"
                                                                                    >
                                                                                        <Trash2 size={13} />
                                                                                    </button>
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* 2. VIEW MODE: BY DATE (DAILY LOG) */}
                            {historyViewMode === 'date' && (
                                <div className="space-y-3">
                                    {historyDatesGrouped.map(dateGroup => {
                                        const isExpanded = !!expandedHistoryGroups[dateGroup.date];
                                        return (
                                            <div key={dateGroup.date} className="glass-panel rounded-2xl border-white/5 overflow-hidden transition-all duration-300 hover:border-amber-500/20">
                                                <div
                                                    onClick={() => toggleHistoryGroup(dateGroup.date)}
                                                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                                                            <Calendar size={20} />
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <h3 className="text-base font-black text-white">{dateGroup.date}</h3>
                                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/5 text-slate-400 border border-white/10 uppercase">
                                                                    Daily Batch
                                                                </span>
                                                            </div>
                                                            <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                                                                <span>{dateGroup.itemsCount} issues recorded</span>
                                                                <span>•</span>
                                                                <span>Total Disbursed: <strong className="text-amber-400 font-mono">-{dateGroup.totalQuantity.toFixed(2)}</strong></span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-4">
                                                        <div className="p-2 rounded-xl bg-white/5 text-slate-400 group-hover:text-white transition-colors">
                                                            {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Expanded Daily Issues Table */}
                                                {isExpanded && (
                                                    <div className="border-t border-white/5 bg-black/40 p-4 animate-in slide-in-from-top-2 duration-200">
                                                        <div className="overflow-x-auto">
                                                            <table className="w-full text-left text-xs font-mono">
                                                                <thead>
                                                                    <tr className="text-[10px] font-bold uppercase tracking-widest text-slate-500 border-b border-white/5">
                                                                        <th className="pb-2.5 pl-2">UNRS Code</th>
                                                                        <th className="pb-2.5 font-sans">Item Name</th>
                                                                        <th className="pb-2.5">Category</th>
                                                                        <th className="pb-2.5 text-right">Deducted Qty</th>
                                                                        <th className="pb-2.5">Unit</th>
                                                                        <th className="pb-2.5 font-sans">Notes</th>
                                                                        <th className="pb-2.5 pr-2 text-right font-sans">Actions</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody className="divide-y divide-white/5">
                                                                    {dateGroup.records.map(rec => (
                                                                        <tr key={rec.id} className="hover:bg-white/[0.02] text-slate-300">
                                                                            <td className="py-2.5 pl-2 font-bold text-cyan-400">{rec.item?.unrs_code || '—'}</td>
                                                                            <td className="py-2.5 font-sans font-bold text-white">{rec.item?.name}</td>
                                                                            <td className="py-2.5 text-[10px] text-slate-400 uppercase">{rec.item?.category}</td>
                                                                            <td className="py-2.5 text-right font-black text-amber-400">-{Number(rec.quantity).toFixed(2)}</td>
                                                                            <td className="py-2.5 text-slate-400">{rec.item?.unit}</td>
                                                                            <td className="py-2.5 font-sans text-slate-400 italic max-w-xs truncate">{rec.notes || '—'}</td>
                                                                            <td className="py-2.5 pr-2 text-right font-sans whitespace-nowrap">
                                                                                <div className="flex items-center justify-end gap-1.5">
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => openEditHistoryModal(rec)}
                                                                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition-all inline-flex items-center gap-1 cursor-pointer"
                                                                                    >
                                                                                        <Edit2 size={12} /> Edit
                                                                                    </button>
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => openDeleteHistoryModal(rec)}
                                                                                        className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                                                                    >
                                                                                        <Trash2 size={13} />
                                                                                    </button>
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* 3. VIEW MODE: FLAT TABLE */}
                            {historyViewMode === 'table' && (
                                <div className="glass-panel rounded-2xl border-white/5 overflow-hidden">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-xs font-mono">
                                            <thead className="bg-black/40 text-[10px] uppercase tracking-wider text-slate-500 border-b border-white/5">
                                                <tr>
                                                    <th className="py-2.5 pl-4">Issue Date</th>
                                                    <th className="py-2.5">UNRS Code</th>
                                                    <th className="py-2.5 font-sans">Item Name</th>
                                                    <th className="py-2.5 text-right">Deducted Quantity</th>
                                                    <th className="py-2.5">Unit</th>
                                                    <th className="py-2.5 font-sans">Notes</th>
                                                    <th className="py-2.5 pr-4 text-right font-sans">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                                {filteredHistoryIssues.map(iss => (
                                                    <tr key={iss.id} className="hover:bg-white/[0.02] transition-colors">
                                                        <td className="py-2.5 pl-4 font-bold text-white whitespace-nowrap">
                                                            {iss.issued_date ? String(iss.issued_date).split('T')[0] : '—'}
                                                        </td>
                                                        <td className="py-2.5 font-bold text-cyan-400">{iss.item?.unrs_code}</td>
                                                        <td className="py-2.5 font-sans font-bold text-slate-200">{iss.item?.name}</td>
                                                        <td className="py-2.5 text-right font-black text-amber-400">-{Number(iss.quantity).toFixed(2)}</td>
                                                        <td className="py-2.5 text-slate-400">{iss.item?.unit}</td>
                                                        <td className="py-2.5 font-sans text-slate-400 italic max-w-xs truncate">{iss.notes || '—'}</td>
                                                        <td className="py-2.5 pr-4 text-right whitespace-nowrap font-sans">
                                                            <div className="flex items-center justify-end gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEditHistoryModal(iss)}
                                                                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition-all inline-flex items-center gap-1.5 cursor-pointer"
                                                                    title="Edit consumption log (Requires Super Admin Password)"
                                                                >
                                                                    <Edit2 size={12} /> Edit
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openDeleteHistoryModal(iss)}
                                                                    className="p-1 rounded-lg text-rose-400/70 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                                                    title="Delete record & restore stock (Requires Super Admin Password)"
                                                                >
                                                                    <Trash2 size={13} />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* TAB 5: UN DAILY / WEEKLY / MONTHLY REPORTS */}
            {activeTab === 'reports' && (
                <RationsReportCenter initialSource="un" onBackToInventory={() => setActiveTab('inventory')} />
            )}

            {/* ISSUE TO KITCHEN MODAL */}
            {isIssueModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsIssueModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-white/5 bg-gradient-to-b from-cyan-500/10 to-transparent flex justify-between items-center rounded-t-3xl">
                            <div>
                                <span className="text-[10px] font-mono font-bold text-cyan-400">UNRS: {selectedItem.unrs_code}</span>
                                <h2 className="text-lg font-black text-white">{selectedItem.name}</h2>
                            </div>
                            <button onClick={() => setIsIssueModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16}/></button>
                        </div>
                        
                        <form onSubmit={handleIssueSubmit} className="p-6 space-y-4">
                            <div className="flex justify-between items-center px-4 py-3 rounded-xl bg-black/40 border border-white/5">
                                <span className="text-xs font-bold text-slate-400 uppercase">Available UN Stock</span>
                                <span className="text-lg font-black text-emerald-400 font-mono">
                                    {Number(selectedItem.stock_level).toFixed(2)} {selectedItem.unit}
                                </span>
                            </div>

                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Issue Quantity ({selectedItem.unit})</label>
                                <input
                                    required
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    max={selectedItem.stock_level}
                                    value={issueForm.quantity}
                                    onChange={e => setIssueForm({...issueForm, quantity: e.target.value})}
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white font-mono text-lg focus:border-cyan-500/50 outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Issue Date</label>
                                <input
                                    required
                                    type="date"
                                    value={issueForm.issued_date}
                                    onChange={e => setIssueForm({...issueForm, issued_date: e.target.value})}
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:border-cyan-500/50 outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Notes / Meal Type</label>
                                <textarea
                                    value={issueForm.notes}
                                    onChange={e => setIssueForm({...issueForm, notes: e.target.value})}
                                    placeholder="e.g. Lunch meal issue for 90 personnel"
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:border-cyan-500/50 outline-none resize-none h-20"
                                ></textarea>
                            </div>

                            <button
                                type="submit"
                                disabled={saving || selectedItem.stock_level <= 0}
                                className="w-full py-3.5 rounded-xl bg-cyan-500 text-black font-black text-xs hover:bg-cyan-400 transition-all disabled:opacity-40"
                            >
                                {saving ? <Loader2 size={16} className="animate-spin mx-auto"/> : 'Confirm UN Ration Issue'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* RESTOCK MODAL */}
            {isRestockModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsRestockModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-white/5 bg-gradient-to-b from-cyan-500/10 to-transparent flex justify-between items-center rounded-t-3xl">
                            <div>
                                <span className="text-[10px] font-mono font-bold text-cyan-400">UNRS: {selectedItem.unrs_code}</span>
                                <h2 className="text-lg font-black text-white">Restock UN Item</h2>
                            </div>
                            <button onClick={() => setIsRestockModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16}/></button>
                        </div>
                        
                        <form onSubmit={handleRestockSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Received Quantity ({selectedItem.unit})</label>
                                <input
                                    required
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={restockForm.amount}
                                    onChange={e => setRestockForm({...restockForm, amount: e.target.value})}
                                    className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white font-mono text-lg focus:border-cyan-500/50 outline-none"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full py-3.5 rounded-xl bg-cyan-500 text-black font-black text-xs hover:bg-cyan-400 transition-all"
                            >
                                {saving ? <Loader2 size={16} className="animate-spin mx-auto"/> : 'Confirm Stock Addition'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* ADD ITEM MODAL */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsAddModalOpen(false)}></div>
                    <div className="glass-panel rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-white/5 bg-gradient-to-b from-cyan-500/10 to-transparent flex justify-between items-center rounded-t-3xl">
                            <h2 className="text-lg font-black text-white">Add UN Ration Item</h2>
                            <button onClick={() => setIsAddModalOpen(false)} className="p-2 rounded-full hover:bg-white/10 text-slate-400"><X size={16}/></button>
                        </div>
                        
                        <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">UNRS (Main)</label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="e.g. 1101"
                                        value={addForm.unrs_code}
                                        onChange={e => setAddForm({...addForm, unrs_code: e.target.value})}
                                        className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-mono text-xs focus:border-cyan-500/50 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block mb-1">SUBS. UNRS</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. 1195 (Optional)"
                                        value={addForm.subs_unrs}
                                        onChange={e => setAddForm({...addForm, subs_unrs: e.target.value})}
                                        className="w-full px-3.5 py-2.5 bg-black/40 border border-purple-500/30 rounded-xl text-purple-300 font-mono text-xs focus:border-purple-500/60 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Storage Section</label>
                                    <select
                                        value={addForm.category}
                                        onChange={e => setAddForm({...addForm, category: e.target.value})}
                                        className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:border-cyan-500/50 outline-none"
                                    >
                                        <option value="Ambient" className="bg-slate-900">Ambient (Dry)</option>
                                        <option value="Chilled" className="bg-slate-900">Chilled (Fresh)</option>
                                        <option value="Frozen" className="bg-slate-900">Frozen</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Item Description</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="e.g. BEANS BLACK EYE DRIED"
                                    value={addForm.name}
                                    onChange={e => setAddForm({...addForm, name: e.target.value})}
                                    className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:border-cyan-500/50 outline-none"
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Unit</label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="KG / L / EA"
                                        value={addForm.unit}
                                        onChange={e => setAddForm({...addForm, unit: e.target.value})}
                                        className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:border-cyan-500/50 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Packing</label>
                                    <input
                                        type="text"
                                        placeholder="1KG / 1L"
                                        value={addForm.packing_size}
                                        onChange={e => setAddForm({...addForm, packing_size: e.target.value})}
                                        className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:border-cyan-500/50 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Initial Stock</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={addForm.stock_level}
                                        onChange={e => setAddForm({...addForm, stock_level: parseFloat(e.target.value) || 0})}
                                        className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white text-xs focus:border-cyan-500/50 outline-none font-mono"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-2 pt-2">
                                <input
                                    type="checkbox"
                                    id="is_needed_check"
                                    checked={addForm.is_needed}
                                    onChange={e => setAddForm({...addForm, is_needed: e.target.checked})}
                                    className="w-4 h-4 rounded text-cyan-500 focus:ring-0 cursor-pointer"
                                />
                                <label htmlFor="is_needed_check" className="text-xs text-slate-300 font-bold cursor-pointer">
                                    Item is needed for consumption (uncheck if not needed)
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full py-3.5 mt-2 rounded-xl bg-cyan-500 text-black font-black text-xs hover:bg-cyan-400 transition-all"
                            >
                                {saving ? <Loader2 size={16} className="animate-spin mx-auto"/> : 'Save UN Item'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* UPLOAD DELIVERY NOTE PDF MODAL */}
            {isUploadModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
                    <div className="glass-panel w-full max-w-lg rounded-3xl border-cyan-500/30 p-6 space-y-5 bg-gradient-to-b from-slate-900 via-slate-950 to-black relative shadow-2xl">
                        <div className="flex items-center justify-between pb-4 border-b border-white/10">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                                    <UploadCloud size={22} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white">Upload UN Delivery Note (PDF)</h3>
                                    <p className="text-xs text-slate-400">Automatic PDF line-item parsing & stock inventory update</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsUploadModalOpen(false)}
                                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition-all cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {uploadResult ? (
                            <div className="space-y-4">
                                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 space-y-2">
                                    <div className="flex items-center gap-2 font-bold text-sm">
                                        <CheckCircle2 size={18} className="text-emerald-400" />
                                        <span>Delivery Imported Successfully!</span>
                                    </div>
                                    <p className="text-xs text-slate-300">{uploadResult.message}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Delivery Note #</span>
                                        <span className="text-white font-mono font-bold text-sm">{uploadResult.delivery?.delivery_note_no}</span>
                                    </div>
                                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Order (PO) #</span>
                                        <span className="text-white font-mono font-bold text-sm">{uploadResult.delivery?.order_no}</span>
                                    </div>
                                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Line Items Parsed</span>
                                        <span className="text-cyan-400 font-mono font-bold text-sm">{uploadResult.items_count} items</span>
                                    </div>
                                    <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Stock Added</span>
                                        <span className="text-emerald-400 font-mono font-bold text-sm">+{uploadResult.total_stock_added}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => { setIsUploadModalOpen(false); setUploadResult(null); }}
                                    className="w-full py-3 rounded-xl bg-cyan-500 text-black hover:bg-cyan-400 font-black text-xs transition-all cursor-pointer"
                                >
                                    Close & View Inventory
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleUploadSubmit} className="space-y-4">
                                <div className="p-6 rounded-2xl border-2 border-dashed border-cyan-500/40 bg-cyan-500/[0.03] text-center space-y-3 relative hover:border-cyan-400 transition-all">
                                    <input
                                        type="file"
                                        accept="application/pdf"
                                        onChange={(e) => setUploadFile(e.target.files[0] || null)}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        required
                                    />
                                    <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 flex items-center justify-center mx-auto">
                                        <FileText size={24} />
                                    </div>
                                    <div>
                                        {uploadFile ? (
                                            <div className="space-y-1">
                                                <p className="text-sm font-bold text-cyan-300 font-mono truncate max-w-xs mx-auto">{uploadFile.name}</p>
                                                <p className="text-[11px] text-slate-400">{(uploadFile.size / 1024).toFixed(1)} KB • Click to change file</p>
                                            </div>
                                        ) : (
                                            <>
                                                <p className="text-sm font-bold text-white">Click or drag & drop Delivery Note PDF</p>
                                                <p className="text-[11px] text-slate-400 mt-1">Official GCC Services Delivery Note (PDF format, up to 20MB)</p>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-slate-300 flex items-start gap-2.5">
                                    <AlertCircle size={15} className="text-blue-400 shrink-0 mt-0.5" />
                                    <span>The system will automatically extract PO numbers, contract details, feeding strength, and all line items (Ambient, Frozen, Chilled) and credit them directly into your UN Rations stock.</span>
                                </div>

                                <div className="flex items-center justify-end gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsUploadModalOpen(false)}
                                        className="px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 text-xs font-bold transition-all cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={!uploadFile || uploading}
                                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-black font-black text-xs hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer"
                                    >
                                        {uploading ? <Loader2 size={15} className="animate-spin" /> : <UploadCloud size={15} />}
                                        {uploading ? 'Parsing PDF & Updating Stock...' : 'Import & Update Stock'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* DELETE DELIVERY MODAL */}
            {isDeleteModalOpen && deliveryToDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-black/75 backdrop-blur-md" 
                        onClick={() => !deletingDelivery && setIsDeleteModalOpen(false)}
                    ></div>
                    <div className="glass-panel rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-200 border border-red-500/30 overflow-hidden shadow-[0_0_50px_rgba(239,68,68,0.2)]">
                        <div className="p-6 bg-gradient-to-b from-red-500/20 via-red-950/10 to-transparent border-b border-white/5 flex items-start gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0">
                                <Trash2 size={24} />
                            </div>
                            <div>
                                <span className="text-[10px] font-mono font-bold text-red-400 uppercase tracking-widest">Delete & Revert Delivery</span>
                                <h3 className="text-lg font-black text-white mt-0.5">
                                    Delete Delivery #{deliveryToDelete.delivery_note_no}?
                                </h3>
                                <p className="text-xs text-slate-400 mt-1">
                                    This action will rollback all stock added from this delivery and remove the record.
                                </p>
                            </div>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="p-4 rounded-2xl bg-black/50 border border-white/5 space-y-2 text-xs">
                                <div className="flex justify-between text-slate-300">
                                    <span>Delivery Note No:</span>
                                    <strong className="text-white font-mono">{deliveryToDelete.delivery_note_no}</strong>
                                </div>
                                <div className="flex justify-between text-slate-300">
                                    <span>Unit / Location:</span>
                                    <strong className="text-white">{deliveryToDelete.unit_name || 'Swat Police Unit'} ({deliveryToDelete.delivery_location || '3510'})</strong>
                                </div>
                                <div className="flex justify-between text-slate-300">
                                    <span>Associated Line Items:</span>
                                    <strong className="text-cyan-400 font-mono">{deliveryToDelete.items?.length || deliveryToDelete.total_items_count || 0} items</strong>
                                </div>
                                <div className="flex justify-between text-slate-300">
                                    <span>Status:</span>
                                    <span className="font-bold text-emerald-400">{deliveryToDelete.status}</span>
                                </div>
                            </div>

                            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs flex items-start gap-3">
                                <AlertCircle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <strong className="font-bold block text-amber-300">තොග නැවත අඩු කිරීම (Stock Reversal Warning):</strong>
                                    <p className="text-[11px] leading-relaxed text-slate-300">
                                        මෙම Delivery Note එක මකා දැමීමෙන්, මෙම PDF එක හරහා Inventory එකට එක් වූ සියලුම භාණ්ඩ තොග (Stock Received) ස්වයංක්‍රීයව අඩු වී (Revert) කලින් තිබූ තත්ත්වයට පත්වනු ඇත. තවද 14 Days Rations Matrix එකද යාවත්කාලීන වනු ඇත.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3">
                                <button
                                    type="button"
                                    disabled={deletingDelivery}
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    className="px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 text-xs font-bold transition-all cursor-pointer"
                                >
                                    Cancel (අවලංගු කරන්න)
                                </button>
                                <button
                                    type="button"
                                    disabled={deletingDelivery}
                                    onClick={confirmDeleteDelivery}
                                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(239,68,68,0.4)] cursor-pointer disabled:opacity-50"
                                >
                                    {deletingDelivery ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                    {deletingDelivery ? 'Reverting Stock...' : 'Yes, Delete & Revert Stock'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* EXPORT & FILTER MODAL */}
            {isExportModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-black/80 backdrop-blur-md" 
                        onClick={() => !exporting && setIsExportModalOpen(false)}
                    ></div>
                    <div className="glass-panel rounded-3xl w-full max-w-2xl relative z-10 animate-in zoom-in-95 duration-200 border border-cyan-500/30 overflow-hidden shadow-[0_0_60px_rgba(6,182,212,0.25)]">
                        {/* Modal Header */}
                        <div className="p-6 bg-gradient-to-b from-cyan-500/20 via-cyan-950/10 to-transparent border-b border-white/10 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.3)]">
                                    <FileSpreadsheet size={24} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest">Excel Export & Reporting</span>
                                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-500/20 text-emerald-400 font-mono">RATION REQUEST.xlsx</span>
                                    </div>
                                    <h3 className="text-xl font-black text-white mt-0.5">Filter & Export Return Matrix</h3>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsExportModalOpen(false)}
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-6">
                            {/* Filter Mode Selection */}
                            <div>
                                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2.5">
                                    Select Filter Mode (වාර්තා පෙරහන් ක්‍රමය තෝරන්න)
                                </label>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setExportFilterType('delivery')}
                                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                            exportFilterType === 'delivery'
                                                ? 'bg-cyan-500/20 border-cyan-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.25)]'
                                                : 'bg-black/40 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
                                        }`}
                                    >
                                        <Truck size={18} className={exportFilterType === 'delivery' ? 'text-cyan-400 mb-1.5' : 'text-slate-500 mb-1.5'} />
                                        <div className="text-xs font-bold">Delivery Note</div>
                                        <div className="text-[10px] opacity-70">Single or Note A → B</div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setExportFilterType('monthly')}
                                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                            exportFilterType === 'monthly'
                                                ? 'bg-cyan-500/20 border-cyan-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.25)]'
                                                : 'bg-black/40 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
                                        }`}
                                    >
                                        <Calendar size={18} className={exportFilterType === 'monthly' ? 'text-cyan-400 mb-1.5' : 'text-slate-500 mb-1.5'} />
                                        <div className="text-xs font-bold">Monthly</div>
                                        <div className="text-[10px] opacity-70">By Month & Year</div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setExportFilterType('custom_dates')}
                                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                            exportFilterType === 'custom_dates'
                                                ? 'bg-cyan-500/20 border-cyan-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.25)]'
                                                : 'bg-black/40 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
                                        }`}
                                    >
                                        <Clock size={18} className={exportFilterType === 'custom_dates' ? 'text-cyan-400 mb-1.5' : 'text-slate-500 mb-1.5'} />
                                        <div className="text-xs font-bold">Selected 2 Days</div>
                                        <div className="text-[10px] opacity-70">Custom Date Range</div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setExportFilterType('all')}
                                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                            exportFilterType === 'all'
                                                ? 'bg-cyan-500/20 border-cyan-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.25)]'
                                                : 'bg-black/40 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
                                        }`}
                                    >
                                        <Layers size={18} className={exportFilterType === 'all' ? 'text-cyan-400 mb-1.5' : 'text-slate-500 mb-1.5'} />
                                        <div className="text-xs font-bold">All Deliveries</div>
                                        <div className="text-[10px] opacity-70">Complete Stack</div>
                                    </button>
                                </div>
                            </div>

                            {/* Sub-Panel: Filter Controls depending on chosen mode */}
                            <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-4">
                                {/* Mode 1: Delivery Note */}
                                {exportFilterType === 'delivery' && (
                                    <div className="space-y-4">
                                        <div className="flex flex-wrap items-center gap-4 border-b border-white/10 pb-3">
                                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                                                <input
                                                    type="radio"
                                                    name="deliveryMode"
                                                    checked={exportDeliveryMode === 'single'}
                                                    onChange={() => setExportDeliveryMode('single')}
                                                    className="text-cyan-500 focus:ring-cyan-500"
                                                />
                                                <span className={exportDeliveryMode === 'single' ? 'text-cyan-300' : 'text-slate-400'}>
                                                    Single Delivery Note (තනි Note එකක්)
                                                </span>
                                            </label>
                                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                                                <input
                                                    type="radio"
                                                    name="deliveryMode"
                                                    checked={exportDeliveryMode === 'range'}
                                                    onChange={() => setExportDeliveryMode('range')}
                                                    className="text-cyan-500 focus:ring-cyan-500"
                                                />
                                                <span className={exportDeliveryMode === 'range' ? 'text-cyan-300' : 'text-slate-400'}>
                                                    Delivery Note Range (Note A සිට Note B දක්වා)
                                                </span>
                                            </label>
                                        </div>

                                        {exportDeliveryMode === 'single' ? (
                                            <div>
                                                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                                                    Select Delivery Note
                                                </label>
                                                <select
                                                    value={exportDeliveryId}
                                                    onChange={(e) => setExportDeliveryId(e.target.value)}
                                                    className="w-full bg-slate-900 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                                                >
                                                    {deliveries.map(del => (
                                                        <option key={del.id} value={del.id}>
                                                            {del.delivery_note_no} • {del.delivery_date || 'Date N/A'} • ({del.items?.length || 0} items)
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                                                        From Delivery Note (ආරම්භක Note එක)
                                                    </label>
                                                    <select
                                                        value={exportFromDeliveryId}
                                                        onChange={(e) => setExportFromDeliveryId(e.target.value)}
                                                        className="w-full bg-slate-900 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                                                    >
                                                        {deliveries.map(del => (
                                                            <option key={del.id} value={del.id}>
                                                                {del.delivery_note_no} • {del.delivery_date}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                                                        To Delivery Note (අවසාන Note එක)
                                                    </label>
                                                    <select
                                                        value={exportToDeliveryId}
                                                        onChange={(e) => setExportToDeliveryId(e.target.value)}
                                                        className="w-full bg-slate-900 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                                                    >
                                                        {deliveries.map(del => (
                                                            <option key={del.id} value={del.id}>
                                                                {del.delivery_note_no} • {del.delivery_date}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Mode 2: Monthly */}
                                {exportFilterType === 'monthly' && (
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                                            Select Month & Year (අවශ්‍ය මාසය තෝරන්න)
                                        </label>
                                        <input
                                            type="month"
                                            value={exportMonth}
                                            onChange={(e) => setExportMonth(e.target.value)}
                                            className="w-full bg-slate-900 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                                        />
                                        <p className="text-[11px] text-slate-400 mt-2">
                                            තෝරාගත් මාසයට අයත් සියලුම දින සහ ඒ හා සම්බන්ධ Delivery cycles පමණක් ගණනය කර Excel එක සකස් වේ.
                                        </p>
                                    </div>
                                )}

                                {/* Mode 3: Custom Date Range */}
                                {exportFilterType === 'custom_dates' && (
                                    <div className="space-y-3">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                                                    Start Date (ආරම්භක දිනය)
                                                </label>
                                                <input
                                                    type="date"
                                                    value={exportStartDate}
                                                    onChange={(e) => setExportStartDate(e.target.value)}
                                                    className="w-full bg-slate-900 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                                                    End Date (අවසාන දිනය)
                                                </label>
                                                <input
                                                    type="date"
                                                    value={exportEndDate}
                                                    onChange={(e) => setExportEndDate(e.target.value)}
                                                    className="w-full bg-slate-900 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                                                />
                                            </div>
                                        </div>
                                        <p className="text-[11px] text-slate-400">
                                            මෙම දින 2 අතර කාලසීමාව සඳහා පමණක් දෛනික පරිභෝජනය (Daily Consumption) එකතු කර Closing Balance ගණනය කරනු ඇත.
                                        </p>
                                    </div>
                                )}

                                {/* Mode 4: All */}
                                {exportFilterType === 'all' && (
                                    <div className="text-xs text-slate-300 space-y-1">
                                        <p className="font-bold text-white">Full Stacked Delivery Cycles:</p>
                                        <p className="text-slate-400 text-[11px]">
                                            දැනට පද්ධතියේ ඇති සියලුම Received Delivery Notes (Lot 1, Lot 2...) අනුක්‍රමිකව එකිනෙකට පහළින් ගලපා, Closing Balance මීළඟ Lot එකේ Initial Stock එකට එකතු කර සම්පූර්ණ වාර්තාව ලබා දේ.
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Features Highlights */}
                            <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-[11px] text-cyan-200 flex items-start gap-3">
                                <CheckCircle2 size={16} className="text-cyan-400 shrink-0 mt-0.5" />
                                <div className="space-y-0.5 leading-relaxed">
                                    <strong className="font-bold text-cyan-300">Excel Export Features Included:</strong>
                                    <p className="text-slate-300">
                                        • Row 1 Material Description (Clean Name + Unit) • Row 2 Pure Numeric UNRS Code • Row 3 Exact PDF UOM (KG, L, EA) • Row 4 Balance Brought Forward (B/F) • Row 5 Initial Stock • Row 6 Total Stock • Freeze Panes at B4 • Highlighted FINAL CLOSING BALANCE.
                                    </p>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setIsExportModalOpen(false)}
                                    className="px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 text-xs font-bold transition-all cursor-pointer"
                                >
                                    Cancel
                                </button>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleApplyMatrixFilter}
                                        className="px-4 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                                    >
                                        <Eye size={15} />
                                        Preview on Screen (තිරයේ බලන්න)
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDownloadExcel()}
                                        disabled={exporting}
                                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-black text-xs transition-all flex items-center gap-2 shadow-[0_0_25px_rgba(16,185,129,0.3)] cursor-pointer disabled:opacity-50"
                                    >
                                        {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                                        {exporting ? 'Generating Filtered Excel...' : 'Download Excel (.xlsx)'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* EDIT UN CONSUMPTION RECORD MODAL (Super Admin Password Protected) */}
            {isEditHistoryModalOpen && selectedHistoryIssue && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-black/80 backdrop-blur-md" 
                        onClick={() => !savingHistoryEdit && setIsEditHistoryModalOpen(false)}
                    ></div>
                    <div className="glass-panel border border-cyan-500/30 rounded-3xl w-full max-w-lg relative z-10 animate-in zoom-in-95 duration-200 overflow-hidden shadow-2xl">
                        {/* Header */}
                        <div className="p-6 border-b border-white/10 bg-gradient-to-r from-amber-500/10 via-cyan-500/10 to-transparent flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                                    <ShieldAlert size={20} />
                                </div>
                                <div>
                                    <h2 className="text-base font-black text-white flex items-center gap-2">
                                        Edit UN Consumption Log
                                    </h2>
                                    <span className="text-[10px] font-mono text-amber-400 font-bold tracking-wider uppercase">
                                        Super Admin Clearance Required
                                    </span>
                                </div>
                            </div>
                            <button 
                                onClick={() => !savingHistoryEdit && setIsEditHistoryModalOpen(false)} 
                                className="p-2 rounded-full hover:bg-white/10 text-slate-400 transition-colors cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Content */}
                        <form onSubmit={handleEditHistorySubmit} className="p-6 space-y-4">
                            {/* Item Info Summary Card */}
                            <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-mono text-cyan-400 font-bold">
                                        UNRS: {selectedHistoryIssue.item?.unrs_code || 'N/A'}
                                    </span>
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/5 text-slate-300">
                                        {selectedHistoryIssue.item?.category || 'Ambient'}
                                    </span>
                                </div>
                                <div className="text-sm font-black text-white">
                                    {selectedHistoryIssue.item?.name || 'UN Food Item'}
                                </div>
                                <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[11px]">
                                    <span className="text-slate-400">Current Available Stock:</span>
                                    <span className="font-mono font-bold text-emerald-400">
                                        {Number(selectedHistoryIssue.item?.stock_level ?? 0).toFixed(2)} {selectedHistoryIssue.item?.unit}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="text-slate-400">Originally Deducted:</span>
                                    <span className="font-mono font-bold text-amber-400">
                                        -{Number(selectedHistoryIssue.quantity ?? 0).toFixed(2)} {selectedHistoryIssue.item?.unit}
                                    </span>
                                </div>
                            </div>

                            {/* Date & Quantity Fields */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                                        Issue Date *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={editHistoryForm.issued_date}
                                        onChange={(e) => setEditHistoryForm(prev => ({ ...prev, issued_date: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white font-mono text-xs focus:border-cyan-500/60 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                                        Deducted Qty ({selectedHistoryIssue.item?.unit}) *
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        required
                                        value={editHistoryForm.quantity}
                                        onChange={(e) => setEditHistoryForm(prev => ({ ...prev, quantity: e.target.value }))}
                                        className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white font-mono text-xs focus:border-cyan-500/60 outline-none font-bold"
                                    />
                                </div>
                            </div>

                            {/* Stock Adjustment Dynamic Calculation Indicator */}
                            {(() => {
                                const oldQ = Number(selectedHistoryIssue.quantity) || 0;
                                const newQ = Number(editHistoryForm.quantity) || 0;
                                const diff = Math.round((newQ - oldQ) * 100) / 100;
                                if (diff > 0) {
                                    return (
                                        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-center gap-2">
                                            <TrendingDown size={14} className="shrink-0 text-amber-400" />
                                            <span>
                                                Increasing deduction by <strong>+{diff.toFixed(2)} {selectedHistoryIssue.item?.unit}</strong>. This extra amount will be deducted from current stock.
                                            </span>
                                        </div>
                                    );
                                } else if (diff < 0) {
                                    return (
                                        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-center gap-2">
                                            <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
                                            <span>
                                                Decreasing deduction by <strong>{Math.abs(diff).toFixed(2)} {selectedHistoryIssue.item?.unit}</strong>. This amount will be restored back into current stock.
                                            </span>
                                        </div>
                                    );
                                }
                                return null;
                            })()}

                            {/* Notes */}
                            <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                                    Reason / Operational Notes
                                </label>
                                <input
                                    type="text"
                                    value={editHistoryForm.notes}
                                    onChange={(e) => setEditHistoryForm(prev => ({ ...prev, notes: e.target.value }))}
                                    placeholder="e.g. Corrected kitchen issuance entry error..."
                                    className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-white text-xs focus:border-cyan-500/60 outline-none"
                                />
                            </div>

                            {/* Super Admin Authorization Box */}
                            <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/30 space-y-2">
                                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                                    <KeyRound size={15} />
                                    <span>Super Admin Password Authorization *</span>
                                </div>
                                <p className="text-[10px] text-slate-400 leading-relaxed">
                                    Stock register modification requires Super Admin credential verification to prevent unauthorized inventory tampering.
                                </p>
                                <div className="relative mt-2">
                                    <input
                                        type={showAdminPassword ? "text" : "password"}
                                        required
                                        value={editHistoryForm.admin_password}
                                        onChange={(e) => setEditHistoryForm(prev => ({ ...prev, admin_password: e.target.value }))}
                                        placeholder="Enter Super Admin Password"
                                        className="w-full pl-3.5 pr-10 py-2.5 bg-black/60 border border-amber-500/40 rounded-xl text-white text-xs focus:border-amber-400 outline-none font-mono"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowAdminPassword(!showAdminPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                                    >
                                        {showAdminPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                </div>
                            </div>

                            {/* Error Alert */}
                            {historyEditError && (
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{historyEditError}</span>
                                </div>
                            )}

                            {/* Modal Actions */}
                            <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsEditHistoryModalOpen(false)}
                                    disabled={savingHistoryEdit}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingHistoryEdit}
                                    className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    {savingHistoryEdit && <Loader2 size={14} className="animate-spin" />}
                                    {savingHistoryEdit ? 'Verifying...' : 'Authorize & Save'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* DELETE UN CONSUMPTION RECORD MODAL (Super Admin Password Protected) */}
            {isDeleteHistoryModalOpen && historyToDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-black/80 backdrop-blur-md" 
                        onClick={() => !deletingHistory && setIsDeleteHistoryModalOpen(false)}
                    ></div>
                    <div className="glass-panel border border-rose-500/30 rounded-3xl w-full max-w-md relative z-10 animate-in zoom-in-95 duration-200 overflow-hidden shadow-2xl">
                        <div className="p-6 border-b border-white/10 bg-gradient-to-r from-rose-500/10 to-transparent flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
                                    <Trash2 size={20} />
                                </div>
                                <div>
                                    <h2 className="text-base font-black text-white">Delete Consumption Record</h2>
                                    <span className="text-[10px] font-mono text-rose-400 font-bold uppercase tracking-wider">
                                        Super Admin Clearance Required
                                    </span>
                                </div>
                            </div>
                            <button 
                                onClick={() => !deletingHistory && setIsDeleteHistoryModalOpen(false)} 
                                className="p-2 rounded-full hover:bg-white/10 text-slate-400 transition-colors cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleDeleteHistorySubmit} className="p-6 space-y-4">
                            <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1.5 text-xs">
                                <div className="font-bold text-white">{historyToDelete.item?.name}</div>
                                <div className="text-[11px] text-slate-400">
                                    UNRS: <span className="text-cyan-400 font-mono font-bold">{historyToDelete.item?.unrs_code}</span> • Date: <span className="font-mono text-white">{String(historyToDelete.issued_date).split('T')[0]}</span>
                                </div>
                                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] mt-2 flex items-center gap-2">
                                    <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
                                    <span>
                                        Deleting this entry will restore <strong>+{Number(historyToDelete.quantity).toFixed(2)} {historyToDelete.item?.unit}</strong> back to Available UN Stock.
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-rose-300 uppercase tracking-wider block">
                                    Enter Super Admin Password to Confirm *
                                </label>
                                <div className="relative">
                                    <input
                                        type={showDeleteAdminPassword ? "text" : "password"}
                                        required
                                        value={deleteAdminPassword}
                                        onChange={(e) => setDeleteAdminPassword(e.target.value)}
                                        placeholder="Super Admin Password"
                                        className="w-full pl-3.5 pr-10 py-2.5 bg-black/60 border border-rose-500/40 rounded-xl text-white text-xs focus:border-rose-400 outline-none font-mono"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowDeleteAdminPassword(!showDeleteAdminPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                                    >
                                        {showDeleteAdminPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                </div>
                            </div>

                            {historyDeleteError && (
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{historyDeleteError}</span>
                                </div>
                            )}

                            <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsDeleteHistoryModalOpen(false)}
                                    disabled={deletingHistory}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={deletingHistory}
                                    className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    {deletingHistory && <Loader2 size={14} className="animate-spin" />}
                                    {deletingHistory ? 'Verifying...' : 'Delete & Restore Stock'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
