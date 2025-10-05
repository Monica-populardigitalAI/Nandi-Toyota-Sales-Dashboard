import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, Users, Car, Wrench } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DrillDown = () => {
  const { outlet, metric, year, month } = useParams();
  const navigate = useNavigate();
  const [drillDownData, setDrillDownData] = useState([]);
  const [breakdownBy, setBreakdownBy] = useState('sales_officer');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDrillDownData();
  }, [outlet, metric, year, month, breakdownBy]);

  const fetchDrillDownData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `${API}/dashboard/drill-down/${outlet}/${metric}?breakdown_by=${breakdownBy}&year=${year}&month=${month}`
      );
      setDrillDownData(response.data);
    } catch (error) {
      console.error('Error fetching drill-down data:', error);
    }
    setLoading(false);
  };

  const handleItemClick = (name) => {
    navigate(`/individual/${outlet}/${breakdownBy}/${encodeURIComponent(name)}/${year}/${month}`);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const metricDisplayNames = {
    'enquiries': 'Enquiries',
    'test_drives': 'Test Drives',
    'orders': 'Orders',
    'retails': 'Retails'
  };

  const breakdownOptions = [
    { value: 'sales_officer', label: 'Sales Officer', icon: Users },
    { value: 'model', label: 'Model', icon: Car },
    { value: 'source', label: 'Source', icon: Wrench }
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
        <Link to="/" className="breadcrumb-item">Dashboard</Link>
        <span className="breadcrumb-separator">›</span>
        <Link to={`/outlet/${year}/${month}`} className="breadcrumb-item">
          {monthNames[parseInt(month) - 1]} {year}
        </Link>
        <span className="breadcrumb-separator">›</span>
        <Link to={`/outlet-details/${outlet}/${year}/${month}`} className="breadcrumb-item">
          {outlet}
        </Link>
        <span className="breadcrumb-separator">›</span>
        <span className="text-white font-medium">
          {metricDisplayNames[metric] || metric}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white gradient-text">
            {metricDisplayNames[metric] || metric} - {outlet}
          </h1>
          <p className="text-lg text-gray-300 mt-2">
            {monthNames[parseInt(month) - 1]} {year} • Breakdown by {breakdownOptions.find(opt => opt.value === breakdownBy)?.label}
          </p>
        </div>
        <Button 
          onClick={() => navigate(`/outlet-details/${outlet}/${year}/${month}`)}
          variant="outline"
          className="border-white/20 text-white hover:bg-white/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Outlet
        </Button>
      </div>

      {/* Breakdown Tabs */}
      <Tabs value={breakdownBy} onValueChange={setBreakdownBy} className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-white/10 border-white/20">
          {breakdownOptions.map((option) => (
            <TabsTrigger 
              key={option.value} 
              value={option.value}
              data-testid={`tab-${option.value}`}
              className="flex items-center space-x-2 data-[state=active]:bg-white/20 data-[state=active]:text-white text-gray-300"
            >
              <option.icon className="h-4 w-4" />
              <span>{option.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {breakdownOptions.map((option) => (
          <TabsContent key={option.value} value={option.value} className="space-y-6">
            {/* Summary Card */}
            <Card className="glass-card border-white/10">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 text-center">
                  <div>
                    <p className="text-sm font-medium text-gray-300">Total Items</p>
                    <p className="text-3xl font-bold text-white">{drillDownData.length}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-300">Total {metricDisplayNames[metric]}</p>
                    <p className="text-3xl font-bold text-white">
                      {drillDownData.reduce((sum, item) => sum + item.value, 0).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-300">Average Conversion</p>
                    <p className="text-3xl font-bold text-white">
                      {drillDownData.length > 0 ? 
                        (drillDownData.reduce((sum, item) => sum + item.conversion_ratio, 0) / drillDownData.length).toFixed(1) : 0}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-300">Top Performer</p>
                    <p className="text-lg font-bold text-white">
                      {drillDownData.length > 0 ? drillDownData[0].name : 'N/A'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Chart */}
            <Card className="glass-card border-white/10">
              <CardHeader>
                <CardTitle className="text-white">
                  {metricDisplayNames[metric]} by {option.label}
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Click on any bar to view individual performance details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={drillDownData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis 
                      dataKey="name" 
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
                      formatter={(value, name) => [
                        `${value} ${name}`,
                        name === 'value' ? metricDisplayNames[metric] : name
                      ]}
                    />
                    <Bar 
                      dataKey="value" 
                      fill="#3b82f6"
                      name={metricDisplayNames[metric]}
                      radius={[4, 4, 0, 0]}
                      onClick={(data) => handleItemClick(data.name)}
                      style={{ cursor: 'pointer' }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Detailed List */}
            <Card className="glass-card border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Detailed Performance List</CardTitle>
                <CardDescription className="text-gray-400">
                  Ranked by {metricDisplayNames[metric].toLowerCase()} count
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {drillDownData.map((item, index) => (
                    <div 
                      key={index}
                      data-testid={`performance-item-${index}`}
                      className="flex items-center justify-between p-4 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                      onClick={() => handleItemClick(item.name)}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                          <span className="text-sm font-bold text-white">{index + 1}</span>
                        </div>
                        <div>
                          <h4 className="font-semibold text-white">{item.name}</h4>
                          <p className="text-sm text-gray-400">
                            {item.enquiries} enquiries • {item.test_drives} test drives
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-white">{item.value}</p>
                        <p className="text-sm text-gray-400">{item.conversion_ratio}% conversion</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default DrillDown;