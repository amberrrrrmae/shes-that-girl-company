/**
 * Poise on Paper - Authentication & RBAC Verification Test Suite
 * Covers Phases 0-9 security requirements:
 * 1. Customer cannot call /api/staff/* or /api/admin/* (403 Forbidden)
 * 2. Token separation: Customer token rejected by staff endpoints and vice versa
 * 3. Client privilege escalation prevention (register with role: 'admin' creates role: 'customer')
 * 4. Unauthenticated requests to protected routes return 401
 * 5. Staff login rate limit & 5-attempt lockout threshold
 * 6. Identical generic login errors for wrong email and wrong password (prevents user enumeration)
 * 7. Deactivated staff accounts cannot log in or use existing sessions
 * 8. Manager privilege boundaries (Manager can only invite 'staff', not 'manager' or 'admin')
 * 9. Production build artifact verification (no dev switcher or staff links leaked in public HTML)
 * 10. Role-based redirect and unauthorized enforcement
 */

import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const API_BASE = 'http://localhost:3001';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AtelierSecure2026!#';
const MANAGER_PASSWORD = process.env.MANAGER_PASSWORD || 'AtelierManager2026!#';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

function parseCookie(res, cookieName) {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return null;
  const match = setCookie.match(new RegExp(`${cookieName}=([^;]+)`));
  return match ? match[1] : null;
}

