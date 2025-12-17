/**
 * Kekule.js Dynamic Loader
 * 
 * This module properly loads Kekule.js in a way that works in both
 * development and production builds with Vite.
 * 
 * SETUP REQUIRED:
 * 1. Copy node_modules/kekule/dist/ contents to public/kekule/
 * 2. This ensures Vite serves the files in production
 */

// Track loading state
let kekuleLoadPromise: Promise<void> | null = null;
let isLoaded = false;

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
    Widget: {
        // Widget utilities
    };
}

export interface KekuleComposer {
    getChemObj(): KekuleChemObj | null;
    setChemObj(mol: KekuleChemObj | null): void;
    addEventListener(event: string, callback: () => void): void;
    removeEventListener(event: string, callback: () => void): void;
    finalize(): void;

    // Optional configuration methods
    setCommonToolButtons?(buttons: string[]): void;
    setChemToolButtons?(buttons: string[]): void;
    getExporter?(): KekuleExporter | null;
}

export interface KekuleChemObj {
    // Chemical object (molecule, reaction, etc.)
    _type?: string;
}

export interface KekulePainter {
    setChemObj(mol: KekuleChemObj): void;
    draw2D(context: unknown, options: { renderType: string }): SVGElement | null;
}

export interface KekuleExporter {
    exportToDataUri(mimeType: string): string;
}

/**
 * Check if Kekule.js is already loaded
 */
export function isKekuleLoaded(): boolean {
    return isLoaded && typeof (window as unknown as { Kekule: KekuleGlobal }).Kekule !== 'undefined';
}

/**
 * Get the Kekule global object
 * @throws Error if Kekule is not loaded
 */
export function getKekule(): KekuleGlobal {
    const kekule = (window as unknown as { Kekule: KekuleGlobal }).Kekule;
    if (!kekule) {
        throw new Error('Kekule.js is not loaded. Call loadKekule() first.');
    }
    return kekule;
}

/**
 * Safely get Kekule without throwing
 */
export function getKekuleOrNull(): KekuleGlobal | null {
    return (window as unknown as { Kekule: KekuleGlobal }).Kekule || null;
}

/**
 * Load Kekule.js dynamically
 * 
 * This function:
 * 1. Loads the CSS stylesheet
 * 2. Loads the main JS file
 * 3. Waits for initialization
 * 4. Returns when Kekule is ready
 */
export async function loadKekule(): Promise<void> {
    // Return existing promise if already loading
    if (kekuleLoadPromise) {
        return kekuleLoadPromise;
    }

    // Return immediately if already loaded
    if (isLoaded) {
        return Promise.resolve();
    }

    kekuleLoadPromise = new Promise((resolve, reject) => {
        // Configuration
        const basePath = '/kekule';
        const cssPath = `${basePath}/themes/default/kekule.css`;
        const jsPath = `${basePath}/kekule.min.js`;

        // Track loading state
        let cssLoaded = false;
        let jsLoaded = false;

        const checkComplete = () => {
            if (cssLoaded && jsLoaded) {
                // Give Kekule a moment to initialize widgets
                setTimeout(() => {
                    const kekule = getKekuleOrNull();
                    if (kekule && kekule.Editor?.Composer) {
                        isLoaded = true;
                        resolve();
                    } else {
                        reject(new Error('Kekule.js loaded but Editor.Composer not available'));
                    }
                }, 100);
            }
        };

        // Start polling for Kekule availability as a backup
        const checkInterval = setInterval(() => {
            const kekule = getKekuleOrNull();
            if (kekule && kekule.Editor && kekule.Editor.Composer) {
                clearInterval(checkInterval);
                isLoaded = true;
                // Ensure CSS is at least requested
                if (!cssLoaded) {
                    console.warn("Kekule JS loaded via polling before CSS event");
                }
                resolve();
            }
        }, 500);

        // -------- Load CSS --------
        const existingCss = document.querySelector(`link[href="${cssPath}"]`);
        if (existingCss) {
            cssLoaded = true;
        } else {
            const css = document.createElement('link');
            css.rel = 'stylesheet';
            css.href = cssPath;
            css.onload = () => {
                console.log("Kekule CSS loaded");
                cssLoaded = true;
                checkComplete();
            };
            css.onerror = () => {
                console.warn('Failed to load Kekule CSS, continuing anyway...');
                cssLoaded = true;
                checkComplete();
            };
            document.head.appendChild(css);
        }

        // -------- Load JS --------
        const existingJs = document.querySelector(`script[src="${jsPath}"]`);
        if (existingJs) {
            // Already loading or loaded
            if (getKekuleOrNull()) {
                jsLoaded = true;
                checkComplete();
            } else {
                // Wait for it to finish loading
                existingJs.addEventListener('load', () => {
                    console.log("Kekule JS (existing) loaded");
                    jsLoaded = true;
                    checkComplete();
                });
            }
        } else {
            const script = document.createElement('script');
            script.src = jsPath;
            script.async = true;

            script.onload = () => {
                console.log("Kekule JS loaded");
                jsLoaded = true;
                checkComplete();
            };

            script.onerror = () => {
                clearInterval(checkInterval); // Stop polling on error
                reject(new Error(
                    `Failed to load Kekule.js from ${jsPath}. ` +
                    `Make sure you've copied node_modules/kekule/dist/ to public/kekule/`
                ));
            };

            document.head.appendChild(script);
        }

        // If CSS was already loaded, check immediately
        if (cssLoaded && !jsLoaded) {
            // Just waiting for JS
        } else if (cssLoaded && jsLoaded) {
            checkComplete();
        }

        // Timeout safety
        setTimeout(() => {
            clearInterval(checkInterval);
            if (!isLoaded) {
                reject(new Error('Kekule.js loading timed out after 30 seconds'));
            }
        }, 30000);
    });

    return kekuleLoadPromise;
}

/**
 * React hook for loading Kekule.js
 */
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

/**
 * Convert MOL file to SVG string
 */
export function molToSvg(molData: string): string {
    const kekule = getKekule();

    try {
        const mol = kekule.IO.loadMimeData(molData, 'chemical/x-mdl-molfile');
        if (!mol) {
            throw new Error('Failed to parse MOL data');
        }

        // Use Kekule's export to SVG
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
        if (!mol) {
            throw new Error('Failed to parse SMILES');
        }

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
