'use client';
import { useState, useEffect, use } from 'react';
import api from '@/lib/axios';
import { 
    Car, Settings, Fuel, Wrench, Clock, FileText, ArrowLeft, 
    AlertTriangle, Shield, CheckCircle2, ChevronRight, Activity
} from 'lucide-react';
import Link from 'next/link';

// We will implement sub-components for each tab to keep code clean.
import OverviewTab from './tabs/OverviewTab';
import MasterDataTab from './tabs/MasterDataTab';
import FuelLogsTab from './tabs/FuelLogsTab';
import MaintenanceTab from './tabs/MaintenanceTab';
import DutiesTab from './tabs/DutiesTab';
import ComplianceTab from './tabs/ComplianceTab';

export default function VehicleProfile({ params }) {
    const { id } = use(params);
    const [vehicle, setVehicle] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');

    const fetchVehicle = async () => {
        try {
            const res = await api.get(`/vehicles/${id}`);
            setVehicle(res.data);
        } catch (error) {
            console.error("Failed to fetch vehicle profile", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVehicle();
    }, [id]);

    if (loading) {
        return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div></div>;
    }

    if (!vehicle) {
        return <div className="text-center py-20 text-white">Vehicle not found.</div>;
    }

    const tabs = [
        { id: 'overview', label: 'Overview', icon: Activity },
        { id: 'master', label: 'Master Data', icon: Settings },
        { id: 'fuel', label: 'Fuel Logs', icon: Fuel },
        { id: 'maintenance', label: 'Maintenance', icon: Wrench },
        { id: 'duties', label: 'Duties (Logbook)', icon: Clock },
        { id: 'compliance', label: 'Compliance', icon: Shield },
    ];

    return (
        <div className="space-y-6 animate-in fade-in duration-700">
            {/* Navigation Header */}
            <div className="flex items-center gap-4">
                <Link href="/vehicles" className="p-3 rounded-xl bg-black/20 hover:bg-black/40 text-slate-400 hover:text-white transition-all">
                    <ArrowLeft size={20} />
                </Link>
                <div>
                    <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-slate-500 uppercase mb-1">
                        <Link href="/vehicles" className="hover:text-amber-400 transition-colors">Fleet</Link>
                        <ChevronRight size={12} />
                        <span className="text-amber-500">{vehicle.vehicle_number}</span>
                    </div>
                    <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                        <Car size={28} className="text-amber-500" />
                        {vehicle.make} - {vehicle.vehicle_number}
                    </h1>
                </div>
            </div>

            {/* Main Content Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Sidebar Tabs */}
                <div className="lg:col-span-3 space-y-2">
                    <div className="glass-panel rounded-3xl p-4 sticky top-6">
                        <div className="mb-6 p-4 rounded-2xl bg-black/40 border border-white/5">
                            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Current Status</div>
                            <div className={`text-sm font-black tracking-wider uppercase flex items-center gap-2 ${vehicle.status === 'Out' ? 'text-emerald-400' : 'text-slate-300'}`}>
                                {vehicle.status === 'Out' ? (
                                    <><div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div> OUT (ON DUTY)</>
                                ) : (
                                    <><div className="w-2 h-2 rounded-full bg-slate-500"></div> IN BASE</>
                                )}
                            </div>
                        </div>

                        <nav className="flex flex-col gap-2">
                            {tabs.map(tab => {
                                const Icon = tab.icon;
                                const isActive = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`flex items-center gap-3 px-5 py-4 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${
                                            isActive 
                                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-inner' 
                                            : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                                        }`}
                                    >
                                        <Icon size={16} /> {tab.label}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>
                </div>

                {/* Tab Content Area */}
                <div className="lg:col-span-9">
                    <div className="glass-panel rounded-3xl p-6 min-h-[600px]">
                        {activeTab === 'overview' && <OverviewTab vehicle={vehicle} />}
                        {activeTab === 'master' && <MasterDataTab vehicle={vehicle} onUpdate={fetchVehicle} />}
                        {activeTab === 'fuel' && <FuelLogsTab vehicle={vehicle} onUpdate={fetchVehicle} />}
                        {activeTab === 'maintenance' && <MaintenanceTab vehicle={vehicle} onUpdate={fetchVehicle} />}
                        {activeTab === 'duties' && <DutiesTab vehicle={vehicle} onUpdate={fetchVehicle} />}
                        {activeTab === 'compliance' && <ComplianceTab vehicle={vehicle} onUpdate={fetchVehicle} />}
                    </div>
                </div>

            </div>
        </div>
    );
}