async function runTests() {
  console.log('\n======================================================');
  console.log('POISE ON PAPER - ATELIER RBAC & AUTH TEST SUITE');
  console.log('======================================================\n');

  // Test 1: Customer cannot call /api/staff/* or /api/admin/*
  console.log('Test 1: Customer cannot access staff endpoints (RBAC check)');
  const custEmail = `test.cust.${Date.now()}@example.com`;
  const regRes = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: custEmail,
      password: 'StrongPassword123!',
      full_name: 'Test Customer',
      role: 'admin' // Attempt privilege escalation
    })
  });
  const regData = await regRes.json();
  const customerCookie = parseCookie(regRes, 'pop_customer_session');

  // Attempt staff dashboard with customer session
  const staffRes = await fetch(`${API_BASE}/api/staff/dashboard-data`, {
    headers: { Cookie: `pop_customer_session=${customerCookie}` }
  });
  // Should reject because staff requires audience 'staff' or role 'staff'/'manager'/'admin'
  assert(staffRes.status === 401 || staffRes.status === 403, `Customer access to /api/staff/dashboard-data rejected with status ${staffRes.status}`);

  // Test 2: Customer token rejected by staff endpoints and vice versa (token separation)
  console.log('\nTest 2: Token separation (Audience and Cookie isolation)');
  // 2a. Customer token sent to /api/staff/auth/me
  const custToStaffMe = await fetch(`${API_BASE}/api/staff/auth/me`, {
    headers: { Cookie: `pop_customer_session=${customerCookie}` }
  });
  assert(custToStaffMe.status === 401, 'Customer token rejected by /api/staff/auth/me (status 401)');

  // 2b. Staff token sent to /api/customer/orders
  // Login as seeded manager Earl
  const earlLoginRes = await fetch(`${API_BASE}/api/staff/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'earl.rojas@poiseonpaper.ph',
      password: MANAGER_PASSWORD,
      twoFactorCode: '123456'
    })
  });
  const staffCookie = parseCookie(earlLoginRes, 'pop_staff_session');
  assert(staffCookie !== null, 'Staff login successfully issued pop_staff_session cookie');

  const staffToCustOrders = await fetch(`${API_BASE}/api/customer/orders`, {
    headers: { Cookie: `pop_staff_session=${staffCookie}` }
  });
  assert(staffToCustOrders.status === 401, 'Staff token rejected by /api/customer/orders (status 401)');

  // Test 3: Registration with role: "admin" creates role "customer"
  console.log('\nTest 3: Server-side role enforcement on registration');
  assert(regData.user && regData.user.role === 'customer', `User registered with role: "admin" was forced to role: "${regData.user?.role}"`);

  // Test 4: Unauthenticated requests return 401
  console.log('\nTest 4: Unauthenticated requests to protected endpoints');
  const unauthCust = await fetch(`${API_BASE}/api/customer/profile`);
  assert(unauthCust.status === 401, 'Unauthenticated /api/customer/profile returns 401');

  const unauthStaff = await fetch(`${API_BASE}/api/staff/dashboard-data`);
  assert(unauthStaff.status === 401, 'Unauthenticated /api/staff/dashboard-data returns 401');

  // Test 5: Staff login lockout after consecutive failed attempts
  console.log('\nTest 5: Staff login lockout threshold enforcement');
  const lockoutEmail = `staff.lockout.${Date.now()}@poiseonpaper.ph`;
  // First invite this staff member via Manager Earl
  const inviteRes = await fetch(`${API_BASE}/api/staff/invite`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `pop_staff_session=${staffCookie}`
    },
    body: JSON.stringify({
      email: lockoutEmail,
      full_name: 'Lockout Test Staff',
      role: 'staff'
    })
  });
  const inviteData = await inviteRes.json();
  // Accept invite and set password
  await fetch(`${API_BASE}/api/staff/auth/accept-invite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: inviteData.invite.token,
      password: 'ValidStaffPassword123!'
    })
  });

  // Attempt 5 incorrect passwords
  let lastStatus = 0;
  for (let i = 1; i <= 5; i++) {
    const failedRes = await fetch(`${API_BASE}/api/staff/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: lockoutEmail,
        password: `WrongPassword${i}!`
      })
    });
    lastStatus = failedRes.status;
  }
  // 6th attempt should return 423 (Locked) or 429
  const lockedRes = await fetch(`${API_BASE}/api/staff/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: lockoutEmail,
      password: 'ValidStaffPassword123!'
    })
  });
  assert(lockedRes.status === 423 || lockedRes.status === 429, `6th login attempt correctly rejected due to lockout (status ${lockedRes.status})`);

  // Test 6: Generic login errors for non-existent vs wrong password
  console.log('\nTest 6: Generic login error messages (anti-enumeration)');
  const wrongEmailRes = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'nonexistent.user.999@example.com',
      password: 'AnyPassword123!'
    })
  });
  const wrongEmailData = await wrongEmailRes.json();

  const wrongPwRes = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: custEmail,
      password: 'DefinatelyWrongPassword999!'
    })
  });
  const wrongPwData = await wrongPwRes.json();
  assert(
    wrongEmailData.error === wrongPwData.error && wrongEmailData.error === 'Invalid email or password.',
    `Identical generic error message returned: "${wrongEmailData.error}"`
  );

  // Test 7: Deactivated staff account rejection
  console.log('\nTest 7: Deactivated staff account rejection');
  // Create staff user to deactivate
  const deactEmail = `deact.staff.${Date.now()}@poiseonpaper.ph`;
  const deactInvite = await fetch(`${API_BASE}/api/staff/invite`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `pop_staff_session=${staffCookie}`
    },
    body: JSON.stringify({
      email: deactEmail,
      full_name: 'Deactivated Staff',
      role: 'staff'
    })
  });
  const deactInviteData = await deactInvite.json();
  await fetch(`${API_BASE}/api/staff/auth/accept-invite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: deactInviteData.invite.token,
      password: 'StaffPasswordToDeactivate123!'
    })
  });

  // Login to get session
  const deactLogin = await fetch(`${API_BASE}/api/staff/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: deactEmail,
      password: 'StaffPasswordToDeactivate123!',
      twoFactorCode: '123456'
    })
  });
  const deactUserSession = parseCookie(deactLogin, 'pop_staff_session');
  const deactUserData = await deactLogin.json();

  // Admin deactivates staff member
  // Login as admin
  const adminLogin = await fetch(`${API_BASE}/api/staff/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@poiseonpaper.ph',
      password: ADMIN_PASSWORD,
      twoFactorCode: '123456'
    })
  });
  const adminCookie = parseCookie(adminLogin, 'pop_staff_session');

  const deactAction = await fetch(`${API_BASE}/api/staff/users/${deactUserData.user.id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `pop_staff_session=${adminCookie}`
    },
    body: JSON.stringify({ is_active: false })
  });
  assert(deactAction.status === 200, 'Admin successfully deactivated staff member');

  // Deactivated staff attempts login
  const deactAttemptLogin = await fetch(`${API_BASE}/api/staff/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: deactEmail,
      password: 'StaffPasswordToDeactivate123!',
      twoFactorCode: '123456'
    })
  });
  assert(deactAttemptLogin.status === 403, 'Deactivated staff login rejected with 403');

  // Deactivated staff attempts using existing session
  const deactSessionUse = await fetch(`${API_BASE}/api/staff/dashboard-data`, {
    headers: { Cookie: `pop_staff_session=${deactUserSession}` }
  });
  assert(deactSessionUse.status === 403, 'Existing session of deactivated staff rejected with 403');

  // Test 8: Manager cannot create admin or manager accounts (only staff)
  console.log('\nTest 8: Manager role creation boundary');
  const managerInvAdmin = await fetch(`${API_BASE}/api/staff/invite`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `pop_staff_session=${staffCookie}`
    },
    body: JSON.stringify({
      email: 'illegal.admin@poiseonpaper.ph',
      full_name: 'Illegal Admin',
      role: 'admin'
    })
  });
  assert(managerInvAdmin.status === 403, 'Manager inviting "admin" rejected with status 403');

  const managerInvManager = await fetch(`${API_BASE}/api/staff/invite`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `pop_staff_session=${staffCookie}`
    },
    body: JSON.stringify({
      email: 'illegal.manager@poiseonpaper.ph',
      full_name: 'Illegal Manager',
      role: 'manager'
    })
  });
  assert(managerInvManager.status === 403, 'Manager inviting "manager" rejected with status 403');

  // Test 9: Public build bundle verification (no dev switcher or staff links in public HTML)
  console.log('\nTest 9: Public build bundle security audit');
  const htmlPath = path.resolve('dist/index.html');
  const htmlExists = fs.existsSync(htmlPath);
  assert(htmlExists, 'dist/index.html exists');

  if (htmlExists) {
    const htmlContent = fs.readFileSync(htmlPath, 'utf-8');
    const hasBackstageInHtml = htmlContent.includes('Atelier Staff & Manager Portal');
    const hasEarlInHtml = htmlContent.includes('Earl Ritche Rojas');
    const hasDevSwitcherInHtml = htmlContent.includes('PORTAL: CUSTOMER STORE');
    assert(!hasBackstageInHtml, 'No "Atelier Staff & Manager Portal" in public HTML');
    assert(!hasEarlInHtml, 'No staff personal names (Earl Ritche Rojas) in public HTML');
    assert(!hasDevSwitcherInHtml, 'No dev switcher in public HTML');
  }

  // Test 10: Unauthorized access redirects & security response
  console.log('\nTest 10: Unauthorized route protection check');
  const anonStaffCheck = await fetch(`${API_BASE}/api/staff/auth/me`);
  assert(anonStaffCheck.status === 401, 'Anonymous access to /api/staff/auth/me returns 401');

  console.log('\n======================================================');
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
