import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { db } from '../server/db.js';

dotenv.config();

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@poiseonpaper.ph';
  const password = process.env.ADMIN_PASSWORD || 'AtelierSecure2026!#';

  console.log(`[Seed] Initializing administrator account for ${email}...`);

  const salt = await bcrypt.genSalt(12);
  const password_hash = await bcrypt.hash(password, salt);

  const cleanEmail = email.toLowerCase().trim();
  const existing = db.find('users', u => u.email.toLowerCase() === cleanEmail);

  if (existing) {
    db.update('users', u => u.id === existing.id, {
      password_hash,
      role: 'admin',
      is_active: true,
      updated_at: new Date().toISOString()
    });
    console.log(`[Seed] Updated existing administrator account: ${cleanEmail}`);
  } else {
    const adminUser = {
      id: `usr_admin_${Date.now()}`,
      organization_id: 2,
      email: cleanEmail,
      full_name: 'Atelier System Administrator',
      role: 'admin',
      is_active: true,
      failed_attempts: 0,
      two_factor_enabled: true,
      password_hash,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.insert('users', adminUser);
    console.log(`[Seed] Created new administrator account: ${cleanEmail}`);
  }

  // Also ensure a manager account exists for Earl Ritche Rojas
  const managerEmail = process.env.MANAGER_EMAIL || 'earl.rojas@poiseonpaper.ph';
  const managerPass = process.env.MANAGER_PASSWORD || 'AtelierManager2026!#';
  const managerHash = await bcrypt.hash(managerPass, salt);
  const existingMgr = db.find('users', u => u.email.toLowerCase() === managerEmail.toLowerCase());

  if (existingMgr) {
    db.update('users', u => u.id === existingMgr.id, {
      password_hash: managerHash,
      role: 'manager',
      is_active: true,
      updated_at: new Date().toISOString()
    });
    console.log(`[Seed] Updated manager account: ${managerEmail}`);
  } else {
    const managerUser = {
      id: `usr_mgr_${Date.now()}`,
      organization_id: 2,
      email: managerEmail,
      full_name: 'Earl Ritche Rojas',
      role: 'manager',
      is_active: true,
      failed_attempts: 0,
      two_factor_enabled: true,
      password_hash: managerHash,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.insert('users', managerUser);
    console.log(`[Seed] Created manager account: ${managerEmail}`);
  }

  console.log('[Seed] Admin & Manager accounts initialized successfully.');
}

seedAdmin().catch(console.error);
