import { useRef, useState } from "react";
import { KekuleWrapper } from "../components/Chemistry/KekuleWrapper";
import type { KekuleWrapperRef } from "../components/Chemistry/KekuleWrapper";

export default function TestKekule() {
    const kekuleRef = useRef<KekuleWrapperRef>(null);
    const [molData, setMolData] = useState<string>("");
    const [svgData, setSvgData] = useState<string>("");

    const handleGetMolData = () => {
        if (kekuleRef.current) {
            const mol = kekuleRef.current.getMolData();
            setMolData(mol);
            console.log("MOL Data:", mol);
        }
    };

    const handleGetSVG = () => {
        if (kekuleRef.current) {
            const svg = kekuleRef.current.getSvg();
            setSvgData(svg);
            console.log("SVG Data:", svg);
        }
    };

    const handleClear = () => {
        if (kekuleRef.current) {
            kekuleRef.current.clear();
            setMolData("");
            setSvgData("");
        }
    };

    return (
        <div style={{ padding: "20px", fontFamily: "Inter, sans-serif" }}>
            <h1>Kekule.js Test Page</h1>
            <p>Draw a benzene ring or add curly arrows, then test the export functions.</p>

            <div style={{ marginBottom: "20px" }}>
                <KekuleWrapper
                    ref={kekuleRef}
                    width="800px"
                    height="500px"
                    onMolChange={(mol: string) => console.log("Molecule changed:", mol)}
                />
            </div>

            <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
                <button onClick={handleGetMolData} style={{ padding: "10px 20px" }}>
                    Get MOL Data
                </button>
                <button onClick={handleGetSVG} style={{ padding: "10px 20px" }}>
                    Get SVG
                </button>
                <button onClick={handleClear} style={{ padding: "10px 20px" }}>
                    Clear
                </button>
            </div>

            {molData && (
                <div style={{ marginBottom: "20px" }}>
                    <h3>MOL Data:</h3>
                    <pre style={{ background: "#f0f0f0", padding: "10px", maxHeight: "200px", overflow: "auto" }}>
                        {molData}
                    </pre>
                </div>
            )}

            {svgData && (
                <div>
                    <h3>SVG Preview:</h3>
                    <div
                        style={{ background: "#fff", border: "1px solid #ddd", padding: "10px" }}
                        dangerouslySetInnerHTML={{ __html: svgData }}
                    />
                </div>
            )}
        </div>
    );
}
