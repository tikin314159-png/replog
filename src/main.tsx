import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import { ArchiveList } from './pages/ArchiveList'
import { BulkFeeding } from './pages/BulkFeeding'
import { DataPage } from './pages/DataPage'
import { SettingsPage } from './pages/SettingsPage'
import { Home } from './pages/Home'
import { TargetDetail } from './pages/TargetDetail'
import { TargetForm } from './pages/TargetForm'
import { TargetHistory } from './pages/TargetHistory'

// スマホが正本なので、ブラウザの容量不足時に IndexedDB が自動削除されないよう永続化を要求する
navigator.storage?.persist?.().catch(() => {})

// GitHub Pages ではサーバー側リライトが使えないため HashRouter を使用
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/archive" element={<ArchiveList />} />
        <Route path="/feed" element={<BulkFeeding />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/data" element={<DataPage />} />
        <Route path="/targets/new" element={<TargetForm />} />
        <Route path="/targets/:id" element={<TargetDetail />} />
        <Route path="/targets/:id/edit" element={<TargetForm />} />
        <Route path="/targets/:id/history" element={<TargetHistory />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </HashRouter>
  </StrictMode>,
)
