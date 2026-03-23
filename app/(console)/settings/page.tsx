"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`w-11 h-6 rounded-full relative transition-colors border-[3px] flex items-center shrink-0 ${
        enabled ? 'bg-[#0a23a0] border-[#0a23a0]' : 'bg-gray-300 border-gray-300'
      }`}
    >
      <div className={`w-4 h-4 bg-white rounded-full absolute shadow-sm transition-all ${
        enabled ? 'right-0 translate-x-[-1px]' : 'left-0 translate-x-[1px]'
      }`}></div>
    </button>
  );
}

function DarkToggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`w-11 h-6 rounded-full relative transition-colors shadow-inner flex items-center border-[3px] shrink-0 ${
        enabled ? 'bg-[#4c67c5] border-[#4c67c5]' : 'bg-[#2d4399] border-[#2d4399]'
      }`}
    >
      <div className={`w-4 h-4 rounded-full absolute shadow-sm transition-all ${
        enabled ? 'bg-white right-0 translate-x-[-1px]' : 'bg-[#6c86e0] left-0 translate-x-[1px]'
      }`}></div>
    </button>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('Account');
  const [saved, setSaved] = useState(false);
  
  // Profile
  const [fullName, setFullName] = useState('Admin User');
  const [email, setEmail] = useState('admin@nexusfleet.com');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  
  // Modals
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  
  // Security
  const [twoFa, setTwoFa] = useState(true);
  
  // Notifications
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [newBookings, setNewBookings] = useState(false);
  const [maintenanceAlerts, setMaintenanceAlerts] = useState(true);
  const [systemUpdates, setSystemUpdates] = useState(false);

  const tabs = ['Account', 'Notifications', 'Security'];

  useEffect(() => {
    const data = localStorage.getItem('fleet_admin_settings');
    if (data) {
      try {
        const p = JSON.parse(data);
        if (p.fullName !== undefined) setFullName(p.fullName);
        if (p.email !== undefined) setEmail(p.email);
        if (p.twoFa !== undefined) setTwoFa(p.twoFa);
        if (p.emailNotif !== undefined) setEmailNotif(p.emailNotif);
        if (p.pushNotif !== undefined) setPushNotif(p.pushNotif);
        if (p.smsAlerts !== undefined) setSmsAlerts(p.smsAlerts);
        if (p.newBookings !== undefined) setNewBookings(p.newBookings);
        if (p.maintenanceAlerts !== undefined) setMaintenanceAlerts(p.maintenanceAlerts);
        if (p.systemUpdates !== undefined) setSystemUpdates(p.systemUpdates);
      } catch (e) {}
    }
  }, []);

  const handleSave = () => {
    const prefs = {
      fullName, email, twoFa, emailNotif, pushNotif, smsAlerts, newBookings, maintenanceAlerts, systemUpdates, avatarUrl
    };
    localStorage.setItem('fleet_admin_settings', JSON.stringify(prefs));
    
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExportData = () => {
    const data = localStorage.getItem('fleet_admin_settings') || "{}";
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `admin-settings-${new Date().getTime()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDiscard = () => {
    setFullName('Admin User');
    setEmail('admin@nexusfleet.com');
    setTwoFa(true);
    setEmailNotif(true);
    setPushNotif(true);
    setSmsAlerts(false);
    setNewBookings(false);
    setMaintenanceAlerts(true);
    setSystemUpdates(false);
  };

  return (
    <div className="p-8 md:p-10 space-y-8 overflow-y-auto h-full custom-scrollbar bg-[#fcfdff]">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="font-headline text-[32px] font-extrabold text-[#1a233a] tracking-tight mb-2">
            Settings
          </h2>
          <p className="text-gray-500 text-base font-semibold">
            Manage your architectural fleet preferences and security protocols.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button type="button" onClick={handleDiscard} className="px-6 py-2.5 bg-[#eaf0fc] text-[#0a23a0] text-sm font-extrabold rounded-lg transition-colors hover:bg-[#e0e8f8]">
            Discard Changes
          </button>
          <button type="button" onClick={handleSave} className={`px-6 py-2.5 text-sm font-extrabold rounded-lg transition-colors ${saved ? 'bg-[#4ade80] text-white' : 'bg-[#0a23a0] text-white hover:bg-[#081b85]'}`}>
            {saved ? '✓ Saved!' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-100 flex gap-8">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-4 text-sm font-extrabold transition-colors border-b-2 ${
              activeTab === tab
                ? 'border-[#0a23a0] text-[#0a23a0]'
                : 'border-transparent text-gray-500 hover:text-[#1a233a]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Account Tab */}
      {activeTab === 'Account' && (
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-8">
            <div className="bg-white rounded-[1.5rem] p-8 shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-gray-50">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-extrabold text-[#1a233a]">Profile Settings</h3>
                <span className="px-3 py-1 bg-[#eaf0fc] text-[#0a23a0] text-[10px] font-extrabold uppercase tracking-widest rounded-full">
                  Primary Identity
                </span>
              </div>
              
              <div className="flex flex-col md:flex-row gap-10">
                <div className="flex flex-col items-center shrink-0">
                  <div className="relative mb-4">
                    <div className="w-32 h-32 rounded-3xl bg-[#fcece0] flex items-center justify-center overflow-hidden border-[6px] border-[#f4f7fa] shadow-sm relative">
                       {avatarUrl ? (
                         <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                       ) : (
                         <span className="material-symbols-outlined text-[80px] text-white opacity-90 translate-y-2">person</span>
                       )}
                    </div>
                    <label className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-[#0a23a0] text-white flex items-center justify-center shadow-lg hover:bg-[#081b85] transition-colors border-2 border-white cursor-pointer">
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                      <input 
                        type="file" 
                        accept="image/*"
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const url = URL.createObjectURL(file);
                            setAvatarUrl(url);
                          }
                        }}
                      />
                    </label>
                  </div>
                  <p className="text-xs font-semibold text-gray-500 text-center leading-relaxed mt-2">
                    JPG or PNG.<br />Max 800K.
                  </p>
                </div>

                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
                  <div>
                    <label className="block text-[10px] font-extrabold text-gray-700 uppercase tracking-widest mb-2">Full Name</label>
                    <input 
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-5 py-3.5 bg-[#f5f7fc] border-none rounded-xl text-sm font-semibold text-[#1a233a] outline-none focus:ring-2 focus:ring-[#0a23a0]/20 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold text-gray-700 uppercase tracking-widest mb-2">Role</label>
                    <div className="relative">
                      <input 
                        defaultValue="System Administrator" 
                        disabled
                        className="w-full px-5 py-3.5 bg-[#eaf0fc] text-gray-600 border-none rounded-xl text-sm font-semibold outline-none pr-12 cursor-not-allowed"
                      />
                      <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 text-[16px]">lock</span>
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-extrabold text-gray-700 uppercase tracking-widest mb-2">Email Address</label>
                    <input 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      type="email"
                      className="w-full px-5 py-3.5 bg-[#f5f7fc] border-none rounded-xl text-sm font-semibold text-[#1a233a] outline-none focus:ring-2 focus:ring-[#0a23a0]/20 transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-[360px] shrink-0">
            <div className="bg-[#112d8a] rounded-[1.5rem] p-8 text-white h-full relative overflow-hidden flex flex-col">
               <div className="relative z-10 mb-8 mt-2">
                 <h3 className="text-[22px] font-bold mb-3 leading-snug tracking-tight">Quick<br/>Actions</h3>
                 <p className="text-[12px] text-blue-200/90 font-medium leading-[1.6]">
                   Common administrative tasks for your account.
                 </p>
               </div>

               <div className="space-y-4 relative z-10">
                 <button onClick={handleExportData} className="w-full flex items-center gap-3 bg-white/10 rounded-xl p-4 hover:bg-white/20 transition-colors text-left">
                   <span className="material-symbols-outlined text-blue-200">download</span>
                   <div>
                     <p className="text-sm font-bold">Export Data</p>
                     <p className="text-[11px] text-blue-200/70">Download all account data</p>
                   </div>
                 </button>
                 <button onClick={() => router.push('/dashboard')} className="w-full flex items-center gap-3 bg-white/10 rounded-xl p-4 hover:bg-white/20 transition-colors text-left">
                   <span className="material-symbols-outlined text-blue-200">history</span>
                   <div>
                     <p className="text-sm font-bold">Activity Log</p>
                     <p className="text-[11px] text-blue-200/70">View recent actions</p>
                   </div>
                 </button>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'Notifications' && (
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-8">
            <div className="bg-white rounded-[1.5rem] p-8 shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-gray-50">
              <h3 className="text-xl font-extrabold text-[#1a233a] mb-8">Notification Channels</h3>
              <div className="space-y-6">
                <div className="flex items-center justify-between p-5 rounded-2xl bg-[#f5f7fc]">
                  <div className="flex items-center gap-5">
                    <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-[#0a23a0] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">mail</span>
                    </div>
                    <div>
                      <h4 className="font-extrabold text-[#1a233a] text-sm">Email Notifications</h4>
                      <p className="text-[12px] font-medium text-gray-500 mt-0.5">Receive alerts via email</p>
                    </div>
                  </div>
                  <Toggle enabled={emailNotif} onToggle={() => setEmailNotif(!emailNotif)} />
                </div>
                <div className="flex items-center justify-between p-5 rounded-2xl bg-[#f5f7fc]">
                  <div className="flex items-center gap-5">
                    <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-[#0a23a0] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">notifications</span>
                    </div>
                    <div>
                      <h4 className="font-extrabold text-[#1a233a] text-sm">Push Notifications</h4>
                      <p className="text-[12px] font-medium text-gray-500 mt-0.5">Browser push alerts</p>
                    </div>
                  </div>
                  <Toggle enabled={pushNotif} onToggle={() => setPushNotif(!pushNotif)} />
                </div>
                <div className="flex items-center justify-between p-5 rounded-2xl bg-[#f5f7fc]">
                  <div className="flex items-center gap-5">
                    <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-[#0a23a0] shrink-0">
                      <span className="material-symbols-outlined text-[20px]">chat</span>
                    </div>
                    <div>
                      <h4 className="font-extrabold text-[#1a233a] text-sm">SMS Alerts</h4>
                      <p className="text-[12px] font-medium text-gray-500 mt-0.5">Text message notifications</p>
                    </div>
                  </div>
                  <Toggle enabled={smsAlerts} onToggle={() => setSmsAlerts(!smsAlerts)} />
                </div>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-[360px] shrink-0">
            <div className="bg-[#112d8a] rounded-[1.5rem] p-8 text-white h-full relative overflow-hidden flex flex-col">
               <div className="relative z-10 mb-8 mt-2">
                 <h3 className="text-[22px] font-bold mb-3 leading-snug tracking-tight">Notification<br/>Types</h3>
                 <p className="text-[12px] text-blue-200/90 font-medium leading-[1.6]">
                   Control which events trigger notifications.
                 </p>
               </div>

               <div className="space-y-6 relative z-10">
                 <div className="flex gap-4 items-start cursor-pointer" onClick={() => setNewBookings(!newBookings)}>
                   <div className={`w-4 h-4 rounded-sm mt-0.5 flex-shrink-0 flex items-center justify-center ${newBookings ? 'bg-white' : 'border border-blue-300 bg-transparent'}`}>
                     {newBookings && <span className="material-symbols-outlined text-[12px] text-[#112d8a]">check</span>}
                   </div>
                   <div>
                     <p className="text-sm font-bold mb-0.5 text-white">New Bookings</p>
                     <p className="text-[11px] text-blue-200/70 leading-[1.6] font-medium">When a customer reserves a vehicle</p>
                   </div>
                 </div>
                 <div className="flex gap-4 items-start cursor-pointer" onClick={() => setMaintenanceAlerts(!maintenanceAlerts)}>
                   <div className={`w-4 h-4 rounded-sm mt-0.5 flex-shrink-0 flex items-center justify-center ${maintenanceAlerts ? 'bg-white' : 'border border-blue-300 bg-transparent'}`}>
                     {maintenanceAlerts && <span className="material-symbols-outlined text-[12px] text-[#112d8a]">check</span>}
                   </div>
                   <div>
                     <p className="text-sm font-bold mb-0.5 text-white">Maintenance Alerts</p>
                     <p className="text-[11px] text-blue-200/70 leading-[1.6] font-medium">Engine service and tire rotation reminders</p>
                   </div>
                 </div>
                 <div className="flex gap-4 items-start cursor-pointer" onClick={() => setSystemUpdates(!systemUpdates)}>
                   <div className={`w-4 h-4 rounded-sm mt-0.5 flex-shrink-0 flex items-center justify-center ${systemUpdates ? 'bg-white' : 'border border-blue-300 bg-transparent'}`}>
                     {systemUpdates && <span className="material-symbols-outlined text-[12px] text-[#112d8a]">check</span>}
                   </div>
                   <div>
                     <p className="text-sm font-bold mb-0.5 text-white">System Updates</p>
                     <p className="text-[11px] text-blue-200/70 leading-[1.6] font-medium">Quarterly reports and portal upgrades</p>
                   </div>
                 </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'Security' && (
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-8">
            <div className="bg-white rounded-[1.5rem] p-8 shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-gray-50">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-extrabold text-[#1a233a]">Security</h3>
                <button type="button" className="text-[#0a23a0] text-sm font-extrabold hover:underline">
                  View Audit Log
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-5 rounded-2xl bg-[#f5f7fc] border border-transparent">
                  <div className="flex items-center gap-5">
                     <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-[#0a23a0] shrink-0">
                       <span className="material-symbols-outlined text-[20px]">key</span>
                     </div>
                     <div>
                       <h4 className="font-extrabold text-[#1a233a] text-sm">Password change</h4>
                       <p className="text-[12px] font-medium text-gray-500 mt-0.5">Last updated 4 months ago</p>
                     </div>
                  </div>
                  <button 
                    onClick={() => setIsPasswordModalOpen(true)}
                    className="px-5 py-2.5 bg-white border border-gray-200 text-[#1a233a] text-xs font-extrabold rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    Update
                  </button>
                </div>

                <div className="flex items-center justify-between p-5 rounded-2xl bg-[#f5f7fc] border border-transparent">
                  <div className="flex items-center gap-5">
                     <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-[#0a23a0] shrink-0">
                       <span className="material-symbols-outlined text-[20px]">verified_user</span>
                     </div>
                     <div>
                       <h4 className="font-extrabold text-[#1a233a] text-sm">Two-factor authentication (2FA)</h4>
                       <p className="text-[12px] font-medium text-gray-500 mt-0.5">Secure your account with SMS or Authenticator</p>
                     </div>
                  </div>
                  <Toggle enabled={twoFa} onToggle={() => setTwoFa(!twoFa)} />
                </div>

                <div className="flex items-center justify-between p-5 rounded-2xl bg-[#f5f7fc] border border-transparent">
                  <div className="flex items-center gap-5">
                     <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-[#0a23a0] shrink-0">
                       <span className="material-symbols-outlined text-[20px]">devices</span>
                     </div>
                     <div>
                       <h4 className="font-extrabold text-[#1a233a] text-sm">Active Sessions</h4>
                       <p className="text-[12px] font-medium text-gray-500 mt-0.5">1 active session on this device</p>
                     </div>
                  </div>
                  <button 
                    onClick={() => setIsSessionModalOpen(true)}
                    className="px-5 py-2.5 bg-white border border-gray-200 text-[#1a233a] text-xs font-extrabold rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    Manage
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-[360px] shrink-0">
            <div className="bg-[#112d8a] rounded-[1.5rem] p-8 text-white h-full relative overflow-hidden flex flex-col">
               <div className="relative z-10 mb-6 mt-2">
                 <h3 className="text-[22px] font-bold mb-3 leading-snug tracking-tight">Security<br/>Status</h3>
               </div>
               <div className="space-y-5 relative z-10">
                 <div className="flex items-center gap-3">
                   <span className={`material-symbols-outlined text-[20px] ${twoFa ? 'text-[#4ade80]' : 'text-red-400'}`}>
                     {twoFa ? 'check_circle' : 'cancel'}
                   </span>
                   <span className="text-sm font-semibold">2FA {twoFa ? 'Enabled' : 'Disabled'}</span>
                 </div>
                 <div className="flex items-center gap-3">
                   <span className="material-symbols-outlined text-[20px] text-[#4ade80]">check_circle</span>
                   <span className="text-sm font-semibold">SSL Encrypted</span>
                 </div>
                 <div className="flex items-center gap-3">
                   <span className="material-symbols-outlined text-[20px] text-[#4ade80]">check_circle</span>
                   <span className="text-sm font-semibold">Supabase RLS Active</span>
                 </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Password Modal */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 bg-[#1a233a] bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden flex flex-col items-center p-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-[#eaf0fc] text-[#0a23a0] rounded-full flex items-center justify-center mb-6">
              <span className="material-symbols-outlined text-[32px]">lock_reset</span>
            </div>
            <h3 className="text-2xl font-extrabold text-[#1a233a] mb-2 text-center tracking-tight">Update Password</h3>
            <p className="text-gray-500 text-sm font-medium mb-8 text-center px-4 leading-relaxed">
              Ensure your account stays secure by using a strong, unique password.
            </p>
            
            <form className="w-full space-y-4" onSubmit={(e) => { e.preventDefault(); setIsPasswordModalOpen(false); alert("Password updated successfully!"); }}>
              <div>
                <label className="block text-[10px] font-extrabold text-gray-700 uppercase tracking-widest mb-1.5 ml-1">Current Password</label>
                <input required type="password" placeholder="••••••••" className="w-full bg-[#f4f7fa] border-none rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#0a23a0]/20 transition-all font-mono" />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-gray-700 uppercase tracking-widest mb-1.5 ml-1">New Password</label>
                <input required type="password" placeholder="••••••••" className="w-full bg-[#f4f7fa] border-none rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#0a23a0]/20 transition-all font-mono" />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-gray-700 uppercase tracking-widest mb-1.5 ml-1">Confirm New Password</label>
                <input required type="password" placeholder="••••••••" className="w-full bg-[#f4f7fa] border-none rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#0a23a0]/20 transition-all font-mono mb-4" />
              </div>
              
              <div className="flex gap-3 w-full mt-2">
                <button type="button" onClick={() => setIsPasswordModalOpen(false)} className="flex-1 px-5 py-3.5 bg-gray-100 text-[#1a233a] text-sm font-extrabold rounded-xl hover:bg-gray-200 transition-colors">
                  Cancel
                </button>
                <button type="submit" className="flex-1 px-5 py-3.5 bg-[#0a23a0] text-white text-sm font-extrabold rounded-xl hover:bg-[#081b85] shadow-md transition-colors">
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Session Modal */}
      {isSessionModalOpen && (
        <div className="fixed inset-0 bg-[#1a233a] bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden flex flex-col p-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-extrabold text-[#1a233a] tracking-tight">Active Sessions</h3>
                <p className="text-gray-500 text-sm font-medium mt-1">Manage devices logged into your account.</p>
              </div>
              <button onClick={() => setIsSessionModalOpen(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors">
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            
            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-4 p-4 rounded-xl border-2 border-[#0a23a0] bg-[#f5f7fc]">
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#0a23a0] shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">computer</span>
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-[#1a233a]">Windows Device</h4>
                  <p className="text-[11px] font-medium text-gray-500">Localhost • Current browser session</p>
                </div>
                <div className="px-2 py-1 bg-[#4ade80]/10 text-[#22c55e] text-[10px] font-bold uppercase tracking-widest rounded-full">
                  Active
                </div>
              </div>
            </div>
            
            <p className="text-xs text-center text-gray-500 font-medium mb-6">
              If you don't instantly recognize a device, you should revoke its session to log it out immediately.
            </p>
            
            <button 
              onClick={() => {
                setIsSessionModalOpen(false);
                router.push('/login');
              }}
              className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-red-50 text-red-600 text-sm font-extrabold rounded-xl hover:bg-red-100 transition-colors group"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">logout</span>
              Revoke All Sessions
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
