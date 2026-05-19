import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import NewAlbumPage from './pages/NewAlbumPage';

function App() {
  return (
    <div className="app-container">
      <Router>
        <Routes>
          <Route path="/" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/new-album" element={<NewAlbumPage />} />
        </Routes>
      </Router>
    </div>
  );
}

export default App;
