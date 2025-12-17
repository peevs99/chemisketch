declare module "kekule" {
    namespace Kekule {
        namespace Editor {
            class Composer {
                constructor(container: HTMLElement);
                setCommonToolButtons(buttons: string[]): void;
                setChemToolButtons(buttons: string[]): void;
                setAllowedMolBondTypes(types: string[]): void;
                getChemObj(): Mol | null;
                setChemObj(mol: Mol | null): void;
                addEventListener(event: string, callback: () => void): void;
                finalize(): void;
            }
        }

        namespace IO {
            function saveMimeData(mol: Mol, mimeType: string): string;
            function loadMimeData(data: string, mimeType: string): Mol;
        }

        namespace Render {
            class ChemObjPainter2D {
                setChemObj(mol: Mol): void;
                draw2D(context: unknown, options: DrawOptions): SVGElement | null;
            }
        }

        interface Mol {
            // Molecule object
        }

        interface DrawOptions {
            renderType: string;
        }

        const BondType: {
            COVALENT: string;
        };
    }

    export default Kekule;
}

declare module "kekule/theme";

declare module "kekule-react" {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    export const KekuleReact: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    export const Components: { Composer: any; Viewer: any;[key: string]: any };
}
