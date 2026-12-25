'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { 
    Calendar, Filter, Download, Printer, BarChart3, List, Layers, Search, 
    ChevronDown, Clock, TrendingDown, RefreshCw, FileSpreadsheet, Sparkles, 
    CheckCircle2, Utensils, Package, Box, CalendarRange, ArrowUpDown, 
    ChevronLeft, ChevronRight, FileText, PieChart, ShieldCheck, Truck, 
    AlertCircle, Loader2, ArrowRight, Check
} from 'lucide-react';
import api from '@/lib/axios';

export default function RationsReportCenter({ initialSource = 'sl', onBackToInventory }) {
    const [source, setSource] = useState(initialSource); // 'sl' | 'un'
    const [period, setPeriod] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
    
    // Date controls
    const [dailyDate, setDailyDate] = useState('2026-11-14');
    const [weekStart, setWeekStart] = useState('2026-11-08');
    const [weekEnd, setWeekEnd] = useState('2026-11-14');
    const [month, setMonth] = useState('2026-11');

    // UN Delivery Note controls
    const [availableDeliveries, setAvailableDeliveries] = useState([]);
    const [deliverySelectMode, setDeliverySelectMode] = useState('multiple'); // 'single' | 'multiple'
    const [selectedDeliveryIds, setSelectedDeliveryIds] = useState([]);
    const [expandedCycles, setExpandedCycles] = useState({});

    const toggleCycleExpand = (id) => {
        setExpandedCycles(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    // Data & Loading
    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [downloadingExcel, setDownloadingExcel] = useState(false);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const [downloadingIssuePdf, setDownloadingIssuePdf] = useState(null); // 'sl' | 'un' | null
    const [issueStartDate, setIssueStartDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [issueEndDate, setIssueEndDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() + 2);
        return d.toISOString().slice(0, 10);
    });
    const [error, setError] = useState(null);
    const [printedAt, setPrintedAt] = useState('');

    useEffect(() => {
        setPrintedAt(new Date().toLocaleString());
    }, []);

    // Default dates based on source
    useEffect(() => {
        if (source === 'un') {
            setDailyDate('2026-11-24');
            setWeekStart('2026-11-18');
            setWeekEnd('2026-11-24');
            setMonth('2026-11');
        } else {
            setDailyDate('2026-11-14');
            setWeekStart('2026-11-08');
            setWeekEnd('2026-11-14');
            setMonth('2026-11');
            if (period === 'delivery') {
                setPeriod('daily');
            }
        }
        setSelectedCategory('All');
    }, [source]);

    const deliveryIdsKey = source === 'un' && period === 'delivery' ? selectedDeliveryIds.join(',') : '';

    // Fetch report data whenever controls change
    useEffect(() => {
        fetchReport();
    }, [source, period, dailyDate, weekStart, weekEnd, month, selectedCategory, deliveryIdsKey]);

    const fetchReport = async () => {
        setLoading(true);
        setError(null);
        try {
            const params = {
                source,
                period,
                category: selectedCategory,
                search: searchQuery
            };

            if (period === 'daily') {
                params.date = dailyDate;
            } else if (period === 'weekly') {
                params.start_date = weekStart;
                params.end_date = weekEnd;
            } else if (period === 'monthly') {
                params.month = month;
            } else if (period === 'delivery' && source === 'un' && selectedDeliveryIds.length > 0) {
                params.delivery_ids = selectedDeliveryIds.join(',');
            }

            const res = await api.get('/rations/reports/data', { params });
            setReportData(res.data);

            if (source === 'un' && Array.isArray(res.data?.available_deliveries)) {
                setAvailableDeliveries(res.data.available_deliveries);
                if (selectedDeliveryIds.length === 0 && res.data.available_deliveries.length > 0) {
                    setSelectedDeliveryIds(res.data.available_deliveries.map(d => d.id));
                }
            }
        } catch (err) {
            console.error('Failed to load rations report data', err);
            setError('Failed to load report data. Please check connection and filters.');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleDeliveryNote = (delId) => {
        if (deliverySelectMode === 'single') {
            setSelectedDeliveryIds([delId]);
            return;
        }
        setSelectedDeliveryIds(prev => {
            if (prev.includes(delId)) {
                return prev.length > 1 ? prev.filter(id => id !== delId) : prev;
            }
            return [...prev, delId];
        });
    };

    const handleSwitchDeliverySelectMode = (mode) => {
        setDeliverySelectMode(mode);
        if (mode === 'single') {
            if (selectedDeliveryIds.length > 0) {
                setSelectedDeliveryIds([selectedDeliveryIds[0]]);
            } else if (availableDeliveries.length > 0) {
                setSelectedDeliveryIds([availableDeliveries[0].id]);
            }
        } else if (mode === 'multiple' && selectedDeliveryIds.length === 0 && availableDeliveries.length > 0) {
            setSelectedDeliveryIds(availableDeliveries.map(d => d.id));
        }
    };

    // Filter items locally by search query
    const filteredItems = useMemo(() => {
        if (!reportData || !reportData.items) return [];
        const q = searchQuery.toLowerCase().trim();
        if (!q) return reportData.items;

        return reportData.items.filter(it => 
            (it.name && it.name.toLowerCase().includes(q)) ||
            (it.code && String(it.code).toLowerCase().includes(q)) ||
            (it.subs_unrs && String(it.subs_unrs).toLowerCase().includes(q)) ||
            (it.category && it.category.toLowerCase().includes(q)) ||
            (it.sub_category && it.sub_category.toLowerCase().includes(q))
        );
    }, [reportData, searchQuery]);

    // Filter raw daily issues locally
    const filteredDailyIssues = useMemo(() => {
        if (!reportData || !reportData.raw_issues) return [];
        const q = searchQuery.toLowerCase().trim();
        if (!q) return reportData.raw_issues;

        return reportData.raw_issues.filter(it => 
            (it.item_name && it.item_name.toLowerCase().includes(q)) ||
            (it.item_code && String(it.item_code).toLowerCase().includes(q)) ||
            (it.notes && it.notes.toLowerCase().includes(q)) ||
            (it.category && it.category.toLowerCase().includes(q))
        );
    }, [reportData, searchQuery]);

    // Weekly date shift handlers
    const handleShiftWeek = (direction) => {
        const curStart = new Date(weekStart);
        const days = direction === 'next' ? 7 : -7;
        curStart.setDate(curStart.getDate() + days);
        const newStartStr = curStart.toISOString().split('T')[0];
        
        const curEnd = new Date(curStart);
        curEnd.setDate(curEnd.getDate() + 6);
        const newEndStr = curEnd.toISOString().split('T')[0];

        setWeekStart(newStartStr);
        setWeekEnd(newEndStr);
    };

    // Download formatted Excel (supports optional specific deliveryIds array)
    const handleDownloadExcel = async (overrideDeliveryIds = null) => {
        setDownloadingExcel(true);
        try {
            const targetIds = Array.isArray(overrideDeliveryIds) ? overrideDeliveryIds : selectedDeliveryIds;
            const params = {
                source,
                period,
                category: selectedCategory,
                search: searchQuery
            };
            if (period === 'daily') params.date = dailyDate;
            if (period === 'weekly') {
                params.start_date = weekStart;
                params.end_date = weekEnd;
            }
            if (period === 'monthly') params.month = month;
            if (period === 'delivery' && source === 'un' && targetIds.length > 0) {
                params.delivery_ids = targetIds.join(',');
            }

            const res = await api.get('/rations/reports/export-excel', {
                params,
                responseType: 'blob'
            });

            const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            let filename = `${source.toUpperCase()}_RATIONS_${period.toUpperCase()}_REPORT_${
                period === 'daily' ? dailyDate : (period === 'weekly' ? `${weekStart}_to_${weekEnd}` : month)
            }.xlsx`;
            if (period === 'delivery' && source === 'un') {
                if (targetIds.length === 1) {
                    const matched = availableDeliveries.find(d => d.id === targetIds[0]);
                    const noteTag = matched ? matched.delivery_note_no : targetIds[0];
                    filename = `UN_RATIONS_DELIVERY_${noteTag}.xlsx`;
                } else {
                    filename = `UN_RATIONS_DELIVERIES_${targetIds.length}_NOTES.xlsx`;
                }
            }
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (e) {
            console.error('Failed to download Excel report', e);
            alert('Failed to generate Excel report. Please try again.');
        } finally {
            setDownloadingExcel(false);
        }
    };

    // Trigger PDF Export
    const [downloadingStockPdf, setDownloadingStockPdf] = useState(false);

    const handleDownloadCurrentStockPdf = async () => {
        const win = window.open('', '_blank', 'width=900,height=700');
        if (!win) {
            alert('Please allow popups for this site to view/download the Current Stock PDF.');
            return;
        }
        win.document.write('<html><body style="font-family:Arial,sans-serif;padding:20px;">Loading current stock...</body></html>');
        setDownloadingStockPdf(true);
        try {
            const endpoint = isSL ? '/ration-items' : '/un-rations/items';
            const res = await api.get(endpoint);
            const rawList = Array.isArray(res.data) ? res.data : (res.data?.items || res.data?.data || []);
            const codeKey = isSL ? 'item_code' : 'unrs_code';
            const inStock = rawList
                .filter(it => Number(it.stock_level) > 0)
                .sort((a, b) => String(a[codeKey] || '').localeCompare(String(b[codeKey] || ''), undefined, { numeric: true }));

            const nowStr = new Date().toLocaleString();
            const title = isSL
                ? 'SRI LANKA FORMED POLICE UNIT (FPU) — HAITI MISSION | CURRENT SL RATIONS STOCK'
                : 'SRI LANKA FORMED POLICE UNIT (FPU) — HAITI MISSION | CURRENT UN FOOD RATIONS STOCK';
            const codeHeader = isSL ? 'SLRS CODE' : 'UN NO.';

            const rowsHtml = inStock.map((it, idx) => `
                <tr>
                    <td style="text-align:center;">${idx + 1}</td>
                    <td style="text-align:center;font-weight:bold;">${it[codeKey] || ''}</td>
                    <td>${it.name || ''}</td>
                    <td style="text-align:center;">${it.unit || ''}</td>
                    <td style="text-align:right;font-weight:bold;">${Number(it.stock_level).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
            `).join('');

            win.document.open();
            win.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>${title}</title>
                    <style>
                        @page { size: A4 portrait; margin: 12mm; }
                        body { font-family: Arial, sans-serif; color: #111827; font-size: 11px; }
                        h1 { font-size: 14px; margin: 0 0 4px 0; }
                        .meta { font-size: 10px; color: #4b5563; margin-bottom: 10px; }
                        table { width: 100%; border-collapse: collapse; }
                        th, td { border: 1px solid #cbd5e1; padding: 5px 7px; }
                        th { background: #e2e8f0; font-size: 10px; text-transform: uppercase; }
                        tr:nth-child(even) { background: #f8fafc; }
                    </style>
                </head>
                <body>
                    <h1>${title}</h1>
                    <div class="meta">Generated: ${nowStr} &nbsp;|&nbsp; In-Stock Items: ${inStock.length}</div>
                    <table>
                        <thead>
                            <tr>
                                <th style="width:35px;">#</th>
                                <th style="width:90px;">${codeHeader}</th>
                                <th>DESCRIPTION</th>
                                <th style="width:65px;">UOM</th>
                                <th style="width:100px;text-align:right;">CUR. STOCK</th>
                            </tr>
                        </thead>
                        <tbody>${rowsHtml}</tbody>
                    </table>
                    <script>window.onload = function() { window.print(); };</script>
                </body>
                </html>
            `);
            win.document.close();
        } catch (e) {
            console.error('Failed to generate current stock PDF', e);
            win.document.open();
            win.document.write('<html><body style="font-family:Arial,sans-serif;padding:20px;color:#b91c1c;">Failed to load current stock. Please try again.</body></html>');
            win.document.close();
        } finally {
            setDownloadingStockPdf(false);
        }
    };

    const handleDownloadPdf = async () => {
        setDownloadingPdf(true);
        try {
            const params = {
                source,
                period,
                category: selectedCategory,
                search: searchQuery
            };
            if (period === 'daily') params.date = dailyDate;
            if (period === 'weekly') {
                params.start_date = weekStart;
                params.end_date = weekEnd;
            }
            if (period === 'monthly') params.month = month;
            if (period === 'delivery' && source === 'un' && selectedDeliveryIds.length > 0) {
                params.delivery_ids = selectedDeliveryIds.join(',');
            }

            const res = await api.get('/rations/reports/export-pdf', {
                params,
                responseType: 'blob'
            });

            const blob = new Blob([res.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const dateTag = period === 'daily'
                ? dailyDate
                : (period === 'weekly'
                    ? `${weekStart}_to_${weekEnd}`
                    : (period === 'delivery' ? `${selectedDeliveryIds.length}_NOTES` : month));
            a.download = `${source.toUpperCase()}_RATIONS_${period.toUpperCase()}_REPORT_${dateTag}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (e) {
            console.error('Failed to download PDF report', e);
            alert('Failed to generate PDF report. Please try again.');
        } finally {
            setDownloadingPdf(false);
        }
    };

    const handleDownloadIssueSheetPdf = async (targetSource) => {
        if (!issueStartDate || !issueEndDate) {
            alert('Please select both Start Date and End Date.');
            return;
        }
        if (issueEndDate < issueStartDate) {
            alert('End Date must be on or after Start Date.');
            return;
        }
        setDownloadingIssuePdf(targetSource);
        try {
            const res = await api.get('/rations/reports/export-issue-sheet-pdf', {
                params: {
                    source: targetSource,
                    start_date: issueStartDate,
                    end_date: issueEndDate,
                },
                responseType: 'blob'
            });
            const blob = new Blob([res.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const startDots = issueStartDate.replace(/-/g, '.');
            const endDots = issueEndDate.replace(/-/g, '.');
            const prefix = targetSource === 'un' ? 'UN' : 'SL';
            a.download = `${prefix}_RATIONS_ISSUE_SHEET_${startDots}_TO_${endDots}_LANDSCAPE.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (e) {
            console.error('Failed to download Issue Sheet PDF', e);
            alert('Failed to generate Issue Sheet PDF. Please try again.');
        } finally {
            setDownloadingIssuePdf(null);
        }
    };

    // Trigger Print
    const handlePrint = () => {
        setPrintedAt(new Date().toLocaleString());
        window.print();
    };

    const isSL = source === 'sl';
    const themeColor = isSL ? 'amber' : 'cyan';

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-16">
            
            {/* PRINT ONLY HEADER */}
            <div className="hidden print:block text-black p-4 mb-4 border-b-2 border-black text-center">
                <h1 className="text-xl font-bold uppercase tracking-wider">
                    SRI LANKA FORMED POLICE UNIT (FPU) — HAITI MISSION
                </h1>
                <h2 className="text-sm font-semibold uppercase tracking-wide mt-1">
                    {reportData?.source_label || (isSL ? 'Sri Lanka Contingent Stock' : 'UN Food Rations')} — {period.toUpperCase()} RATIONS REPORT
                </h2>
                <p className="text-xs text-slate-700 mt-1">
                    Reporting Period: {reportData?.date_range?.label} | Printed on: {printedAt}
                </p>
            </div>

            {/* TOP HEADER & CONTROLS (SCREEN VIEW) */}
            <div className="print:hidden space-y-6">
                
                {/* 1. MAIN BANNER & CONTINGENT SELECTOR */}
                <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 bg-gradient-to-r from-black/80 via-slate-900/60 to-black/80 relative overflow-hidden shadow-2xl">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                        <div className="flex items-center gap-4 sm:gap-5">
                            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-lg border ${
                                isSL 
                                ? 'bg-amber-500/20 border-amber-500/30 text-amber-400 shadow-amber-500/20' 
                                : 'bg-cyan-500/20 border-cyan-500/30 text-cyan-400 shadow-cyan-500/20'
                            }`}>
                                <BarChart3 size={32} />
                            </div>
                            <div>
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <h1 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-slate-400 tracking-tight">
                                        Rations Reporting Center
                                    </h1>
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                                        isSL 
                                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30' 
                                        : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                                    }`}>
                                        {isSL ? 'SL Contingent Stock' : 'UN Food Rations'}
                                    </span>
                                </div>
                                <p className="text-xs font-semibold text-slate-400 mt-1 flex items-center gap-2">
                                    <span>වාර්තා මධ්‍යස්ථානය</span>
                                    <span>•</span>
                                    <span>Official Daily, Weekly & Monthly Logistics & Consumption Audit</span>
                                </p>
                            </div>
                        </div>

                        {/* SOURCE SWITCHER: SL RATIONS VS UN RATIONS */}
                        <div className="flex items-center gap-2 p-1.5 glass-panel rounded-2xl border-white/10 bg-black/60 shrink-0">
                            <button
                                onClick={() => setSource('sl')}
                                className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all ${
                                    isSL
                                        ? 'bg-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <span className="text-sm">🇱🇰</span>
                                <span>Sri Lanka Mess Rations</span>
                            </button>
                            <button
                                onClick={() => setSource('un')}
                                className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all ${
                                    !isSL
                                        ? 'bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <span className="text-sm">🇺🇳</span>
                                <span>UN Food Rations</span>
                            </button>
                        </div>
                    </div>

                    {/* 2. FREQUENCY / PERIOD SELECTOR TABS (DAILY, WEEKLY, MONTHLY, DELIVERY NOTES) */}
                    <div className="mt-6 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center flex-wrap gap-1 p-1.5 glass-panel rounded-2xl border-white/10 bg-black/40 w-full sm:w-auto">
                            <button
                                onClick={() => setPeriod('daily')}
                                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                    period === 'daily'
                                        ? (isSL ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30' : 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/30')
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <Calendar size={14} />
                                <span>Daily Report (දිනපතා)</span>
                            </button>

                            <button
                                onClick={() => setPeriod('weekly')}
                                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                    period === 'weekly'
                                        ? (isSL ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30' : 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/30')
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <CalendarRange size={14} />
                                <span>Weekly Report (සතිපතා)</span>
                            </button>

                            <button
                                onClick={() => setPeriod('monthly')}
                                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                    period === 'monthly'
                                        ? (isSL ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30' : 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/30')
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <FileText size={14} />
                                <span>Monthly Report (මාසික)</span>
                            </button>

                            {!isSL && (
                                <button
                                    onClick={() => setPeriod('delivery')}
                                    className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                                        period === 'delivery'
                                            ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/30'
                                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                                    }`}
                                >
                                    <Truck size={14} />
                                    <span>Delivery Notes (බෙදාහැරීම්)</span>
                                </button>
                            )}
                        </div>

                        {/* EXPORT & PRINT BUTTONS */}
                        <div className="flex items-center gap-3 w-full sm:w-auto justify-end flex-wrap">
                            <button
                                onClick={handlePrint}
                                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider border border-white/10 hover:border-white/20 transition-all flex items-center gap-2 shadow-md cursor-pointer"
                                title="Print official A4 Report"
                            >
                                <Printer size={15} />
                                <span>Print</span>
                            </button>

                            <button
                                onClick={handleDownloadPdf}
                                disabled={downloadingPdf}
                                className="px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg cursor-pointer bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30"
                                title="Download Official PDF Document (.pdf)"
                            >
                                {downloadingPdf ? (
                                    <>
                                        <Loader2 size={15} className="animate-spin" />
                                        <span>PDF...</span>
                                    </>
                                ) : (
                                    <>
                                        <FileText size={15} />
                                        <span>Download PDF</span>
                                    </>
                                )}
                            </button>

                            <div className="flex flex-wrap items-center gap-2 bg-slate-900/80 border border-slate-700/70 rounded-xl px-3 py-1.5">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                                    Issue Sheet (In-Stock):
                                </span>
                                <input
                                    type="date"
                                    value={issueStartDate}
                                    onChange={(e) => setIssueStartDate(e.target.value)}
                                    className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                                    title="Issue Sheet Start Date"
                                />
                                <span className="text-slate-400 text-xs">to</span>
                                <input
                                    type="date"
                                    value={issueEndDate}
                                    onChange={(e) => setIssueEndDate(e.target.value)}
                                    className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                                    title="Issue Sheet End Date"
                                />
                                <button
                                    onClick={() => handleDownloadIssueSheetPdf('sl')}
                                    disabled={downloadingIssuePdf !== null}
                                    className="px-3 py-1.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer bg-amber-600 hover:bg-amber-500 text-white"
                                    title="Download SL Rations Landscape Issue Sheet PDF (In-Stock Only)"
                                >
                                    {downloadingIssuePdf === 'sl' ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
                                    <span>SL PDF</span>
                                </button>
                                <button
                                    onClick={() => handleDownloadIssueSheetPdf('un')}
                                    disabled={downloadingIssuePdf !== null}
                                    className="px-3 py-1.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer bg-sky-600 hover:bg-sky-500 text-white"
                                    title="Download UN Rations Landscape Issue Sheet PDF (In-Stock Only)"
                                >
                                    {downloadingIssuePdf === 'un' ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
                                    <span>UN PDF</span>
                                </button>
                            </div>

                            <button
                                onClick={handleDownloadCurrentStockPdf}
                                disabled={downloadingStockPdf}
                                className="px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30"
                                title="Download Live Current Stock as PDF"
                            >
                                {downloadingStockPdf ? (
                                    <>
                                        <Loader2 size={15} className="animate-spin" />
                                        <span>Stock...</span>
                                    </>
                                ) : (
                                    <>
                                        <Package size={15} />
                                        <span>Current Stock PDF</span>
                                    </>
                                )}
                            </button>

                            <button
                                onClick={() => handleDownloadExcel()}
                                disabled={downloadingExcel}
                                className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg cursor-pointer ${
                                    isSL
                                        ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/20'
                                        : 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-cyan-500/20'
                                }`}
                                title="Download Excel Spreadsheet (.xlsx)"
                            >
                                {downloadingExcel ? (
                                    <>
                                        <Loader2 size={15} className="animate-spin" />
                                        <span>Excel...</span>
                                    </>
                                ) : (
                                    <>
                                        <FileSpreadsheet size={15} />
                                        <span>Excel</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* 3. TIME PERIOD SELECTOR & FILTER BAR */}
                <div className="glass-panel rounded-2xl p-4 sm:p-5 border border-white/5 bg-black/40 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    
                    {/* PERIOD-SPECIFIC DATE PICKER */}
                    <div className="flex items-center gap-3 flex-wrap">
                        {period === 'daily' && (
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <Clock size={14} className={isSL ? 'text-amber-400' : 'text-cyan-400'} />
                                    Select Date:
                                </span>
                                <input
                                    type="date"
                                    value={dailyDate}
                                    onChange={(e) => setDailyDate(e.target.value)}
                                    className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500 transition-colors cursor-pointer"
                                />
                                <div className="flex items-center gap-1.5 ml-2">
                                    <button
                                        onClick={() => setDailyDate(isSL ? '2026-11-14' : '2026-11-24')}
                                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-bold border border-white/5"
                                    >
                                        Latest Active Day
                                    </button>
                                    <button
                                        onClick={() => setDailyDate(new Date().toISOString().split('T')[0])}
                                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-bold border border-white/5"
                                    >
                                        Today
                                    </button>
                                </div>
                            </div>
                        )}

                        {period === 'weekly' && (
                            <div className="flex items-center gap-3 flex-wrap">
                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={() => handleShiftWeek('prev')}
                                        className="p-2 rounded-xl bg-black/60 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
                                        title="Previous 7 Days"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <div className="px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-xs font-mono text-white flex items-center gap-2">
                                        <CalendarRange size={14} className={isSL ? 'text-amber-400' : 'text-cyan-400'} />
                                        <span>{weekStart}</span>
                                        <ArrowRight size={12} className="text-slate-500" />
                                        <span>{weekEnd}</span>
                                    </div>
                                    <button
                                        onClick={() => handleShiftWeek('next')}
                                        className="p-2 rounded-xl bg-black/60 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
                                        title="Next 7 Days"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => {
                                            if (isSL) {
                                                setWeekStart('2026-11-08');
                                                setWeekEnd('2026-11-14');
                                            } else {
                                                setWeekStart('2026-11-18');
                                                setWeekEnd('2026-11-24');
                                            }
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-bold border border-white/5"
                                    >
                                        Latest 7-Day Cycle
                                    </button>
                                    {isSL && (
                                        <button
                                            onClick={() => {
                                                setWeekStart('2026-11-05');
                                                setWeekEnd('2026-11-11');
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-bold border border-white/5"
                                        >
                                            Nov 05 – Nov 11
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}

                        {period === 'monthly' && (
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <Calendar size={14} className={isSL ? 'text-amber-400' : 'text-cyan-400'} />
                                    Select Month:
                                </span>
                                <input
                                    type="month"
                                    value={month}
                                    onChange={(e) => setMonth(e.target.value)}
                                    className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500 transition-colors cursor-pointer"
                                />
                                <div className="flex items-center gap-1.5 ml-2">
                                    <button
                                        onClick={() => setMonth('2026-11')}
                                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-bold border border-white/5"
                                    >
                                        November 2026
                                    </button>
                                    <button
                                        onClick={() => setMonth('2026-10')}
                                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-bold border border-white/5"
                                    >
                                        October 2026
                                    </button>
                                </div>
                            </div>
                        )}

                        {period === 'delivery' && !isSL && (
                            <div className="flex flex-col gap-3 w-full">
                                <div className="flex items-center justify-between gap-3 flex-wrap">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                            <Truck size={14} className="text-cyan-400" />
                                            Select Delivery Note(s):
                                        </span>
                                        <div className="flex items-center p-1 rounded-xl bg-black/60 border border-white/10 gap-1">
                                            <button
                                                onClick={() => handleSwitchDeliverySelectMode('single')}
                                                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                                    deliverySelectMode === 'single'
                                                        ? 'bg-cyan-500 text-black'
                                                        : 'text-slate-400 hover:text-white'
                                                }`}
                                            >
                                                Single Note (වෙන වෙනම)
                                            </button>
                                            <button
                                                onClick={() => handleSwitchDeliverySelectMode('multiple')}
                                                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                                    deliverySelectMode === 'multiple'
                                                        ? 'bg-cyan-500 text-black'
                                                        : 'text-slate-400 hover:text-white'
                                                }`}
                                            >
                                                Multiple Notes (කිහිපයක්)
                                            </button>
                                        </div>
                                        {deliverySelectMode === 'multiple' && availableDeliveries.length > 1 && (
                                            <button
                                                onClick={() => setSelectedDeliveryIds(availableDeliveries.map(d => d.id))}
                                                className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-[11px] font-bold border border-cyan-500/30 cursor-pointer"
                                            >
                                                Select All ({availableDeliveries.length})
                                            </button>
                                        )}
                                    </div>
                                    <span className="text-[11px] text-cyan-300/80 font-mono">
                                        {selectedDeliveryIds.length} of {availableDeliveries.length} selected
                                    </span>
                                </div>

                                <div className="flex items-center gap-2.5 flex-wrap">
                                    {(() => {
                                        const groups = [];
                                        const byDate = new Map();
                                        availableDeliveries.forEach(d => {
                                            const dateKey = d.delivery_date || 'Unknown';
                                            if (!byDate.has(dateKey)) {
                                                const arr = [];
                                                byDate.set(dateKey, arr);
                                                groups.push({ dateKey, list: arr });
                                            }
                                            byDate.get(dateKey).push(d);
                                        });
                                        return groups.map(({ dateKey, list }) => {
                                            const sorted = [...list].sort((a, b) => (b.items_count || 0) - (a.items_count || 0));
                                            const main = sorted[0];
                                            const subs = sorted.slice(1);
                                            const groupIds = sorted.map(x => x.id);
                                            const totalItems = sorted.reduce((acc, x) => acc + (x.items_count || 0), 0);
                                            const isSelected = groupIds.every(id => selectedDeliveryIds.includes(id));

                                            const handleGroupClick = () => {
                                                if (deliverySelectMode === 'single') {
                                                    setSelectedDeliveryIds(groupIds);
                                                } else {
                                                    setSelectedDeliveryIds(prev => {
                                                        if (isSelected) {
                                                            const next = prev.filter(id => !groupIds.includes(id));
                                                            return next.length > 0 ? next : prev;
                                                        }
                                                        return Array.from(new Set([...prev, ...groupIds]));
                                                    });
                                                }
                                            };

                                            return (
                                                <button
                                                    key={main.id}
                                                    onClick={handleGroupClick}
                                                    className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                                                        isSelected
                                                            ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-[0_0_15px_rgba(6,182,212,0.2)]'
                                                            : 'bg-black/60 border-white/10 text-slate-400 hover:border-white/25 hover:text-white'
                                                    }`}
                                                >
                                                    <span className={`w-4 h-4 flex items-center justify-center rounded ${
                                                        deliverySelectMode === 'single' ? 'rounded-full' : 'rounded-md'
                                                    } border ${
                                                        isSelected ? 'bg-cyan-500 border-cyan-400 text-black' : 'border-slate-600'
                                                    }`}>
                                                        {isSelected && <Check size={11} strokeWidth={3} />}
                                                    </span>
                                                    <div>
                                                        <div className="text-xs font-black font-mono leading-tight flex items-center gap-1.5 flex-wrap">
                                                            <span>{main.delivery_note_no}</span>
                                                            {subs.length > 0 && (
                                                                <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] font-bold">
                                                                    + {subs.map(s => s.delivery_note_no).join(', ')}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400 font-mono">
                                                            {main.delivery_date} → {main.end_date} • {totalItems} items
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        });
                                    })()}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* SEARCH & CATEGORY FILTER */}
                    <div className="flex items-center gap-3 shrink-0 flex-wrap sm:flex-nowrap">
                        <div className="relative flex-1 sm:flex-initial">
                            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input
                                type="text"
                                placeholder="Filter items by name or code..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full sm:w-60 pl-10 pr-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-white/30 transition-all shadow-inner"
                            />
                        </div>

                        {reportData?.categories && reportData.categories.length > 0 && (
                            <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                className="px-3.5 py-2 bg-black/60 border border-white/10 rounded-xl text-white text-xs font-bold uppercase tracking-wider focus:outline-none focus:border-white/30 cursor-pointer shadow-inner"
                            >
                                {reportData.categories.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        )}

                        <button
                            onClick={fetchReport}
                            disabled={loading}
                            className="p-2 bg-black/60 hover:bg-white/10 text-slate-300 border border-white/10 rounded-xl transition-all"
                            title="Refresh Data"
                        >
                            <RefreshCw size={15} className={loading ? 'animate-spin text-amber-400' : ''} />
                        </button>
                    </div>
                </div>
            </div>

            {/* ERROR BANNER */}
            {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-center gap-3 text-red-300 text-sm">
                    <AlertCircle size={18} className="text-red-400 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {/* LOADING STATE */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-28 space-y-4">
                    <div className="relative">
                        <div className={`w-16 h-16 border-4 rounded-full animate-spin ${
                            isSL 
                            ? 'border-amber-500/20 border-t-amber-500' 
                            : 'border-cyan-500/20 border-t-cyan-500'
                        }`}></div>
                        <Utensils size={24} className={`absolute inset-0 m-auto ${
                            isSL ? 'text-amber-400' : 'text-cyan-400'
                        } animate-pulse`} />
                    </div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                        Generating {source.toUpperCase()} {period.toUpperCase()} Report...
                    </span>
                </div>
            ) : (
                <>
                    {/* KPI METRIC CARDS (SCREEN VIEW) */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4 print:gap-2">
                        <div className="glass-panel p-5 rounded-2xl border border-white/5 bg-black/40 relative overflow-hidden">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] block">
                                Total Consumption Volume
                            </span>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className={`text-2xl sm:text-3xl font-black ${
                                    isSL ? 'text-amber-400' : 'text-cyan-400'
                                } font-mono`}>
                                    {Number(reportData?.summary?.total_quantity_issued || 0).toLocaleString()}
                                </span>
                                <span className="text-xs text-slate-400 font-semibold uppercase">units / kg</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-2 font-medium">
                                In {reportData?.date_range?.label}
                            </div>
                        </div>

                        <div className="glass-panel p-5 rounded-2xl border border-white/5 bg-black/40 relative overflow-hidden">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] block">
                                Unique Items Issued
                            </span>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                                    {reportData?.summary?.total_items_issued || 0}
                                </span>
                                <span className="text-xs text-slate-400 font-semibold uppercase">Ration Items</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-2 font-medium">
                                Out of {isSL ? '69 SLRS items' : '162 UN items'}
                            </div>
                        </div>

                        <div className="glass-panel p-5 rounded-2xl border border-white/5 bg-black/40 relative overflow-hidden">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] block">
                                Kitchen Issue Events
                            </span>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                                    {reportData?.summary?.total_issue_events || 0}
                                </span>
                                <span className="text-xs text-slate-400 font-semibold uppercase">Logged Records</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-2 font-medium">
                                Formal issue vouchers
                            </div>
                        </div>

                        <div className="glass-panel p-5 rounded-2xl border border-white/5 bg-black/40 relative overflow-hidden">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] block">
                                Reporting Scope
                            </span>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className="text-lg sm:text-xl font-black text-emerald-400 font-mono uppercase">
                                    {period} Report
                                </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-2 font-medium truncate">
                                {reportData?.date_range?.label}
                            </div>
                        </div>
                    </div>

                    {/* TOP CONSUMED ITEMS & CATEGORY BREAKDOWN PILLS */}
                    {reportData?.top_items && reportData.top_items.length > 0 && (
                        <div className="glass-panel p-6 rounded-2xl border border-white/5 bg-black/30 print:hidden space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                    <Sparkles size={14} className={isSL ? 'text-amber-400' : 'text-cyan-400'} />
                                    Highest Consumed Rations in Selected Period
                                </span>
                                <span className="text-[10px] text-slate-500 uppercase font-mono">
                                    Ranked by Total Volume
                                </span>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                                {reportData.top_items.map((it, idx) => (
                                    <div key={it.id || idx} className="p-3.5 rounded-xl bg-black/50 border border-white/5 relative overflow-hidden">
                                        <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                                            <span className={isSL ? 'text-amber-400' : 'text-cyan-400'}>{it.code}</span>
                                            <span>#{idx + 1}</span>
                                        </div>
                                        <div className="text-xs font-bold text-white mt-1 truncate" title={it.name}>
                                            {it.name}
                                        </div>
                                        <div className="flex items-baseline justify-between mt-2 pt-2 border-t border-white/5">
                                            <span className="text-sm font-black text-white font-mono">
                                                {Number(it.total_issued).toLocaleString()}
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-medium">
                                                {it.unit}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ========================================================================= */}
                    {/* REPORT TABLES                                                             */}
                    {/* ========================================================================= */}

                    {/* 1. DAILY REPORT TABLE */}
                    {period === 'daily' && (
                        <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden bg-black/40 shadow-2xl">
                            <div className="p-4 sm:p-5 border-b border-white/5 flex items-center justify-between gap-4">
                                <div>
                                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                                        <Clock size={15} className={isSL ? 'text-amber-400' : 'text-cyan-400'} />
                                        <span>Daily Consumption Log — {reportData?.date_range?.label}</span>
                                    </h3>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        Showing {filteredDailyIssues.length} issue records on this date
                                    </p>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                        <tr className="border-b border-white/10 bg-white/5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                            <th className="py-3.5 px-4 text-center w-12">#</th>
                                            <th className="py-3.5 px-4 w-28">Item Code</th>
                                            <th className="py-3.5 px-4">Item Description</th>
                                            <th className="py-3.5 px-4">Category</th>
                                            <th className="py-3.5 px-4 text-center w-20">Unit</th>
                                            <th className="py-3.5 px-4 text-right w-32">Qty Issued</th>
                                            <th className="py-3.5 px-4">Reason / Kitchen Notes</th>
                                            <th className="py-3.5 px-4 text-right w-32">Stock Balance</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5 text-slate-300">
                                        {filteredDailyIssues.length === 0 ? (
                                            <tr>
                                                <td colSpan={8} className="py-12 text-center text-slate-500 font-medium">
                                                    No ration consumption recorded for {reportData?.date_range?.label}.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredDailyIssues.map((iss, index) => (
                                                <tr key={iss.id || index} className="hover:bg-white/5 transition-colors">
                                                    <td className="py-3 px-4 text-center font-mono text-slate-500">{index + 1}</td>
                                                    <td className="py-3 px-4 font-mono font-bold text-amber-400">
                                                        {iss.item_code}
                                                    </td>
                                                    <td className="py-3 px-4 font-bold text-white">
                                                        {iss.item_name}
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/5 text-slate-300 border border-white/5">
                                                            {iss.category}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 text-center font-mono text-slate-400">{iss.unit}</td>
                                                    <td className="py-3 px-4 text-right font-mono font-bold text-amber-300 text-sm">
                                                        -{Number(iss.quantity).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="py-3 px-4 text-slate-400 italic text-[11px]">
                                                        {iss.notes || 'Daily mess consumption for contingent kitchen'}
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-mono text-slate-300">
                                                        {Number(iss.stock_level).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                    {filteredDailyIssues.length > 0 && (
                                        <tfoot>
                                            <tr className="bg-white/5 font-bold text-xs border-t-2 border-white/10 text-white">
                                                <td colSpan={5} className="py-3.5 px-4 text-right uppercase tracking-wider text-slate-400">
                                                    Total Quantity Issued:
                                                </td>
                                                <td className="py-3.5 px-4 text-right font-mono text-amber-400 text-sm">
                                                    -{Number(reportData?.summary?.total_quantity_issued || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </td>
                                                <td colSpan={2} className="py-3.5 px-4 text-slate-500 text-[10px]">
                                                    {filteredDailyIssues.length} items deducted
                                                </td>
                                            </tr>
                                        </tfoot>
                                    )}
                                </table>
                            </div>
                        </div>
                    )}

                    {/* 2. WEEKLY REPORT TABLE */}
                    {period === 'weekly' && (
                        <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden bg-black/40 shadow-2xl">
                            <div className="p-4 sm:p-5 border-b border-white/5 flex items-center justify-between gap-4">
                                <div>
                                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                                        <CalendarRange size={15} className={isSL ? 'text-amber-400' : 'text-cyan-400'} />
                                        <span>Weekly Consumption Breakdown — {reportData?.date_range?.label}</span>
                                    </h3>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        Day-by-day 7-day consumption matrix for active rations
                                    </p>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                        <tr className="border-b border-white/10 bg-white/5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                            <th className="py-3.5 px-4 text-center w-10">#</th>
                                            <th className="py-3.5 px-4 w-24">Code</th>
                                            <th className="py-3.5 px-4 min-w-[180px]">Item Description</th>
                                            <th className="py-3.5 px-4 w-24">Category</th>
                                            <th className="py-3.5 px-4 text-center w-16">Unit</th>
                                            
                                            {/* 7 Daily Columns */}
                                            {reportData?.date_range?.dates?.map((d, i) => (
                                                <th key={d.date || i} className="py-3.5 px-3 text-center min-w-[75px] bg-black/20">
                                                    <div>{d.day}</div>
                                                    <div className="text-[9px] text-slate-500 font-mono lowercase">{d.formatted}</div>
                                                </th>
                                            ))}

                                            <th className="py-3.5 px-4 text-right w-28 bg-white/10 text-white">Total Qty</th>
                                            <th className="py-3.5 px-4 text-right w-24">Stock</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5 text-slate-300">
                                        {filteredItems.length === 0 ? (
                                            <tr>
                                                <td colSpan={6 + (reportData?.date_range?.dates?.length || 7)} className="py-12 text-center text-slate-500 font-medium">
                                                    No ration consumption recorded in this 7-day weekly period.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredItems.map((it, idx) => (
                                                <tr key={it.id || idx} className="hover:bg-white/5 transition-colors">
                                                    <td className="py-3 px-4 text-center font-mono text-slate-500">{idx + 1}</td>
                                                    <td className="py-3 px-4 font-mono font-bold text-amber-400">{it.code}</td>
                                                    <td className="py-3 px-4 font-bold text-white">{it.name}</td>
                                                    <td className="py-3 px-4">
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/5 text-slate-300 border border-white/5">
                                                            {it.category}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 text-center font-mono text-slate-400">{it.unit}</td>

                                                    {/* Day Values */}
                                                    {reportData?.date_range?.dates?.map((d) => {
                                                        const val = it.daily_map?.[d.date] || 0;
                                                        return (
                                                            <td key={d.date} className="py-3 px-3 text-center font-mono text-xs bg-black/10">
                                                                {val > 0 ? (
                                                                    <span className="font-bold text-amber-300">
                                                                        {Number(val).toLocaleString()}
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-slate-600">-</span>
                                                                )}
                                                            </td>
                                                        );
                                                    })}

                                                    <td className="py-3 px-4 text-right font-mono font-black text-amber-400 text-sm bg-white/5">
                                                        {Number(it.total_issued).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-mono text-slate-400">
                                                        {Number(it.stock_level).toLocaleString()}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                    {filteredItems.length > 0 && (
                                        <tfoot>
                                            <tr className="bg-white/5 font-bold text-xs border-t-2 border-white/10 text-white">
                                                <td colSpan={5} className="py-3.5 px-4 text-right uppercase tracking-wider text-slate-400">
                                                    Daily Totals:
                                                </td>
                                                {reportData?.date_range?.dates?.map((d) => {
                                                    const dayTotal = reportData?.daily_totals?.[d.date] || 0;
                                                    return (
                                                        <td key={d.date} className="py-3.5 px-3 text-center font-mono text-xs text-white bg-black/30">
                                                            {dayTotal > 0 ? Number(dayTotal).toLocaleString() : '-'}
                                                        </td>
                                                    );
                                                })}
                                                <td className="py-3.5 px-4 text-right font-mono text-amber-400 text-sm bg-white/10">
                                                    {Number(reportData?.summary?.total_quantity_issued || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </td>
                                                <td className="py-3.5 px-4 text-slate-500 text-[10px]">
                                                    Weekly Grand Total
                                                </td>
                                            </tr>
                                        </tfoot>
                                    )}
                                </table>
                            </div>
                        </div>
                    )}

                    {/* 3. MONTHLY REPORT TABLE */}
                    {period === 'monthly' && (
                        <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden bg-black/40 shadow-2xl">
                            <div className="p-4 sm:p-5 border-b border-white/5 flex items-center justify-between gap-4">
                                <div>
                                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                                        <FileText size={15} className={isSL ? 'text-amber-400' : 'text-cyan-400'} />
                                        <span>Monthly Inventory & Consumption Balance Sheet — {reportData?.date_range?.label}</span>
                                    </h3>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        Complete opening stock, monthly issues, closing balances & velocity
                                    </p>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                        <tr className="border-b border-white/10 bg-white/5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                            <th className="py-3.5 px-4 text-center w-12">#</th>
                                            <th className="py-3.5 px-4 w-28">Item Code</th>
                                            <th className="py-3.5 px-4">Item Description</th>
                                            <th className="py-3.5 px-4">Category</th>
                                            <th className="py-3.5 px-4 text-center w-20">Unit</th>
                                            <th className="py-3.5 px-4 text-right w-36">Est. Opening Stock</th>
                                            <th className="py-3.5 px-4 text-right w-36 bg-white/10 text-white">Monthly Issued</th>
                                            <th className="py-3.5 px-4 text-right w-32">Current Closing Stock</th>
                                            <th className="py-3.5 px-4 text-center w-28">Issue Events</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5 text-slate-300">
                                        {filteredItems.length === 0 ? (
                                            <tr>
                                                <td colSpan={9} className="py-12 text-center text-slate-500 font-medium">
                                                    No consumption records found for {reportData?.date_range?.label}.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredItems.map((it, idx) => (
                                                <tr key={it.id || idx} className="hover:bg-white/5 transition-colors">
                                                    <td className="py-3 px-4 text-center font-mono text-slate-500">{idx + 1}</td>
                                                    <td className="py-3 px-4 font-mono font-bold text-amber-400">{it.code}</td>
                                                    <td className="py-3 px-4 font-bold text-white">{it.name}</td>
                                                    <td className="py-3 px-4">
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/5 text-slate-300 border border-white/5">
                                                            {it.category}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 text-center font-mono text-slate-400">{it.unit}</td>
                                                    <td className="py-3 px-4 text-right font-mono text-slate-300">
                                                        {Number(it.estimated_opening_stock || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-mono font-black text-amber-300 text-sm bg-white/5">
                                                        -{Number(it.total_issued).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                                                        {Number(it.stock_level).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="py-3 px-4 text-center font-mono text-slate-400">
                                                        {it.issue_count} times
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                    {filteredItems.length > 0 && (
                                        <tfoot>
                                            <tr className="bg-white/5 font-bold text-xs border-t-2 border-white/10 text-white">
                                                <td colSpan={6} className="py-3.5 px-4 text-right uppercase tracking-wider text-slate-400">
                                                    Total Monthly Consumption:
                                                </td>
                                                <td className="py-3.5 px-4 text-right font-mono text-amber-400 text-sm bg-white/10">
                                                    -{Number(reportData?.summary?.total_quantity_issued || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </td>
                                                <td colSpan={2} className="py-3.5 px-4 text-slate-500 text-[10px]">
                                                    {filteredItems.length} active items
                                                </td>
                                            </tr>
                                        </tfoot>
                                    )}
                                </table>
                            </div>
                        </div>
                    )}

                    {/* 4. DELIVERY NOTES REPORT TABLE (UN RATIONS BY DELIVERY NOTE) */}
                    {period === 'delivery' && !isSL && (
                        <div className="space-y-6">
                            {(!reportData?.delivery_cycles || reportData.delivery_cycles.length === 0) ? (
                                <div className="glass-panel rounded-2xl border border-white/10 p-12 text-center text-slate-400 text-sm">
                                    Select at least one Delivery Note above to inspect stock and consumption or export to UN Matrix Excel.
                                </div>
                            ) : (
                                reportData.delivery_cycles.map((cyc, cIdx) => {
                                    const q = searchQuery.toLowerCase().trim();
                                    const cycleItems = (cyc.cycle_items || []).filter(it => {
                                        if (!q) return true;
                                        return (
                                            (it.name && it.name.toLowerCase().includes(q)) ||
                                            (it.code && String(it.code).toLowerCase().includes(q)) ||
                                            (it.subs_unrs && String(it.subs_unrs).toLowerCase().includes(q)) ||
                                            (it.category && it.category.toLowerCase().includes(q))
                                        );
                                    });
                                    const cycleKey = cyc.delivery_id || cIdx;
                                    const isCycleExpanded = !!expandedCycles[cycleKey];
                                    return (
                                        <div key={cycleKey} className="glass-panel rounded-2xl border border-cyan-500/20 overflow-hidden bg-black/40 shadow-2xl">
                                            <div
                                                onClick={() => toggleCycleExpand(cycleKey)}
                                                className="p-4 sm:p-5 border-b border-white/10 bg-gradient-to-r from-cyan-950/30 via-black/40 to-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
                                            >
                                                <div>
                                                    <div className="flex items-center gap-2.5 flex-wrap">
                                                        <span className="p-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                                            {isCycleExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                                        </span>
                                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                                            Cycle {cIdx + 1}
                                                        </span>
                                                        <h3 className="text-sm font-black text-white font-mono tracking-wide flex items-center gap-2">
                                                            <Truck size={15} className="text-cyan-400" />
                                                            <span>Delivery Note: {cyc.delivery_note_no}</span>
                                                        </h3>
                                                    </div>
                                                    <p className="text-[11px] text-slate-400 mt-1 font-mono">
                                                        Delivery Date: <strong className="text-cyan-300">{cyc.delivery_date}</strong> → Period End: <strong className="text-slate-200">{cyc.end_date}</strong> • Received Qty: <strong className="text-amber-300">{Number(cyc.total_received_qty || 0).toLocaleString()}</strong> • Issued Qty: <strong className="text-emerald-300">{Number(cyc.total_issued_qty || 0).toLocaleString()}</strong> • Items: <strong className="text-white">{cycleItems.length}</strong>
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleCycleExpand(cycleKey)}
                                                        className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 font-bold text-[11px] uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
                                                    >
                                                        {isCycleExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                                        <span>{isCycleExpanded ? 'Collapse' : 'Expand'}</span>
                                                    </button>
                                                    <button
                                                        onClick={() => handleDownloadExcel([cyc.delivery_id])}
                                                        disabled={downloadingExcel}
                                                        className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500 hover:text-black text-cyan-300 border border-cyan-500/30 font-bold text-[11px] uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shrink-0"
                                                        title={`Export only ${cyc.delivery_note_no} to UN Matrix Excel`}
                                                    >
                                                        <FileSpreadsheet size={14} />
                                                        <span>Export This Note Excel</span>
                                                    </button>
                                                </div>
                                            </div>

                                            {isCycleExpanded && (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-xs border-collapse">
                                                    <thead>
                                                        <tr className="border-b border-white/10 bg-white/5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                                            <th className="py-3 px-3 text-center w-10">#</th>
                                                            <th className="py-3 px-3 w-24">UNRS Code</th>
                                                            <th className="py-3 px-3">Item Description</th>
                                                            <th className="py-3 px-3 text-center w-16">Unit</th>
                                                            <th className="py-3 px-3 text-right w-28">B/F Stock</th>
                                                            <th className="py-3 px-3 text-right w-28 text-amber-300">Received Stock</th>
                                                            <th className="py-3 px-3 text-right w-28 text-cyan-300">Total Stock</th>
                                                            <th className="py-3 px-3 text-right w-28">Issued Qty</th>
                                                            <th className="py-3 px-3">Issue Dates Breakdown</th>
                                                            <th className="py-3 px-3 text-right w-28 text-emerald-300">Closing Balance</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-white/5 text-slate-300">
                                                        {cycleItems.length === 0 ? (
                                                            <tr>
                                                                <td colSpan={10} className="py-10 text-center text-slate-500">
                                                                    No matching items in this delivery cycle.
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            cycleItems.map((it, idx) => {
                                                                const dateEntries = Object.entries(it.daily_map || {});
                                                                return (
                                                                    <tr key={it.id || idx} className="hover:bg-white/5 transition-colors">
                                                                        <td className="py-2.5 px-3 text-center font-mono text-slate-500">{idx + 1}</td>
                                                                        <td className="py-2.5 px-3 font-mono font-bold text-cyan-400">
                                                                            <div>{it.code}</div>
                                                                            {it.subs_unrs && (
                                                                                <div className="text-[10px] font-normal text-purple-300">
                                                                                    sub: {it.subs_unrs}
                                                                                </div>
                                                                            )}
                                                                        </td>
                                                                        <td className="py-2.5 px-3 font-bold text-white">{it.name}</td>
                                                                        <td className="py-2.5 px-3 text-center font-mono text-slate-400">{it.unit}</td>
                                                                        <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                                                                            {Number(it.bf_stock || 0).toFixed(2)}
                                                                        </td>
                                                                        <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-300">
                                                                            {Number(it.received_stock || 0).toFixed(2)}
                                                                        </td>
                                                                        <td className="py-2.5 px-3 text-right font-mono font-bold text-cyan-300 bg-cyan-500/5">
                                                                            {Number(it.total_stock || 0).toFixed(2)}
                                                                        </td>
                                                                        <td className="py-2.5 px-3 text-right font-mono font-black text-rose-300">
                                                                            {it.issued_stock > 0 ? `-${Number(it.issued_stock).toFixed(2)}` : '0.00'}
                                                                        </td>
                                                                        <td className="py-2.5 px-3">
                                                                            {dateEntries.length > 0 ? (
                                                                                <div className="flex flex-wrap gap-1">
                                                                                    {dateEntries.map(([d, qVal]) => (
                                                                                        <span key={d} className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-amber-200">
                                                                                            {d.slice(5)}: {Number(qVal)}
                                                                                        </span>
                                                                                    ))}
                                                                                </div>
                                                                            ) : (
                                                                                <span className="text-slate-600 text-[10px]">—</span>
                                                                            )}
                                                                        </td>
                                                                        <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-400 bg-emerald-500/5">
                                                                            {Number(it.closing_stock || 0).toFixed(2)}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}

                    {/* OFFICIAL SIGNATURES BLOCK (FOR BOTH SCREEN & PRINT) */}
                    <div className="glass-panel p-6 rounded-2xl border border-white/10 bg-black/40 mt-8">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-6 text-center border-b border-white/5 pb-2">
                            Official Contingent Authentication & Command Signatures Block
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
                            <div className="text-center space-y-2">
                                <div className="h-14 border-b border-dashed border-slate-600 flex items-end justify-center pb-1 text-slate-500 font-mono text-xs">
                                    ..................................................
                                </div>
                                <span className="text-xs font-bold text-white block uppercase tracking-wide">
                                    Prepared By
                                </span>
                                <span className="text-[10px] text-slate-400 block font-medium">
                                    Mess Sergeant / Ration Storekeeper
                                </span>
                            </div>

                            <div className="text-center space-y-2">
                                <div className="h-14 border-b border-dashed border-slate-600 flex items-end justify-center pb-1 text-slate-500 font-mono text-xs">
                                    ..................................................
                                </div>
                                <span className="text-xs font-bold text-white block uppercase tracking-wide">
                                    Verified By
                                </span>
                                <span className="text-[10px] text-slate-400 block font-medium">
                                    Mess Officer / Logistics Officer
                                </span>
                            </div>

                            <div className="text-center space-y-2">
                                <div className="h-14 border-b border-dashed border-slate-600 flex items-end justify-center pb-1 text-slate-500 font-mono text-xs">
                                    ..................................................
                                </div>
                                <span className="text-xs font-bold text-white block uppercase tracking-wide">
                                    Approved By
                                </span>
                                <span className="text-[10px] text-slate-400 block font-medium">
                                    Contingent Commander / FPU Commander
                                </span>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
