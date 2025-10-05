import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Download } from 'lucide-react';
import axios from 'axios';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { Progress } from './ui/progress';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DataUpload = () => {
  const [uploadStatus, setUploadStatus] = useState({});
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(null);

  const dataTypes = [
    {
      id: 'enquiry',
      title: 'Enquiry Data',
      description: 'Upload enquiry listing data with customer information and sales officer details',
      icon: FileText,
      color: 'bg-blue-500'
    },
    {
      id: 'delivery',
      title: 'Delivery Data',
      description: 'Upload delivery listing data with vehicle and customer information',
      icon: FileText,
      color: 'bg-green-500'
    },
    {
      id: 'order',
      title: 'Order Data',
      description: 'Upload order listing data with vehicle specifications and customer details',
      icon: FileText,
      color: 'bg-purple-500'
    },
    {
      id: 'outlet_mapping',
      title: 'Outlet Mapping',
      description: 'Upload main outlet mapping with sub-outlets data',
      icon: FileText,
      color: 'bg-orange-500'
    },
    {
      id: 'sales_officer_mapping',
      title: 'Sales Officer Mapping',
      description: 'Upload sub-outlets mapping with sales officers',
      icon: FileText,
      color: 'bg-red-500'
    },
    {
      id: 'outlet_target',
      title: 'Outlet Targets',
      description: 'Upload target data for each outlet',
      icon: FileText,
      color: 'bg-indigo-500'
    }
  ];

  const handleFileUpload = async (file, dataType) => {
    if (!file) return;

    setLoading(true);
    setUploadStatus(prev => ({
      ...prev,
      [dataType]: { status: 'uploading', message: 'Uploading file...', progress: 0 }
    }));

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(`${API}/upload/${dataType}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadStatus(prev => ({
            ...prev,
            [dataType]: { ...prev[dataType], progress }
          }));
        },
      });

      setUploadStatus(prev => ({
        ...prev,
        [dataType]: {
          status: 'success',
          message: response.data.message,
          count: response.data.count,
          progress: 100
        }
      }));
    } catch (error) {
      setUploadStatus(prev => ({
        ...prev,
        [dataType]: {
          status: 'error',
          message: error.response?.data?.detail || 'Upload failed',
          progress: 0
        }
      }));
    }
    setLoading(false);
  };

  const handleDrop = (e, dataType) => {
    e.preventDefault();
    setDragOver(null);
    const file = e.dataTransfer.files[0];
    handleFileUpload(file, dataType);
  };

  const handleDragOver = (e, dataType) => {
    e.preventDefault();
    setDragOver(dataType);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(null);
  };

  const exportData = async () => {
    try {
      const response = await axios.get(`${API}/export/dashboard-data`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'dashboard_data.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  };

  return (
    <div className="space-y-6 animate-fadeInUp">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-white gradient-text">
            Data Management
          </h1>
          <p className="text-lg text-gray-300 mt-2">
            Upload your CSV/Excel files to populate the dashboard
          </p>
        </div>
        <Button 
          onClick={exportData}
          data-testid="export-data-btn"
          className="bg-green-600 hover:bg-green-700 text-white"
        >
          <Download className="mr-2 h-4 w-4" />
          Export Data
        </Button>
      </div>

      {/* Instructions */}
      <Alert className="glass-card border-blue-500/20 bg-blue-500/10">
        <AlertCircle className="h-4 w-4 text-blue-400" />
        <AlertDescription className="text-blue-100">
          Upload your data files in the order shown below. Ensure CSV/Excel files have the correct column headers 
          matching your original data format. The system supports both .csv and .xlsx file formats.
        </AlertDescription>
      </Alert>

      {/* Upload Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {dataTypes.map((dataType) => {
          const status = uploadStatus[dataType.id];
          const isUploading = status?.status === 'uploading';
          const isSuccess = status?.status === 'success';
          const isError = status?.status === 'error';
          const isDragOver = dragOver === dataType.id;

          return (
            <Card 
              key={dataType.id} 
              className={`glass-card border-white/10 card-hover transition-all duration-300 ${
                isDragOver ? 'border-blue-500 bg-blue-500/20' : ''
              }`}
            >
              <CardHeader>
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${dataType.color}/20`}>
                    <dataType.icon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-white text-lg">{dataType.title}</CardTitle>
                    <CardDescription className="text-gray-400 text-sm">
                      {dataType.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Upload Area */}
                <div
                  className={`upload-area p-6 text-center cursor-pointer ${
                    isDragOver ? 'dragover' : ''
                  }`}
                  onDrop={(e) => handleDrop(e, dataType.id)}
                  onDragOver={(e) => handleDragOver(e, dataType.id)}
                  onDragLeave={handleDragLeave}
                  onClick={() => document.getElementById(`file-${dataType.id}`).click()}
                >
                  <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">
                    Drop files here or click to browse
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Supports CSV and Excel files
                  </p>
                  <input
                    id={`file-${dataType.id}`}
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={(e) => handleFileUpload(e.target.files[0], dataType.id)}
                    className="hidden"
                    data-testid={`file-upload-${dataType.id}`}
                  />
                </div>

                {/* Progress Bar */}
                {isUploading && (
                  <div className="space-y-2">
                    <Progress value={status.progress} className="h-2" />
                    <p className="text-xs text-gray-400 text-center">
                      {status.progress}% uploaded
                    </p>
                  </div>
                )}

                {/* Status Messages */}
                {isSuccess && (
                  <Alert className="border-green-500/20 bg-green-500/10">
                    <CheckCircle className="h-4 w-4 text-green-400" />
                    <AlertDescription className="text-green-100">
                      {status.message} ({status.count} records)
                    </AlertDescription>
                  </Alert>
                )}

                {isError && (
                  <Alert className="border-red-500/20 bg-red-500/10">
                    <AlertCircle className="h-4 w-4 text-red-400" />
                    <AlertDescription className="text-red-100">
                      {status.message}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Data Format Information */}
      <Card className="glass-card border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Expected Data Format</CardTitle>
          <CardDescription className="text-gray-400">
            Ensure your files match these column structures
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div>
              <h4 className="font-semibold text-white mb-2">Enquiry Data Columns:</h4>
              <ul className="text-gray-300 space-y-1 text-xs">
                <li>• Dealer Group, Dealer Code, Enquiry No</li>
                <li>• Enquiry Date, Customer Name, Contact</li>
                <li>• Model, Source, Sales Officer, Status</li>
                <li>• Test Drive Given, Follow-up Details</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Order/Delivery Columns:</h4>
              <ul className="text-gray-300 space-y-1 text-xs">
                <li>• Order No, Date, Customer Details</li>
                <li>• Vehicle Model, Specifications</li>
                <li>• Delivery Status, Sales Officer</li>
                <li>• Invoice and Financial Information</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DataUpload;