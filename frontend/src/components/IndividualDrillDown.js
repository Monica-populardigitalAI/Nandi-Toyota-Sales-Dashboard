import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { ArrowLeft, User, Car, Target, TrendingUp } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

const IndividualDrillDown = () => {
  const { outlet, type, name, year, month } = useParams();
  const navigate = useNavigate();
  const [individualData, setIndividualData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIndividualData();
  }, [outlet, type, name, year, month]);

  const fetchIndividualData = async () => {
    setLoading(true);
    try {
      // For demo purposes, we'll generate some sample data
      // In a real app, this would call a specific API endpoint
      const mockData = {
        name: decodeURIComponent(name),
        type: type,
        outlet: outlet,
        metrics: {
          enquiries: Math.floor(Math.random() * 50) + 10,
          test_drives: Math.floor(Math.random() * 30) + 5,
          orders: Math.floor(Math.random() * 20) + 3,
          retails: Math.floor(Math.random() * 15) + 2
        },
        funnel_data: [],
        conversion_ratios: {}
      };

      // Calculate funnel data
      mockData.funnel_data = [
        { name: 'Enquiries', value: mockData.metrics.enquiries, color: '#3b82f6' },
        { name: 'Test Drives', value: mockData.metrics.test_drives, color: '#10b981' },
        { name: 'Orders', value: mockData.metrics.orders, color: '#f59e0b' },
        { name: 'Retails', value: mockData.metrics.retails, color: '#ef4444' }
      ];

      // Calculate conversion ratios
      mockData.conversion_ratios = {
        enquiry_td: mockData.metrics.enquiries > 0 ? 
          (mockData.metrics.test_drives / mockData.metrics.enquiries * 100).toFixed(2) : 0,
        enquiry_order: mockData.metrics.enquiries > 0 ? 
          (mockData.metrics.orders / mockData.metrics.enquiries * 100).toFixed(2) : 0,
        order_retail: mockData.metrics.orders > 0 ? 
          (mockData.metrics.retails / mockData.metrics.orders * 100).toFixed(2) : 0,
        enquiry_retail: mockData.metrics.enquiries > 0 ? 
          (mockData.metrics.retails / mockData.metrics.enquiries * 100).toFixed(2) : 0
      };

      setIndividualData(mockData);
    } catch (error) {
      console.error('Error fetching individual data:', error);
    }
    setLoading(false);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const typeDisplayNames = {
    'sales_officer': 'Sales Officer',
    'model': 'Model',
    'source': 'Source'
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse h-10 bg-white/10 rounded-lg w-64"></div>
        <div className="grid grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse h-32 bg-white/10 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!individualData) {
    return (
      <div className="text-center py-12">
        <p className="text-white">No data found.</p>
      </div>
    );
  }

  const conversionRatios = [
    {
      title: 'Enquiry → Test Drive',
      value: individualData.conversion_ratios.enquiry_td,
      color: 'bg-blue-500'
    },
    {
      title: 'Enquiry → Order',
      value: individualData.conversion_ratios.enquiry_order,
      color: 'bg-green-500'
    },
    {
      title: 'Order → Retail',
      value: individualData.conversion_ratios.order_retail,
      color: 'bg-orange-500'
    },
    {
      title: 'Enquiry → Retail',
      value: individualData.conversion_ratios.enquiry_retail,
      color: 'bg-purple-500'
    }
  ];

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
        <span className="text-white font-medium">{individualData.name}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white gradient-text">
            {individualData.name}
          </h1>
          <p className="text-lg text-gray-300 mt-2">
            {typeDisplayNames[type]} Performance • {outlet} • {monthNames[parseInt(month) - 1]} {year}
          </p>
        </div>
        <Button 
          onClick={() => navigate(-1)}
          variant="outline"
          className="border-white/20 text-white hover:bg-white/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>

      {/* Performance Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="glass-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-300">Enquiries</p>
                <p className="text-3xl font-bold text-white">{individualData.metrics.enquiries}</p>
              </div>
              <User className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-300">Test Drives</p>
                <p className="text-3xl font-bold text-white">{individualData.metrics.test_drives}</p>
              </div>
              <Car className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-300">Orders</p>
                <p className="text-3xl font-bold text-white">{individualData.metrics.orders}</p>
              </div>
              <Target className="h-8 w-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-300">Retails</p>
                <p className="text-3xl font-bold text-white">{individualData.metrics.retails}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Funnel Chart */}
        <Card className="glass-card border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Sales Funnel Performance</CardTitle>
            <CardDescription className="text-gray-400">
              Complete funnel breakdown for {individualData.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={individualData.funnel_data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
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
                  dataKey="value" 
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Conversion Ratios Pie Chart */}
        <Card className="glass-card border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Conversion Ratios</CardTitle>
            <CardDescription className="text-gray-400">
              Performance ratios across different stages
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={conversionRatios}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ title, value }) => `${value}%`}
                >
                  {conversionRatios.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    border: 'none',
                    borderRadius: '8px',
                    color: 'white'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Conversion Ratios */}
      <Card className="glass-card border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Conversion Metrics</CardTitle>
          <CardDescription className="text-gray-400">
            Detailed breakdown of all conversion ratios
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {conversionRatios.map((ratio, index) => (
              <div key={index} className="text-center space-y-3">
                <div className={`w-16 h-16 mx-auto rounded-full ${ratio.color}/20 flex items-center justify-center`}>
                  <span className="text-xl font-bold text-white">{ratio.value}%</span>
                </div>
                <div>
                  <p className="text-sm text-gray-300 font-medium">{ratio.title}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {ratio.title.includes('Enquiry → Test Drive') && `${individualData.metrics.test_drives}/${individualData.metrics.enquiries}`}
                    {ratio.title.includes('Enquiry → Order') && `${individualData.metrics.orders}/${individualData.metrics.enquiries}`}
                    {ratio.title.includes('Order → Retail') && `${individualData.metrics.retails}/${individualData.metrics.orders}`}
                    {ratio.title.includes('Enquiry → Retail') && `${individualData.metrics.retails}/${individualData.metrics.enquiries}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Performance Summary */}
      <Card className="glass-card border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Performance Summary</CardTitle>
          <CardDescription className="text-gray-400">
            Key insights and performance indicators
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="font-semibold text-white">Strengths</h4>
                <div className="space-y-2 text-sm text-gray-300">
                  <p>• Generated {individualData.metrics.enquiries} enquiries this month</p>
                  <p>• Achieved {individualData.conversion_ratios.enquiry_td}% enquiry to test drive conversion</p>
                  <p>• Converted {individualData.conversion_ratios.order_retail}% of orders to retail sales</p>
                </div>
              </div>
              <div className="space-y-3">
                <h4 className="font-semibold text-white">Key Metrics</h4>
                <div className="space-y-2 text-sm text-gray-300">
                  <p>• Total funnel conversion: {individualData.conversion_ratios.enquiry_retail}%</p>
                  <p>• Test drives conducted: {individualData.metrics.test_drives}</p>
                  <p>• Successful retail completions: {individualData.metrics.retails}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default IndividualDrillDown;