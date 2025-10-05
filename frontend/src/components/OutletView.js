import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, Store, Target, TrendingUp } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const OutletView = () => {
  const { year, month } = useParams();
  const navigate = useNavigate();
  const [outletData, setOutletData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOutletData();
  }, [year, month]);

  const fetchOutletData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/dashboard/outlet-performance?year=${year}&month=${month}`);
      setOutletData(response.data || []);
    } catch (error) {
      console.error('Error fetching outlet data:', error);
      setOutletData([]);
    }
    setLoading(false);
  };

  const handleOutletClick = (outlet) => {
    navigate(`/outlet-details/${outlet}/${year}/${month}`);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse h-10 bg-white/10 rounded-lg w-64"></div>
        <div className="animate-pulse h-64 bg-white/10 rounded-lg"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeInUp">
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/" className="breadcrumb-item">
          Dashboard
        </Link>
        <span className="breadcrumb-separator">›</span>
        <span className="text-white font-medium">
          {monthNames[parseInt(month) - 1]} {year}
        </span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white gradient-text">
            Outlet Performance - {monthNames[parseInt(month) - 1]} {year}
          </h1>
          <p className="text-lg text-gray-300 mt-2">
            Click on any outlet to view detailed metrics
          </p>
        </div>
        <Button 
          onClick={() => navigate('/')}
          variant="outline"
          className="border-white/20 text-white hover:bg-white/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card className="glass-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-300">Total Outlets</p>
                <p className="text-3xl font-bold text-white">{outletData.length}</p>
              </div>
              <Store className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="glass-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-300">Total Target</p>
                <p className="text-3xl font-bold text-white">
                  {outletData.reduce((sum, outlet) => sum + outlet.target, 0).toLocaleString()}
                </p>
              </div>
              <Target className="h-8 w-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="glass-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-300">Total Achievement</p>
                <p className="text-3xl font-bold text-white">
                  {outletData.reduce((sum, outlet) => sum + outlet.actual, 0).toLocaleString()}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Outlet Performance Chart */}
      <Card className="glass-card border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Outlet-wise Retail Performance</CardTitle>
          <CardDescription className="text-gray-400">
            Target vs Actual performance by outlet
          </CardDescription>
        </CardHeader>
        <CardContent>
          {outletData && outletData.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={outletData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis 
                  dataKey="outlet" 
                  stroke="#9ca3af"
                  fontSize={11}
                  angle={-45}
                  textAnchor="end"
                  height={100}
                />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    border: 'none',
                    borderRadius: '8px',
                    color: 'white'
                  }}
                />
                <Bar 
                  dataKey="target" 
                  fill="#64748b" 
                  name="Target"
                  radius={[4, 4, 0, 0]}
                />
                <Bar 
                  dataKey="actual" 
                  fill="#3b82f6" 
                  name="Actual"
                  radius={[4, 4, 0, 0]}
                  onClick={(data) => handleOutletClick(data.outlet)}
                  style={{ cursor: 'pointer' }}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[400px] text-gray-400">
              <div className="text-center">
                <Store className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No outlet data available</p>
                <p className="text-sm">Upload outlet and target data to see performance</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Outlet Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {outletData.map((outlet, index) => {
          const achievementPercent = outlet.target > 0 ? (outlet.actual / outlet.target * 100) : 0;
          const isAboveTarget = achievementPercent >= 100;
          
          return (
            <Card 
              key={`outlet-${index}-${outlet.outlet}`}
              data-testid={`outlet-card-${outlet.outlet.toLowerCase().replace(/\s+/g, '-')}`}
              className="glass-card border-white/10 card-hover cursor-pointer"
              onClick={() => handleOutletClick(outlet.outlet)}
            >
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-white text-lg">{outlet.outlet}</h3>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                      isAboveTarget ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                    }`}>
                      {achievementPercent.toFixed(1)}%
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Target:</span>
                      <span className="text-white font-medium">{outlet.target.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Actual:</span>
                      <span className="text-white font-medium">{outlet.actual.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Enquiries:</span>
                      <span className="text-white font-medium">{outlet.enquiries.toLocaleString()}</span>
                    </div>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${isAboveTarget ? 'bg-green-500' : 'bg-blue-500'}`}
                      style={{ width: `${Math.min(achievementPercent, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default OutletView;