import { contextBridge, ipcRenderer } from 'electron';

export interface MessageLog {
  id: string;
  contactId: string;
  timestamp: string;
  status: string;
  content: string;
  method?: 'auto' | 'manual';
  replySummary?: string;
}

export interface Contact {
  id: string;
  name: string;
  relation: string;
  channel: string;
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

contextBridge.exposeInMainWorld('electronAPI', {
  // Data
  getData: () => ipcRenderer.invoke('get-data'),
  saveLog: (log: MessageLog) => ipcRenderer.invoke('save-log', log),
  markAsReplied: (contactId: string) => ipcRenderer.invoke('mark-as-replied', contactId),
  updateContact: (contact: Contact) => ipcRenderer.invoke('update-contact', contact),
  addContact: (contact: Contact) => ipcRenderer.invoke('add-contact', contact),
  showNotification: (title: string, body: string) => ipcRenderer.invoke('show-notification', title, body),
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  toggleStartup: (enabled: boolean) => ipcRenderer.invoke('toggle-startup', enabled),

  // WhatsApp
  whatsappInit: () => ipcRenderer.invoke('whatsapp-init'),
  whatsappStatus: () => ipcRenderer.invoke('whatsapp-status'),
  whatsappSend: (phone: string, message: string) => ipcRenderer.invoke('whatsapp-send', phone, message),
  whatsappDisconnect: () => ipcRenderer.invoke('whatsapp-disconnect'),

  // Events → renderer
  onDataLoaded: (cb: (data: DataStore) => void) =>
    ipcRenderer.on('data-loaded', (_e, data) => cb(data)),
  onReminderDue: (cb: (data: { contact: Contact; message: string }) => void) =>
    ipcRenderer.on('reminder-due', (_e, data) => cb(data)),
  onFollowUpDue: (cb: (data: { contact: Contact }) => void) =>
    ipcRenderer.on('follow-up-due', (_e, data) => cb(data)),
  onWhatsappQr: (cb: (dataUrl: string) => void) =>
    ipcRenderer.on('whatsapp-qr', (_e, dataUrl) => cb(dataUrl)),
  onWhatsappStatus: (cb: (status: WaStatus) => void) =>
    ipcRenderer.on('whatsapp-status', (_e, status) => cb(status)),
});
