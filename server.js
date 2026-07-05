const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3000;

const SECRET_KEY = 'anabah_guest_house_secret_2026';
const ADMIN_USERNAME = 'GreatGod';
const ADMIN_PASSWORD = 'Covid500';

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { success: false, message: 'Too many requests!' }
});
app.use(limiter);

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { success: false, message: 'Too many login attempts!' }
});

console.log('✅ Database Connected Successfully!');
console.log('✅ Security Features Enabled!');

const dbPath = path.join(__dirname, 'db.json');

function readDB() {
    const data = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(data);
}

function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

function validateBooking(data) {
    const errors = [];
    if (!data.fullname || data.fullname.length < 3)
        errors.push('Full name must be at least 3 characters');
    if (!data.phone || !/^[0-9]{10}$/.test(data.phone))
        errors.push('Phone must be 10 digits');
    if (!data.roomtype || !['standard', 'vip'].includes(data.roomtype))
        errors.push('Invalid room type');
    if (!data.checkin || !data.checkout)
        errors.push('Check in and out dates required');
    if (!data.payment || !['mtn', 'telecel', 'cash'].includes(data.payment))
        errors.push('Invalid payment method');
    return errors;
}

function validateComplaint(data) {
    const errors = [];
    if (!data.fullname || data.fullname.length < 3)
        errors.push('Full name must be at least 3 characters');
    if (!data.phone || !/^[0-9]{10}$/.test(data.phone))
        errors.push('Phone must be 10 digits');
    if (!data.roomnumber)
        errors.push('Room number required');
    if (!data.complainttype)
        errors.push('Complaint type required');
    if (!data.details || data.details.length < 10)
        errors.push('Details must be at least 10 characters');
    if (!data.rating || data.rating < 1 || data.rating > 5)
        errors.push('Rating must be between 1 and 5');
    return errors;
}

function verifyToken(req, res, next) {
    const token = req.headers['authorization'];
    if (!token)
        return res.json({ success: false, message: 'No token provided' });
    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        req.admin = decoded;
        next();
    } catch (err) {
        return res.json({ success: false, message: 'Invalid token' });
    }
}

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Admin Login
app.post('/api/admin/login', loginLimiter, (req, res) => {
    const { username, password } = req.body;
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        const token = jwt.sign(
            { username: username },
            SECRET_KEY,
            { expiresIn: '24h' }
        );
        res.json({ success: true, token: token });
    } else {
        res.json({ success: false, message: 'Invalid credentials' });
    }
});

// Save Booking
app.post('/api/booking', (req, res) => {
    try {
        const errors = validateBooking(req.body);
        if (errors.length > 0)
            return res.json({ success: false, message: errors.join(', ') });
        const db = readDB();
        const booking = {
            id: Date.now(),
            fullname: req.body.fullname.trim(),
            phone: req.body.phone.trim(),
            roomtype: req.body.roomtype,
            checkin: req.body.checkin,
            checkout: req.body.checkout,
            payment: req.body.payment,
            total: req.body.total,
            status: 'Confirmed',
            date: new Date().toLocaleDateString()
        };
        db.bookings.push(booking);
        writeDB(db);
        res.json({ success: true, message: 'Booking saved!' });
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

// Get Bookings
app.get('/api/bookings', verifyToken, (req, res) => {
    try {
        const db = readDB();
        res.json(db.bookings);
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

// Delete Booking
app.delete('/api/booking/:id', verifyToken, (req, res) => {
    try {
        const db = readDB();
        db.bookings = db.bookings.filter(
            b => b.id != req.params.id
        );
        writeDB(db);
        res.json({ success: true, message: 'Booking deleted!' });
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

// Cancel Booking
app.put('/api/booking/:id/cancel', verifyToken, (req, res) => {
    try {
        const db = readDB();
        const booking = db.bookings.find(b => b.id == req.params.id);
        if (booking) {
            booking.status = 'Cancelled';
            writeDB(db);
            res.json({ success: true, message: 'Booking cancelled!' });
        } else {
            res.json({ success: false, message: 'Booking not found!' });
        }
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

// Save Complaint
app.post('/api/complaint', (req, res) => {
    try {
        const errors = validateComplaint(req.body);
        if (errors.length > 0)
            return res.json({ success: false, message: errors.join(', ') });
        const db = readDB();
        const complaint = {
            id: Date.now(),
            fullname: req.body.fullname.trim(),
            roomnumber: req.body.roomnumber,
            complainttype: req.body.complainttype,
            details: req.body.details.trim(),
            phone: req.body.phone.trim(),
            rating: req.body.rating,
            status: 'Pending',
            date: new Date().toLocaleDateString()
        };
        db.complaints.push(complaint);
        writeDB(db);
        res.json({ success: true, message: 'Complaint saved!' });
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

// Get Complaints
app.get('/api/complaints', verifyToken, (req, res) => {
    try {
        const db = readDB();
        res.json(db.complaints);
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

// Resolve Complaint
app.put('/api/complaint/:id/resolve', verifyToken, (req, res) => {
    try {
        const db = readDB();
        const complaint = db.complaints.find(
            c => c.id == req.params.id
        );
        if (complaint) {
            complaint.status = 'Resolved';
            writeDB(db);
            res.json({ success: true, message: 'Complaint resolved!' });
        } else {
            res.json({ success: false, message: 'Complaint not found!' });
        }
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

// Delete Complaint
app.delete('/api/complaint/:id', verifyToken, (req, res) => {
    try {
        const db = readDB();
        db.complaints = db.complaints.filter(
            c => c.id != req.params.id
        );
        writeDB(db);
        res.json({ success: true, message: 'Complaint deleted!' });
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

// Get Rooms
app.get('/api/rooms', verifyToken, (req, res) => {
    try {
        const db = readDB();
        res.json(db.rooms);
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

// Update Room Status
app.put('/api/room/:id', verifyToken, (req, res) => {
    try {
        const db = readDB();
        const room = db.rooms.find(r => r.id == req.params.id);
        if (room) {
            room.status = req.body.status;
            writeDB(db);
            res.json({ success: true, message: 'Room updated!' });
        } else {
            res.json({ success: false, message: 'Room not found!' });
        }
    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

app.listen(PORT, () => {
    console.log('Guest House Server running at http://localhost:3000');
});