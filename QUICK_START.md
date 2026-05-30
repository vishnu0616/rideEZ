# 🚀 Quick Start Guide - Run RideEZ Application

Follow these simple steps to run your RideEZ application.

---

## ⚡ Quick Steps (TL;DR)

1. **Start MySQL** (if not running)
2. **Run Backend**: `cd backend` → `mvn spring-boot:run`
3. **Run Frontend**: Open `frontend/index.html` with Live Server
4. **Open Browser**: `http://localhost:8000` (or your Live Server port)

---

## 📋 Detailed Step-by-Step Instructions

### STEP 1: Start MySQL Database

**Windows:**
```bash
# Check if MySQL is running in Services, or start it:
net start MySQL80
```

**Linux/Mac:**
```bash
sudo service mysql start
# or
sudo systemctl start mysql
```

**Verify MySQL is running:**
```bash
mysql -u root -p
# Enter your password, then type:
SHOW DATABASES;
EXIT;
```

---

### STEP 2: Configure Database (First Time Only)

1. **Create Database** (if not exists):
   ```bash
   mysql -u root -p
   ```
   ```sql
   CREATE DATABASE IF NOT EXISTS rideez_db;
   EXIT;
   ```

2. **Update Database Credentials**:
   - Open: `backend/src/main/resources/application.properties`
   - Update these lines:
   ```properties
   spring.datasource.username=root          # Your MySQL username
   spring.datasource.password=your_password  # Your MySQL password
   ```

---

### STEP 3: Run Backend (Spring Boot)

**Open Terminal/Command Prompt:**

1. Navigate to backend folder:
   ```bash
   cd backend
   ```

2. Build the project (first time only, or after changes):
   ```bash
   mvn clean install
   ```
   ⏱️ This may take 2-5 minutes the first time (downloads dependencies)

3. Run the backend:
   ```bash
   mvn spring-boot:run
   ```

**✅ Success Indicators:**
- You should see: `Started RideEzApplication in X.XXX seconds`
- Backend is running on: `http://localhost:8080`
- **Keep this terminal window open!**

**❌ Common Issues:**
- **Port 8080 already in use**: Close other applications using port 8080
- **Database connection error**: Check MySQL is running and credentials are correct
- **Maven not found**: Install Maven or use IDE to run

---

### STEP 4: Run Frontend

**Option A: VS Code Live Server (Recommended)**

1. Open VS Code
2. Open the `frontend` folder in VS Code
3. Right-click on `index.html`
4. Select **"Open with Live Server"**
5. Browser opens automatically at `http://localhost:5500` (or similar port)

**Option B: Python HTTP Server**

1. Open a **NEW terminal** (keep backend running)
2. Navigate to frontend:
   ```bash
   cd frontend
   ```
3. Run server:
   ```bash
   # Python 3
   python -m http.server 8000
   
   # Python 2
   python -m SimpleHTTPServer 8000
   ```
4. Open browser: `http://localhost:8000`

**Option C: Node.js HTTP Server**

```bash
cd frontend
npx http-server -p 8000
```
Then open: `http://localhost:8000`

**Option D: Direct File Open**

- Simply double-click `frontend/index.html` (some features may not work due to CORS)

---

### STEP 5: Test the Application

1. **Register a Rider Account:**
   - Name: `Test Rider`
   - Phone: `1234567890`
   - Password: `password123`
   - Role: **Rider (Offer Rides)**
   - Click **Register**

2. **Create a Ride:**
   - Click **"Create Ride"** button
   - Click on map to select source location
   - Click on map to select destination
   - Select date & time (future date)
   - Enter price: `100`
   - Click **"Create Ride"**

3. **Test as Passenger:**
   - Click **Logout**
   - Register new account:
     - Name: `Test Passenger`
     - Phone: `0987654321`
     - Password: `password123`
     - Role: **Passenger (Find Rides)**
   - Select pickup location (click "Pick on Map" then click map)
   - Select drop location
   - Select date
   - Click **"Search Rides"**
   - Click **"Book Ride"** on any available ride

---

## 🎯 Running Both Services

You need **TWO terminal windows**:

**Terminal 1 - Backend:**
```bash
cd backend
mvn spring-boot:run
# Keep this running!
```

**Terminal 2 - Frontend (if using Python/Node):**
```bash
cd frontend
python -m http.server 8000
# Keep this running!
```

**OR use VS Code Live Server** (no second terminal needed)

---

## ✅ Verification Checklist

Before using the app, verify:

- [ ] MySQL is running
- [ ] Database `rideez_db` exists
- [ ] Database credentials updated in `application.properties`
- [ ] Backend is running (check `http://localhost:8080`)
- [ ] Frontend is accessible (check browser)
- [ ] No errors in browser console (F12)

---

## 🐛 Troubleshooting

### Backend Issues

**"Port 8080 already in use"**
```bash
# Windows
netstat -ano | findstr :8080
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8080 | xargs kill
```

**"Cannot connect to database"**
- Check MySQL is running
- Verify username/password in `application.properties`
- Test connection: `mysql -u root -p`

**"Maven not found"**
- Install Maven: https://maven.apache.org/download.cgi
- Or use your IDE (IntelliJ, Eclipse) to run the Spring Boot app

### Frontend Issues

**"Failed to fetch" or CORS errors**
- Ensure backend is running on port 8080
- Check `frontend/js/config.js` has correct `API_BASE_URL: 'http://localhost:8080'`

**Maps not loading**
- Using Leaflet (OpenStreetMap) - should work without API key
- Check browser console (F12) for errors
- Ensure internet connection (needs to load map tiles)

**CSS not working**
- Hard refresh: `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)
- Check file paths are correct

---

## 📱 Access Points

- **Frontend**: `http://localhost:8000` (or Live Server port)
- **Backend API**: `http://localhost:8080`
- **Backend Health Check**: `http://localhost:8080/auth/login` (should show error, but means server is running)

---

## 🎉 You're Ready!

Once both services are running:
1. Open browser
2. Go to frontend URL
3. Register and start using the app!

**Remember:**
- Keep backend terminal running while using the app
- Keep frontend server running (or use Live Server)
- Both services must run simultaneously

---

## 💡 Pro Tips

1. **Use VS Code Live Server** - Easiest way to run frontend
2. **Check terminal output** - Errors usually show there
3. **Use browser console** (F12) - Check for JavaScript errors
4. **Test backend first** - Make sure it starts without errors
5. **Keep both running** - Backend and frontend need to run together

Happy coding! 🚀




