import { SAFETY_PIN } from '../data/adminStore';

export type SystemId = 'sys1' | 'sys2' | 'sys3';
export type ResourceStatus = 'Connected' | 'Partial' | 'Failed' | 'Unsupported' | 'Pending' | 'Stale';

export interface ResourceProbe {
  status: ResourceStatus;
  count: number | null;
  latencyMs?: number;
  error?: string;
  coverageYears?: number[];
}

export interface SystemHealthInfo {
  systemId: SystemId;
  name: string;
  label: string;
  appUrl: string;
  authMethod: string;
  credentialsConfigured: boolean;
  checkedAt: string;
  yearsAvailable: number[];
  resources: {
    accounts: ResourceProbe;
    customers: ResourceProbe;
    products: ResourceProbe;
    inventory: ResourceProbe;
    activityLogs: ResourceProbe;
    historicalData: ResourceProbe;
  };
  capabilities: Record<string, boolean>;
}

export interface ExternalAccount {
  id: string;
  systemId: SystemId;
  systemName: string;
  username: string;
  name: string;
  email: string;
  role: string;
  status: 'Active' | 'Locked' | 'Banned';
  bannedUntil: string | null;
  registeredAt: string;
  lastLogin: string;
  emailConfirmed: boolean;
}

export interface ExternalLogEvent {
  id: string;
  sourceEventId: string;
  sourceSystemId: SystemId;
  sourceSystemName: string;
  sourceTable: string;
  date: string;
  timestamp: string;
  sortKey: string;
  eventType: string;
  actor: string;
  status: string;
  detail: string;
}

export interface SystemRecordsPayload {
  systemId: SystemId;
  systemName: string;
  syncedAt: string;
  readOnly: true;
  availability: {
    customers: ResourceStatus;
    products: ResourceStatus;
    inventory: ResourceStatus;
    historical: ResourceStatus;
    orders: ResourceStatus;
  };
  customers: {
    id: string;
    name: string;
    email: string;
    tier: string;
    points: number;
    location: string;
    createdAt: string;
    sourceSystem: string;
  }[];
  products: {
    id: string;
    sku: string;
    name: string;
    category: string;
    unitPrice: number;
    stock: number;
    reorderPoint: number;
    sourceSystem: string;
  }[];
  inventory: {
    id: string;
    date: string;
    product: string;
    delta: number;
    reason: string;
    ref: string;
    sourceSystem: string;
  }[];
  historical: {
    id: string;
    orderNumber: string;
    date: string;
    year: number;
    quarter: string;
    month: number;
    monthLabel: string;
    product: string;
    customer: string;
    region: string;
    paymentMethod: string;
    qty: number;
    netRevenue: number;
    profit: number;
    returned: boolean;
    sourceSystem: string;
  }[];
  orders: {
    id: string;
    orderNumber: string;
    date: string;
    customer: string;
    status: string;
    paymentMethod: string;
    total: number;
    sourceSystem: string;
  }[];
}

export async function fetchIntegrationHealth(adminEmail: string): Promise<{
  checkedAt: string;
  systems: SystemHealthInfo[];
}> {
  const res = await fetch('/api/integrations/health', {
    headers: { 'x-admin-email': adminEmail },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function fetchExternalAccounts(
  adminEmail: string,
  system: 'all' | SystemId = 'all'
): Promise<{
  systems: { systemId: SystemId; name: string; status: string; error?: string; count: number }[];
  accounts: ExternalAccount[];
}> {
  const res = await fetch(`/api/integrations/accounts?system=${encodeURIComponent(system)}`, {
    headers: { 'x-admin-email': adminEmail },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function executeRemoteAccountAction(
  adminEmail: string,
  payload: {
    systemId: SystemId;
    action: 'create' | 'reset_password' | 'lock' | 'unlock' | 'ban' | 'unban' | 'delete';
    userId?: string;
    email?: string;
    password?: string;
    fullName?: string;
    role?: string;
    reason?: string;
  }
): Promise<{
  ok: boolean;
  requestId: string;
  remoteResult: 'SUCCESS' | 'FAILURE';
  targetAccount?: string;
  account?: ExternalAccount | null;
  error?: string;
}> {
  const res = await fetch('/api/integrations/accounts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-email': adminEmail,
      'x-safety-pin': SAFETY_PIN,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(`${data.error || 'Remote operation failed'} (${data.requestId || 'NO-ID'})`);
  }
  return data;
}

export async function fetchExternalLogs(
  adminEmail: string,
  system: 'all' | SystemId = 'all'
): Promise<{
  systems: { systemId: SystemId; name: string; activityStatus: string; loginAttemptsStatus: string; count: number }[];
  logs: ExternalLogEvent[];
}> {
  const res = await fetch(`/api/integrations/logs?system=${encodeURIComponent(system)}`, {
    headers: { 'x-admin-email': adminEmail },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function fetchSystemRecords(
  adminEmail: string,
  system: SystemId
): Promise<SystemRecordsPayload> {
  const res = await fetch(`/api/integrations/records?system=${encodeURIComponent(system)}`, {
    headers: { 'x-admin-email': adminEmail },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}
