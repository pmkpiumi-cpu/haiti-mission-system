'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
    Calendar, Printer, Download, ChevronLeft, ChevronRight, 
    Search, Filter, RefreshCw, FileSpreadsheet, Loader2,
    CheckCircle2, AlertCircle, Package, Utensils
} from 'lucide-react';
import api from '@/lib/axios';

export default function SlrsDailyMatrix({ onBackToInventory }) {
    const [startDate, setStartDate] = useState('2026-11-26');
    const [daysCount, setDaysCount] = useState(14); // 14 days optimal for A4 landscape
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [matrixData, setMatrixData] = useState(null);
    const [error, setError] = useState(null);

    // Fetch matrix data from backend
    const fetchMatrixData = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.get('/ration-matrix', {
                params: {
                    start_date: startDate,
                    days: daysCount
                }
            });
            setMatrixData(res.data);
        } catch (err) {
            console.error('Failed to load SLRS matrix:', err);
            setError('Failed to load matrix data. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMatrixData();
    }, [startDate, daysCount]);

    // Navigate Date Periods
    const handlePrevPeriod = () => {
        const d = new Date(startDate + 'T00:00:00');
        d.setDate(d.getDate() - daysCount);
        setStartDate(d.toISOString().split('T')[0]);
    };

    const handleNextPeriod = () => {
        const d = new Date(startDate + 'T00:00:00');
        d.setDate(d.getDate() + daysCount);
        setStartDate(d.toISOString().split('T')[0]);
    };

    const handleResetDate = () => {
        setStartDate('2026-11-26');
    };

    // Filter Items
    const filteredItems = useMemo(() => {
        if (!matrixData?.items) return [];
        const q = searchQuery.toLowerCase().trim();
        return matrixData.items.filter(item => {
            const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
            const itemCode = (item.item_code || item.slrs_code || '').toLowerCase();
            const itemName = (item.name || '').toLowerCase();
            const matchesSearch = !q || itemName.includes(q) || itemCode.includes(q);
            return matchesCat && matchesSearch;
        });
    }, [matrixData, selectedCategory, searchQuery]);

    // Calculate Column Daily Sums and Row Sums
    const { dailySums, grandTotal, rowSums } = useMemo(() => {
        if (!matrixData?.dates || !filteredItems) {
            return { dailySums: {}, grandTotal: 0, rowSums: {} };
        }

        const dSums = {};
        matrixData.dates.forEach(d => {
            dSums[d.formatted] = 0;
        });

        const rSums = {};
        let gTotal = 0;

        filteredItems.forEach(item => {
            const itemId = String(item.id);
            const itemIssues = matrixData.consumption_map?.[itemId] || {};
            let rSum = 0;

            matrixData.dates.forEach(d => {
                const qty = Number(itemIssues[d.formatted] || 0);
                if (qty > 0) {
                    rSum += qty;
                    dSums[d.formatted] = (dSums[d.formatted] || 0) + qty;
                }
            });

            rSums[itemId] = rSum;
            gTotal += rSum;
        });

        return { dailySums: dSums, grandTotal: gTotal, rowSums: rSums };
    }, [matrixData, filteredItems]);

    // Handle Print
    const handlePrint = () => {
        window.print();
    };

    // Handle Download Excel (.xlsx)
    const handleDownloadExcel = async () => {
        setExporting(true);
        try {
            const res = await api.get('/ration-matrix/export-excel', {
                params: {
                    start_date: startDate,
                    days: daysCount
                },
                responseType: 'blob'
            });

            if (res.data instanceof Blob && res.data.type && res.data.type.includes('json')) {
                const text = await res.data.text();
                const json = JSON.parse(text);
                throw new Error(json.message || 'Server returned an error');
            }

            const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const endDate = matrixData?.end_date || startDate;
            link.setAttribute('download', `SLRS_STOCK_MATRIX_${startDate.replace(/-/g, '_')}_TO_${endDate.replace(/-/g, '_')}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Failed to export Excel:', err);
            alert('Could not generate Excel export: ' + (err.message || 'Please try again.'));
        } finally {
            setExporting(false);
        }
    };

    // Handle Export CSV
    const handleExportCSV = () => {
        if (!matrixData?.dates || filteredItems.length === 0) return;

        const headers = ['SLRS Number', 'Item Description', 'Category', 'Unit'];
        matrixData.dates.forEach(d => headers.push(d.formatted));
        headers.push('TOTAL CONSUMPTION');

        const rows = filteredItems.map(item => {
            const itemId = String(item.id);
            const itemIssues = matrixData.consumption_map?.[itemId] || {};
            const itemCode = item.item_code || item.slrs_code || `SLRS-${String(item.id).padStart(3, '0')}`;
            const row = [
                `"${itemCode}"`,
                `"${(item.name || '').replace(/"/g, '""')}"`,
                `"${(item.category || '').replace(/"/g, '""')}"`,
                `"${(item.unit || '').replace(/"/g, '""')}"`
            ];

            matrixData.dates.forEach(d => {
                const qty = Number(itemIssues[d.formatted] || 0);
                row.push(qty > 0 ? qty.toFixed(2) : '0.00');
            });

            const total = rowSums[itemId] || 0;
            row.push(total > 0 ? total.toFixed(2) : '0.00');
            return row;
        });

        // Totals row
        const totalRow = ['"TOTAL DISBURSED"', '"DAILY AGGREGATE CONSUMPTION"', '""', '""'];
        matrixData.dates.forEach(d => {
            const sumVal = dailySums[d.formatted] || 0;
            totalRow.push(sumVal > 0 ? sumVal.toFixed(2) : '0.00');
        });
        totalRow.push(grandTotal.toFixed(2));
        rows.push(totalRow);

        const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `SLRS_MATRIX_${startDate}_TO_${matrixData?.end_date || ''}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* INLINE PRINT CSS */}
            <style jsx global>{`
                @media print {
                    @page {
                        size: A4 landscape;
                        margin: 6mm 8mm 6mm 8mm;
                    }
                    html, body {
                        background: #ffffff !important;
                        color: #000000 !important;
                        font-family: Arial, Helvetica, sans-serif !important;
                        font-size: 8pt !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    /* Hide everything outside printable container */
                    body * {
                        visibility: hidden;
                    }
                    #slrs-matrix-print-area, #slrs-matrix-print-area * {
                        visibility: visible;
                    }
                    #slrs-matrix-print-area {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100% !important;
                        max-width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: #ffffff !important;
                        color: #000000 !important;
                    }
                    .no-print {
                        display: none !important;
                    }
                    .print-only {
                        display: block !important;
                    }
                    table.print-table {
                        width: 100% !important;
                        border-collapse: collapse !important;
                        table-layout: fixed !important;
                        page-break-inside: auto !important;
                    }
                    table.print-table thead {
                        display: table-header-group !important;
                    }
                    table.print-table tr {
                        page-break-inside: avoid !important;
                        page-break-after: auto !important;
                    }
                    table.print-table th, table.print-table td {
                        border: 0.5pt solid #333333 !important;
                        padding: 2.5pt 3pt !important;
                        font-size: 7.5pt !important;
                        line-height: 1.1 !important;
                        color: #000000 !important;
                    }
                    table.print-table th {
                        background-color: #f1f5f9 !important;
                        font-weight: bold !important;
                        text-align: center !important;
                    }
                    table.print-table td.code-cell {
                        font-weight: bold !important;
                        font-family: monospace !important;
                        text-align: center !important;
                    }
                    table.print-table td.num-cell {
                        text-align: right !important;
                        font-family: monospace !important;
                    }
                    table.print-table td.empty-cell {
                        text-align: center !important;
                        color: #94a3b8 !important;
                    }
                    table.print-table tr.total-row td {
                        background-color: #e2e8f0 !important;
                        font-weight: bold !important;
                        border-top: 1.5pt solid #000000 !important;
                        border-bottom: 2pt double #000000 !important;
                    }
                    .print-header-banner {
                        border-bottom: 1.5pt solid #000000 !important;
                        padding-bottom: 4pt !important;
                        margin-bottom: 6pt !important;
                        text-align: center !important;
                    }
                    .print-footer-signatures {
                        margin-top: 15pt !important;
                        page-break-inside: avoid !important;
                    }
                }
            `}</style>

            {/* SCREEN-ONLY: TOP NAVIGATION & ACTION BAR */}
            <div className="no-print glass-panel rounded-3xl p-6 border-b-0 border-r-0 border-l-amber-500/30 flex flex-col xl:flex-row xl:items-center justify-between gap-6 shadow-2xl relative overflow-hidden">
                <div className="flex items-center gap-5 relative z-10">
                    {onBackToInventory && (
                        <button 
                            onClick={onBackToInventory}
                            className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all group flex items-center justify-center cursor-pointer"
                            title="Back to Rations Inventory"
                        >
                            <ChevronLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                        </button>
                    )}

                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.2)]">
                        <FileSpreadsheet size={28} strokeWidth={1.75} />
                    </div>

                    <div>
                        <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-widest">
                                SLRS A4 Landscape Matrix
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                                {matrixData ? `${matrixData.start_date.replace(/-/g, '.')} – ${matrixData.end_date.replace(/-/g, '.')}` : 'Loading...'}
                            </span>
                        </div>
                        <h1 className="text-2xl font-black text-white tracking-tight mt-1">
                            SLRS Daily Consumption &amp; Return Matrix
                        </h1>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Sri Lanka Contingent Stock (STF 45) • Formatted for Landscape A4 Print &amp; Official Return Filing
                        </p>
                    </div>
                </div>

                {/* Primary Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 relative z-10">
                    <button
                        onClick={handlePrint}
                        disabled={loading || filteredItems.length === 0}
                        className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 text-black font-black text-xs hover:bg-amber-400 hover:shadow-[0_0_25px_rgba(245,158,11,0.4)] transition-all cursor-pointer disabled:opacity-50"
                        title="Open Browser Print dialog formatted for A4 Landscape paper"
                    >
                        <Printer size={16} strokeWidth={2.5} />
                        <span>Print / Save PDF (A4 Landscape)</span>
                    </button>

                    <button
                        onClick={handleDownloadExcel}
                        disabled={loading || exporting || filteredItems.length === 0}
                        className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 font-bold text-xs transition-all cursor-pointer disabled:opacity-50 shadow-sm"
                        title="Download official Landscape A4 Excel (.xlsx) file"
                    >
                        {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                        <span>{exporting ? 'Generating...' : 'Download Excel (.xlsx)'}</span>
                    </button>

                    <button
                        onClick={handleExportCSV}
                        disabled={loading || filteredItems.length === 0}
                        className="flex items-center gap-2 px-3.5 py-3 rounded-2xl bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 font-bold text-xs transition-all cursor-pointer"
                        title="Export current matrix view to CSV"
                    >
                        <span>CSV</span>
                    </button>
                </div>
            </div>

            {/* SCREEN-ONLY: TOOLBAR CONTROLS */}
            <div className="no-print glass-panel rounded-3xl p-5 border-white/5 space-y-4 shadow-xl">
                <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                    {/* Date Navigation & Controls */}
                    <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                        <button
                            onClick={handlePrevPeriod}
                            className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                            title="Previous Period"
                        >
                            <ChevronLeft size={16} />
                        </button>

                        <div className="flex items-center gap-2 px-3 py-2 bg-black/50 border border-white/10 rounded-xl">
                            <Calendar size={14} className="text-amber-400" />
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Date:</span>
                            <input 
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="bg-transparent text-white font-mono text-xs font-bold focus:outline-none cursor-pointer"
                            />
                        </div>

                        <button
                            onClick={handleNextPeriod}
                            className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                            title="Next Period"
                        >
                            <ChevronRight size={16} />
                        </button>

                        <button
                            onClick={handleResetDate}
                            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                startDate === '2026-11-26' 
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' 
                                    : 'bg-white/5 text-slate-400 hover:text-white border border-white/5'
                            }`}
                            title="Reset to 2026.11.26"
                        >
                            2026.11.26
                        </button>

                        {/* Days Per Page Selector */}
                        <div className="flex items-center gap-1.5 ml-2 pl-3 border-l border-white/10">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest hidden sm:inline">Days on A4:</span>
                            {[
                                { count: 14, label: '14 Days (Optimal)' },
                                { count: 15, label: '15 Days (Half Mo)' },
                                { count: 16, label: '16 Days' },
                                { count: 7, label: '7 Days' }
                            ].map(opt => (
                                <button
                                    key={opt.count}
                                    onClick={() => setDaysCount(opt.count)}
                                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                        daysCount === opt.count
                                            ? 'bg-amber-500 text-black shadow-md'
                                            : 'text-slate-400 hover:text-white bg-white/5'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Search & Refresh */}
                    <div className="flex items-center gap-3 w-full lg:w-auto">
                        <div className="relative flex-1 lg:w-72">
                            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by name or SLRS-xxx..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-3.5 py-2 bg-black/40 border border-white/10 rounded-xl text-white placeholder-slate-500 text-xs focus:border-amber-500/50 outline-none"
                            />
                        </div>

                        <button
                            onClick={fetchMatrixData}
                            className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                            title="Refresh Data"
                        >
                            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar text-xs border-t border-white/5 pt-3">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mr-1">Category:</span>
                    {['All', 'Fresh Rations', 'Dry Rations', 'Spices', 'Mess Supplies'].map(cat => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                                selectedCategory === cat
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    : 'text-slate-400 hover:text-white bg-white/5 border border-transparent'
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                    <span className="ml-auto text-[11px] font-mono text-slate-400">
                        Showing {filteredItems.length} of {matrixData?.items?.length || 69} items
                    </span>
                </div>
            </div>

            {/* MAIN PRINTABLE MATRIX WRAPPER */}
            <div id="slrs-matrix-print-area">
                {/* PRINT-ONLY FORMAL MILITARY HEADER */}
                <div className="hidden print-only print-header-banner">
                    <div style={{ fontSize: '13pt', fontWeight: 'bold', letterSpacing: '0.5px' }}>
                        SRI LANKA CONTINGENT (STF 45) — MINUSTAH / HAITI MISSION
                    </div>
                    <div style={{ fontSize: '10.5pt', fontWeight: 'bold', marginTop: '2pt', color: '#1e3a8a' }}>
                        SLRS DAILY CONSUMPTION &amp; ISSUE RETURN MATRIX (A4 LANDSCAPE)
                    </div>
                    <div style={{ fontSize: '8pt', color: '#334155', marginTop: '2pt' }}>
                        <strong>Unit:</strong> SWAT Police Unit (GON LKASWT01) &nbsp;|&nbsp; 
                        <strong>Period:</strong> {matrixData?.start_date?.replace(/-/g, '.')} TO {matrixData?.end_date?.replace(/-/g, '.')} ({daysCount} Days) &nbsp;|&nbsp; 
                        <strong>Total Scale Items:</strong> {filteredItems.length} &nbsp;|&nbsp; 
                        <strong>Generated:</strong> {new Date().toLocaleString('en-US', { hour12: false })}
                    </div>
                </div>

                {/* MATRIX TABLE CONTAINER */}
                {loading ? (
                    <div className="no-print flex flex-col items-center justify-center py-24 glass-panel rounded-3xl border-white/5">
                        <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mb-4"></div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Generating SLRS Daily Matrix...</p>
                    </div>
                ) : error ? (
                    <div className="no-print glass-panel rounded-3xl p-12 text-center border-red-500/20">
                        <AlertCircle className="mx-auto text-rose-400 mb-3" size={32} />
                        <p className="text-sm text-rose-300 font-bold mb-4">{error}</p>
                        <button onClick={fetchMatrixData} className="px-4 py-2 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold">
                            Retry
                        </button>
                    </div>
                ) : (
                    <div className="glass-panel rounded-3xl border-white/10 overflow-hidden shadow-2xl print:border-none print:shadow-none print:rounded-none">
                        <div className="overflow-x-auto custom-scrollbar">
                            <table className="w-full text-left border-collapse print-table text-xs font-mono">
                                <thead>
                                    <tr className="bg-slate-900/90 text-slate-300 text-[10px] uppercase font-bold tracking-wider border-b border-white/10 print:bg-slate-100 print:text-black">
                                        <th className="py-3 px-2.5 text-center w-20 sticky left-0 z-20 bg-slate-950/95 border-r border-white/10 print:static print:bg-slate-100">
                                            SLRS Number
                                        </th>
                                        <th className="py-3 px-3 text-left w-52 sticky left-20 z-20 bg-slate-950/95 border-r border-white/10 print:static print:bg-slate-100 font-sans">
                                            Item Description
                                        </th>
                                        <th className="py-3 px-2 text-center w-14 border-r border-white/5 print:border-slate-300 font-sans">
                                            Unit
                                        </th>

                                        {/* Date Columns */}
                                        {matrixData?.dates?.map((d, dIdx) => (
                                            <th 
                                                key={d.date} 
                                                className={`py-2 px-1 text-center min-w-[72px] border-r border-white/5 print:border-slate-300 ${
                                                    dIdx % 2 === 0 ? 'bg-amber-500/[0.04] print:bg-amber-50' : 'bg-transparent'
                                                }`}
                                            >
                                                <div className="text-[10px] font-mono font-black text-amber-300 print:text-black">
                                                    {d.formatted}
                                                </div>
                                                <div className="text-[8px] font-sans text-slate-400 print:text-slate-600 font-semibold uppercase">
                                                    {d.day}
                                                </div>
                                            </th>
                                        ))}

                                        {/* Total Column */}
                                        <th className="py-3 px-2.5 text-right w-24 bg-amber-500/10 text-amber-300 print:bg-slate-200 print:text-black font-black border-l border-white/10">
                                            TOTAL
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-white/5 text-slate-300 print:divide-slate-300">
                                    {filteredItems.map((item, idx) => {
                                        const itemId = String(item.id);
                                        const itemCode = item.item_code || item.slrs_code || `SLRS-${String(idx + 1).padStart(3, '0')}`;
                                        const itemIssues = matrixData?.consumption_map?.[itemId] || {};
                                        const rowTotal = rowSums[itemId] || 0;
                                        const isEven = idx % 2 === 1;

                                        return (
                                            <tr 
                                                key={item.id} 
                                                className={`hover:bg-white/[0.02] transition-colors ${
                                                    isEven ? 'bg-white/[0.01] print:bg-slate-50' : 'bg-transparent'
                                                }`}
                                            >
                                                {/* SLRS Number Column */}
                                                <td className="py-2 px-2.5 text-center font-bold font-mono text-amber-400 print:text-black code-cell sticky left-0 z-10 bg-black/80 print:static print:bg-transparent border-r border-white/10 print:border-slate-300 text-[11px]">
                                                    {itemCode}
                                                </td>

                                                {/* Item Description Column */}
                                                <td className="py-2 px-3 text-left font-bold text-white print:text-black font-sans sticky left-20 z-10 bg-black/80 print:static print:bg-transparent border-r border-white/10 print:border-slate-300">
                                                    <div className="truncate max-w-[200px] print:max-w-none text-[11px] print:text-[8pt]">
                                                        {item.name}
                                                    </div>
                                                    <div className="text-[9px] text-slate-500 print:hidden font-sans">
                                                        {item.category}
                                                    </div>
                                                </td>

                                                {/* Unit */}
                                                <td className="py-2 px-2 text-center text-[10px] text-slate-400 print:text-black border-r border-white/5 print:border-slate-300 font-sans">
                                                    {item.unit}
                                                </td>

                                                {/* Dates Data Cells */}
                                                {matrixData?.dates?.map((d) => {
                                                    const qty = Number(itemIssues[d.formatted] || 0);
                                                    return (
                                                        <td 
                                                            key={d.date} 
                                                            className={`py-2 px-1 text-right border-r border-white/5 print:border-slate-300 num-cell ${
                                                                qty > 0 
                                                                    ? 'text-amber-300 print:text-black font-bold font-mono' 
                                                                    : 'text-slate-600 print:text-slate-400 empty-cell text-center'
                                                            }`}
                                                        >
                                                            {qty > 0 ? qty.toFixed(2) : '—'}
                                                        </td>
                                                    );
                                                })}

                                                {/* Row Total */}
                                                <td className="py-2 px-2.5 text-right font-mono font-black text-amber-300 print:text-black bg-amber-500/[0.05] print:bg-slate-100 border-l border-white/10 num-cell text-[11px]">
                                                    {rowTotal > 0 ? rowTotal.toFixed(2) : '—'}
                                                </td>
                                            </tr>
                                        );
                                    })}

                                    {/* GRAND TOTAL ROW */}
                                    <tr className="bg-slate-900/95 font-bold text-white print:bg-slate-200 print:text-black border-t-2 border-amber-500/40 print:border-black total-row">
                                        <td colSpan={3} className="py-3 px-4 text-right uppercase tracking-wider font-sans text-xs sticky left-0 z-10 bg-slate-950/95 print:static print:bg-slate-200 border-r border-white/10">
                                            DAILY TOTAL QUANTITY DISBURSED
                                        </td>

                                        {matrixData?.dates?.map((d) => {
                                            const daySum = dailySums[d.formatted] || 0;
                                            return (
                                                <td 
                                                    key={d.date} 
                                                    className="py-3 px-1 text-right font-mono font-black text-amber-400 print:text-black border-r border-white/10 text-xs num-cell"
                                                >
                                                    {daySum > 0 ? daySum.toFixed(2) : '—'}
                                                </td>
                                            );
                                        })}

                                        <td className="py-3 px-2.5 text-right font-mono font-black text-amber-300 print:text-black bg-amber-500/20 print:bg-slate-300 text-sm num-cell">
                                            {grandTotal > 0 ? grandTotal.toFixed(2) : '—'}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* PRINT-ONLY FORMAL MILITARY SIGNATURE BLOCK */}
                <div className="hidden print-only print-footer-signatures">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: '20pt', fontSize: '8pt', textAlign: 'center' }}>
                        <div style={{ width: '28%' }}>
                            <div style={{ borderBottom: '1pt solid #000000', marginBottom: '4pt' }}>&nbsp;</div>
                            <strong>PREPARED BY:</strong><br />
                            Ration NCO (STF 45)<br />
                            Date: .......................................
                        </div>

                        <div style={{ width: '28%' }}>
                            <div style={{ borderBottom: '1pt solid #000000', marginBottom: '4pt' }}>&nbsp;</div>
                            <strong>CHECKED &amp; VERIFIED BY:</strong><br />
                            Mess Officer (STF 45)<br />
                            Date: .......................................
                        </div>

                        <div style={{ width: '28%' }}>
                            <div style={{ borderBottom: '1pt solid #000000', marginBottom: '4pt' }}>&nbsp;</div>
                            <strong>APPROVED BY:</strong><br />
                            Contingent Commander (SWAT Police Unit)<br />
                            Date: .......................................
                        </div>
                    </div>

                    <div style={{ marginTop: '10pt', fontSize: '7pt', color: '#64748b', textAlign: 'center', borderTop: '0.5pt dashed #94a3b8', paddingTop: '3pt' }}>
                        HAITI MISSION SYSTON • SRI LANKA POLICE SWAT CONTINGENT • OFFICIAL DISBURSAL LOG • PRINTED AS A4 LANDSCAPE MATRIX
                    </div>
                </div>
            </div>
        </div>
    );
}
