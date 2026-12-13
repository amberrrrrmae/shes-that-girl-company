import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface SyncedOrgProduct {
  id: string;
  sku: string;
  name: string;
  org: 'Poise on Paper' | 'Allure' | 'Fitte';
  category: string;
  unitPrice: number;
  unitCost: number;
  stock: number;
  reorderPoint: number;
  source: 'Org Sync';
  addedAt: string;
}

interface SyncedRestockRequest {
  id: string;
  date: string;
  timestamp: string;
  org: 'Poise on Paper' | 'Allure' | 'Fitte';
  requestedBy: string;
  productId: string;
  product: string;
  currentStock: number;
  requestedQty: number;
  note: string;
  status: 'Pending' | 'Supplier Contacted' | 'Cleared & Delivery Scheduled';
  supplierId?: string;
  supplierName?: string;
  poNumber?: string;
  adminReply?: string;
  notifiedBackAt?: string;
}

function normalizeOrgName(raw?: string): 'Poise on Paper' | 'Allure' | 'Fitte' {
  const s = (raw || '').toLowerCase();
  if (s.includes('poise')) return 'Poise on Paper';
  if (s.includes('allure')) return 'Allure';
  if (s.includes('fitte')) return 'Fitte';
  return 'Poise on Paper';
}

function orgPrefix(org: SyncedOrgProduct['org']): string {
  if (org === 'Poise on Paper') return 'POP';
  if (org === 'Allure') return 'ALL';
  return 'FIT';
}

function nowIsoParts(): { date: string; timestamp: string } {
  const d = new Date();
  const date = d.toISOString().slice(0, 10);
  const timestamp = d.toTimeString().slice(0, 8);
  return { date, timestamp };
}

function orgSyncBridge(): Plugin {
  const storePath = path.resolve(process.cwd(), '.org-sync-products.json');
  const restockPath = path.resolve(process.cwd(), '.org-sync-restock-requests.json');

  const readJson = <T,>(filePath: string): T[] => {
    try {
      if (!fs.existsSync(filePath)) return [];
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  };

  const writeJson = <T,>(filePath: string, items: T[]) => {
    fs.writeFileSync(filePath, JSON.stringify(items, null, 2), 'utf-8');
  };

  return {
    name: 'stg-org-sync-bridge',
    configureServer(server) {
      server.middlewares.use('/api/org-sync/products', (req, res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }

        if (req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(readJson<SyncedOrgProduct>(storePath)));
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const payload = JSON.parse(body || '{}');
              const name = String(payload.name || '').trim();
              if (!name) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Product name is required' }));
                return;
              }

              const items = readJson<SyncedOrgProduct>(storePath);
              const org = normalizeOrgName(payload.org);
              const unitPrice = Math.max(0, Number(payload.unitPrice ?? payload.price) || 0);
              const unitCost =
                payload.unitCost !== undefined
                  ? Math.max(0, Number(payload.unitCost) || 0)
                  : Math.round(unitPrice * 0.4);
              const sku =
                String(payload.sku || '').trim() ||
                `${orgPrefix(org)}-${String(101 + items.length).padStart(3, '0')}`;
              const id = String(payload.id || `org-${sku.toLowerCase()}`);

              const entry: SyncedOrgProduct = {
                id,
                sku,
                name,
                org,
                category: String(payload.category || 'Collection').trim() || 'Collection',
                unitPrice,
                unitCost,
                stock: Math.max(0, Number(payload.stock) || 0),
                reorderPoint: Math.max(1, Number(payload.reorderPoint) || 10),
                source: 'Org Sync',
                addedAt: new Date().toISOString(),
              };

              const idx = items.findIndex((p) => p.sku === entry.sku || p.id === entry.id);
              if (idx >= 0) {
                items[idx] = { ...items[idx], ...entry };
              } else {
                items.unshift(entry);
              }
              writeJson(storePath, items);

              res.statusCode = 201;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(entry));
            } catch {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
            }
          });
          return;
        }

        res.statusCode = 405;
        res.end();
      });

      server.middlewares.use('/api/org-sync/restock-requests', (req, res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }

        if (req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(readJson<SyncedRestockRequest>(restockPath)));
          return;
        }

        if (req.method === 'POST' || req.method === 'PATCH') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const payload = JSON.parse(body || '{}');
              const items = readJson<SyncedRestockRequest>(restockPath);

              if (req.method === 'PATCH') {
                const id = String(payload.id || '').trim();
                const idx = items.findIndex((r) => r.id === id);
                if (idx >= 0) {
                  items[idx] = { ...items[idx], ...payload };
                  writeJson(restockPath, items);
                  res.statusCode = 200;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify(items[idx]));
                } else {
                  const org = normalizeOrgName(payload.org);
                  const { date, timestamp } = nowIsoParts();
                  const entry: SyncedRestockRequest = {
                    id: id || `rr-${Date.now()}`,
                    date: String(payload.date || date),
                    timestamp: String(payload.timestamp || timestamp),
                    org,
                    requestedBy: String(payload.requestedBy || `${org} Operations`),
                    productId: String(payload.productId || ''),
                    product: String(payload.product || 'SKU Restock'),
                    currentStock: Number(payload.currentStock) || 0,
                    requestedQty: Math.max(1, Number(payload.requestedQty) || 20),
                    note: String(payload.note || ''),
                    status: payload.status || 'Cleared & Delivery Scheduled',
                    supplierId: payload.supplierId,
                    supplierName: payload.supplierName,
                    poNumber: payload.poNumber,
                    adminReply: payload.adminReply,
                    notifiedBackAt: payload.notifiedBackAt,
                  };
                  items.unshift(entry);
                  writeJson(restockPath, items);
                  res.statusCode = 200;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify(entry));
                }
                return;
              }

              const { date, timestamp } = nowIsoParts();
              const org = normalizeOrgName(payload.org);
              const entry: SyncedRestockRequest = {
                id: String(payload.id || `rr-${Date.now()}`),
                date: String(payload.date || date),
                timestamp: String(payload.timestamp || timestamp),
                org,
                requestedBy: String(payload.requestedBy || `${org} Operations`),
                productId: String(payload.productId || ''),
                product: String(payload.product || '').trim() || 'Restock Request',
                currentStock: Math.max(0, Number(payload.currentStock) || 0),
                requestedQty: Math.max(1, Number(payload.requestedQty) || 30),
                note: String(payload.note || 'Requesting stock replenishment from Superadmin.').trim(),
                status: 'Pending',
              };

              items.unshift(entry);
              writeJson(restockPath, items);

              res.statusCode = 201;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(entry));
            } catch {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
            }
          });
          return;
        }

        res.statusCode = 405;
        res.end();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), orgSyncBridge()],
  server: {
    port: 5175,
  },
});
