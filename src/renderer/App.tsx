import { useState, useEffect } from 'react';
import './types';
import './styles.css';
import type { WaStatus } from './types';

interface Contact {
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

interface Template {
  id: string;
  dayOfWeek: number;
  channel: string;
  relation?: string;
  content: string;
  isActive: boolean;
}

interface MessageLog {
  id: string;
  contactId: string;
  timestamp: string;
  status: 'planned' | 'sent' | 'delivered' | 'replied' | 'failed';
  content: string;
  method?: 'auto' | 'manual';
  replySummary?: string;
}

interface AppConfig {
  startupEnabled: boolean;
  followUpHours: number;
  notificationEnabled: boolean;
}

type Tab = 'home' | 'contacts' | 'templates' | 'logs' | 'settings';

const AVATAR_COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#EF4444', '#F59E0B', '#10B981', '#06B6D4', '#3B82F6'];
const getAvatarColor = (name: string) => AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_FULL  = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ── Icons ────────────────────────────────────────────────────────────────────

const IconHome = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9,22 9,12 15,12 15,22" />
  </svg>
);
const IconUsers = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);
const IconMessage = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);
const IconClock = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" /><polyline points="12,6 12,12 16,14" />
  </svg>
);
const IconSettings = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);
const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20,6 9,17 4,12" />
  </svg>
);
const IconPlus = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);
const IconSend = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22,2 15,22 11,13 2,9" />
  </svg>
);
const IconWifi = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.55a11 11 0 0 1 14.08 0" /><path d="M1.42 9a16 16 0 0 1 21.16 0" />
    <path d="M8.53 16.11a6 6 0 0 1 6.95 0" /><circle cx="12" cy="20" r="1" fill="currentColor" />
  </svg>
);
const IconX = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// ── Sub-components ────────────────────────────────────────────────────────────

function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className={`avatar avatar-${size}`} style={{ background: getAvatarColor(name) }}>
      {name[0].toUpperCase()}
    </div>
  );
}

