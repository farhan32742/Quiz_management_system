const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");
const os = require("os");
const config = require("./config/env");
const { authenticateJWT } = require('./middleware/auth');
const { createExam } = require('./controllers/exams');

// App Initialization
const app = express();
const PORT = config.port || 5001; // Changed port for verification

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Global logging middleware for API requests
app.use('/api', (req, res, next) => {
    console.log(`API Request: ${req.method} ${req.originalUrl}`);
    console.log(`  req.url: ${req.url}`);
    console.log(`  req.params:`, req.params);
    next();
});

// Body parser error handling
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        console.error('Bad JSON received:', err.message);
        return res.status(400).send({ error: 'Invalid JSON payload' });
    }
    next();
});

// API Routes
console.log('Loading API routes...');
const adminRoutes = require('./routes/admin');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const examsRoutes = require('./routes/exams');
const publicRoutes = require('./routes/public');
const apiRoutes = require('./routes/api');
const teacherRoutes = require('./routes/teacher'); // Import new teacher routes
console.log('examsRoutes loaded:', examsRoutes);
console.log('teacherRoutes loaded:', teacherRoutes);

console.log('Registering API routes...');
app.use('/api/admin', adminRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/teacher', teacherRoutes); // Mount teacher-specific routes
app.use('/api/exams', examsRoutes); // Mount general exams routes after specific ones
app.use('/api', apiRoutes);
console.log('API routes registered successfully');

// Serve static frontend files
const frontendPath = path.join(__dirname, "frontend");
console.log(`Frontend path resolved to: ${frontendPath}`);

app.use(express.static(frontendPath));

// Root route → serve index.html
app.get("/", (req, res) => {
    const indexPath = path.join(frontendPath, "index.html");
    console.log(`Attempting to send file: ${indexPath}`);
    res.sendFile(indexPath, (err) => {
        if (err) {
            console.error(`Error sending index.html: ${err.message}`);
            res.status(err.status || 500).send("Error serving index.html");
        } else {
            console.log("index.html sent successfully.");
        }
    });
});

// Serve student dashboard explicitly
app.get("/student-dashboard.html", (req, res) => {
    const studentDashboardPath = path.join(frontendPath, "student-dashboard.html");
    console.log(`Attempting to send file: ${studentDashboardPath}`);
    res.sendFile(studentDashboardPath, (err) => {
        if (err) {
            console.error(`Error sending student-dashboard.html: ${err.message}`);
            res.status(err.status || 500).send("Error serving student-dashboard.html");
        } else {
            console.log("student-dashboard.html sent successfully.");
        }
    });
});

app.get("/api/health", (req, res) => {
    res.json({ status: "OK", message: "Server is running fine" });
});

// Test route to verify server is working
app.get("/api/test", (req, res) => {
    console.log('Test route called');
    res.json({ message: "Test route working" });
});

app.use((err, req, res, next) => {
    console.error(`Unhandled error: ${err.stack}`);
    res.status(500).send('Something broke on the server!');
});

// Start Server
app.listen(PORT, () => {
	console.log(`✔ Server running at http://localhost:${PORT}`);

	// Also print LAN URLs for access from other devices on the same network
	Object.values(os.networkInterfaces())
		.flat()
		.filter((iface) => iface && iface.family === "IPv4" && !iface.internal)
		.forEach((iface) => {
			console.log(`✔ LAN access: http://${iface.address}:${PORT}`);
		});

	console.log(`✔ Health check: http://localhost:${PORT}/api/health`);
});
