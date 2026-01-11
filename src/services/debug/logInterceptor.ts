import { useDebugStore } from '../../store/debugStore';

let isInterceptorActive = false;
let isLogging = false; // Guard against infinite recursion

export const initLogInterceptor = () => {
    if (isInterceptorActive) return;

    const originalMethods = {
        log: console.log,
        warn: console.warn,
        error: console.error,
        info: console.info,
        debug: console.debug
    };

    function intercept(level: 'info' | 'warn' | 'error' | 'debug', originalFn: Function, args: any[]) {
        // Always pass through to browser console
        originalFn.apply(console, args);

        if (isLogging) return; // Prevent infinite loop
        isLogging = true;

        try {
            // Safe stringify for display with length limit
            const message = args.map(arg => {
                try {
                    if (typeof arg === 'object' && arg !== null) {
                        const str = JSON.stringify(arg, getCircularReplacer(), 2);
                        return str.length > 500 ? str.slice(0, 500) + '... (truncated)' : str;
                    }
                    return String(arg).slice(0, 500);
                } catch (e) {
                    return '[Unserializable Object]';
                }
            }).join(' ');

            useDebugStore.getState().addLog({
                level,
                message,
            });
        } catch (err) {
            // Fail silently
        } finally {
            isLogging = false;
        }
    }

    console.log = (...args) => intercept('info', originalMethods.log, args);
    console.info = (...args) => intercept('info', originalMethods.info, args);
    console.warn = (...args) => intercept('warn', originalMethods.warn, args);
    console.error = (...args) => intercept('error', originalMethods.error, args);
    console.debug = (...args) => intercept('debug', originalMethods.debug, args);

    isInterceptorActive = true;
};

// Helper for circular JSON
const getCircularReplacer = () => {
    const seen = new WeakSet();
    return (_key: string, value: any) => {
        if (typeof value === "object" && value !== null) {
            if (seen.has(value)) {
                return "[Circular]";
            }
            seen.add(value);
        }
        return value;
    };
};
