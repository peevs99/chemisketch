import ChemiSketchCanvas from "./components/Canvas/ChemiSketchCanvas";
import TestKekule from "./pages/TestKekule";
import { useAppStore } from "./stores/appStore";

function App() {
  // Simple route check
  const isTestRoute = window.location.pathname === "/test-kekule";

  if (isTestRoute) {
    return <TestKekule />;
  }

  return (
    <div>
      <ChemiSketchCanvas />
      <button
        style={{ position: "absolute", top: 10, right: 10, zIndex: 1000, padding: "10px" }}
        onClick={() => {
          const api = useAppStore.getState().excalidrawAPI;
          if (api) {
            console.log("Elements on canvas:", api.getSceneElements().length);
            console.log("App state:", api.getAppState());
            alert("API is working! Check console.");
          } else {
            alert("ERROR: API not captured");
          }
        }}
      >
        Test API
      </button>
    </div>
  );
}

export default App;
