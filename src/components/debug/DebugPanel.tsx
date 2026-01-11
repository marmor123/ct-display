import React, { useEffect } from 'react';
import { useDebugStore } from '../../store/debugStore';
import { X, Activity, Trash2, Bug } from 'lucide-react';
import { cn } from '../../utils/cn';

// Ensure interceptor is running (idempotent)
import { initLogInterceptor } from '../../services/debug/logInterceptor';

export const DebugPanel: React.FC = () => {
    const { logs, isOpen, setIsOpen, clearLogs, toggle } = useDebugStore();
    const isIsolated = window.crossOriginIsolated;

    useEffect(() => {
        initLogInterceptor();
    }, []);

    if (!isOpen) {
        return (
            <button 
                onClick={toggle}
                className={cn(
                    "fixed bottom-4 right-4 z-50 p-2 rounded-full shadow-lg transition-all",
                    "bg-slate-800 text-white hover:bg-slate-700",
                    !isIsolated && "bg-red-900 animate-pulse"
                )}
                title="Open Debug Panel"
            >
                <Bug className="w-5 h-5" />
            </button>
        );
    }

    return (
        <div className="fixed inset-y-0 right-0 w-96 bg-slate-950 border-l border-slate-800 shadow-2xl z-50 flex flex-col font-mono text-xs">
            {/* Header */}
            <div className="p-3 border-b border-slate-800 flex justify-between items-center bg-slate-900">
                <h2 className="text-slate-100 font-bold flex items-center gap-2">
                    <Activity className="h-4 w-4 text-blue-400" />
                    System Debug
                </h2>
                <div className="flex gap-2">
                    <button onClick={clearLogs} className="p-1 hover:text-white text-slate-400" title="Clear Logs">
                        <Trash2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => setIsOpen(false)} className="p-1 hover:text-white text-slate-400">
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {/* Status Section */}
            <div className="p-3 border-b border-slate-800 space-y-2 bg-slate-900/50">
                <StatusRow label="COOP/COEP" value={isIsolated ? "Enabled" : "Disabled (ITK Fail)"} good={isIsolated} />
                <StatusRow label="Secure Context" value={window.isSecureContext ? "Yes" : "No"} good={window.isSecureContext} />
                <StatusRow label="User Agent" value="Browser" title={navigator.userAgent} info />
            </div>

            {/* Logs List */}
            <div className="flex-1 overflow-auto p-2 space-y-1 bg-slate-950">
                {logs.length === 0 && (
                    <div className="text-slate-600 italic text-center py-8">
                        No logs recorded.
                    </div>
                )}
                {logs.map((log) => (
                    <div key={log.id} className={cn(
                        "p-1 border-b border-slate-800/50 break-words",
                        log.level === 'error' ? "text-red-400 bg-red-900/10" : 
                        log.level === 'warn' ? "text-yellow-400 bg-yellow-900/10" : "text-slate-300"
                    )}>
                        <span className="text-slate-500 mr-2 opacity-70">
                            [{log.timestamp.split('T')[1].slice(0,8)}]
                        </span>
                        {log.message}
                    </div>
                ))}
            </div>
        </div>
    );
};

const StatusRow = ({ label, value, good, info, title }: { label: string, value: string, good?: boolean, info?: boolean, title?: string }) => (
    <div className="flex justify-between items-center">
        <span className="text-slate-400">{label}:</span>
        <span 
            className={cn(
                "font-medium truncate max-w-[150px]",
                good === true && "text-green-400",
                good === false && "text-red-400",
                info && "text-slate-300"
            )}
            title={title}
        >
            {value}
        </span>
    </div>
);
