import { useEffect, useRef, useImperativeHandle, forwardRef, useState } from "react";

export interface KekuleWrapperRef {
    getMolData: () => string;
    getSVG: () => string;
    loadMolData: (molString: string) => void;
    clear: () => void;
}

interface KekuleWrapperProps {
    width?: string;
    height?: string;
    onMolChange?: (molData: string) => void;
}

// Use Kekule from window (loaded via script tag in index.html)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getKekule = (): any => (window as any).Kekule;

const KekuleWrapper = forwardRef<KekuleWrapperRef, KekuleWrapperProps>(
    ({ width = "100%", height = "400px", onMolChange }, ref) => {
        const containerRef = useRef<HTMLDivElement>(null);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const composerRef = useRef<any>(null);
        const [isReady, setIsReady] = useState(false);
        const [error, setError] = useState<string | null>(null);

        useImperativeHandle(ref, () => ({
            getMolData: () => {
                const Kekule = getKekule();
                if (composerRef.current && Kekule) {
                    const mol = composerRef.current.getChemObj();
                    if (mol) {
                        return Kekule.IO.saveMimeData(mol, "chemical/x-mdl-molfile");
                    }
                }
                return "";
            },
            getSVG: () => {
                const Kekule = getKekule();
                if (composerRef.current && Kekule) {
                    const mol = composerRef.current.getChemObj();
                    if (mol) {
                        const painter = new Kekule.Render.ChemObjPainter2D();
                        painter.setChemObj(mol);
                        const svg = painter.draw2D(null, { renderType: "svg" });
                        return svg?.outerHTML || "";
                    }
                }
                return "";
            },
            loadMolData: (molString: string) => {
                const Kekule = getKekule();
                if (composerRef.current && molString && Kekule) {
                    const mol = Kekule.IO.loadMimeData(molString, "chemical/x-mdl-molfile");
                    composerRef.current.setChemObj(mol);
                }
            },
            clear: () => {
                if (composerRef.current) {
                    composerRef.current.setChemObj(null);
                }
            },
        }));

        useEffect(() => {
            if (!containerRef.current) return;

            // Delay initialization to ensure Kekule widget system is ready
            const timer = setTimeout(() => {
                const Kekule = getKekule();

                if (!Kekule) {
                    setError("Kekule.js not loaded. Check index.html script tag.");
                    return;
                }

                if (!Kekule.Editor?.Composer) {
                    setError("Kekule.Editor.Composer not available.");
                    return;
                }

                try {
                    // Initialize Kekule Composer directly
                    const composer = new Kekule.Editor.Composer(containerRef.current);
                    composerRef.current = composer;

                    // Note: setCommonToolButtons/setChemToolButtons removed temporarily
                    // to isolate Composer initialization issue

                    // Set up change listener
                    if (onMolChange) {
                        composer.addEventListener("valueChange", () => {
                            const mol = composer.getChemObj();
                            if (mol) {
                                const molData = Kekule.IO.saveMimeData(mol, "chemical/x-mdl-molfile");
                                onMolChange(molData);
                            }
                        });
                    }

                    setIsReady(true);
                } catch (err) {
                    console.error("Failed to initialize Kekule Composer:", err);
                    setError(err instanceof Error ? err.message : String(err));
                }
            }, 500); // Give Kekule time to fully initialize widgets

            return () => {
                clearTimeout(timer);
                if (composerRef.current) {
                    try {
                        composerRef.current.finalize();
                    } catch {
                        // Ignore cleanup errors
                    }
                    composerRef.current = null;
                }
            };
        }, [onMolChange]);

        if (error) {
            return (
                <div style={{ width, height, border: "1px solid red", padding: "20px", color: "red" }}>
                    Error: {error}
                </div>
            );
        }

        return (
            <div style={{ position: "relative", width, height }}>
                {!isReady && (
                    <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)" }}>
                        Loading Kekule.js...
                    </div>
                )}
                <div
                    ref={containerRef}
                    style={{
                        width: "100%",
                        height: "100%",
                        border: "1px solid #ddd",
                        borderRadius: "4px",
                        visibility: isReady ? "visible" : "hidden",
                    }}
                />
            </div>
        );
    }
);

KekuleWrapper.displayName = "KekuleWrapper";

export { KekuleWrapper };
