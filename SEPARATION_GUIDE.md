# AVRAS - Admin vs Vendor Separation Guide

## 📋 Overview

The application has been restructured to clearly separate **Admin-only** features from **Vendor/Public** features. This ensures proper access control and a better user experience for each user type.

## 🔐 Access Levels

### **Vendor/Public Access** (`/`)
- **Vendor Dashboard** - View own vendor information and risk score
- **Vendors List** - Public listing of all vendors (read-only)
- **Register Vendor** - New vendor registration form
- **My Documents** - Upload and view own documents
- **Access Control** - Check own access permissions
- **My Audit Logs** - View own audit trail

### **Admin Access** (`/admin`)
- **Admin Dashboard** - Overview statistics and quick actions
- **Vendor Management** - Full CRUD operations on all vendors
- **Document Verification** - Review and verify vendor documents
- **Risk Analysis** - Comprehensive risk analytics
- **System Settings** - Configure system parameters

## 📁 File Structure

### Vendor/Public Components
```
frontend/src/components/
├── VendorApp.js              # Main vendor/public app wrapper
├── VendorDashboard.js        # Vendor's personal dashboard
├── VendorDocuments.js        # Vendor document upload/status
├── VendorAccess.js           # Vendor access control check
├── VendorLogs.js             # Vendor's own audit logs
├── VendorList.js             # Public vendor listing
└── VendorRegistration.js     # New vendor registration
```

### Admin Components
```
frontend/src/components/
├── AdminApp.js               # Main admin app wrapper
├── AdminDashboard.js         # Admin main dashboard
├── AdminVendorManagement.js  # Vendor CRUD interface
├── AdminVerification.js      # Document verification panel
├── AdminRiskDashboard.js     # Risk analytics
├── AdminSettings.js          # System configuration
└── Login.js                  # Admin login page
```

### Shared Components
```
frontend/src/components/
├── AccessControl.js          # Used by vendors (their own access)
└── AuditLogs.js             # Used by vendors (their own logs)
```

## 🚀 How It Works

### Routing Logic

The main `App.js` handles routing:

1. **Default Route (`/`)** → Shows `VendorApp` (public/vendor view)
2. **Admin Route (`/admin`)** → Shows `Login` if not authenticated, or `AdminApp` if authenticated
3. **Authentication** → Uses localStorage to track admin login status

### Vendor App Features

**VendorApp.js** provides:
- Dashboard with personal vendor information
- Public vendor listing
- Registration form
- Document upload and status tracking
- Access control checking
- Personal audit logs

### Admin App Features

**AdminApp.js** (wraps AdminDashboard) provides:
- Complete vendor management
- Document verification workflow
- Risk analysis and reporting
- System configuration
- All administrative functions

## 🔑 Authentication

### Admin Authentication
- **Route:** `/admin`
- **Login:** Username: `admin`, Password: `admin123`
- **Storage:** localStorage (`isAdmin: 'true'`)
- **Session:** Persists until logout

### Vendor Access
- **No authentication required** for public features
- **Vendor ID** stored in localStorage for personalized views
- **Vendor-specific data** filtered by vendor ID

## 📊 Component Mapping

| Feature | Vendor View | Admin View |
|---------|------------|------------|
| Dashboard | VendorDashboard (own data) | AdminDashboard (all stats) |
| Vendor List | VendorList (read-only) | AdminVendorManagement (full CRUD) |
| Documents | VendorDocuments (upload own) | AdminVerification (verify all) |
| Access Control | VendorAccess (check own) | N/A (admin has full access) |
| Audit Logs | VendorLogs (own logs) | AuditLogs (all logs) |
| Risk Analysis | N/A | AdminRiskDashboard |
| Settings | N/A | AdminSettings |
| Registration | VendorRegistration | N/A |

## 🎯 Key Differences

### Vendor View
- **Read-only** vendor listing
- **Personal** dashboard with own data
- **Upload** own documents
- **Check** own access permissions
- **View** own audit logs
- **Register** new vendor account

### Admin View
- **Full CRUD** on all vendors
- **Verify** vendor documents
- **Analyze** risk across all vendors
- **Configure** system settings
- **View** all audit logs
- **Export** data and reports

## 🔒 Security Considerations

1. **Frontend Separation:** Components are separated, but backend should also enforce access control
2. **API Endpoints:** Admin endpoints should verify authentication
3. **Data Filtering:** Vendor views only show their own data
4. **Document Access:** Vendors can only upload, admins can verify

## 🛠️ Implementation Details

### Main App Router (`App.js`)
```javascript
// Checks route and authentication
if (path === '/admin') {
  if (!authenticated) → Show Login
  else → Show AdminApp
} else {
  → Show VendorApp (default)
}
```

### Vendor App (`VendorApp.js`)
- Contains all vendor/public-facing tabs
- No admin features visible
- Accessible to everyone

### Admin App (`AdminApp.js`)
- Wraps AdminDashboard
- Only accessible after login
- Contains all administrative features

## 📝 Usage Examples

### For Vendors
1. Visit `/` (default route)
2. See public vendor listing
3. Register new vendor account
4. Set Vendor ID in Dashboard
5. Upload documents
6. Check access permissions
7. View own audit logs

### For Admins
1. Visit `/admin` or click "Admin Login"
2. Login with admin credentials
3. Access full admin dashboard
4. Manage all vendors
5. Verify documents
6. Analyze risks
7. Configure settings

## ✅ Benefits of Separation

1. **Clear Access Control** - Easy to see what each user type can access
2. **Better UX** - Each user sees only relevant features
3. **Maintainability** - Easier to update admin vs vendor features
4. **Security** - Clear separation makes security easier to implement
5. **Scalability** - Easy to add new features to either side

## 🔄 Future Enhancements

1. **Proper Authentication** - Replace localStorage with JWT tokens
2. **Role-Based Access** - Multiple admin roles (Super Admin, Reviewer, etc.)
3. **Vendor Authentication** - Login system for vendors
4. **API Security** - Backend middleware to enforce access control
5. **Session Management** - Proper session handling for both user types

## 📞 Support

For questions about the separation or to add new features:
- Vendor features → Add to `VendorApp.js` and vendor components
- Admin features → Add to `AdminApp.js` and admin components
- Shared features → Create shared components used by both



