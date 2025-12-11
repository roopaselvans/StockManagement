# Stock Maintenance Web Application

A full-stack stock management system for tracking raw materials, packaging materials, finished goods, and custom items. Features include stock verification, take-out operations, movement tracking, automated notifications, and comprehensive reporting.

## Features

- **User Management**: Admin interface to Add, Edit, and Delete staff users
- **Material Management**: Full CRUD operations with categories (Raw, Packaging, Finished, Other)
- **Take-Out Stock**: Daily operations with validation and automatic stock updates
- **Stock Verification**: Staff verification with text-based signature and discrepancy tracking
- **Stock Movements**: Complete history of all stock movements (in/out/adjustment)
- **Reports & Summaries**: 
  - Available stock report
  - Low stock report
  - Out of stock report
  - Purchase value summary (in ₹ INR)
  - Sales reports (daily/weekly/monthly)
  - Verification reports
  - Movement history
  - CSV and PDF export
- **Notifications**: Automated smart alerts (auto-resolve on restock)
- **Excel Import**: Bulk import materials from Excel files

## Technology Stack

- **Frontend**: Vanilla HTML/CSS/JavaScript (no build step required)
- **Backend**: Node.js with Express
- **Database**: SQLite
- **Authentication**: JWT tokens
- **File Processing**: xlsx for Excel parsing, PDFKit for PDF generation

## Project Structure

```
wk2/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js          # SQLite connection
│   │   ├── models/                  # Data models
│   │   ├── routes/                  # API routes
│   │   ├── middleware/              # Auth & error handling
│   │   ├── utils/                   # Utilities (Excel, PDF)
│   │   ├── migrations/              # Database schema
│   │   └── server.js                # Express server
│   └── package.json
├── frontend/
│   ├── index.html                   # Login page
│   ├── dashboard.html               # Main dashboard
│   ├── materials/                   # Material pages
│   ├── verifications/               # Verification page
│   ├── transactions.html            # Transaction History
│   ├── reports/                     # Reports page
│   ├── users.html                   # User Management
│   ├── css/                         # Stylesheets
│   └── js/                          # JavaScript modules
├── uploads/                         # Excel uploads directory
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Install backend dependencies**:
   ```bash
   cd backend
   npm install
   ```

2. **Create environment file**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and set your configuration:
   ```
   PORT=3000
   JWT_SECRET=your-secret-key-change-in-production
   JWT_EXPIRES_IN=24h
   DB_PATH=./database.sqlite
   UPLOAD_DIR=./uploads
   ```

3. **Initialize database**:
   ```bash
   npm run init-db
   ```
   
   This will:
   - Create the database schema
   - Create a default admin user:
     - Username: `admin`
     - Password: `admin123`

4. **Start the backend server**:
   ```bash
   npm start
   ```
   
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

5. **Access the application**:
   - Open your browser and navigate to: `http://localhost:3000`
   - Login with the default admin credentials

## Usage

### Default Login Credentials

- **Admin**: 
  - Username: `admin`
  - Password: `admin123`

### User Management (Admin Only)

1. Click "Users" in the Dashboard header
2. **Add User**: Click "Add User", enter details and role (Admin/Staff)
3. **Manage**: Edit or Delete existing users

### Material Management

1. **Add Material**: Click specific buttons ("Add Raw Material", "Add Packaging", "Add Other", etc.)
2. **View Materials**: Browse the materials list (`frontend/materials/list.html`)
3. **View Details**: Click on a material name
4. **Take-Out Stock**: 
   - Click "Take Out" button (List or Detail view)
   - Enter quantity and purpose
5. **Receive Stock**: (Admin only) Click "Receive" button

### Stock Verification

1. Navigate to "Verify Stock" page
2. Select material
3. Enter verified quantity
4. Provide employee details
5. **Signature**: Type name in the signature field
6. Submit - Discrepancies are automatically logged

### Transaction History

1. Click "Transactions" link
2. View all stock movements
3. Filter by type or date
4. Export as CSV

