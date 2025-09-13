# OralVerse - AI-Powered Oral Health Screening Platform

OralVerse is a comprehensive dental health screening application that uses AI to analyze dental images and provide insights for both patients and healthcare professionals.

## 🚀 Features

### For Patients
- **Image Upload**: Upload dental photos for AI analysis
- **Real-time Analysis**: Get instant AI-powered insights about oral health
- **Dashboard**: Track submission history and status
- **Notifications**: Receive updates about analysis progress
- **Multi-language Support**: Available in multiple languages

### For Administrators
- **Submission Management**: Review and manage patient submissions
- **Annotation Tools**: Advanced annotation interface for dental professionals
- **PDF Report Generation**: Generate comprehensive PDF reports with annotations
- **Real-time Updates**: Live updates using WebSocket connections
- **Analytics Dashboard**: Monitor system performance and user activity

## 🛠️ Technology Stack

### Frontend
- **React 18** with TypeScript
- **React Router** for navigation
- **Axios** for API communication
- **Socket.io Client** for real-time updates
- **Canvas API** for image annotation

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **Socket.io** for real-time communication
- **JWT** for authentication
- **Multer** for file uploads
- **PDFKit** for PDF generation

## 📋 Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- MongoDB (local or cloud instance)

## 🔧 Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd OralVerse
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file in the backend directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/oralverse
JWT_SECRET=your_jwt_secret_key
NODE_ENV=development
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

## 🚀 Running the Application

### Start Backend Server
```bash
cd backend
npm start
```
The backend server will run on `http://localhost:5000`

### Start Frontend Development Server
```bash
cd frontend
npm start
```
The frontend application will run on `http://localhost:3000`

## 📁 Project Structure

```
OralVerse/
├── backend/
│   ├── config/
│   │   └── dbConfig.js          # Database configuration
│   ├── middleware/
│   │   └── auth.js              # Authentication middleware
│   ├── models/
│   │   ├── User.js              # User model
│   │   └── Submission.js        # Submission model
│   ├── routes/
│   │   ├── auth.js              # Authentication routes
│   │   ├── admin.js             # Admin routes
│   │   ├── patient.js           # Patient routes
│   │   ├── submissions.js       # Submission routes
│   │   ├── profile.js           # Profile routes
│   │   └── notifications.js     # Notification routes
│   ├── uploads/                 # File upload directory
│   ├── server.js                # Main server file
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Admin/           # Admin components
│   │   │   ├── Patient/         # Patient components
│   │   │   ├── Auth/            # Authentication components
│   │   │   └── Common/          # Shared components
│   │   ├── context/             # React contexts
│   │   ├── styles/              # CSS styles
│   │   ├── App.tsx              # Main App component
│   │   └── index.tsx            # Entry point
│   └── package.json
└── README.md
```

## 🔐 Authentication

The application uses JWT-based authentication with role-based access control:

- **Patients**: Can upload images, view their submissions, and receive analysis
- **Admins**: Can review submissions, create annotations, and generate reports

### Default Admin Account
For development purposes, you can create an admin account through the registration process and manually update the role in the database.

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/verify` - Verify JWT token

### Patient Routes
- `GET /api/patient/dashboard` - Get patient dashboard data
- `POST /api/submissions/upload` - Upload dental images
- `GET /api/submissions/history` - Get submission history

### Admin Routes
- `GET /api/admin/dashboard` - Get admin dashboard statistics
- `GET /api/admin/submissions` - Get all submissions
- `GET /api/admin/submissions/:id/annotate` - Get submission for annotation
- `PUT /api/admin/submissions/:id/annotate` - Save annotations
- `POST /api/admin/generate-report/:id` - Generate PDF report
- `GET /api/admin/download-report/:filename` - Download PDF report

## 🎨 Key Features

### Image Annotation System
- **Drawing Tools**: Rectangle, circle, arrow, freehand, and text annotations
- **Color Selection**: Multiple colors for different annotation types
- **Stroke Width**: Adjustable line thickness
- **Undo/Clear**: Easy annotation management

### PDF Report Generation
- **Professional Layout**: Matches medical report standards
- **Image Integration**: Includes original and annotated images
- **Treatment Recommendations**: Color-coded recommendations
- **Patient Information**: Complete patient details

### Real-time Updates
- **WebSocket Integration**: Live updates for submission status
- **Notifications**: Real-time notification system
- **Progress Tracking**: Live upload and processing progress

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/oralverse
JWT_SECRET=your_jwt_secret_key
NODE_ENV=development
UPLOAD_PATH=./uploads
```

### Database Setup

The application uses MongoDB. Make sure MongoDB is running and accessible via the connection string in your `.env` file.

## 🧪 Testing

### Running Tests
```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 📱 Usage

### For Patients
1. Register/Login to the platform
2. Navigate to the upload section
3. Select dental images to upload
4. Fill in patient information
5. Submit for analysis
6. Check dashboard for results

### For Administrators
1. Login with admin credentials
2. Review submissions in the admin dashboard
3. Click "Annotate" to add professional annotations
4. Use annotation tools to mark areas of interest
5. Save annotations and generate PDF reports
6. Download and share reports with patients

## 🚀 Deployment

### Production Build
```bash
# Build frontend
cd frontend
npm run build

# The build folder can be served by the backend or a web server
```

### Environment Setup
- Set `NODE_ENV=production` in backend
- Configure production MongoDB URI
- Set up proper CORS settings
- Configure file upload limits

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team

## 🔮 Future Enhancements

- AI model integration for automated diagnosis
- Mobile application development
- Advanced analytics and reporting
- Integration with dental practice management systems
- Telemedicine consultation features

---

**OralVerse** - Revolutionizing dental health screening with AI technology.