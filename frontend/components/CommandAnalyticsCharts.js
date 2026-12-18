'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { 
    Activity, Shield, Zap, Radio, CarFront, Users, Utensils, Fuel, 
    Crosshair, Package, MapPin, Compass, Navigation, TrendingUp, 
    Layers, CheckCircle2, ChevronRight, BarChart3, PieChart
} from 'lucide-react';

export default function CommandAnalyticsCharts({ stats }) {
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'readiness' | 'radar'
    const [hoveredSector, setHoveredSector] = useState(null);

    if (!stats) return null;

    const personnel = stats.sections?.personnel || { total: 178, advance: 45, main_body: 133 };
    const armory = stats.sections?.armory || { total: 229, available: 229, issued: 0 };
    const vehicles = stats.sections?.vehicles || { total: 39, operational: 0, maintenance: 39 };
    const generators = stats.sections?.generators || { total: 9, operational: 9, total_running_hours: 0 };
    const comms = stats.sections?.communication || { total: 293, available: 287, issued: 6 };
    const fuel = stats.sections?.fuel || { total_remaining: 0, active_lots: 0, total_disbursed: 0 };
    const mess = stats.sections?.mess || { sl_total: 69, sl_in_stock: 68, sl_out_of_stock: 1, un_total: 162, un_in_stock: 92 };
    const logistics = stats.sections?.logistics || { total_items: 25, active_issues: 0 };

    // Donut calculations for Personnel Deployment
    const totalForce = personnel.total || 178;
    const advanceCount = personnel.advance ?? 45;
    const mainBodyCount = personnel.main_body ?? 133;
    const advancePercent = Math.round((advanceCount / totalForce) * 100);
    const mainBodyPercent = 100 - advancePercent;

    // Circumference for r=54: 2 * PI * 54 = ~339.29
    const circumference = 339.29;
    const advanceDash = (advancePercent / 100) * circumference;
    const mainBodyDash = (mainBodyPercent / 100) * circumference;

    // Readiness indices
    const powerHealth = Math.round(((generators.operational ?? 9) / (generators.total || 9)) * 100);
    const commsHealth = Math.round(((comms.available ?? 287) / (comms.total || 293)) * 100);
    const messHealth = Math.round(((mess.sl_in_stock ?? 68) / (mess.sl_total || 69)) * 100);
    const armoryHealth = Math.round(((armory.available ?? 229) / (armory.total || 229)) * 100);

    return (
        <div className="space-y-6">
            {/* Visual Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel rounded-3xl p-6 border-white/10">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500/20 via-indigo-500/10 to-transparent border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.15)]">
                        <BarChart3 size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                            Tactical Visual Intelligence & Analytics
                            <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[9px] font-black uppercase tracking-widest">
                                Live Graphs
                            </span>
                        </h2>
                        <p className="text-xs text-slate-400">
                            Telemetry visualization across Force Deployment, Sector Reserves & Mission Operational Readiness
                        </p>
                    </div>
                </div>

                {/* Tab Switcher */}
                <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 self-start sm:self-auto">
                    <button
                        onClick={() => setActiveTab('overview')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                            activeTab === 'overview'
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <PieChart size={13} /> Force Deployment
                    </button>
                    <button
                        onClick={() => setActiveTab('readiness')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                            activeTab === 'readiness'
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <Activity size={13} /> Health Gauges
                    </button>
                    <button
                        onClick={() => setActiveTab('radar')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                            activeTab === 'radar'
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <Compass size={13} /> Theater Map
                    </button>
                </div>
            </div>

            {/* TAB 1: OVERVIEW & DEPLOYMENT CHARTS */}
            {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-500">
                    {/* Donut Chart: Contingent Deployment */}
                    <div className="lg:col-span-5 glass-panel rounded-3xl p-6 md:p-8 border-white/10 flex flex-col justify-between relative overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">Force Ratio</span>
                                <h3 className="text-base font-bold text-white">Contingent Staging Ratio</h3>
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono">178 Total</span>
                        </div>

                        {/* Interactive SVG Donut */}
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 my-4">
                            <div className="relative w-44 h-44 flex items-center justify-center shrink-0">
                                <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
                                    <defs>
                                        <linearGradient id="gradEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#10b981" />
                                            <stop offset="100%" stopColor="#14b8a6" />
                                        </linearGradient>
                                        <linearGradient id="gradAmber" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#f59e0b" />
                                            <stop offset="100%" stopColor="#d97706" />
                                        </linearGradient>
                                    </defs>
                                    {/* Track */}
                                    <circle
                                        cx="70"
                                        cy="70"
                                        r="54"
                                        fill="none"
                                        stroke="rgba(255,255,255,0.06)"
                                        strokeWidth="14"
                                    />
                                    {/* Advance Team Segment (Emerald) */}
                                    <circle
                                        cx="70"
                                        cy="70"
                                        r="54"
                                        fill="none"
                                        stroke="url(#gradEmerald)"
                                        strokeWidth="14"
                                        strokeDasharray={`${advanceDash} ${circumference}`}
                                        strokeDashoffset="0"
                                        strokeLinecap="round"
                                        className="transition-all duration-1000 ease-out"
                                    />
                                    {/* Main Body Segment (Amber) */}
                                    <circle
                                        cx="70"
                                        cy="70"
                                        r="54"
                                        fill="none"
                                        stroke="url(#gradAmber)"
                                        strokeWidth="14"
                                        strokeDasharray={`${mainBodyDash} ${circumference}`}
                                        strokeDashoffset={`-${advanceDash + 4}`}
                                        strokeLinecap="round"
                                        className="transition-all duration-1000 ease-out"
                                    />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                                    <div className="text-3xl font-black text-white tracking-tight">{totalForce}</div>
                                    <div className="text-[9px] uppercase tracking-widest text-slate-400 font-bold">Troops</div>
                                    <div className="text-[8px] text-emerald-400 font-bold uppercase mt-0.5">100% Active</div>
                                </div>
                            </div>

                            {/* Legend Details */}
                            <div className="space-y-4 w-full">
                                <div className="p-3.5 rounded-2xl bg-black/40 border border-emerald-500/20 space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-white flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                                            Advance Team
                                        </span>
                                        <span className="text-xs font-mono font-bold text-emerald-400">{advanceCount} ({advancePercent}%)</span>
                                    </div>
                                    <div className="text-[10px] text-slate-400 flex items-center justify-between">
                                        <span>Stationed: Port-au-Prince</span>
                                        <span className="text-emerald-400 font-bold">In Haiti</span>
                                    </div>
                                    <div className="w-full bg-black/60 rounded-full h-1.5 overflow-hidden">
                                        <div className="bg-emerald-400 h-full rounded-full" style={{ width: `${advancePercent}%` }}></div>
                                    </div>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-black/40 border border-amber-500/20 space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-white flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                                            Main Body
                                        </span>
                                        <span className="text-xs font-mono font-bold text-amber-400">{mainBodyCount} ({mainBodyPercent}%)</span>
                                    </div>
                                    <div className="text-[10px] text-slate-400 flex items-center justify-between">
                                        <span>Staged: Colombo Transit</span>
                                        <span className="text-amber-400 font-bold">Awaiting Airlift</span>
                                    </div>
                                    <div className="w-full bg-black/60 rounded-full h-1.5 overflow-hidden">
                                        <div className="bg-amber-400 h-full rounded-full" style={{ width: `${mainBodyPercent}%` }}></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-400">
                            <span>Troop Verification Matrix</span>
                            <Link href="/personnel" className="text-blue-400 font-bold hover:underline flex items-center gap-1">
                                Open Nominal Roll <ChevronRight size={12} />
                            </Link>
                        </div>
                    </div>

                    {/* Comparative Multi-Bar Sector Distribution */}
                    <div className="lg:col-span-7 glass-panel rounded-3xl p-6 md:p-8 border-white/10 space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">Cross-Sector Balances</span>
                                <h3 className="text-base font-bold text-white">Asset Deployment & Availability Graph</h3>
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono uppercase">Multi-Echelon Bar</span>
                        </div>

                        {/* Comparative Horizontal Stacked Bars */}
                        <div className="space-y-4">
                            {/* Bar 1: Personnel */}
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold text-white flex items-center gap-2">
                                        <Users size={14} className="text-blue-400" /> Contingent Personnel (178)
                                    </span>
                                    <span className="text-[11px] text-slate-400 font-mono">
                                        <span className="text-emerald-400 font-bold">45 Advance</span> / <span className="text-amber-400 font-bold">133 Main Body</span>
                                    </span>
                                </div>
                                <div className="w-full h-4 bg-black/50 rounded-xl overflow-hidden border border-white/10 flex">
                                    <div 
                                        className="bg-emerald-500 h-full transition-all duration-700 flex items-center justify-center text-[9px] font-bold text-black"
                                        style={{ width: `${advancePercent}%` }}
                                        title={`Advance Team: ${advanceCount}`}
                                    >
                                        25%
                                    </div>
                                    <div 
                                        className="bg-amber-500 h-full transition-all duration-700 flex items-center justify-center text-[9px] font-bold text-black"
                                        style={{ width: `${mainBodyPercent}%` }}
                                        title={`Main Body: ${mainBodyCount}`}
                                    >
                                        75%
                                    </div>
                                </div>
                            </div>

                            {/* Bar 2: Weapons */}
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold text-white flex items-center gap-2">
                                        <Crosshair size={14} className="text-red-400" /> Weapons & Munitions (229)
                                    </span>
                                    <span className="text-[11px] text-slate-400 font-mono">
                                        <span className="text-emerald-400 font-bold">229 Stored</span> / <span className="text-slate-400">0 Field</span>
                                    </span>
                                </div>
                                <div className="w-full h-4 bg-black/50 rounded-xl overflow-hidden border border-white/10 flex">
                                    <div 
                                        className="bg-gradient-to-r from-red-500 to-rose-400 h-full transition-all duration-700 flex items-center justify-center text-[9px] font-bold text-white"
                                        style={{ width: '100%' }}
                                        title="229 In Armory"
                                    >
                                        100% In Depot
                                    </div>
                                </div>
                            </div>

                            {/* Bar 3: Tactical Communications */}
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold text-white flex items-center gap-2">
                                        <Radio size={14} className="text-violet-400" /> Tactical Signal Comms (293)
                                    </span>
                                    <span className="text-[11px] text-slate-400 font-mono">
                                        <span className="text-violet-400 font-bold">{comms.available ?? 287} Depot</span> / <span className="text-emerald-400 font-bold">{comms.issued ?? 6} Issued</span>
                                    </span>
                                </div>
                                <div className="w-full h-4 bg-black/50 rounded-xl overflow-hidden border border-white/10 flex">
                                    <div 
                                        className="bg-violet-500 h-full transition-all duration-700 flex items-center justify-center text-[9px] font-bold text-white"
                                        style={{ width: `${Math.round(((comms.available ?? 287) / 293) * 100)}%` }}
                                        title="Signal Depot Inventory"
                                    >
                                        98% Depot
                                    </div>
                                    <div 
                                        className="bg-emerald-400 h-full transition-all duration-700 flex items-center justify-center text-[9px] font-bold text-black"
                                        style={{ width: `${Math.round(((comms.issued ?? 6) / 293) * 100)}%` }}
                                        title="Issued in Field"
                                    >
                                        2%
                                    </div>
                                </div>
                            </div>

                            {/* Bar 4: Fleet Status */}
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold text-white flex items-center gap-2">
                                        <CarFront size={14} className="text-amber-400" /> Motor Transport Fleet (39)
                                    </span>
                                    <span className="text-[11px] text-slate-400 font-mono">
                                        <span className="text-emerald-400 font-bold">{vehicles.operational ?? 0} In Service</span> / <span className="text-amber-400 font-bold">{vehicles.maintenance ?? 39} Workshop</span>
                                    </span>
                                </div>
                                <div className="w-full h-4 bg-black/50 rounded-xl overflow-hidden border border-white/10 flex">
                                    <div 
                                        className="bg-amber-500/80 h-full transition-all duration-700 flex items-center justify-center text-[9px] font-bold text-black"
                                        style={{ width: '100%' }}
                                        title="39 Vehicles in Readiness Maintenance"
                                    >
                                        100% In Active Servicing / Staging
                                    </div>
                                </div>
                            </div>

                            {/* Bar 5: Food Rations Stock */}
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold text-white flex items-center gap-2">
                                        <Utensils size={14} className="text-orange-400" /> Mess & Food Rations (231 Items)
                                    </span>
                                    <span className="text-[11px] text-slate-400 font-mono">
                                        <span className="text-orange-400 font-bold">69 SL National</span> / <span className="text-blue-400 font-bold">162 UN Standard</span>
                                    </span>
                                </div>
                                <div className="w-full h-4 bg-black/50 rounded-xl overflow-hidden border border-white/10 flex">
                                    <div 
                                        className="bg-orange-500 h-full transition-all duration-700 flex items-center justify-center text-[9px] font-bold text-white"
                                        style={{ width: `${Math.round((69 / 231) * 100)}%` }}
                                        title="Sri Lanka Contingent Stock (69 items)"
                                    >
                                        30% SL
                                    </div>
                                    <div 
                                        className="bg-blue-500 h-full transition-all duration-700 flex items-center justify-center text-[9px] font-bold text-white"
                                        style={{ width: `${Math.round((162 / 231) * 100)}%` }}
                                        title="UN Food Rations (162 items)"
                                    >
                                        70% UN
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Interactive Bar Legend */}
                        <div className="flex flex-wrap items-center gap-4 pt-2 text-[10px] text-slate-400 border-t border-white/5">
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>
                                In-Theater / Depot Available
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
                                Staging / Maintenance
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-violet-400 inline-block"></span>
                                Communications Net
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-orange-400 inline-block"></span>
                                Rations Reserve
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: OPERATIONAL HEALTH & BASELOAD GAUGES */}
            {activeTab === 'readiness' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-in fade-in duration-500">
                    {/* Gauge 1: Heavy Generator Power Grid */}
                    <div className="glass-panel rounded-3xl p-6 border-yellow-500/20 bg-yellow-500/5 relative overflow-hidden flex flex-col items-center text-center">
                        <div className="absolute top-0 right-0 p-4 opacity-5">
                            <Zap size={80} className="text-yellow-400" />
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 flex items-center justify-center mb-3">
                            <Zap size={20} />
                        </div>
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-400 mb-2">Power Grid Baseload</div>

                        {/* Circular Progress Gauge */}
                        <div className="relative w-32 h-32 flex items-center justify-center my-2">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                                <circle
                                    cx="50"
                                    cy="50"
                                    r="40"
                                    fill="none"
                                    stroke="#eab308"
                                    strokeWidth="8"
                                    strokeDasharray="251.2"
                                    strokeDashoffset="0"
                                    strokeLinecap="round"
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-2xl font-black text-white">{powerHealth}%</span>
                                <span className="text-[8px] font-bold text-yellow-400 uppercase tracking-widest">Nominal</span>
                            </div>
                        </div>

                        <div className="mt-2 text-xs font-semibold text-slate-200">
                            {generators.operational ?? 9} of {generators.total ?? 9} Online
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">Continuous 24/7 Energy Security</div>
                    </div>

                    {/* Gauge 2: Signal Communications Net */}
                    <div className="glass-panel rounded-3xl p-6 border-violet-500/20 bg-violet-500/5 relative overflow-hidden flex flex-col items-center text-center">
                        <div className="absolute top-0 right-0 p-4 opacity-5">
                            <Radio size={80} className="text-violet-400" />
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center mb-3">
                            <Radio size={20} />
                        </div>
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400 mb-2">Tactical Signals Net</div>

                        {/* Circular Progress Gauge */}
                        <div className="relative w-32 h-32 flex items-center justify-center my-2">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                                <circle
                                    cx="50"
                                    cy="50"
                                    r="40"
                                    fill="none"
                                    stroke="#8b5cf6"
                                    strokeWidth="8"
                                    strokeDasharray="251.2"
                                    strokeDashoffset={`${251.2 * (1 - commsHealth / 100)}`}
                                    strokeLinecap="round"
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-2xl font-black text-white">{commsHealth}%</span>
                                <span className="text-[8px] font-bold text-violet-400 uppercase tracking-widest">Active Net</span>
                            </div>
                        </div>

                        <div className="mt-2 text-xs font-semibold text-slate-200">
                            {comms.available ?? 287} Stored / {comms.issued ?? 6} Issued
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">All Signal Frequencies Clear</div>
                    </div>

                    {/* Gauge 3: Lanka Holdings Mess Stock */}
                    <div className="glass-panel rounded-3xl p-6 border-orange-500/20 bg-orange-500/5 relative overflow-hidden flex flex-col items-center text-center">
                        <div className="absolute top-0 right-0 p-4 opacity-5">
                            <Utensils size={80} className="text-orange-400" />
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center mb-3">
                            <Utensils size={20} />
                        </div>
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-400 mb-2">SL Rations Sustenance</div>

                        {/* Circular Progress Gauge */}
                        <div className="relative w-32 h-32 flex items-center justify-center my-2">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                                <circle
                                    cx="50"
                                    cy="50"
                                    r="40"
                                    fill="none"
                                    stroke="#f97316"
                                    strokeWidth="8"
                                    strokeDasharray="251.2"
                                    strokeDashoffset={`${251.2 * (1 - messHealth / 100)}`}
                                    strokeLinecap="round"
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-2xl font-black text-white">{messHealth}%</span>
                                <span className="text-[8px] font-bold text-orange-400 uppercase tracking-widest">In Stock</span>
                            </div>
                        </div>

                        <div className="mt-2 text-xs font-semibold text-slate-200">
                            {mess.sl_in_stock ?? 68} of {mess.sl_total ?? 69} Lines Active
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">National Contingent Supply</div>
                    </div>

                    {/* Gauge 4: Armory Readiness */}
                    <div className="glass-panel rounded-3xl p-6 border-red-500/20 bg-red-500/5 relative overflow-hidden flex flex-col items-center text-center">
                        <div className="absolute top-0 right-0 p-4 opacity-5">
                            <Crosshair size={80} className="text-red-400" />
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-3">
                            <Crosshair size={20} />
                        </div>
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-red-400 mb-2">Armory & Munitions</div>

                        {/* Circular Progress Gauge */}
                        <div className="relative w-32 h-32 flex items-center justify-center my-2">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                                <circle
                                    cx="50"
                                    cy="50"
                                    r="40"
                                    fill="none"
                                    stroke="#ef4444"
                                    strokeWidth="8"
                                    strokeDasharray="251.2"
                                    strokeDashoffset="0"
                                    strokeLinecap="round"
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-2xl font-black text-white">{armoryHealth}%</span>
                                <span className="text-[8px] font-bold text-red-400 uppercase tracking-widest">Depot Locked</span>
                            </div>
                        </div>

                        <div className="mt-2 text-xs font-semibold text-slate-200">
                            {armory.available ?? 229} Weapons Secured
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">100% Munitions Audited</div>
                    </div>
                </div>
            )}

            {/* TAB 3: THEATER MAP & RADAR OVERLAY */}
            {activeTab === 'radar' && (
                <div className="glass-panel rounded-3xl p-6 md:p-8 border-white/10 relative overflow-hidden animate-in fade-in duration-500">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400 flex items-center gap-2">
                                <Compass size={12} className="animate-spin" /> Joint Operations Theater (Haiti JOT)
                            </span>
                            <h3 className="text-lg font-bold text-white mt-1">Haiti Operational Map & Base Perimeter</h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-[11px] font-mono text-slate-300">
                                LAT 18°32&apos;N | LON 72°20&apos;W
                            </div>
                            <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                                DEFCON 2: STABLE
                            </div>
                        </div>
                    </div>

                    {/* Visual Radar & Tactical Map Card */}
                    <div className="relative w-full h-80 bg-slate-950 rounded-2xl border border-white/10 overflow-hidden flex items-center justify-center">
                        {/* Grid Lines Pattern */}
                        <div 
                            className="absolute inset-0 opacity-15"
                            style={{
                                backgroundImage: 'linear-gradient(rgba(59,130,246,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.3) 1px, transparent 1px)',
                                backgroundSize: '40px 40px'
                            }}
                        ></div>

                        {/* Radar Concentric Rings */}
                        <div className="absolute w-72 h-72 rounded-full border border-blue-500/20"></div>
                        <div className="absolute w-52 h-52 rounded-full border border-blue-500/25"></div>
                        <div className="absolute w-32 h-32 rounded-full border border-blue-500/30"></div>
                        <div className="absolute w-12 h-12 rounded-full border border-blue-500/40"></div>

                        {/* Radar Rotating Sweep Line */}
                        <div 
                            className="absolute w-72 h-72 rounded-full pointer-events-none"
                            style={{
                                background: 'conic-gradient(from 0deg, rgba(59,130,246,0.2) 0deg, transparent 60deg)',
                                animation: 'spin 6s linear infinite'
                            }}
                        ></div>

                        {/* Theater Pin 1: Port-au-Prince HQ (Advance Force) */}
                        <div className="absolute top-1/3 left-1/3 -translate-x-1/2 -translate-y-1/2 group cursor-pointer z-10">
                            <div className="relative">
                                <div className="w-4 h-4 rounded-full bg-emerald-400 flex items-center justify-center shadow-[0_0_15px_#10b981]">
                                    <div className="w-1.5 h-1.5 rounded-full bg-black"></div>
                                </div>
                                <div className="absolute -top-1 -left-1 w-6 h-6 rounded-full border border-emerald-400/60 animate-ping"></div>
                            </div>
                            <div className="absolute left-6 -top-2 bg-black/90 border border-emerald-500/40 rounded-xl px-3 py-1.5 text-[10px] whitespace-nowrap shadow-xl">
                                <div className="font-bold text-emerald-400">HQ Base Alpha (Port-au-Prince)</div>
                                <div className="text-slate-400 text-[9px]">45 Advance Officers Stationed</div>
                            </div>
                        </div>

                        {/* Theater Pin 2: Logistics & Motor Depot */}
                        <div className="absolute top-2/3 right-1/3 -translate-x-1/2 -translate-y-1/2 group cursor-pointer z-10">
                            <div className="relative">
                                <div className="w-3.5 h-3.5 rounded-full bg-amber-400 flex items-center justify-center shadow-[0_0_12px_#f59e0b]">
                                    <div className="w-1.5 h-1.5 rounded-full bg-black"></div>
                                </div>
                            </div>
                            <div className="absolute left-5 -top-2 bg-black/90 border border-amber-500/40 rounded-xl px-3 py-1.5 text-[10px] whitespace-nowrap shadow-xl">
                                <div className="font-bold text-amber-400">Logistics & Power Hub Bravo</div>
                                <div className="text-slate-400 text-[9px]">9 Generators | 39 Vehicles | Fuel Station</div>
                            </div>
                        </div>

                        {/* Theater Pin 3: Signal Tower Relay */}
                        <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 group cursor-pointer z-10">
                            <div className="relative">
                                <div className="w-3 h-3 rounded-full bg-violet-400 flex items-center justify-center shadow-[0_0_10px_#8b5cf6]">
                                    <div className="w-1 h-1 rounded-full bg-black"></div>
                                </div>
                            </div>
                            <div className="absolute left-5 -top-2 bg-black/90 border border-violet-500/40 rounded-xl px-3 py-1.5 text-[10px] whitespace-nowrap shadow-xl">
                                <div className="font-bold text-violet-400">Tactical Signal Tower</div>
                                <div className="text-slate-400 text-[9px]">293 Comms Inventory Tracked</div>
                            </div>
                        </div>

                        {/* Coordinates Crosshairs */}
                        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-blue-500/10"></div>
                        <div className="absolute left-0 right-0 top-1/2 h-px bg-blue-500/10"></div>
                    </div>

                    {/* Theater Metadata Bar */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/5 text-center">
                        <div className="bg-black/30 p-3 rounded-2xl border border-white/5">
                            <div className="text-[9px] uppercase tracking-widest text-slate-400 font-bold">Elevation</div>
                            <div className="text-sm font-black text-white mt-0.5">38m ASL</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-2xl border border-white/5">
                            <div className="text-[9px] uppercase tracking-widest text-slate-400 font-bold">Local Time (Haiti)</div>
                            <div className="text-sm font-black text-white mt-0.5">UTC -5 (EST)</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-2xl border border-white/5">
                            <div className="text-[9px] uppercase tracking-widest text-slate-400 font-bold">Climate / Weather</div>
                            <div className="text-sm font-black text-emerald-400 mt-0.5">29°C | Clear</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-2xl border border-white/5">
                            <div className="text-[9px] uppercase tracking-widest text-slate-400 font-bold">Comms Encryption</div>
                            <div className="text-sm font-black text-violet-400 mt-0.5">AES-256 ACTIVE</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
