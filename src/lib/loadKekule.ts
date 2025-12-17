/**
 * Kekule.js Loader
 * 
 * SIMPLIFIED VERSION: Since Kekule is loaded via <script> tag in index.html,
 * this just waits for Kekule.Editor.Composer to be available.
 */

// Track loading state
let kekuleLoadPromise: Promise<void> | null = null;
let isLoaded = false;

// ============================================================================
// Types
// ============================================================================

export interface KekuleGlobal {
    Editor: {
        Composer: new (container: HTMLElement) => KekuleComposer;
    };
    IO: {
        saveMimeData: (mol: KekuleChemObj, mimeType: string) => string;
        loadMimeData: (data: string, mimeType: string) => KekuleChemObj;
    };
    Render: {
        ChemObjPainter2D: new () => KekulePainter;
    };
    Widget: Record<string, unknown>;
}

export interface KekuleComposer {
    getChemObj(): KekuleChemObj | null;
    setChemObj(mol: KekuleChemObj | null): void;
    addEventListener(event: string, callback: () => void): void;
    removeEventListener(event: string, callback: () => void): void;
    finalize(): void;
    setCommonToolButtons?(buttons: string[]): void;
    setChemToolButtons?(buttons: string[]): void;
    getExporter?(): KekuleExporter | null;
}

export interface KekuleChemObj {
    _type?: string;
}

export interface KekulePainter {
    setChemObj(mol: KekuleChemObj): void;
    draw2D(context: unknown, options: { renderType: string }): SVGElement | null;
}

export interface KekuleExporter {
    exportToDataUri(mimeType: string): string;
}

// ============================================================================
// Core Functions
// ============================================================================

/**
 * Get the Kekule global object (or null if not ready)
 */
export function getKekuleOrNull(): KekuleGlobal | null {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    return win.Kekule || null;
}

/**
 * Get the Kekule global object
 * @throws Error if Kekule is not loaded
 */
export function getKekule(): KekuleGlobal {
    const kekule = getKekuleOrNull();
    if (!kekule) {
        throw new Error('Kekule.js is not loaded.');
    }
    return kekule;
}

/**
 * Check if Kekule.js is fully loaded and ready
 */
export function isKekuleLoaded(): boolean {
    const kekule = getKekuleOrNull();
    return isLoaded && !!kekule?.Editor?.Composer;
}

/**
 * Wait for Kekule.js to be fully initialized
 * 
 * Since Kekule is loaded via script tag in index.html,
 * this function polls until Kekule.Editor.Composer is available.
 */
export async function loadKekule(): Promise<void> {
    // Return existing promise if already loading
    if (kekuleLoadPromise) {
        return kekuleLoadPromise;
    }

    // Return immediately if already loaded
    if (isLoaded && isKekuleLoaded()) {
        return Promise.resolve();
    }

    kekuleLoadPromise = new Promise((resolve, reject) => {
        const maxWaitTime = 30000; // 30 seconds
        const pollInterval = 100; // Check every 100ms
        const startTime = Date.now();

        const checkKekule = () => {
            const kekule = getKekuleOrNull();

            // Debug logging (remove in production)
            console.log('[loadKekule] Checking...', {
                kekuleExists: !!kekule,
                editorExists: !!kekule?.Editor,
                composerExists: !!kekule?.Editor?.Composer,
                elapsed: Date.now() - startTime
            });

            // Check if fully loaded
            if (kekule?.Editor?.Composer) {
                console.log('[loadKekule] Kekule.js is ready!');
                isLoaded = true;
                resolve();
                return;
            }

            // Check timeout
            if (Date.now() - startTime > maxWaitTime) {
                const errorMsg = kekule
                    ? 'Kekule.js loaded but Editor.Composer not available. Check if kekule.min.js includes the Editor module.'
                    : 'Kekule.js failed to load. Check that /kekule/kekule.min.js exists and loads without errors.';
                reject(new Error(errorMsg));
                return;
            }

            // Keep polling
            setTimeout(checkKekule, pollInterval);
        };

        // Start polling
        checkKekule();
    });

    return kekuleLoadPromise;
}

// ============================================================================
// React Hook
// ============================================================================

import { useState, useEffect } from 'react';

interface UseKekuleResult {
    kekule: KekuleGlobal | null;
    isLoading: boolean;
    error: Error | null;
}

export function useKekule(): UseKekuleResult {
    const [state, setState] = useState<UseKekuleResult>({
        kekule: null,
        isLoading: true,
        error: null,
    });

    useEffect(() => {
        let mounted = true;

        loadKekule()
            .then(() => {
                if (mounted) {
                    setState({
                        kekule: getKekule(),
                        isLoading: false,
                        error: null,
                    });
                }
            })
            .catch((error) => {
                if (mounted) {
                    setState({
                        kekule: null,
                        isLoading: false,
                        error: error instanceof Error ? error : new Error(String(error)),
                    });
                }
            });

        return () => {
            mounted = false;
        };
    }, []);

    return state;
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Convert MOL file to SVG string
 */
export function molToSvg(molData: string): string {
    const kekule = getKekule();
    try {
        const mol = kekule.IO.loadMimeData(molData, 'chemical/x-mdl-molfile');
        if (!mol) throw new Error('Failed to parse MOL data');
        return kekule.IO.saveMimeData(mol, 'image/svg+xml');
    } catch (error) {
        console.error('molToSvg error:', error);
        return '';
    }
}

/**
 * Convert SMILES string to MOL file
 */
export function smilesToMol(smiles: string): string {
    const kekule = getKekule();
    try {
        const mol = kekule.IO.loadMimeData(smiles, 'chemical/x-daylight-smiles');
        if (!mol) throw new Error('Failed to parse SMILES');
        return kekule.IO.saveMimeData(mol, 'chemical/x-mdl-molfile');
    } catch (error) {
        console.error('smilesToMol error:', error);
        return '';
    }
}

export default {
    loadKekule,
    getKekule,
    getKekuleOrNull,
    isKekuleLoaded,
    useKekule,
    molToSvg,
    smilesToMol,
};
