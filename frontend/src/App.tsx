import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { EditorPage } from './pages/EditorPage';
import { LibraryPage } from './pages/LibraryPage';
import { ReaderPage } from './pages/ReaderPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LibraryPage />} />
        <Route path="/topics/:topicId" element={<ReaderPage />} />
        <Route path="/editor/new" element={<EditorPage />} />
        <Route path="/editor/:topicId" element={<EditorPage />} />
      </Routes>
    </BrowserRouter>
  );
}
