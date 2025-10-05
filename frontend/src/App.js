import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import './App.css';

import DashboardLayout from './components/DashboardLayout';
import Dashboard from './components/Dashboard';
import OutletView from './components/OutletView';
import OutletDetails from './components/OutletDetails';
import DrillDown from './components/DrillDown';
import IndividualDrillDown from './components/IndividualDrillDown';
import DataUpload from './components/DataUpload';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);

  return (
    <div className="App">
      <BrowserRouter>
        <DashboardLayout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<DataUpload />} />
            <Route path="/outlet/:year/:month" element={<OutletView />} />
            <Route path="/outlet-details/:outlet/:year/:month" element={<OutletDetails />} />
            <Route path="/drill-down/:outlet/:metric/:year/:month" element={<DrillDown />} />
            <Route path="/individual/:outlet/:type/:name/:year/:month" element={<IndividualDrillDown />} />
          </Routes>
        </DashboardLayout>
      </BrowserRouter>
    </div>
  );
}

export default App;