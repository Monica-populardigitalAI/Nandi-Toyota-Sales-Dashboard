#!/usr/bin/env python3

import requests
import sys
import json
import io
from datetime import datetime
import tempfile
import pandas as pd

class ToyotaDashboardAPITester:
    def __init__(self, base_url="https://auto-sales-metrics.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, message="", response_data=None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}: PASSED - {message}")
        else:
            print(f"❌ {name}: FAILED - {message}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "message": message,
            "response_data": response_data
        })

    def run_test(self, name, method, endpoint, expected_status=200, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {}
        
        if not files:
            headers['Content-Type'] = 'application/json'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, timeout=30)
                else:
                    response = requests.post(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json() if response.content else {}
                    self.log_test(name, True, f"Status: {response.status_code}", response_data)
                    return True, response_data
                except:
                    self.log_test(name, True, f"Status: {response.status_code} (Non-JSON response)")
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json().get('detail', '')
                    if error_detail:
                        error_msg += f" - {error_detail}"
                except:
                    pass
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def create_sample_csv(self, data_type):
        """Create sample CSV data for testing uploads"""
        sample_data = {
            'enquiry': {
                'dealer_group': ['Group A', 'Group B'],
                'dealer_group_code': ['GA', 'GB'],
                'dealer_code': ['D001', 'D002'],
                'dealer_name': ['Dealer One', 'Dealer Two'],
                'enquiry_no': ['ENQ001', 'ENQ002'],
                'ctdms_enq_no': ['CTDMS001', 'CTDMS002'],
                'team': ['Team A', 'Team B'],
                'enquiry_date': ['2025-01-15', '2025-01-16'],
                'enquiry_name': ['John Doe', 'Jane Smith'],
                'address': ['123 Main St', '456 Oak Ave'],
                'pincode': ['12345', '67890'],
                'contact_number': ['1234567890', '0987654321'],
                'demand_structure': ['Individual', 'Corporate'],
                'purpose': ['Personal', 'Business'],
                'mode': ['Online', 'Offline'],
                'source': ['Website', 'Referral'],
                'model': ['Camry', 'Corolla'],
                'suffix': ['LE', 'SE'],
                'ext_color': ['White', 'Black'],
                'int_color': ['Black', 'Beige'],
                'qty': [1, 1],
                'fuel_type': ['Petrol', 'Hybrid'],
                'competitor_model': ['Honda Accord', 'Nissan Altima'],
                'enq_age': [5, 10],
                'no_of_followups': [2, 3],
                'duration_since_not_followed': [1, 2],
                'test_drive_given': ['Yes', 'No'],
                'test_drive_date': ['2025-01-20', ''],
                'last_followup_date': ['2025-01-18', '2025-01-17'],
                'sales_officer': ['Officer A', 'Officer B'],
                'status': ['Active', 'Converted'],
                'reason_for_dropped': ['', 'Price']
            },
            'delivery': {
                'dealer_code': ['D001', 'D002'],
                'rsbu': ['RSBU1', 'RSBU2'],
                'dealer_group_code': ['GA', 'GB'],
                'dealer_group_name': ['Group A', 'Group B'],
                'party_code': ['P001', 'P002'],
                'dealer_display_name': ['Dealer One', 'Dealer Two'],
                'dealer_state': ['State A', 'State B'],
                'dealer_city': ['City A', 'City B'],
                'order_no': ['ORD001', 'ORD002'],
                'order_date': ['2025-01-10', '2025-01-11'],
                'customer_type': ['Individual', 'Corporate'],
                'customer_name': ['John Doe', 'Jane Smith'],
                'model': ['Camry', 'Corolla'],
                'suffix_code': ['LE', 'SE'],
                'suffix_description': ['LE Trim', 'SE Trim'],
                'vin_nbr': ['VIN001', 'VIN002'],
                'invoice_no': ['INV001', 'INV002'],
                'invoice_date': ['2025-01-15', '2025-01-16'],
                'delivery_note_no': ['DN001', 'DN002'],
                'delivery_date': ['2025-01-20', '2025-01-21'],
                'initial_likely_delivery_date': ['2025-01-18', '2025-01-19'],
                'last_committed_delivery_date': ['2025-01-20', '2025-01-21'],
                'delivery_status': ['OnTime', 'Delayed'],
                'reason_for_deviation': ['', 'Parts Shortage'],
                'insurance_company_name': ['Insurance A', 'Insurance B'],
                'financier_name': ['Bank A', 'Bank B'],
                'sales_officer_name': ['Officer A', 'Officer B'],
                'delivery_lead_time': [10, 12]
            },
            'order': {
                'dealer_code': ['D001', 'D002'],
                'dealer_display_name': ['Dealer One', 'Dealer Two'],
                'order_no': ['ORD001', 'ORD002'],
                'order_date': ['2025-01-10', '2025-01-11'],
                'order_status': ['Confirmed', 'Processing'],
                'model': ['Camry', 'Corolla'],
                'suffix_code': ['LE', 'SE'],
                'suffix_description': ['LE Trim', 'SE Trim'],
                'ext_color_description': ['Pearl White', 'Midnight Black'],
                'vin_number': ['VIN001', 'VIN002'],
                'customer_code': ['C001', 'C002'],
                'customer_name': ['John Doe', 'Jane Smith'],
                'institutional_enquiry_type': ['Individual', 'Corporate'],
                'institutional_group_type': ['', 'Fleet'],
                'organization_name': ['', 'ABC Corp'],
                'institutional_group_category': ['', 'Large'],
                'new_organization_name': ['', 'ABC Corporation'],
                'team_leader': ['Leader A', 'Leader B'],
                'sales_officer': ['Officer A', 'Officer B'],
                'received_amount': [50000, 75000],
                'interior_color_code': ['IC001', 'IC002'],
                'interior_color_name': ['Black', 'Beige'],
                'cosmos_interior_color_code': ['CIC001', 'CIC002'],
                'enquiry_no': ['ENQ001', 'ENQ002'],
                'ext_clr_cd': ['EC001', 'EC002'],
                'ext_clr_dsc': ['Pearl White', 'Midnight Black'],
                'order_id': ['OID001', 'OID002']
            },
            'outlet_mapping': {
                'delivery_dealer_display_name': ['Dealer One', 'Dealer Two'],
                'target_outlet': ['Outlet A', 'Outlet B']
            },
            'sales_officer_mapping': {
                'so_name': ['Officer A', 'Officer B'],
                'outlets': ['Outlet A', 'Outlet B']
            },
            'outlet_target': {
                'sl_no': [1, 2],
                'outlets': ['Outlet A', 'Outlet B'],
                'target': [100, 150]
            }
        }
        
        if data_type in sample_data:
            df = pd.DataFrame(sample_data[data_type])
            return df.to_csv(index=False)
        return None

    def test_file_upload(self, data_type):
        """Test file upload for a specific data type"""
        csv_content = self.create_sample_csv(data_type)
        if not csv_content:
            self.log_test(f"Upload {data_type}", False, "No sample data available")
            return False

        # Create a temporary file-like object
        csv_file = io.StringIO(csv_content)
        files = {'file': (f'{data_type}_test.csv', csv_file.getvalue(), 'text/csv')}
        
        success, response_data = self.run_test(
            f"Upload {data_type} data",
            "POST",
            f"upload/{data_type}",
            expected_status=200,
            files=files
        )
        return success

    def test_dashboard_endpoints(self):
        """Test all dashboard API endpoints"""
        print("\n🔍 Testing Dashboard API Endpoints...")
        
        # Test overview endpoint
        self.run_test(
            "Dashboard Overview (default)",
            "GET",
            "dashboard/overview"
        )
        
        # Test overview with year parameter
        self.run_test(
            "Dashboard Overview (year 2025)",
            "GET",
            "dashboard/overview?year=2025"
        )
        
        # Test overview with year and month
        self.run_test(
            "Dashboard Overview (Jan 2025)",
            "GET",
            "dashboard/overview?year=2025&month=1"
        )
        
        # Test monthly performance
        self.run_test(
            "Monthly Performance (2025)",
            "GET",
            "dashboard/monthly-performance?year=2025"
        )
        
        # Test outlet performance
        self.run_test(
            "Outlet Performance (Jan 2025)",
            "GET",
            "dashboard/outlet-performance?year=2025&month=1"
        )

    def test_data_uploads(self):
        """Test all data upload endpoints"""
        print("\n📤 Testing Data Upload Endpoints...")
        
        data_types = ['enquiry', 'delivery', 'order', 'outlet_mapping', 'sales_officer_mapping', 'outlet_target']
        
        for data_type in data_types:
            self.test_file_upload(data_type)

    def test_drill_down_endpoints(self):
        """Test drill-down endpoints (after uploading some data)"""
        print("\n🔍 Testing Drill-down Endpoints...")
        
        # Test outlet details (may return empty data if no uploads)
        self.run_test(
            "Outlet Details",
            "GET",
            "dashboard/outlet-details/Outlet%20A?year=2025&month=1"
        )
        
        # Test drill-down data
        self.run_test(
            "Drill-down Data",
            "GET",
            "dashboard/drill-down/Outlet%20A/enquiries?breakdown_by=sales_officer&year=2025&month=1"
        )

    def test_export_functionality(self):
        """Test export functionality"""
        print("\n📥 Testing Export Functionality...")
        
        try:
            response = requests.get(f"{self.api_url}/export/dashboard-data", timeout=30)
            if response.status_code == 200:
                # Check if it's actually an Excel file
                content_type = response.headers.get('content-type', '')
                if 'spreadsheet' in content_type or 'excel' in content_type:
                    self.log_test("Export Dashboard Data", True, f"Excel file exported successfully ({len(response.content)} bytes)")
                else:
                    self.log_test("Export Dashboard Data", True, f"File exported but content-type: {content_type}")
            else:
                self.log_test("Export Dashboard Data", False, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("Export Dashboard Data", False, f"Exception: {str(e)}")

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Toyota Dashboard API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test basic dashboard endpoints first
        self.test_dashboard_endpoints()
        
        # Test data uploads
        self.test_data_uploads()
        
        # Test drill-down endpoints
        self.test_drill_down_endpoints()
        
        # Test export functionality
        self.test_export_functionality()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return 1

def main():
    tester = ToyotaDashboardAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())