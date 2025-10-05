import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, Users, Car, Target, TrendingUp } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const OutletDetails = () => {
  const { outlet, year, month } = useParams();
  const navigate = useNavigate();
  const [outletDetails, setOutletDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOutletDetails();
  }, [outlet, year, month]);

  const fetchOutletDetails = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/dashboard/outlet-details/${outlet}?year=${year}&month=${month}`);
      setOutletDetails(response.data);
    } catch (error) {
      console.error('Error fetching outlet details:', error);
    }
    setLoading(false);
  };

  const handleMetricClick = (metric) => {
    navigate(`/drill-down/${outlet}/${metric}/${year}/${month}`);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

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

  if (!outletDetails) {
    return (
      <div className="text-center py-12">
        <p className="text-white">No data found for this outlet.</p>
      </div>
    );
  }

  const funnelData = [
    { name: 'Enquiries', value: outletDetails.enquiries, color: '#3b82f6' },
    { name: 'Test Drives', value: outletDetails.test_drives, color: '#10b981' },
    { name: 'Orders', value: outletDetails.orders, color: '#f59e0b' },
    { name: 'Retails', value: outletDetails.retails, color: '#ef4444' }
  ];

  const conversionRatios = [
    {
      title: 'Enquiry → Test Drive',
      value: outletDetails.enquiry_td_ratio,
      color: 'bg-blue-500'
    },
    {
      title: 'Enquiry → Order',
      value: outletDetails.enquiry_order_ratio,
      color: 'bg-green-500'
    },
    {
      title: 'Order → Retail',
      value: outletDetails.order_retail_ratio,
      color: 'bg-orange-500'
    },
    {
      title: 'Enquiry → Retail',
      value: outletDetails.enquiry_retail_ratio,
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
        <span className="text-white font-medium">{outlet}</span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white gradient-text">
            {outlet} - {monthNames[parseInt(month) - 1]} {year}
          </h1>
          <p className="text-lg text-gray-300 mt-2">
            Detailed outlet performance metrics
          </p>
        </div>
        <Button 
          onClick={() => navigate(`/outlet/${year}/${month}`)}
          variant="outline"
          className="border-white/20 text-white hover:bg-white/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Outlets
        </Button>
      </div>

      {/* Funnel Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {funnelData.map((metric, index) => (
          <Card 
            key={index}
            data-testid={`metric-${metric.name.toLowerCase().replace(' ', '-')}`}
            className="glass-card border-white/10 card-hover cursor-pointer"
            onClick={() => handleMetricClick(metric.name.toLowerCase().replace(' ', '_'))}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-300">{metric.name}</p>
                  <p className="text-3xl font-bold text-white">{metric.value.toLocaleString()}</p>
                </div>
                <div className="w-4 h-12 rounded-full" style={{ backgroundColor: metric.color }}></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Funnel Visualization */}
      <Card className="glass-card border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Sales Funnel</CardTitle>
          <CardDescription className="text-gray-400">
            Click on any metric to drill down further
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={funnelData}>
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
                onClick={(data) => handleMetricClick(data.name.toLowerCase().replace(' ', '_'))}
                style={{ cursor: 'pointer' }}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Conversion Ratios */}
      <Card className="glass-card border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Conversion Ratios</CardTitle>
          <CardDescription className="text-gray-400">
            Performance ratios across the sales funnel
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {conversionRatios.map((ratio, index) => (
              <div key={index} className="text-center space-y-2">
                <div className={`w-20 h-20 mx-auto rounded-full ${ratio.color}/20 flex items-center justify-center`}>
                  <span className="text-2xl font-bold text-white">{ratio.value}%</span>
                </div>
                <p className="text-sm text-gray-300 font-medium">{ratio.title}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Button 
          onClick={() => handleMetricClick('enquiries')}
          data-testid="drill-enquiries-btn"
          className="bg-blue-600 hover:bg-blue-700 text-white h-12"
        >
          <Users className="mr-2 h-4 w-4" />
          View Enquiries
        </Button>
        <Button 
          onClick={() => handleMetricClick('test_drives')}
          data-testid="drill-test-drives-btn"
          className="bg-green-600 hover:bg-green-700 text-white h-12"
        >
          <Car className="mr-2 h-4 w-4" />
          View Test Drives
        </Button>
        <Button 
          onClick={() => handleMetricClick('orders')}
          data-testid="drill-orders-btn"
          className="bg-orange-600 hover:bg-orange-700 text-white h-12"
        >
          <Target className="mr-2 h-4 w-4" />
          View Orders
        </Button>
        <Button 
          onClick={() => handleMetricClick('retails')}
          data-testid="drill-retails-btn"
          className="bg-purple-600 hover:bg-purple-700 text-white h-12"
        >
          <TrendingUp className="mr-2 h-4 w-4" />
          View Retails
        </Button>
      </div>
    </div>
  );
};

export default OutletDetails;