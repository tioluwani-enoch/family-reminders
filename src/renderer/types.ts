export interface MessageLog {
  id: string;
  contactId: string;
  timestamp: string;
  status: 'planned' | 'sent' | 'delivered' | 'replied' | 'failed';
  content: string;
  method?: 'auto' | 'manual';
  replySummary?: string;
}

export interface Contact {
  id: string;
  name: string;
  relation: string;
  channel: 'WhatsApp' | 'SMS' | 'Call';
  phone?: string;
  dailyTarget: boolean;
  weeklyTarget: boolean;
  lastContacted: string | null;
  locale?: string;
  notes?: string;
}

export interface Template {
  id: string;
  dayOfWeek: number;
  channel: string;
  relation?: string;
  content: string;
  isActive: boolean;
}

export interface Schedule {
  id: string;
  group: string;
  days: number[];
  timeOfDay: string;
  enabled: boolean;
}

export interface AppConfig {
  startupEnabled: boolean;
  followUpHours: number;
  notificationEnabled: boolean;
}

export interface DataStore {
  contacts: Contact[];
  templates: Template[];
  schedules: Schedule[];
  logs: MessageLog[];
  config: AppConfig;
}

export type WaStatus = 'disconnected' | 'connecting' | 'qr' | 'ready';

export interface ElectronAPI {
  getData: () => Promise<DataStore>;
  saveLog: (log: MessageLog) => Promise<{ success: boolean }>;
  markAsReplied: (contactId: string) => Promise<{ success: boolean }>;
  updateContact: (contact: Contact) => Promise<{ success: boolean }>;
  addContact: (contact: Contact) => Promise<{ success: boolean }>;
  showNotification: (title: string, body: string) => Promise<void>;
  getAppPath: () => Promise<string>;
  toggleStartup: (enabled: boolean) => Promise<{ success: boolean }>;
  whatsappInit: () => Promise<{ status: WaStatus }>;
  whatsappStatus: () => Promise<{ status: WaStatus }>;
  whatsappSend: (phone: string, message: string) => Promise<{ success: boolean }>;
  whatsappDisconnect: () => Promise<{ success: boolean }>;
  onDataLoaded: (cb: (data: DataStore) => void) => void;
  onReminderDue: (cb: (data: { contact: Contact; message: string }) => void) => void;
  onFollowUpDue: (cb: (data: { contact: Contact }) => void) => void;
  onWhatsappQr: (cb: (dataUrl: string) => void) => void;
  onWhatsappStatus: (cb: (status: WaStatus) => void) => void;
}

declare global {
  interface Window { electronAPI: ElectronAPI; }
}
