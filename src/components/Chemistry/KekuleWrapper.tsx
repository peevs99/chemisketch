/**
 * KekuleWrapper - A React wrapper for Kekule.js chemical editor
 * 
 * This component provides a clean interface for embedding the Kekule.js
 * Composer widget in a React application.
 */

import { useEffect, useRef, useImperativeHandle, forwardRef, useState, useCallback } from "react";
import { loadKekule, getKekule, type KekuleComposer, type KekuleGlobal } from "../../lib/loadKekule";

// ============================================================================
// Types
// ============================================================================

export interface KekuleWrapperRef {
    /** Get the current molecule as a MOL file string */
    getMolData: () => string;
    /** Get the current molecule as an SVG string */
    getSvg: () => string;
    /** Load a molecule from a MOL file string */
    loadMolData: (molString: string) => void;
    /** Clear the editor */
    clear: () => void;
    /** Check if the editor is ready */
    isReady: () => boolean;
    /** Get the raw Composer instance (use with caution) */
    getComposer: () => KekuleComposer | null;
}

export interface KekuleWrapperProps {
    /** Width of the editor (CSS value) */
    width?: string | number;
    /** Height of the editor (CSS value) */
    height?: string | number;
    /** Initial MOL data to load */
    initialMolData?: string;
    /** Callback when molecule changes */
    onMolChange?: (molData: string) => void;
    /** Callback when editor is ready */
    onReady?: () => void;
    /** Callback when an error occurs */
    onError?: (error: Error) => void;
    /** Custom class name for the container */
    className?: string;
    /** Custom styles for the container */
    style?: React.CSSProperties;
}

// ============================================================================
// Loading Component
// ============================================================================

function LoadingState({ width, height }: { width: string | number; height: string | number }) {
    return (
        <div
            style={{
                width,
                height,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                color: '#6b7280',
                fontFamily: 'Inter, system-ui, sans-serif',
            }}
        >
            <div style={{ textAlign: 'center' }}>
                <div
                    style={{
                        width: 32,
                        height: 32,
                        border: '3px solid #e5e7eb',
                        borderTopColor: '#2563eb',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                        margin: '0 auto 12px',
                    }}
                />
                <div>Loading Chemistry Editor...</div>
            </div>
            <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
        </div>
    );
}

// ============================================================================
// Error Component
// ============================================================================

function ErrorState({
    error,
    width,
    height,
    onRetry
}: {
    error: string;
    width: string | number;
    height: string | number;
    onRetry?: () => void;
}) {
    return (
        <div
            style={{
                width,
                height,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                color: '#dc2626',
                fontFamily: 'Inter, system-ui, sans-serif',
                padding: 20,
            }}
        >
            <div style={{ textAlign: 'center', maxWidth: 400 }}>
                <div style={{ fontSize: 24, marginBottom: 8 }}>⚠️</div>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>Failed to Load Editor</div>
                <div style={{ fontSize: 14, color: '#991b1b', marginBottom: 16 }}>{error}</div>
                {onRetry && (
                    <button
                        onClick={onRetry}
                        style={{
                            padding: '8px 16px',
                            backgroundColor: '#dc2626',
                            color: 'white',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                        }}
                    >
                        Retry
                    </button>
                )}
            </div>
        </div>
    );
}

// ============================================================================
// Main Component
// ============================================================================

