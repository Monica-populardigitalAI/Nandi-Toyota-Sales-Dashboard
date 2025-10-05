from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import pandas as pd
import io
import json
from collections import defaultdict

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Pydantic Models
class EnquiryData(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    dealer_group: str
    dealer_group_code: str
    dealer_code: str
    dealer_name: str
    enquiry_no: str
    ctdms_enq_no: str
    team: str
    enquiry_date: str
    enquiry_name: str
    address: str
    pincode: str
    contact_number: str
    demand_structure: str
    purpose: str
    mode: str
    source: str
    model: str
    suffix: str
    ext_color: str
    int_color: str
    qty: int
    fuel_type: str
    competitor_model: str
    enq_age: int
    no_of_followups: int
    duration_since_not_followed: int
    test_drive_given: str
    test_drive_date: str
    last_followup_date: str
    sales_officer: str
    status: str
    reason_for_dropped: str

class DeliveryData(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    dealer_code: str
    rsbu: str
    dealer_group_code: str
    dealer_group_name: str
    party_code: str
    dealer_display_name: str
    dealer_state: str
    dealer_city: str
    order_no: str
    order_date: str
    customer_type: str
    customer_name: str
    model: str
    suffix_code: str
    suffix_description: str
    vin_nbr: str
    invoice_no: str
    invoice_date: str
    delivery_note_no: str
    delivery_date: str
    initial_likely_delivery_date: str
    last_committed_delivery_date: str
    delivery_status: str
    reason_for_deviation: str
    insurance_company_name: str
    financier_name: str
    sales_officer_name: str
    delivery_lead_time: int

class OrderData(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    dealer_code: str
    dealer_display_name: str
    order_no: str
    order_date: str
    order_status: str
    model: str
    suffix_code: str
    suffix_description: str
    ext_color_description: str
    vin_number: str
    customer_code: str
    customer_name: str
    institutional_enquiry_type: str
    institutional_group_type: str
    organization_name: str
    institutional_group_category: str
    new_organization_name: str
    team_leader: str
    sales_officer: str
    received_amount: int
    interior_color_code: str
    interior_color_name: str
    cosmos_interior_color_code: str
    enquiry_no: str
    ext_clr_cd: str
    ext_clr_dsc: str
    order_id: str

class OutletMapping(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    delivery_dealer_display_name: str
    target_outlet: str

class SalesOfficerMapping(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    so_name: str
    outlets: str

class OutletTarget(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sl_no: int
    outlets: str
    target: int

class DashboardMetrics(BaseModel):
    enquiries: int
    test_drives: int
    orders: int
    retails: int
    enquiry_td_ratio: float
    enquiry_order_ratio: float
    order_retail_ratio: float
    enquiry_retail_ratio: float

class MonthlyMetrics(BaseModel):
    month: str
    target: int
    actual: int
    enquiries: int
    test_drives: int
    orders: int
    retails: int

def parse_date(date_str):
    """Parse date string in various formats"""
    if not date_str or date_str == '':
        return None
    try:
        # Try different date formats
        formats = ['%d-%m-%Y', '%Y-%m-%d', '%m/%d/%Y', '%d/%m/%Y']
        for fmt in formats:
            try:
                return datetime.strptime(date_str, fmt).strftime('%Y-%m-%d')
            except ValueError:
                continue
        return date_str
    except:
        return None

def process_csv_data(df, data_type):
    """Process uploaded CSV data and return list of dicts"""
    # Clean column names
    df.columns = df.columns.str.strip().str.lower().str.replace(' ', '_').str.replace('.', '').str.replace('-', '_')
    
    # Convert to dict and handle NaN values
    records = df.fillna('').to_dict('records')
    
    for record in records:
        # Convert numeric fields
        for key, value in record.items():
            if isinstance(value, (int, float)) and pd.isna(value):
                record[key] = 0
            elif isinstance(value, str):
                record[key] = value.strip()
    
    return records

@api_router.post("/upload/{data_type}")
async def upload_data(data_type: str, file: UploadFile = File(...)):
    """Upload CSV or Excel files for different data types"""
    try:
        contents = await file.read()
        
        if file.filename.endswith('.xlsx'):
            df = pd.read_excel(io.BytesIO(contents))
        elif file.filename.endswith('.csv'):
            df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format")
        
        records = process_csv_data(df, data_type)
        
        # Clear existing data for this type
        collection_name = f"{data_type}_data"
        await db[collection_name].delete_many({})
        
        # Insert new data
        if records:
            await db[collection_name].insert_many(records)
        
        return {"message": f"Successfully uploaded {len(records)} {data_type} records", "count": len(records)}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing file: {str(e)}")

@api_router.get("/dashboard/overview")
async def get_dashboard_overview(
    year: Optional[int] = Query(2025),
    month: Optional[int] = Query(None)
):
    """Get dashboard overview data"""
    try:
        # Build date filter
        date_filter = {}
        if year:
            if month:
                date_filter = {
                    "$expr": {
                        "$and": [
                            {"$eq": [{"$year": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, year]},
                            {"$eq": [{"$month": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, month]}
                        ]
                    }
                }
            else:
                date_filter = {
                    "$expr": {
                        "$eq": [{"$year": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, year]
                    }
                }
        
        # Get enquiry data
        enquiries = await db.enquiry_data.find(date_filter).to_list(length=None)
        orders = await db.order_data.find().to_list(length=None)
        deliveries = await db.delivery_data.find().to_list(length=None)
        
        # Calculate metrics
        total_enquiries = len(enquiries)
        total_test_drives = len([e for e in enquiries if e.get('test_drive_given', '').lower() == 'yes'])
        total_orders = len(orders)
        total_retails = len([d for d in deliveries if d.get('delivery_status', '').lower() == 'ontime'])
        
        # Calculate ratios
        enquiry_td_ratio = (total_test_drives / total_enquiries * 100) if total_enquiries > 0 else 0
        enquiry_order_ratio = (total_orders / total_enquiries * 100) if total_enquiries > 0 else 0
        order_retail_ratio = (total_retails / total_orders * 100) if total_orders > 0 else 0
        enquiry_retail_ratio = (total_retails / total_enquiries * 100) if total_enquiries > 0 else 0
        
        return {
            "enquiries": total_enquiries,
            "test_drives": total_test_drives,
            "orders": total_orders,
            "retails": total_retails,
            "enquiry_td_ratio": round(enquiry_td_ratio, 2),
            "enquiry_order_ratio": round(enquiry_order_ratio, 2),
            "order_retail_ratio": round(order_retail_ratio, 2),
            "enquiry_retail_ratio": round(enquiry_retail_ratio, 2)
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting overview: {str(e)}")

@api_router.get("/dashboard/monthly-performance")
async def get_monthly_performance(year: int = Query(2025)):
    """Get monthly performance data"""
    try:
        monthly_data = []
        
        # Get outlet targets
        outlet_targets = await db.outlet_target_data.find().to_list(length=None)
        total_target = sum([t.get('target', 0) for t in outlet_targets])
        
        for month in range(1, 13):
            date_filter = {
                "$expr": {
                    "$and": [
                        {"$eq": [{"$year": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, year]},
                        {"$eq": [{"$month": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, month]}
                    ]
                }
            }
            
            enquiries = await db.enquiry_data.find(date_filter).to_list(length=None)
            orders = await db.order_data.find(date_filter).to_list(length=None)
            deliveries = await db.delivery_data.find(date_filter).to_list(length=None)
            
            total_enquiries = len(enquiries)
            total_test_drives = len([e for e in enquiries if e.get('test_drive_given', '').lower() == 'yes'])
            total_orders = len(orders)
            total_retails = len([d for d in deliveries if d.get('delivery_status', '').lower() == 'ontime'])
            
            monthly_data.append({
                "month": f"{year}-{month:02d}",
                "target": total_target // 12,  # Distribute annual target across months
                "actual": total_retails,
                "enquiries": total_enquiries,
                "test_drives": total_test_drives,
                "orders": total_orders,
                "retails": total_retails
            })
        
        return monthly_data
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting monthly performance: {str(e)}")

@api_router.get("/dashboard/outlet-performance")
async def get_outlet_performance(
    year: int = Query(2025),
    month: int = Query(1)
):
    """Get outlet-wise performance data"""
    try:
        # Get outlet mappings and targets
        outlet_mappings = await db.outlet_mapping_data.find().to_list(length=None)
        outlet_targets = await db.outlet_target_data.find().to_list(length=None)
        
        # Create mapping dictionaries
        dealer_to_outlet = {m['delivery_dealer_display_name']: m['target_outlet'] for m in outlet_mappings}
        outlet_target_map = {t['outlets']: t['target'] for t in outlet_targets}
        
        date_filter = {
            "$expr": {
                "$and": [
                    {"$eq": [{"$year": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, year]},
                    {"$eq": [{"$month": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, month]}
                ]
            }
        }
        
        enquiries = await db.enquiry_data.find(date_filter).to_list(length=None)
        orders = await db.order_data.find(date_filter).to_list(length=None)
        deliveries = await db.delivery_data.find(date_filter).to_list(length=None)
        
        # Group by outlet
        outlet_data = defaultdict(lambda: {
            "outlet": "",
            "target": 0,
            "actual": 0,
            "enquiries": 0,
            "test_drives": 0,
            "orders": 0,
            "retails": 0
        })
        
        # Process enquiries
        for enquiry in enquiries:
            dealer_name = enquiry.get('dealer_name', '')
            outlet = dealer_to_outlet.get(dealer_name, 'Unknown')
            outlet_data[outlet]["outlet"] = outlet
            outlet_data[outlet]["enquiries"] += 1
            if enquiry.get('test_drive_given', '').lower() == 'yes':
                outlet_data[outlet]["test_drives"] += 1
        
        # Process orders
        for order in orders:
            dealer_name = order.get('dealer_display_name', '')
            outlet = dealer_to_outlet.get(dealer_name, 'Unknown')
            outlet_data[outlet]["orders"] += 1
        
        # Process deliveries
        for delivery in deliveries:
            dealer_name = delivery.get('dealer_display_name', '')
            outlet = dealer_to_outlet.get(dealer_name, 'Unknown')
            if delivery.get('delivery_status', '').lower() == 'ontime':
                outlet_data[outlet]["retails"] += 1
        
        # Add targets
        for outlet in outlet_data:
            outlet_data[outlet]["target"] = outlet_target_map.get(outlet, 0)
            outlet_data[outlet]["actual"] = outlet_data[outlet]["retails"]
        
        return list(outlet_data.values())
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting outlet performance: {str(e)}")

@api_router.get("/dashboard/outlet-details/{outlet}")
async def get_outlet_details(
    outlet: str,
    year: int = Query(2025),
    month: int = Query(1)
):
    """Get detailed metrics for a specific outlet"""
    try:
        # Get outlet mappings
        outlet_mappings = await db.outlet_mapping_data.find().to_list(length=None)
        dealer_names = [m['delivery_dealer_display_name'] for m in outlet_mappings if m['target_outlet'] == outlet]
        
        date_filter = {
            "$and": [
                {"dealer_name": {"$in": dealer_names}},
                {
                    "$expr": {
                        "$and": [
                            {"$eq": [{"$year": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, year]},
                            {"$eq": [{"$month": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, month]}
                        ]
                    }
                }
            ]
        }
        
        enquiries = await db.enquiry_data.find(date_filter).to_list(length=None)
        
        # Calculate metrics
        total_enquiries = len(enquiries)
        total_test_drives = len([e for e in enquiries if e.get('test_drive_given', '').lower() == 'yes'])
        
        # Get corresponding orders and deliveries (simplified matching)
        orders = await db.order_data.find({"dealer_display_name": {"$in": dealer_names}}).to_list(length=None)
        deliveries = await db.delivery_data.find({"dealer_display_name": {"$in": dealer_names}}).to_list(length=None)
        
        total_orders = len(orders)
        total_retails = len([d for d in deliveries if d.get('delivery_status', '').lower() == 'ontime'])
        
        # Calculate conversion ratios
        enquiry_td_ratio = (total_test_drives / total_enquiries * 100) if total_enquiries > 0 else 0
        enquiry_order_ratio = (total_orders / total_enquiries * 100) if total_enquiries > 0 else 0
        order_retail_ratio = (total_retails / total_orders * 100) if total_orders > 0 else 0
        enquiry_retail_ratio = (total_retails / total_enquiries * 100) if total_enquiries > 0 else 0
        
        return {
            "outlet": outlet,
            "enquiries": total_enquiries,
            "test_drives": total_test_drives,
            "orders": total_orders,
            "retails": total_retails,
            "enquiry_td_ratio": round(enquiry_td_ratio, 2),
            "enquiry_order_ratio": round(enquiry_order_ratio, 2),
            "order_retail_ratio": round(order_retail_ratio, 2),
            "enquiry_retail_ratio": round(enquiry_retail_ratio, 2)
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting outlet details: {str(e)}")

@api_router.get("/dashboard/drill-down/{outlet}/{metric}")
async def get_drill_down_data(
    outlet: str,
    metric: str,
    breakdown_by: str = Query("sales_officer"),  # sales_officer, model, source
    year: int = Query(2025),
    month: int = Query(1)
):
    """Get drill-down data for specific outlet and metric"""
    try:
        # Get outlet mappings
        outlet_mappings = await db.outlet_mapping_data.find().to_list(length=None)
        dealer_names = [m['delivery_dealer_display_name'] for m in outlet_mappings if m['target_outlet'] == outlet]
        
        date_filter = {
            "$and": [
                {"dealer_name": {"$in": dealer_names}},
                {
                    "$expr": {
                        "$and": [
                            {"$eq": [{"$year": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, year]},
                            {"$eq": [{"$month": {"$dateFromString": {"dateString": "$enquiry_date", "onError": None}}}, month]}
                        ]
                    }
                }
            ]
        }
        
        enquiries = await db.enquiry_data.find(date_filter).to_list(length=None)
        
        # Group data by breakdown_by field
        grouped_data = defaultdict(lambda: {
            "name": "",
            "enquiries": 0,
            "test_drives": 0,
            "orders": 0,
            "retails": 0
        })
        
        for enquiry in enquiries:
            key = enquiry.get(breakdown_by, 'Unknown')
            grouped_data[key]["name"] = key
            grouped_data[key]["enquiries"] += 1
            if enquiry.get('test_drive_given', '').lower() == 'yes':
                grouped_data[key]["test_drives"] += 1
        
        # Add conversion ratios
        result = []
        for key, data in grouped_data.items():
            enquiry_count = data["enquiries"]
            td_count = data["test_drives"]
            
            conversion_ratio = (td_count / enquiry_count * 100) if enquiry_count > 0 else 0
            
            result.append({
                "name": key,
                "value": enquiry_count if metric == "enquiries" else td_count,
                "enquiries": enquiry_count,
                "test_drives": td_count,
                "conversion_ratio": round(conversion_ratio, 2)
            })
        
        return sorted(result, key=lambda x: x["value"], reverse=True)
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting drill-down data: {str(e)}")

@api_router.get("/export/dashboard-data")
async def export_dashboard_data():
    """Export dashboard data as Excel file"""
    try:
        # Get all data
        enquiries = await db.enquiry_data.find().to_list(length=None)
        orders = await db.order_data.find().to_list(length=None)
        deliveries = await db.delivery_data.find().to_list(length=None)
        
        # Create Excel file
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            if enquiries:
                pd.DataFrame(enquiries).to_excel(writer, sheet_name='Enquiries', index=False)
            if orders:
                pd.DataFrame(orders).to_excel(writer, sheet_name='Orders', index=False)
            if deliveries:
                pd.DataFrame(deliveries).to_excel(writer, sheet_name='Deliveries', index=False)
        
        output.seek(0)
        
        return StreamingResponse(
            io.BytesIO(output.read()),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=dashboard_data.xlsx"}
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error exporting data: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()