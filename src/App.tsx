import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ChemiSketchCanvas from "./components/Canvas/ChemiSketchCanvas";
import TestKekule from "./pages/TestKekule";
import { ErrorBoundary } from "./components/ErrorBoundary";

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<ChemiSketchCanvas />} />
          <Route path="/test-kekule" element={<TestKekule />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
