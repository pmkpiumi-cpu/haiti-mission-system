import { Activity, Droplets, Wrench, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function OverviewTab({ vehicle }) {
    // Helper to format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'LKR' }).format(amount || 0);
    };

    // Calculate totals
    const pendingMaintenance = vehicle.service_repairs?.filter(m => new Date(m.date) > new Date()) || [];
    const recentDuties = vehicle.duties?.slice(0, 3) || [];
    const totalMaintenanceCost = vehicle.service_repairs?.reduce((sum, item) => sum + Number(item.cost), 0) || 0;
    
    // Quick alerts
    const alerts = [];
    if (vehicle.next_service_mileage && vehicle.current_mileage >= vehicle.next_service_mileage - 500) {
        alerts.push({ type: 'warning', text: `Service Due Soon! Current: ${vehicle.current_mileage} km | Due at: ${vehicle.next_service_mileage} km` });
    }
    
    const insurance = vehicle.documents?.find(d => d.type === 'Insurance');
    if (insurance) {
        const daysLeft = Math.ceil((new Date(insurance.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
        if (daysLeft < 30) {
            alerts.push({ type: 'danger', text: `Insurance expires in ${daysLeft} days! (${new Date(insurance.expiry_date).toLocaleDateString()})` });
        }
    }

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-xl font-black text-white tracking-wide flex items-center gap-2">
                <Activity className="text-amber-500" /> Snapshot
            </h2>

            {/* Alerts Section */}
            {alerts.length > 0 && (
                <div className="space-y-3">
                    {alerts.map((alert, i) => (
                        <div key={i} className={`p-4 rounded-xl flex items-center gap-3 font-bold tracking-wide text-sm ${alert.type === 'danger' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                            <AlertTriangle size={18} /> {alert.text}
                        </div>
                    ))}
                </div>
            )}

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 rounded-2xl bg-black/40 border border-white/5 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 blur-[40px] rounded-full"></div>
                    <Wrench className="text-slate-500 mb-4 group-hover:text-amber-500 transition-colors" size={24} />
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Maintenance</div>
                    <div className="text-2xl font-black text-white mt-1">{formatCurrency(totalMaintenanceCost)}</div>
                </div>

                <div className="p-6 rounded-2xl bg-black/40 border border-white/5 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 blur-[40px] rounded-full"></div>
                    <ShieldCheck className="text-slate-500 mb-4 group-hover:text-amber-500 transition-colors" size={24} />
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Current Mileage</div>
                    <div className="text-2xl font-black text-white mt-1">{vehicle.current_mileage || 0} <span className="text-sm text-slate-500">km</span></div>
                </div>
            </div>
        </div>
    );
}
