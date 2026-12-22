import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'data', 'db.json');

// Ensure directory exists
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
}

const defaultState = {
  users: [],
  invites: [],
  audit_logs: [],
  orders: [],
  products: []
};

function readDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultState, null, 2));
      return defaultState;
    }
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading db:', err);
    return defaultState;
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error writing db:', err);
  }
}

export const db = {
  get: (collection) => {
    const data = readDb();
    return data[collection] || [];
  },
  find: (collection, predicate) => {
    const list = db.get(collection);
    return list.find(predicate);
  },
  filter: (collection, predicate) => {
    const list = db.get(collection);
    return list.filter(predicate);
  },
  insert: (collection, item) => {
    const data = readDb();
    if (!data[collection]) data[collection] = [];
    data[collection].push(item);
    writeDb(data);
    return item;
  },
  update: (collection, predicate, updates) => {
    const data = readDb();
    if (!data[collection]) return null;
    const index = data[collection].findIndex(predicate);
    if (index === -1) return null;
    data[collection][index] = { ...data[collection][index], ...updates };
    writeDb(data);
    return data[collection][index];
  },
  delete: (collection, predicate) => {
    const data = readDb();
    if (!data[collection]) return false;
    const initialLen = data[collection].length;
    data[collection] = data[collection].filter(item => !predicate(item));
    writeDb(data);
    return data[collection].length < initialLen;
  }
};
