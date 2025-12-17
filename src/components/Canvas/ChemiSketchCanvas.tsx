import { Excalidraw, WelcomeScreen } from "@excalidraw/excalidraw";

import { useAppStore } from "../../stores/appStore";
import { ChemiSketchLogo } from "../Icons/ChemiSketchLogo";

export default function ChemiSketchCanvas() {
  const setExcalidrawAPI = useAppStore((state) => state.setExcalidrawAPI);

  const handleNewCanvas = () => {
    const api = useAppStore.getState().excalidrawAPI;
    if (api) {
      api.resetScene();
    }
  };

  const openTemplates = () => {
    alert("Templates coming soon!");
  };

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Excalidraw
        excalidrawAPI={(api) => setExcalidrawAPI(api)}
        UIOptions={{
          canvasActions: {
            loadScene: true,
            saveToActiveFile: true,
            toggleTheme: true,
          },
        }}
      >
        <WelcomeScreen>
          <WelcomeScreen.Center>
            <WelcomeScreen.Center.Logo>
              <ChemiSketchLogo />
            </WelcomeScreen.Center.Logo>
            <WelcomeScreen.Center.Heading>
              The Canva for Chemistry
            </WelcomeScreen.Center.Heading>
            <WelcomeScreen.Center.Menu>
              <WelcomeScreen.Center.MenuItem onSelect={handleNewCanvas}>
                New Blank Canvas
              </WelcomeScreen.Center.MenuItem>
              <WelcomeScreen.Center.MenuItem onSelect={openTemplates}>
                Browse Templates
              </WelcomeScreen.Center.MenuItem>
              <WelcomeScreen.Center.MenuItem onSelect={() => alert("Recent files coming soon!")}>
                Open Recent
              </WelcomeScreen.Center.MenuItem>
            </WelcomeScreen.Center.Menu>
          </WelcomeScreen.Center>
        </WelcomeScreen>
      </Excalidraw>
    </div>
  );
}
