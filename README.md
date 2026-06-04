# Secure Role-Based Online Examination Platform

A comprehensive online examination system with role-based access control, secure authentication, and full exam management capabilities.

## Features
- Role-based dashboards (Student, Teacher, Admin)
- JWT authentication with role-based routing
- Exam creation, scheduling, and participation
- Automated grading and analytics
- Responsive Bootstrap 5 design
- MySQL database with proper normalization
- Centralized environment configuration with validation

## Environment Configuration

### Required Environment Variables

The application uses the following environment variables (configured in `.env` file):

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `PORT` | Server port number | 5000 | No |
| `MYSQL_HOST` | MySQL database host | - | Yes |
| `MYSQL_USER` | MySQL database user | - | Yes |
| `MYSQL_PASSWORD` | MySQL database password | - | Yes |
| `MYSQL_DATABASE` | MySQL database name | - | Yes |
| `MYSQL_PORT` | MySQL database port | 3306 | No |
| `JWT_SECRET` | Secret key for JWT tokens | - | Yes |
| `NODE_ENV` | Application environment | development | No |

### Setup Instructions

1. **Install dependencies:**
```bash
npm install
```

2. **Configure environment variables:**
   - Copy `.env.example` to `.env`
   - Update the values in `.env` with your actual configuration
   
   Example `.env`:
```env
PORT=5000
MYSQL_HOST=127.0.0.1
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=online_exam_platform
MYSQL_PORT=3306
JWT_SECRET=change_this_to_a_long_random_secret
NODE_ENV=development
```

3. **Validate environment configuration:**
```bash
npm run validate-env
```

4. **Set up MySQL database:**
   - Create the database using the schema in `database/schema.sql`
   - Ensure the database user has proper permissions

5. **Run the application:**
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

### Environment Validation

The application includes built-in environment validation that:
- Validates all required environment variables are set
- Provides helpful error messages for missing configurations
- Can be run manually with `npm run validate-env`
- Automatically validates on server startup

### Security Best Practices

1. **JWT Secret**: Use a strong, randomly generated secret (minimum 32 characters)
2. **Database Credentials**: Use dedicated database users with minimal privileges
3. **Environment Separation**: Use different configurations for development and production
4. **Never commit `.env`**: Keep your `.env` file in `.gitignore`

## Default Admin Credentials
- Username: admin@exam.com
- Password: admin123

## Project Structure

```
online-exam-platform/
├── config/
│   ├── db.js          # Database configuration
│   └── env.js         # Environment configuration & validation
├── controllers/        # Route controllers
├── database/          # Database schema and migrations
├── frontend/          # Frontend HTML/CSS/JS files
├── middleware/        # Express middleware
├── routes/           # API route definitions
├── scripts/          # Utility scripts
├── utils/            # Utility functions
└── .env.example      # Environment template
```