function ChannelPill({ channel }: { channel: string }) {
  return <span className={`channel-pill channel-${channel.toLowerCase()}`}>{channel}</span>;
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status}`}>{status}</span>;
}

function WaStatusDot({ status }: { status: WaStatus }) {
  const labels: Record<WaStatus, string> = {
    ready: 'WhatsApp connected',
    qr: 'Scan QR code',
    connecting: 'Connecting...',
    disconnected: 'WhatsApp off',
  };
  return (
    <div className={`wa-status-row wa-status-row--${status}`}>
      <span className={`wa-dot wa-dot--${status}`} />
      <span>{labels[status]}</span>
    </div>
  );
}

// QR code modal shown when pairing WhatsApp for the first time
function QrModal({ qrUrl, onClose }: { qrUrl: string; onClose: () => void }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal qr-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Connect WhatsApp</h2>
          <button className="modal-close" onClick={onClose}><IconX /></button>
        </div>
        <div className="qr-body">
          <img src={qrUrl} alt="WhatsApp QR code" className="qr-image" />
          <div className="qr-instructions">
            <p><strong>1.</strong> Open WhatsApp on your phone</p>
            <p><strong>2.</strong> Tap <strong>Linked Devices</strong> → <strong>Link a device</strong></p>
            <p><strong>3.</strong> Point your camera at this QR code</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Contact add/edit modal
function ContactModal({ contact, onSave, onClose }: { contact: Contact | null; onSave: (c: Contact) => void; onClose: () => void }) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const get = (name: string) => (form.elements.namedItem(name) as HTMLInputElement);
    onSave({
      id: contact?.id || Date.now().toString(),
      name: get('name').value,
      relation: get('relation').value,
      channel: get('channel').value as Contact['channel'],
      phone: get('phone').value.trim(),
      dailyTarget: get('dailyTarget').checked,
      weeklyTarget: get('weeklyTarget').checked,
      lastContacted: contact?.lastContacted ?? null,
      notes: get('notes').value,
    });
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{contact ? 'Edit Contact' : 'Add Contact'}</h2>
          <button className="modal-close" onClick={onClose}><IconX /></button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Name</label>
            <input name="name" defaultValue={contact?.name ?? ''} placeholder="e.g. Mom" required />
          </div>
          <div className="form-group">
            <label>Relation</label>
            <input name="relation" defaultValue={contact?.relation ?? ''} placeholder="e.g. parent, uncle, aunt" required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Channel</label>
              <select name="channel" defaultValue={contact?.channel ?? 'WhatsApp'}>
                <option value="WhatsApp">WhatsApp</option>
                <option value="SMS">SMS</option>
                <option value="Call">Call</option>
              </select>
            </div>
            <div className="form-group">
              <label>Phone number <span className="label-hint">(with country code)</span></label>
              <input name="phone" defaultValue={contact?.phone ?? ''} placeholder="+1 234 567 8900" />
            </div>
          </div>
          <div className="form-group">
            <label>Notes</label>
            <input name="notes" defaultValue={contact?.notes ?? ''} placeholder="Optional" />
          </div>
          <div className="form-checkboxes">
            <label className="checkbox-row">
              <input name="dailyTarget" type="checkbox" defaultChecked={contact?.dailyTarget ?? false} />
              <span>Daily reminder (parents)</span>
            </label>
            <label className="checkbox-row">
              <input name="weeklyTarget" type="checkbox" defaultChecked={contact?.weeklyTarget ?? false} />
              <span>Weekly reminder (uncles, aunts)</span>
            </label>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">Save contact</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main app ──────────────────────────────────────────────────────────────────

export default function App() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [logs, setLogs] = useState<MessageLog[]>([]);
  const [config, setConfig] = useState<AppConfig>({ startupEnabled: true, followUpHours: 24, notificationEnabled: true });
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [showContactModal, setShowContactModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  // WhatsApp state
  const [waStatus, setWaStatus] = useState<WaStatus>('disconnected');
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [sending, setSending] = useState<Set<string>>(new Set());
  const [sendError, setSendError] = useState<Record<string, string>>({});
  const [customMessages, setCustomMessages] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!window.electronAPI) return;

    window.electronAPI.getData().then(data => {
      setContacts(data.contacts);
      setTemplates(data.templates);
      setLogs(data.logs);
      setConfig(data.config);
    });

    window.electronAPI.whatsappStatus().then(({ status }) => setWaStatus(status));

    window.electronAPI.onDataLoaded(data => {
      setContacts(data.contacts);
      setTemplates(data.templates);
      setLogs(data.logs);
      setConfig(data.config);
    });

    window.electronAPI.onReminderDue(({ contact, message }) => {
      setBanner(`Reminder: message ${contact.name} — "${message}"`);
      setTimeout(() => setBanner(null), 10000);
    });

    window.electronAPI.onFollowUpDue(({ contact }) => {
      setBanner(`Follow-up: ${contact.name} hasn't replied yet`);
      setTimeout(() => setBanner(null), 10000);
    });

    window.electronAPI.onWhatsappQr(url => {
      setQrUrl(url);
    });

    window.electronAPI.onWhatsappStatus(status => {
      setWaStatus(status);
      if (status === 'ready') setQrUrl(null);
    });
  }, []);

  // ── Helpers ──────────────────────────────────────────────────────────────────

  const getSalutation = (contact: Contact): string =>
    ['uncle', 'father'].includes(contact.relation) ? 'sir' : 'ma';

  const getMessageForContact = (contact: Contact): string => {
    const day = new Date().getDay();
    const specific = templates.find(t => t.isActive && t.dayOfWeek === day && t.channel === contact.channel && t.relation === contact.relation);
    const t = specific ?? templates.find(t => t.isActive && t.dayOfWeek === day && t.channel === contact.channel && !t.relation);
    const salutation = getSalutation(contact);
    return t
      ? t.content.replace('{name}', salutation)
      : `Good day, ${salutation}. Just checking in!`;
  };

  const getContactStatus = (contact: Contact) => {
    const today = new Date().toISOString().split('T')[0];
    const todayLogs = logs.filter(l => l.contactId === contact.id && l.timestamp.startsWith(today));
    return {
      sent: todayLogs.some(l => l.status === 'sent' || l.status === 'delivered'),
      replied: todayLogs.some(l => l.status === 'replied'),
    };
  };

  const getTodayDue = (): Contact[] => {
    const day = new Date().getDay();
    return contacts.filter(c => c.dailyTarget || (c.weeklyTarget && day === 6));
  };

  // ── Actions ───────────────────────────────────────────────────────────────────

  const markAsSent = async (contactId: string) => {
    const contact = contacts.find(c => c.id === contactId);
    if (!contact) return;

    const message = customMessages[contactId] ?? getMessageForContact(contact);

    if (contact.channel === 'WhatsApp' && contact.phone && waStatus === 'ready') {
      setSending(prev => new Set(prev).add(contactId));
      setSendError(prev => { const n = { ...prev }; delete n[contactId]; return n; });
      try {
        await window.electronAPI?.whatsappSend(contact.phone, message);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Send failed';
        setSendError(prev => ({ ...prev, [contactId]: msg }));
        setSending(prev => { const n = new Set(prev); n.delete(contactId); return n; });
        return;
      }
      setSending(prev => { const n = new Set(prev); n.delete(contactId); return n; });
    }

    const entry: MessageLog = {
      id: Date.now().toString(),
      contactId,
      timestamp: new Date().toISOString(),
      status: 'sent',
      content: message,
      method: 'manual',
    };
    await window.electronAPI?.saveLog(entry);
    setLogs(prev => [...prev, entry]);
    setContacts(prev => prev.map(c => c.id === contactId ? { ...c, lastContacted: entry.timestamp } : c));
    setCustomMessages(prev => { const n = { ...prev }; delete n[contactId]; return n; });
  };

  const markAsReplied = async (contactId: string) => {
    await window.electronAPI?.markAsReplied(contactId);
    const today = new Date().toISOString().split('T')[0];
    setLogs(prev => prev.map(l =>
      l.contactId === contactId && l.timestamp.startsWith(today) && (l.status === 'sent' || l.status === 'delivered')
        ? { ...l, status: 'replied' as const }
        : l
    ));
  };

  const handleSaveContact = async (contact: Contact) => {
    if (editingContact) {
      await window.electronAPI?.updateContact(contact);
      setContacts(prev => prev.map(c => c.id === contact.id ? contact : c));
      setEditingContact(null);
    } else {
      await window.electronAPI?.addContact(contact);
      setContacts(prev => [...prev, contact]);
      setShowContactModal(false);
    }
  };

  const handleToggleStartup = async (enabled: boolean) => {
    await window.electronAPI?.toggleStartup(enabled);
    setConfig(prev => ({ ...prev, startupEnabled: enabled }));
  };

  const handleConnectWhatsApp = () => {
    window.electronAPI?.whatsappInit();
    setWaStatus('connecting');
  };

  const handleDisconnectWhatsApp = async () => {
    await window.electronAPI?.whatsappDisconnect();
    setWaStatus('disconnected');
    setQrUrl(null);
  };

  // ── Derived state ─────────────────────────────────────────────────────────────

  const todayDue = getTodayDue();
  const todaySent = todayDue.filter(c => getContactStatus(c).sent).length;
  const todayReplied = todayDue.filter(c => getContactStatus(c).replied).length;
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const navItems: { id: Tab; label: string; icon: JSX.Element }[] = [
    { id: 'home',      label: 'Home',      icon: <IconHome /> },
    { id: 'contacts',  label: 'Contacts',  icon: <IconUsers /> },
    { id: 'templates', label: 'Templates', icon: <IconMessage /> },
    { id: 'logs',      label: 'History',   icon: <IconClock /> },
    { id: 'settings',  label: 'Settings',  icon: <IconSettings /> },
  ];

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div className="app">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo">F</div>
          <span className="brand-name">FamilyText</span>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              className={`nav-item${activeTab === item.id ? ' active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* WhatsApp status at bottom of sidebar */}
        <div className="sidebar-wa">
          <WaStatusDot status={waStatus} />
          {waStatus === 'disconnected' && (
            <button className="btn-wa-connect" onClick={handleConnectWhatsApp}>
              <IconWifi /> Connect
            </button>
          )}
          {waStatus === 'qr' && (
            <button className="btn-wa-connect" onClick={() => setQrUrl(qrUrl)}>
              Show QR
            </button>
          )}
          {waStatus === 'ready' && (
            <button className="btn-wa-disconnect" onClick={handleDisconnectWhatsApp}>
              Disconnect
            </button>
          )}
        </div>

        <div className="sidebar-footer">
          <span>{contacts.length} contact{contacts.length !== 1 ? 's' : ''}</span>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="main">
        {banner && (
          <div className="banner">
            <span>{banner}</span>
            <button onClick={() => setBanner(null)}><IconX /></button>
          </div>
        )}

        {/* ── HOME ── */}
        {activeTab === 'home' && (
          <div className="page">
            <div className="page-header">
              <div>
                <h1 className="page-title">{greeting}</h1>
                <p className="page-subtitle">{dateStr}</p>
              </div>
              {waStatus !== 'ready' && (
                <button className="btn-wa-setup" onClick={handleConnectWhatsApp}>
                  <IconWifi />
                  {waStatus === 'connecting' ? 'Connecting...' : 'Set up WhatsApp sending'}
                </button>
              )}
            </div>

            <div className="stats-row">
              <div className="stat-card">
                <div className="stat-value">{todayDue.length}</div>
                <div className="stat-label">Due today</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{ color: 'var(--success)' }}>{todaySent}</div>
                <div className="stat-label">Sent</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{ color: 'var(--primary)' }}>{todayReplied}</div>
                <div className="stat-label">Replied</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{contacts.length}</div>
                <div className="stat-label">Contacts</div>
              </div>
            </div>

            <div className="section">
              <h2 className="section-title">Due today</h2>
              {todayDue.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon"><IconCheck /></div>
                  <p>All caught up — nothing due today.</p>
                </div>
              ) : (
                <div className="due-grid">
                  {todayDue.map(contact => {
                    const status = getContactStatus(contact);
                    const message = getMessageForContact(contact);
                    const isSending = sending.has(contact.id);
                    const error = sendError[contact.id];
                    const canSendViaWA = contact.channel === 'WhatsApp' && !!contact.phone && waStatus === 'ready';
                    const missingPhone = contact.channel === 'WhatsApp' && !contact.phone && waStatus === 'ready';

                    return (
                      <div key={contact.id} className={`due-card${status.replied ? ' due-card--replied' : status.sent ? ' due-card--sent' : ''}`}>
                        <div className="due-card-top">
                          <Avatar name={contact.name} size="md" />
                          <div className="due-card-info">
                            <strong>{contact.name}</strong>
                            <span>{contact.relation}</span>
                          </div>
                          <ChannelPill channel={contact.channel} />
                        </div>

                        {status.sent ? (
                          <p className="due-message">{message}</p>
                        ) : (
                          <textarea
                            className="due-message-input"
                            value={customMessages[contact.id] ?? message}
                            onChange={e => setCustomMessages(prev => ({ ...prev, [contact.id]: e.target.value }))}
                            rows={3}
                          />
                        )}

                        {error && <p className="send-error">{error}</p>}

                        {missingPhone && !status.sent && (
                          <p className="send-warning">Add a phone number to send via WhatsApp</p>
                        )}

                        <div className="due-actions">
                          {!status.sent && (
                            <button
                              className={`btn-primary btn-sm${isSending ? ' btn-loading' : ''}`}
                              onClick={() => markAsSent(contact.id)}
                              disabled={isSending}
                            >
                              {canSendViaWA ? <IconSend /> : <IconCheck />}
                              {isSending ? 'Sending...' : canSendViaWA ? 'Send via WhatsApp' : 'Mark as sent'}
                            </button>
                          )}
                          {status.sent && !status.replied && (
                            <>
                              <StatusBadge status="sent" />
                              <button className="btn-ghost btn-sm" onClick={() => markAsReplied(contact.id)}>
                                Mark replied
                              </button>
                            </>
                          )}
                          {status.sent && status.replied && <StatusBadge status="replied" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── CONTACTS ── */}
        {activeTab === 'contacts' && (
          <div className="page">
            <div className="page-header">
              <div>
                <h1 className="page-title">Contacts</h1>
                <p className="page-subtitle">{contacts.length} people in your circle</p>
              </div>
              <button className="btn-primary" onClick={() => setShowContactModal(true)}>
                <IconPlus /> Add contact
              </button>
            </div>

            <div className="contact-grid">
              {contacts.map(contact => {
                const status = getContactStatus(contact);
                return (
                  <div key={contact.id} className="contact-card">
                    <div className="contact-card-top">
                      <Avatar name={contact.name} size="lg" />
                      {(status.sent || status.replied) && (
                        <div className={`contact-today-dot ${status.replied ? 'dot-replied' : 'dot-sent'}`} />
                      )}
                    </div>
                    <h3 className="contact-name">{contact.name}</h3>
                    <p className="contact-relation">{contact.relation}</p>
                    {contact.phone ? (
                      <p className="contact-phone">{contact.phone}</p>
                    ) : contact.channel === 'WhatsApp' ? (
                      <p className="contact-phone contact-phone--missing">No phone number</p>
                    ) : null}
                    <div className="contact-pills">
                      <ChannelPill channel={contact.channel} />
                      {contact.dailyTarget && <span className="target-pill">Daily</span>}
                      {contact.weeklyTarget && <span className="target-pill">Weekly</span>}
                    </div>
                    {contact.lastContacted && (
                      <p className="contact-last">Last: {new Date(contact.lastContacted).toLocaleDateString()}</p>
                    )}
                    {contact.notes && <p className="contact-notes">{contact.notes}</p>}
                    <button className="btn-ghost btn-sm contact-edit" onClick={() => setEditingContact(contact)}>
                      Edit
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── TEMPLATES ── */}
        {activeTab === 'templates' && (
          <div className="page">
            <div className="page-header">
              <div>
                <h1 className="page-title">Templates</h1>
                <p className="page-subtitle">Message template per day of the week</p>
              </div>
            </div>
            <div className="templates-grid">
              {DAY_FULL.map((day, i) => {
                const isToday = i === now.getDay();
                const dayTemplates = templates.filter(t => t.dayOfWeek === i);
                return (
                  <div key={i} className={`day-card${isToday ? ' day-card--today' : ''}`}>
                    <div className="day-card-header">
                      <span className="day-short">{DAY_SHORT[i]}</span>
                      <span className="day-full">{day}</span>
                      {isToday && <span className="today-pill">Today</span>}
                    </div>
                    {dayTemplates.length === 0 ? (
                      <p className="day-empty">No template set</p>
                    ) : dayTemplates.map(t => (
                      <div key={t.id} className="template-entry">
                        <ChannelPill channel={t.channel} />
                        <p className="template-text">{t.content}</p>
                        {!t.isActive && <span className="inactive-badge">Inactive</span>}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── HISTORY ── */}
        {activeTab === 'logs' && (
          <div className="page">
            <div className="page-header">
              <div>
                <h1 className="page-title">History</h1>
                <p className="page-subtitle">{logs.length} message{logs.length !== 1 ? 's' : ''} logged</p>
              </div>
            </div>
            {logs.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><IconClock /></div>
                <p>No messages yet. Send your first one from the Home tab.</p>
              </div>
            ) : (
              <div className="log-list">
                {[...logs]
                  .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                  .map(log => {
                    const contact = contacts.find(c => c.id === log.contactId);
                    return (
                      <div key={log.id} className="log-item">
                        <Avatar name={contact?.name ?? '?'} size="sm" />
                        <div className="log-body">
                          <div className="log-row">
                            <span className="log-name">{contact?.name ?? 'Unknown'}</span>
                            <div className="log-badges">
                              {log.method && (
                                <span className={`method-badge method-badge--${log.method}`}>{log.method}</span>
                              )}
                              <StatusBadge status={log.status} />
                            </div>
                          </div>
                          <p className="log-content">{log.content}</p>
                          <time className="log-time">
                            {new Date(log.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                          </time>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* ── SETTINGS ── */}
        {activeTab === 'settings' && (
          <div className="page">
            <div className="page-header">
              <div>
                <h1 className="page-title">Settings</h1>
                <p className="page-subtitle">Configure your reminder preferences</p>
              </div>
            </div>
            <div className="settings-stack">
              <div className="settings-card">
                <h3>WhatsApp</h3>
                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Connection status</div>
                    <div className="setting-desc">
                      {waStatus === 'ready' && 'Connected — messages will be sent automatically.'}
                      {waStatus === 'connecting' && 'Initializing WhatsApp client...'}
                      {waStatus === 'qr' && 'Waiting for QR scan. Check the QR modal.'}
                      {waStatus === 'disconnected' && 'Not connected. Click Connect to start.'}
                    </div>
                  </div>
                  <div>
                    {waStatus === 'disconnected' && (
                      <button className="btn-primary" onClick={handleConnectWhatsApp}><IconWifi /> Connect</button>
                    )}
                    {waStatus === 'ready' && (
                      <button className="btn-ghost" onClick={handleDisconnectWhatsApp}>Disconnect</button>
                    )}
                    {waStatus === 'qr' && (
                      <button className="btn-primary" onClick={() => { /* qrUrl already set */ }}>Show QR</button>
                    )}
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <h3>Startup</h3>
                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Launch at login</div>
                    <div className="setting-desc">Automatically start when you log into Windows</div>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={config.startupEnabled} onChange={e => handleToggleStartup(e.target.checked)} />
                    <span className="toggle-track" />
                  </label>
                </div>
              </div>

              <div className="settings-card">
                <h3>Notifications</h3>
                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">OS notifications</div>
                    <div className="setting-desc">Show system notifications when reminders are due</div>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={config.notificationEnabled} readOnly />
                    <span className="toggle-track" />
                  </label>
                </div>
              </div>

              <div className="settings-card">
                <h3>Follow-up</h3>
                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Follow-up after {config.followUpHours} hours</div>
                    <div className="setting-desc">Reminded if no reply within this window</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {qrUrl && <QrModal qrUrl={qrUrl} onClose={() => setQrUrl(null)} />}

      {(showContactModal || editingContact) && (
        <ContactModal
          contact={editingContact}
          onSave={handleSaveContact}
          onClose={() => { setShowContactModal(false); setEditingContact(null); }}
        />
      )}
    </div>
  );
}
