import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/common/Layout';
import { Home } from './pages/Home';
import { Editor } from './pages/Editor';
import { ProjectList } from './pages/ProjectList';
import { RecordList } from './pages/RecordList';
import { RecordDetail } from './pages/RecordDetail';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/editor" element={<Editor />} />
        <Route path="/editor/:id" element={<Editor />} />
        <Route path="/projects" element={<ProjectList />} />
        <Route path="/records" element={<RecordList />} />
        <Route path="/records/:id" element={<RecordDetail />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
