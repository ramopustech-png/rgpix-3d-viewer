import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import ViewerPage from "@/pages/ViewerPage";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<ViewerPage />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#121212',
            border: '1px solid #262626',
            color: '#ffffff',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '12px',
          },
        }}
      />
    </div>
  );
}

export default App;
