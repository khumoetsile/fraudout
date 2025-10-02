# Fraud Detection System

A comprehensive fraud detection and reporting system built with Angular frontend and Node.js backend.

## 🚀 Features

- **User Authentication & Authorization** - Role-based access control (Admin/User)
- **Fraud Reporting** - Submit and manage fraud reports with document uploads
- **Real-time Notifications** - WebSocket-based notifications for flag approvals
- **Advanced Search** - Search fraudsters by ID number with pagination
- **Admin Dashboard** - Comprehensive analytics and user management
- **Flag Management** - Approve/reject fraud reports with detailed review
- **Document Management** - Upload and view supporting documents
- **Fake vs Real Comparisons** - Educational content for fraud detection
- **Professional UI/UX** - Modern, responsive design with Material Design

## 🛠️ Technology Stack

### Frontend
- **Angular 17+** - Modern web framework
- **Angular Material** - UI component library
- **TypeScript** - Type-safe development
- **RxJS** - Reactive programming
- **WebSocket** - Real-time communication

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MySQL** - Database
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **Multer** - File uploads
- **WebSocket** - Real-time features

## 📋 Prerequisites

- Node.js (v18 or higher)
- MySQL (v8 or higher)
- Angular CLI (`npm install -g @angular/cli`)

## 🔧 Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd fraud-detection
```

### 2. Backend Setup
```bash
cd server
npm install
```

### 3. Frontend Setup
```bash
cd web
npm install
```

### 4. Database Setup
1. Create a MySQL database named `fraudout`
2. Import the database schema:
```bash
mysql -u root -p fraudout < create-all-tables.sql
```

### 5. Configuration
1. Copy the sample configuration:
```bash
cp app-config.sample.json app-config.json
```

2. Update `app-config.json` with your database credentials:
```json
{
  "db": {
    "host": "localhost",
    "port": 3306,
    "user": "your-username",
    "password": "your-password",
    "database": "fraudout"
  }
}
```

## 🚀 Running the Application

### Development Mode

#### Start Backend Server
```bash
cd server
node index.js
```

#### Start Frontend Development Server
```bash
cd web
ng serve
```

The application will be available at:
- **Frontend**: http://localhost:4200
- **Backend API**: http://localhost:8080/api

### Production Mode

#### Build Frontend
```bash
cd web
npm run build:prod
```

#### Start Backend with PM2
```bash
pm2 start ecosystem.config.js --env production
```

## 👤 Default Admin User

After setting up the database, create an admin user:

```bash
curl -X POST http://localhost:8080/debug/create-admin-user \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@fraudout.local", "password": "Admin@123"}'
```

**Login Credentials:**
- Email: `admin@fraudout.local`
- Password: `Admin@123`

## 📁 Project Structure

```
fraud-detection/
├── web/                    # Angular frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── auth/       # Authentication components
│   │   │   ├── admin/      # Admin panel components
│   │   │   ├── fraud/      # Fraud reporting components
│   │   │   ├── core/       # Core services and guards
│   │   │   └── shared/     # Shared components
│   │   └── environments/   # Environment configurations
├── server/                 # Node.js backend
│   ├── src/               # TypeScript source (original)
│   ├── index.js           # Main server file (JavaScript)
│   └── uploads/           # File uploads directory
├── app-config.json        # Backend configuration
└── README.md
```

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Fraud Management
- `GET /api/fraudsters/search` - Search fraudsters
- `GET /api/fraudsters/:idNumber` - Get fraudster details
- `POST /api/flags` - Submit fraud report
- `GET /api/flags/my-flags` - Get user's flags

### Admin Endpoints
- `GET /api/admin/users` - List users
- `GET /api/admin/flags` - List all flags
- `POST /api/admin/flags/:id/approve` - Approve flag
- `POST /api/admin/flags/:id/reject` - Reject flag

### Notifications
- `GET /api/notifications` - Get user notifications
- `POST /api/notifications/:id/read` - Mark notification as read

## 🔧 Development Tools

### Debug Endpoints (Development Only)
- `GET /debug/users` - List database users
- `POST /debug/create-admin-user` - Create admin user
- `GET /health` - Server health check
- `GET /db-test` - Test database connection

### Helper Scripts
- `start-dev.bat` - Start both frontend and backend
- `restart-backend.bat` - Restart backend server
- `test-db-connection.bat` - Test database connectivity

## 🚀 Deployment

### Using PM2 (Recommended)
```bash
# Install PM2 globally
npm install -g pm2

# Start the application
pm2 start ecosystem.config.js --env production

# Monitor
pm2 status
pm2 logs
```

### Using Docker (Optional)
```bash
# Build and run with Docker Compose
docker-compose up -d
```

## 🛡️ Security Features

- **JWT Authentication** - Secure token-based authentication
- **Role-based Access Control** - Admin and User roles
- **Password Hashing** - bcrypt for secure password storage
- **File Upload Validation** - Restricted file types and sizes
- **SQL Injection Prevention** - Parameterized queries
- **CORS Configuration** - Proper cross-origin resource sharing

## 📊 Database Schema

### Users Table
- `id` - Primary key
- `email` - User email (unique)
- `password` - Hashed password
- `first_name`, `last_name` - User names
- `role` - ADMIN or USER
- `status` - PENDING, APPROVED, or REJECTED

### Fraudsters Table
- `id` - Primary key
- `id_number` - National ID number (unique)
- `full_name` - Full name
- `date_of_birth`, `phone_number`, `address` - Personal details

### Flags Table
- `id` - Primary key
- `created_by_user_id` - Foreign key to users
- `fraudster_id` - Foreign key to fraudsters
- `reason` - Fraud description
- `documents` - JSON array of uploaded files
- `status` - PENDING, APPROVED, or REJECTED

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the GitHub repository
- Check the debug endpoints for troubleshooting
- Review the console logs for error details

## 🔄 Version History

- **v1.0.0** - Initial release with core fraud detection features
- **v1.1.0** - Added real-time notifications and admin dashboard
- **v1.2.0** - Enhanced UI/UX and added fake vs real comparisons