### Reports

1. Navigate to "Reports" page
2. Select report type (Values in INR)
3. Generate and Export (CSV/PDF)

### Excel Import

1. Login as admin
2. Go to Dashboard
3. Click "Import Excel" button
4. Select Excel file
5. System will parse and import materials
6. Creates initial stock movements for opening balances

**Excel File Format**:
The system attempts to auto-detect columns. Supported column names include:
- Name: "name", "material", "item", "product"
- Category: "category", "type"
- Unit: "unit", "uom"
- Stock: "stock", "quantity", "balance", "current stock"
- Min Threshold: "min", "minimum", "threshold"
- Price: "price", "cost", "purchase price"

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/register` - Register new user (admin only)

### Materials
- `GET /api/materials` - List materials (with filters)
- `GET /api/materials/:id` - Get material details
- `POST /api/materials` - Create material (admin)
- `PUT /api/materials/:id` - Update material (admin)
- `DELETE /api/materials/:id` - Delete material (admin)
- `POST /api/materials/:id/take-out` - Take out stock
- `GET /api/materials/:id/movements` - Get movement history
- `POST /api/materials/:id/movement` - Create manual movement (admin)
- `POST /api/materials/import` - Import from Excel (admin)

### Verifications
- `POST /api/verifications` - Create verification
- `GET /api/verifications` - List verifications

### Reports
- `GET /api/reports/available-stock` - Available stock report
- `GET /api/reports/low-stock` - Low stock report
- `GET /api/reports/out-of-stock` - Out of stock report
- `GET /api/reports/purchase-value` - Purchase value summary
- `GET /api/reports/sales` - Sales report
- `GET /api/reports/verifications` - Verification report
- `GET /api/reports/movements` - Movement history

All report endpoints support `?format=csv` or `?format=pdf` for export.

### Notifications
- `GET /api/notifications` - Get notifications
- `GET /api/notifications/unread-count` - Get unread count
- `PUT /api/notifications/:id/read` - Mark as read

## Error Handling

The system includes comprehensive error handling:

- **400**: Bad Request - Invalid input
- **401**: Unauthorized - Missing or invalid token
- **403**: Forbidden - Insufficient permissions
- **404**: Not Found - Resource not found
- **409**: Conflict - Business rule violation (e.g., insufficient stock)
- **500**: Internal Server Error

Frontend displays user-friendly error messages via toast notifications and modals.

## Take-Out Stock Feature

The take-out stock feature includes:

1. **Validation**: Checks if requested quantity is available
2. **Error Handling**: Returns 409 error if quantity exceeds stock
3. **Automatic Updates**: Updates current balance immediately
4. **Movement Recording**: Creates movement record with type "out" and reason "daily_operation"
5. **Notification Triggers**: 
   - Low stock alert if balance <= minimum threshold
   - Out of stock alert if balance reaches zero
6. **Real-time UI Updates**: Frontend updates immediately after successful take-out

## Database Schema

- **users**: User accounts with roles
- **materials**: Material information with soft delete
- **movements**: All stock movements (in/out/adjustment)
- **verifications**: Stock verification records with signatures
- **notifications**: System notifications for low/out of stock

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Role-based access control
- Input validation
- SQL injection protection (parameterized queries)

## Future Improvements

- Email notifications (stub ready)
- WebSocket for real-time updates
- Advanced analytics dashboard
- Barcode scanning
- Multi-warehouse support
- Enhanced audit logging
- Mobile app support

## Troubleshooting

### Database Issues
- Ensure SQLite is properly installed
- Check file permissions for database file
- Run `npm run init-db` to recreate schema

### Port Already in Use
- Change PORT in `.env` file
- Update API_BASE_URL in `frontend/js/api.js` if needed

### Import Issues
- Ensure Excel file is in .xlsx or .xls format
- Check column names match expected format
- Review import results for errors

## License

ISC

## Support

For issues or questions, please refer to the codebase documentation or create an issue in the project repository.

