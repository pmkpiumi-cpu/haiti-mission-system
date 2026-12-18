'use client';
import React, { createContext, useContext, useState, useCallback } from 'react';
import { AlertCircle, CheckCircle2, Info, XCircle, AlertTriangle, HelpCircle } from 'lucide-react';

const AlertContext = createContext();

export const useAlert = () => useContext(AlertContext);

export function AlertProvider({ children }) {
    const [alert, setAlert] = useState(null);
    const [confirm, setConfirm] = useState(null);

    // type: 'success', 'error', 'info', 'warning'
    const showAlert = useCallback((message, type = 'info') => {
        setAlert({ message, type });
        // Auto-hide alert after 3.5 seconds
        setTimeout(() => {
            setAlert(null);
        }, 3500);
    }, []);

    const showConfirm = useCallback((message, onConfirm, onCancel = null, type = 'danger') => {
        setConfirm({ message, onConfirm, onCancel, type });
    }, []);

    const closeAlert = () => setAlert(null);
    
    const handleConfirm = () => {
        if (confirm?.onConfirm) confirm.onConfirm();
        setConfirm(null);
    };

    const handleCancelConfirm = () => {
        if (confirm?.onCancel) confirm.onCancel();
        setConfirm(null);
    };

    const getIcon = (type) => {
        switch(type) {
            case 'success': return <CheckCircle2 className="text-emerald-400" size={32} />;
            case 'error': return <XCircle className="text-red-400" size={32} />;
            case 'warning': return <AlertTriangle className="text-amber-400" size={32} />;
            case 'danger': return <AlertTriangle className="text-red-400" size={40} />;
            default: return <Info className="text-blue-400" size={32} />;
        }
    };

    const getColorClasses = (type) => {
        switch(type) {
            case 'success': return 'border-emerald-500/30 shadow-[0_0_30px_rgba(52,211,153,0.15)] bg-emerald-500/5';
            case 'error': return 'border-red-500/30 shadow-[0_0_30px_rgba(248,113,113,0.15)] bg-red-500/5';
            case 'warning': return 'border-amber-500/30 shadow-[0_0_30px_rgba(251,191,36,0.15)] bg-amber-500/5';
            case 'danger': return 'border-red-500/30 shadow-[0_0_30px_rgba(248,113,113,0.2)] bg-red-500/10';
            default: return 'border-blue-500/30 shadow-[0_0_30px_rgba(96,165,250,0.15)] bg-blue-500/5';
        }
    };

    return (
        <AlertContext.Provider value={{ showAlert, showConfirm }}>
            {children}

            {/* Global Alert (Toast) */}
            {alert && (
                <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className={`glass-panel rounded-2xl p-4 pr-12 relative overflow-hidden backdrop-blur-2xl border ${getColorClasses(alert.type)} min-w-[320px] max-w-lg flex items-center gap-4 cursor-pointer`} onClick={closeAlert}>
                        <div className="shrink-0">
                            {getIcon(alert.type)}
                        </div>
                        <div className="flex flex-col">
                            <span className="text-sm font-bold text-white capitalize">{alert.type}</span>
                            <span className="text-xs text-slate-300 mt-0.5">{alert.message}</span>
                        </div>
                        <button className="absolute right-4 text-slate-400 hover:text-white transition-colors" onClick={closeAlert}>
                            <XCircle size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* Global Confirm Modal */}
            {confirm && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300" onClick={handleCancelConfirm}></div>
                    <div className={`relative w-full max-w-md glass-panel rounded-[2rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300 p-8 text-center border ${getColorClasses(confirm.type)}`}>
                        <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-br from-black/50 to-black flex items-center justify-center mx-auto mb-6 border border-white/5 shadow-inner">
                            {getIcon(confirm.type)}
                        </div>
                        
                        <h3 className="text-xl font-black text-white mb-3">Are you sure?</h3>
                        <p className="text-sm text-slate-400 mb-8 font-medium leading-relaxed">{confirm.message}</p>
                        
                        <div className="flex items-center gap-3">
                            <button 
                                onClick={handleCancelConfirm} 
                                className="flex-1 px-4 py-3.5 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-colors border border-white/5"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleConfirm} 
                                className={`flex-1 px-4 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-wider transition-colors border shadow-lg ${
                                    confirm.type === 'danger' 
                                        ? 'bg-red-500/20 hover:bg-red-500/30 text-red-400 border-red-500/30 hover:shadow-[0_0_20px_rgba(248,113,113,0.3)]' 
                                        : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border-emerald-500/30 hover:shadow-[0_0_20px_rgba(52,211,153,0.3)]'
                                }`}
                            >
                                Yes, Proceed
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AlertContext.Provider>
    );
}
