# Portfolio Website - Full Stack

A modern portfolio website with Node.js/Express backend and MongoDB database.

## Tech Stack

### Frontend
- HTML5, CSS3, JavaScript
- Responsive design
- Modern UI with gradient themes

### Backend
- **Node.js** with **Express.js**
- **MongoDB** for data storage
- CORS enabled
- RESTful API

## Project Structure

```
├── index.html          # Main portfolio page
├── admin.html          # Admin dashboard to view messages
├── styles.css          # Styling
├── script.js           # Frontend JavaScript
├── server.js           # Node.js/Express backend
├── package.json        # Node.js dependencies
├── photo.JPG           # Profile photo
└── resume crafter.png  # Project image
```

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB installed and running

### 1. Install Dependencies

```bash
npm install
```

### 2. Start MongoDB

```bash
brew services start mongodb-community
```

### 3. Start Backend Server

```bash
node server.js
```

Or for development with auto-restart:
```bash
npm run dev
```

The server runs on `http://localhost:5001`

### 4. Start Frontend Server

Open a new terminal window:

```bash
python3 -m http.server 8000
```

Then open: `http://localhost:8000`

## API Endpoints

- `GET /api/health` - Health check
- `POST /api/contact` - Submit contact form
- `GET /api/messages` - Get all messages (for admin)

## Features

✅ Contact form with validation
✅ MongoDB data persistence  
✅ Admin dashboard to view submissions
✅ Email validation
✅ Gibberish detection
✅ Responsive design
✅ Modern gradient UI

## Environment Variables (Optional)

Create a `.env` file:

```
PORT=5001
MONGODB_URI=mongodb://localhost:27017/
DATABASE_NAME=portfolio_db
```

## Deployment

For production, consider:
- MongoDB Atlas for cloud database
- Heroku/Vercel/Railway for hosting
- Environment variables for configuration

## Author

**Nishetha**
- GitHub: [nishe06](https://github.com/nishe06/resume-crafter)

## License

ISC

