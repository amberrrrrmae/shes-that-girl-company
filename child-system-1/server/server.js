import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import staffAuthRoutes from './routes/staffAuth.js';
import staffRoutes from './routes/staff.js';
import customerRoutes from './routes/customer.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// 1. Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:", "http:"],
        connectSrc: [
          "'self'",
          "http://localhost:5173",
          "http://localhost:3001",
          "https://ozywlzksfnudzxlcxpum.supabase.co",
          "wss://ozywlzksfnudzxlcxpum.supabase.co",
          "https://uyzsqiskbqtpljmyymhs.supabase.co",
          "wss://uyzsqiskbqtpljmyymhs.supabase.co",
        ]
      }
    },
    frameguard: { action: 'deny' }, // Deny framing (clickjacking prevention)
    referrerPolicy: { policy: 'same-origin' }
  })
);

// 2. Cookie Parser & JSON Body Parser
app.use(cookieParser());
app.use(express.json());

// 3. CORS configured for Vite frontend
app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true
  })
);

// 4. API Routes
app.use('/api/auth', authRoutes);
app.use('/api/staff/auth', staffAuthRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/customer', customerRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Poise on Paper Authentication & RBAC API' });
});

// Start listening
export const server = app.listen(PORT, () => {
  console.log(`[Poise on Paper] Security API running on http://localhost:${PORT}`);
});

export default app;