const KekuleWrapper = forwardRef<KekuleWrapperRef, KekuleWrapperProps>(
    (
        {
            width = "100%",
            height = 400,
            initialMolData,
            onMolChange,
            onReady,
            onError,
            className,
            style,
        },
        ref
    ) => {
        // Refs
        const containerRef = useRef<HTMLDivElement>(null);
        const composerRef = useRef<KekuleComposer | null>(null);
        const changeListenerRef = useRef<(() => void) | null>(null);

        // State
        const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
        const [error, setError] = useState<string | null>(null);

        // ========================================================================
        // Imperative Handle
        // ========================================================================

        useImperativeHandle(ref, () => ({
            getMolData: () => {
                try {
                    const kekule = getKekule();
                    const composer = composerRef.current;
                    if (!composer) return "";

                    const mol = composer.getChemObj();
                    if (!mol) return "";

                    return kekule.IO.saveMimeData(mol, "chemical/x-mdl-molfile");
                } catch (err) {
                    console.error("getMolData error:", err);
                    return "";
                }
            },

            getSvg: () => {
                try {
                    const kekule = getKekule();
                    const composer = composerRef.current;
                    if (!composer) return "";

                    const mol = composer.getChemObj();
                    if (!mol) return "";

                    // Use Kekule's IO system for SVG export
                    return kekule.IO.saveMimeData(mol, "image/svg+xml");
                } catch (err) {
                    console.error("getSvg error:", err);
                    return "";
                }
            },

            loadMolData: (molString: string) => {
                try {
                    const kekule = getKekule();
                    const composer = composerRef.current;
                    if (!composer || !molString) return;

                    const mol = kekule.IO.loadMimeData(molString, "chemical/x-mdl-molfile");
                    composer.setChemObj(mol);
                } catch (err) {
                    console.error("loadMolData error:", err);
                }
            },

            clear: () => {
                const composer = composerRef.current;
                if (composer) {
                    composer.setChemObj(null);
                }
            },

            isReady: () => status === 'ready' && composerRef.current !== null,

            getComposer: () => composerRef.current,
        }));

        // ========================================================================
        // Initialization
        // ========================================================================

        const initializeEditor = useCallback(async () => {
            if (!containerRef.current) return;

            try {
                setStatus('loading');
                setError(null);

                // Load Kekule.js
                await loadKekule();

                // Get Kekule global
                const kekule: KekuleGlobal = getKekule();

                if (!kekule.Editor?.Composer) {
                    throw new Error("Kekule.Editor.Composer is not available");
                }

                // Clear container
                containerRef.current.innerHTML = '';

                // Small delay for Kekule's widget system to fully initialize (100ms vs original 1000ms)
                setTimeout(() => {
                    try {
                        if (!containerRef.current) return;

                        // Check if element is valid
                        if (containerRef.current.clientWidth === 0) {
                            console.warn("KekuleWrapper: Container width is 0, this might cause rendering issues");
                        }

                        // Create composer
                        console.log("KekuleWrapper: Creating Composer instance...");
                        const composer = new kekule.Editor.Composer(containerRef.current);
                        composerRef.current = composer;

                        // Configure composer (optional methods may not exist in all versions)
                        // NOTE: Custom toolbar config disabled - was causing getPreferredWidgetClass error
                        // The Composer will use its default toolbar configuration instead
                        /*
                        if (typeof composer.setCommonToolButtons === 'function') {
                            composer.setCommonToolButtons([
                                'newDoc', 'loadData', 'saveData', 'undo', 'redo', 'copy', 'cut', 'paste',
                                'zoomIn', 'zoomOut', 'resetZoom', 'config',
                            ]);
                        }

                        if (typeof composer.setChemToolButtons === 'function') {
                            composer.setChemToolButtons([
                                'manipulate', 'erase', 'bond', 'atomAndFormula', 'ring', 'charge',
                                'glyph', 'textAndImage',
                            ]);
                        }
                        */

                        // Set up change listener
                        if (onMolChange) {
                            changeListenerRef.current = () => {
                                try {
                                    const mol = composer.getChemObj();
                                    if (mol) {
                                        const molData = kekule.IO.saveMimeData(mol, "chemical/x-mdl-molfile");
                                        onMolChange(molData);
                                    }
                                } catch (err) {
                                    console.error("Change listener error:", err);
                                }
                            };
                            composer.addEventListener("valueChange", changeListenerRef.current);
                        }

                        // Load initial data
                        if (initialMolData) {
                            try {
                                const mol = kekule.IO.loadMimeData(initialMolData, "chemical/x-mdl-molfile");
                                composer.setChemObj(mol);
                            } catch (err) {
                                console.warn("Failed to load initial MOL data:", err);
                            }
                        }

                        setStatus('ready');
                        onReady?.();
                    } catch (initErr) {
                        const errorMessage = initErr instanceof Error ? initErr.message : String(initErr);
                        console.error("Kekule instantiation error:", initErr);
                        setError(errorMessage);
                        setStatus('error');
                        onError?.(initErr instanceof Error ? initErr : new Error(errorMessage));
                    }
                }, 100);

            } catch (err) {
                // This catches loadKekule errors or Kekule.Editor.Composer not available
                const errorMessage = err instanceof Error ? err.message : String(err);
                console.error("Kekule initialization error:", err);
                setError(errorMessage);
                setStatus('error');
                onError?.(err instanceof Error ? err : new Error(errorMessage));
            }
        }, [initialMolData, onMolChange, onReady, onError]);

        // ========================================================================
        // Effects
        // ========================================================================

        useEffect(() => {
            initializeEditor();

            // Cleanup
            return () => {
                if (composerRef.current) {
                    try {
                        if (changeListenerRef.current) {
                            composerRef.current.removeEventListener("valueChange", changeListenerRef.current);
                        }
                        composerRef.current.finalize();
                    } catch (err) {
                        console.warn("Cleanup error:", err);
                    }
                    composerRef.current = null;
                }
            };
        }, [initializeEditor]);

        // ========================================================================
        // Render
        // ========================================================================

        const normalizedWidth = typeof width === 'number' ? `${width}px` : width;
        const normalizedHeight = typeof height === 'number' ? `${height}px` : height;

        return (
            <div
                className={className}
                style={{
                    position: 'relative',
                    width: normalizedWidth,
                    height: normalizedHeight,
                    ...style,
                }}
            >
                {/* The Kekule Container - Always rendered so ref is available */}
                <div
                    ref={containerRef}
                    style={{
                        width: '100%',
                        height: '100%',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        visibility: status === 'ready' ? 'visible' : 'hidden', // Hide until ready
                    }}
                />

                {/* Loading Overlay */}
                {status === 'loading' && (
                    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 10 }}>
                        <LoadingState width="100%" height="100%" />
                    </div>
                )}

                {/* Error Overlay */}
                {status === 'error' && (
                    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 10 }}>
                        <ErrorState
                            error={error || 'Unknown error'}
                            width="100%"
                            height="100%"
                            onRetry={initializeEditor}
                        />
                    </div>
                )}
            </div>
        );
    }
);

KekuleWrapper.displayName = "KekuleWrapper";

export { KekuleWrapper };
export default KekuleWrapper;
