import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Calendar, TrendingUp, Users, Car, Target, ArrowRight } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const Dashboard = () => {
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = useState(2025);
  const [overview, setOverview] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [selectedYear]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [overviewRes, monthlyRes] = await Promise.all([
        axios.get(`${API}/dashboard/overview?year=${selectedYear}`),
        axios.get(`${API}/dashboard/monthly-performance?year=${selectedYear}`)
      ]);

      setOverview(overviewRes.data);
      setMonthlyData(monthlyRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
    setLoading(false);
  };

  const handleMonthClick = (month) => {
    const monthNum = parseInt(month.split('-')[1]);
    navigate(`/outlet/${selectedYear}/${monthNum}`);
  };

  const metricsCards = overview ? [
    {
      title: 'YTD Enquiries',
      value: overview.enquiries.toLocaleString(),
      icon: Users,
      color: 'bg-blue-500',
      change: '+12%'
    },
    {
      title: 'YTD Orders',
      value: overview.orders.toLocaleString(),
      icon: Car,
      color: 'bg-green-500',
      change: '+8%'
    },
    {
      title: 'YTD Retails',
      value: overview.retails.toLocaleString(),
      icon: Target,
      color: 'bg-purple-500',
      change: '+15%'
    },
    {
      title: 'Test Drive Conversion',
      value: `${overview.enquiry_td_ratio}%`,
      icon: TrendingUp,
      color: 'bg-orange-500',
      change: '+3%'
    }
  ] : [];

  const conversionData = overview ? [
    { name: 'Enquiry → TD', value: overview.enquiry_td_ratio },
    { name: 'Enquiry → Order', value: overview.enquiry_order_ratio },
    { name: 'Order → Retail', value: overview.order_retail_ratio },
    { name: 'Enquiry → Retail', value: overview.enquiry_retail_ratio }
  ] : [];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">Sales Dashboard</h1>
          <div className="animate-pulse h-10 bg-white/10 rounded-lg w-32"></div>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-32 bg-white/10 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeInUp">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-white gradient-text">
            Sales Performance Dashboard
          </h1>
          <p className="text-lg text-gray-300 mt-2">
            Toyota Dealership Analytics - {selectedYear}
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
            <SelectTrigger className="w-32 bg-white/10 border-white/20 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {metricsCards.map((metric, index) => (
          <Card key={`metric-${index}-${metric.title}`} data-testid={`metric-${metric.title.toLowerCase().replace(/\s+/g, '-')}`} className="glass-card border-white/10 card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-gray-300">{metric.title}</div>
                  <div className="text-3xl font-bold text-white">{metric.value}</div>
                  <div className="text-sm text-green-400 flex items-center mt-1">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    {metric.change}
                  </div>
                </div>
                <div className={`p-3 rounded-full ${metric.color}/20`}>
                  <metric.icon className={`h-6 w-6 text-white`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Performance Chart */}
        <Card className="glass-card border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Calendar className="h-5 w-5 mr-2" />
              Monthly Retail Performance
            </CardTitle>
            <CardDescription className="text-gray-400">
              Click on any month to view outlet-wise performance
            </CardDescription>
          </CardHeader>
          <CardContent>
            {monthlyData && monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis 
                    dataKey="month" 
                    stroke="#9ca3af"
                    fontSize={12}
                    tickFormatter={(value) => {
                      try {
                        const month = new Date(value + '-01').toLocaleDateString('en', { month: 'short' });
                        return month;
                      } catch {
                        return value;
                      }
                    }}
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
                    onClick={(data) => handleMonthClick(data.month)}
                    style={{ cursor: 'pointer' }}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-400">
                <div className="text-center">
                  <BarChart className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No data available</p>
                  <p className="text-sm">Upload data to see charts</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Conversion Ratios Chart */}
        <Card className="glass-card border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <TrendingUp className="h-5 w-5 mr-2" />
              Conversion Ratios
            </CardTitle>
            <CardDescription className="text-gray-400">
              Overall funnel performance metrics
            </CardDescription>
          </CardHeader>
          <CardContent>
            {conversionData && conversionData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={conversionData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}%`}
                  >
                    {conversionData.map((entry, index) => (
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
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-400">
                <div className="text-center">
                  <TrendingUp className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No conversion data</p>
                  <p className="text-sm">Upload data to see metrics</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="glass-card border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Quick Actions</CardTitle>
          <CardDescription className="text-gray-400">
            Navigate to detailed views and data management
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button 
              onClick={() => navigate('/upload')}
              data-testid="upload-data-btn"
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Upload Data
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button 
              onClick={() => navigate(`/outlet/${selectedYear}/1`)}
              data-testid="view-outlets-btn"
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              View Outlets
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;