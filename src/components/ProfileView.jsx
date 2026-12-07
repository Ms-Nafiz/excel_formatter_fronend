import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  User,
  Mail,
  Shield,
  Key,
  CheckCircle2,
  AlertCircle,
  Save,
  Lock,
  Calendar,
  Users,
  FileSpreadsheet,
  Layers,
  Crown,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  ArrowRight,
  Eye,
  EyeOff,
  UserPlus,
  Trash2,
  X,
  Globe,
  Database,
  Plug,
  RotateCcw
} from 'lucide-react';

export default function ProfileView() {
  const { user, role, isAdmin, isAuthority, updateUser } = useAuth();

  // Profile Edit State
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);
  const [profileError, setProfileError] = useState(null);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState(null);
  const [passwordError, setPasswordError] = useState(null);

  // Admin: All Users List & Management
  const [allUsers, setAllUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [userRoleMsg, setUserRoleMsg] = useState(null);

  // Admin: Add New User Modal State
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserData, setNewUserData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
  });
  const [creatingUser, setCreatingUser] = useState(false);
  const [createUserError, setCreateUserError] = useState(null);
  const [deletingUserId, setDeletingUserId] = useState(null);

  // EasyEBilling Integration Credentials State
  const [ebUrl, setEbUrl] = useState('https://catv.easyebilling.com');
  const [ebEmail, setEbEmail] = useState('');
  const [ebPassword, setEbPassword] = useState('');
  const [ebShowPassword, setEbShowPassword] = useState(false);
  const [ebHasPassword, setEbHasPassword] = useState(false);
  const [ebIsConfigured, setEbIsConfigured] = useState(false);
  const [ebUseAsDefault, setEbUseAsDefault] = useState(false);
  const [ebEffective, setEbEffective] = useState({ url: '', email: '', source: 'env' });
  const [ebLoading, setEbLoading] = useState(true);
  const [ebSaving, setEbSaving] = useState(false);
  const [ebTesting, setEbTesting] = useState(false);
  const [ebClearing, setEbClearing] = useState(false);
  const [ebStatus, setEbStatus] = useState(null); // null | 'connected' | 'verification_required' | 'error'
  const [ebNotice, setEbNotice] = useState(null);
  const [ebVerification, setEbVerification] = useState(null);
  const [ebOtpCode, setEbOtpCode] = useState('');
  const [ebTrustDevice, setEbTrustDevice] = useState(true);
  const [ebSendingOtp, setEbSendingOtp] = useState(false);
  const [ebVerifyingOtp, setEbVerifyingOtp] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const applyEasyebillingConfig = (config) => {
    if (!config) return;
    const p = config.profile || {};
    const eff = config.effective || {};
    setEbUrl(p.url || eff.url || 'https://catv.easyebilling.com');
    setEbEmail(p.email || eff.email || '');
    setEbHasPassword(Boolean(p.has_password));
    setEbIsConfigured(Boolean(p.is_configured));
    setEbUseAsDefault(Boolean(p.is_default));
    setEbEffective({
      url: eff.url || '',
      email: eff.email || '',
      source: eff.source || 'env',
    });
  };

  const fetchEasyebillingSettings = async () => {
    setEbLoading(true);
    try {
      const res = await api.get('/auth/easyebilling');
      if (res.data?.config) {
        applyEasyebillingConfig(res.data.config);
      }
    } catch (err) {
      console.error('Failed to fetch EasyEBilling profile settings:', err);
    } finally {
      setEbLoading(false);
    }
  };

  const checkEasyebillingLiveStatus = async () => {
    try {
      const res = await api.get('/billing/status');
      if (res.data?.success) {
        setEbStatus('connected');
        setEbVerification(null);
      } else {
        setEbStatus('error');
      }
    } catch (err) {
      if (err.response?.data?.verification_required) {
        setEbStatus('verification_required');
        setEbVerification(err.response.data.verification || { step: 'choose_channel', channels: [] });
        setEbNotice({
          type: 'warning',
          text: err.response.data.message || 'EasyEBilling requires OTP verification for this device.',
        });
      } else {
        setEbStatus('error');
      }
    }
  };

  useEffect(() => {
    fetchEasyebillingSettings();
    checkEasyebillingLiveStatus();
  }, []);

  const handleTestEasyebilling = async () => {
    setEbTesting(true);
    setEbNotice(null);
    try {
      const res = await api.post('/auth/easyebilling/test', {
        url: ebUrl.trim(),
        email: ebEmail.trim(),
        password: ebPassword || undefined,
      });
      setEbStatus('connected');
      setEbVerification(null);
      setEbNotice({
        type: 'success',
        text: res.data?.message || 'EasyEBilling login verified successfully!',
      });
    } catch (err) {
      if (err.response?.data?.verification_required) {
        setEbStatus('verification_required');
        setEbVerification(err.response.data.verification || { step: 'choose_channel', channels: [] });
        setEbNotice({
          type: 'warning',
          text: err.response.data.message || 'EasyEBilling requires OTP device verification.',
        });
      } else {
        setEbStatus('error');
        setEbVerification(null);
        const msg =
          err.response?.data?.message ||
          (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : null) ||
          'EasyEBilling login test failed.';
        setEbNotice({ type: 'error', text: msg });
      }
    } finally {
      setEbTesting(false);
    }
  };

  const handleSaveEasyebilling = async (e) => {
    e.preventDefault();
    setEbSaving(true);
    setEbNotice(null);
    try {
      const payload = {
        url: ebUrl.trim(),
        email: ebEmail.trim(),
      };
      if (ebPassword) {
        payload.password = ebPassword;
      }
      if (isAdmin) {
        payload.use_as_default = ebUseAsDefault;
      }

      const res = await api.put('/auth/easyebilling', payload);
      if (res.data?.config) {
        applyEasyebillingConfig(res.data.config);
      }
      setEbPassword('');

      if (res.data?.verified) {
        setEbStatus('connected');
        setEbVerification(null);
        setEbNotice({
          type: 'success',
          text: res.data?.message || 'EasyEBilling credentials saved and verified!',
        });
      } else if (res.data?.verification_required) {
        setEbStatus('verification_required');
        setEbVerification(res.data.verification || { step: 'choose_channel', channels: [] });
        setEbNotice({
          type: 'warning',
          text: res.data?.message || 'Credentials saved! Please complete OTP verification below.',
        });
      } else {
        setEbStatus('error');
        setEbVerification(null);
        setEbNotice({
          type: 'warning',
          text: res.data?.message || 'Credentials saved, but EasyEBilling login failed.',
        });
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : null) ||
        'Failed to save EasyEBilling credentials.';
      setEbNotice({ type: 'error', text: msg });
    } finally {
      setEbSaving(false);
    }
  };

  const handleSendEasyebillingOtp = async (channel = 'sms') => {
    setEbSendingOtp(true);
    setEbNotice(null);
    try {
      const res = await api.post('/auth/easyebilling/send-otp', { channel });
      if (res.data?.verified) {
        setEbStatus('connected');
        setEbVerification(null);
        setEbOtpCode('');
        setEbNotice({ type: 'success', text: res.data.message || 'Device verified & connected!' });
      } else {
        setEbStatus('verification_required');
        setEbVerification(res.data?.verification || { step: 'enter_code', channels: [] });
        setEbNotice({
          type: res.data?.success ? 'success' : 'error',
          text: res.data?.message || 'OTP code sent. Please enter the code below.',
        });
      }
    } catch (err) {
      setEbNotice({
        type: 'error',
        text: err.response?.data?.message || 'Failed to send OTP code.',
      });
    } finally {
      setEbSendingOtp(false);
    }
  };

  const handleVerifyEasyebillingOtp = async (e) => {
    e.preventDefault();
    if (!ebOtpCode.trim()) return;
    setEbVerifyingOtp(true);
    setEbNotice(null);
    try {
      const res = await api.post('/auth/easyebilling/verify-otp', {
        code: ebOtpCode.trim(),
        trust_device: ebTrustDevice,
      });
      if (res.data?.verified) {
        setEbStatus('connected');
        setEbVerification(null);
        setEbOtpCode('');
        setEbNotice({
          type: 'success',
          text: res.data?.message || 'Device verified & EasyEBilling connected permanently!',
        });
      } else {
        if (res.data?.verification) {
          setEbVerification(res.data.verification);
        }
        setEbNotice({
          type: 'error',
          text: res.data?.message || 'Invalid OTP code. Please try again.',
        });
      }
    } catch (err) {
      setEbNotice({
        type: 'error',
        text: err.response?.data?.message || 'OTP verification failed.',
      });
    } finally {
      setEbVerifyingOtp(false);
    }
  };

  const handleResetEasyebilling = async () => {
    if (!window.confirm('Remove your personal EasyEBilling credentials and fall back to workspace default / .env?')) {
      return;
    }
    setEbClearing(true);
    setEbNotice(null);
    try {
      const res = await api.delete('/auth/easyebilling');
      if (res.data?.config) {
        applyEasyebillingConfig(res.data.config);
      }
      setEbPassword('');
      setEbNotice({
        type: 'success',
        text: res.data?.message || 'Personal EasyEBilling credentials removed.',
      });
      checkEasyebillingLiveStatus();
    } catch (err) {
      setEbNotice({
        type: 'error',
        text: err.response?.data?.message || 'Failed to clear EasyEBilling credentials.',
      });
    } finally {
      setEbClearing(false);
    }
  };

  // Fetch all users for Admin
  const fetchAllUsers = async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    try {
      const res = await api.get('/auth/users');
      setAllUsers(res.data?.users || []);
    } catch (err) {
      console.error('Failed to fetch users list:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchAllUsers();
    }
  }, [isAdmin]);

  // Handle Profile Update
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    setProfileError(null);

    try {
      const res = await api.put('/auth/profile', {
        name: name.trim(),
        email: email.trim(),
      });
      if (res.data?.user) {
        updateUser(res.data.user);
      }
      setProfileMsg(res.data?.message || 'Profile updated successfully!');
      setTimeout(() => setProfileMsg(null), 4000);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update profile details.';
      setProfileError(msg);
    } finally {
      setProfileSaving(false);
    }
  };

  // Handle Password Change
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordSaving(true);
    setPasswordMsg(null);
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      setPasswordSaving(false);
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      setPasswordSaving(false);
      return;
    }

    try {
      const res = await api.put('/auth/change-password', {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setPasswordMsg(res.data?.message || 'Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordMsg(null), 4000);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors?.password?.[0] || 'Failed to change password.';
      setPasswordError(msg);
    } finally {
      setPasswordSaving(false);
    }
  };

  // Admin: Change Role of a User
  const handleRoleChange = async (targetUserId, newRole) => {
    setUpdatingUserId(targetUserId);
    setUserRoleMsg(null);
    try {
      const res = await api.put(`/auth/users/${targetUserId}/role`, {
        role: newRole,
      });
      setUserRoleMsg(res.data?.message || 'Role updated!');
      // Update local state
      setAllUsers((prev) =>
        prev.map((u) => (u.id === targetUserId ? { ...u, role: newRole } : u))
      );
      // If updating current user's role
      if (targetUserId === user.id) {
        updateUser({ ...user, role: newRole });
      }
      setTimeout(() => setUserRoleMsg(null), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update user role.');
    } finally {
      setUpdatingUserId(null);
    }
  };

  // Admin: Create New User
  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreatingUser(true);
    setCreateUserError(null);

    if (newUserData.password.length < 6) {
      setCreateUserError('Password must be at least 6 characters long.');
      setCreatingUser(false);
      return;
    }

    try {
      const res = await api.post('/auth/users', {
        name: newUserData.name.trim(),
        email: newUserData.email.trim(),
        password: newUserData.password,
        role: newUserData.role,
      });

      setUserRoleMsg(res.data?.message || `User '${newUserData.name}' created successfully!`);
      setShowAddUserModal(false);
      setNewUserData({ name: '', email: '', password: '', role: 'user' });
      fetchAllUsers();
      setTimeout(() => setUserRoleMsg(null), 5000);
    } catch (err) {
      const msg = err.response?.data?.message || (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : 'Failed to create user account.');
      setCreateUserError(msg);
    } finally {
      setCreatingUser(false);
    }
  };

  // Admin: Delete User
  const handleDeleteUser = async (targetUser) => {
    if (targetUser.id === user.id) {
      alert('You cannot delete your own logged-in admin account.');
      return;
    }

    if (!window.confirm(`Are you sure you want to permanently delete user "${targetUser.name}" (${targetUser.email})?`)) {
      return;
    }

    setDeletingUserId(targetUser.id);
    try {
      const res = await api.delete(`/auth/users/${targetUser.id}`);
      setUserRoleMsg(res.data?.message || 'User deleted successfully.');
      setAllUsers((prev) => prev.filter((u) => u.id !== targetUser.id));
      setTimeout(() => setUserRoleMsg(null), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete user.');
    } finally {
      setDeletingUserId(null);
    }
  };

  const getRoleBadgeStyle = (r) => {
    switch (r) {
      case 'admin':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/30';
      case 'authority':
        return 'bg-blue-500/10 text-blue-300 border-blue-500/30';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-5xl mx-auto pb-12">
      
      {/* 1. Header Banner & Profile Overview */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 relative overflow-hidden bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-indigo-950/20">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6 relative z-10">
          
          {/* Avatar */}
          <div className="relative">
            <div className={`w-24 h-24 rounded-3xl flex items-center justify-center text-3xl font-extrabold shadow-2xl border ${
              isAdmin
                ? 'bg-gradient-to-tr from-amber-600 to-orange-500 text-white border-amber-400/40 shadow-amber-500/20'
                : isAuthority
                ? 'bg-gradient-to-tr from-blue-600 to-cyan-500 text-white border-blue-400/40 shadow-blue-500/20'
                : 'bg-gradient-to-tr from-indigo-600 to-purple-600 text-white border-indigo-400/40 shadow-indigo-500/20'
            }`}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            {isAdmin && (
              <div className="absolute -bottom-2 -right-2 p-1.5 bg-amber-500 text-slate-950 rounded-xl shadow-lg border border-amber-300" title="Administrator">
                <Crown className="w-4 h-4" />
              </div>
            )}
          </div>

          {/* User Details */}
          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
              <h2 className="text-2xl font-bold text-white tracking-tight">{user?.name || 'User'}</h2>
              <span className={`inline-flex items-center space-x-1 px-3 py-0.5 rounded-full text-xs font-extrabold uppercase border tracking-wider self-center sm:self-auto ${getRoleBadgeStyle(role)}`}>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{role} Role</span>
              </span>
            </div>
            
            <p className="text-sm text-slate-400 flex items-center justify-center sm:justify-start space-x-1.5">
              <Mail className="w-4 h-4 text-slate-500" />
              <span>{user?.email}</span>
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2 text-xs text-slate-400">
              <div className="flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-slate-900/80 border border-slate-800">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                <span>
                  Member Since: {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Registered Member'}
                </span>
              </div>
              <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Token Active & Verified</span>
              </div>
              <div className={`flex items-center space-x-1.5 px-3 py-1 rounded-full border font-semibold ${
                ebStatus === 'connected'
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : ebStatus === 'verification_required'
                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                  : ebStatus === 'error'
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}>
                <Database className="w-3.5 h-3.5" />
                <span>
                  EasyEBilling:{' '}
                  {ebStatus === 'connected'
                    ? 'Connected'
                    : ebStatus === 'verification_required'
                    ? 'OTP Verification Needed'
                    : ebStatus === 'error'
                    ? 'Login Attention Needed'
                    : 'Checking...'}
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* 2. Grid: Personal Info Form & Change Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Card A: Edit Personal Information */}
        <div className="glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Personal Information</h3>
                <p className="text-xs text-slate-400">Update your account display name and email address</p>
              </div>
            </div>

            {profileMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                <span>{profileMsg}</span>
              </div>
            )}

            {profileError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
                <span>{profileError}</span>
              </div>
            )}

            <form id="profileForm" onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="Enter your name"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="Enter email address"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Assigned System Role</label>
                <div className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-400 flex items-center justify-between">
                  <span className="capitalize font-semibold text-slate-200">{role}</span>
                  <span className="text-[10px] text-slate-500 italic">Managed by system admin</span>
                </div>
              </div>
            </form>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              form="profileForm"
              disabled={profileSaving}
              className="w-full py-2.5 gradient-bg hover:opacity-95 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition cursor-pointer shadow-lg shadow-indigo-500/20 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{profileSaving ? 'Saving Changes...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </div>

        {/* Card B: Security & Password Update */}
        <div className="glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Security & Password</h3>
                <p className="text-xs text-slate-400">Ensure your account is protected with a secure password</p>
              </div>
            </div>

            {passwordMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                <span>{passwordMsg}</span>
              </div>
            )}

            {passwordError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
                <span>{passwordError}</span>
              </div>
            )}

            <form id="passwordForm" onSubmit={handleChangePassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Current Password</label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    placeholder="Enter current password"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="At least 8 characters"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Confirm new password"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>
            </form>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              form="passwordForm"
              disabled={passwordSaving || !currentPassword || !newPassword}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center space-x-2 transition cursor-pointer shadow-lg shadow-amber-500/20 disabled:opacity-50"
            >
              <Key className="w-4 h-4" />
              <span>{passwordSaving ? 'Updating Password...' : 'Update Password'}</span>
            </button>
          </div>
        </div>

      </div>

      {/* 2B. Permanent EasyEBilling Integration Account Settings */}
      <div className="glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-5 bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-emerald-950/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <span>EasyEBilling Account Integration</span>
                <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full border ${
                  ebIsConfigured
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}>
                  {ebIsConfigured
                    ? 'Saved in Profile'
                    : ebEffective.source === 'system_default'
                    ? 'Using Workspace Default'
                    : 'Using .env Fallback'}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Save your EasyEBilling login credentials securely in your profile so updates never break your sync
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-auto">
            <span className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
              ebStatus === 'connected'
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : ebStatus === 'verification_required'
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                : ebStatus === 'error'
                ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              <span className={`w-2 h-2 rounded-full ${
                ebStatus === 'connected'
                  ? 'bg-emerald-400 animate-pulse'
                  : ebStatus === 'verification_required'
                  ? 'bg-amber-400 animate-pulse'
                  : ebStatus === 'error'
                  ? 'bg-rose-400'
                  : 'bg-slate-500'
              }`} />
              <span>
                {ebStatus === 'connected'
                  ? 'Live Login Verified'
                  : ebStatus === 'verification_required'
                  ? 'OTP Verification Required'
                  : ebStatus === 'error'
                  ? 'Disconnected / Invalid Login'
                  : 'Checking Status'}
              </span>
            </span>
          </div>
        </div>

        {ebNotice && (
          <div className={`p-3.5 rounded-xl border text-xs flex items-start space-x-2.5 ${
            ebNotice.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : ebNotice.type === 'warning'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}>
            {ebNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            )}
            <span>{ebNotice.text}</span>
          </div>
        )}

        {ebLoading ? (
          <div className="py-6 text-center text-xs text-slate-400">
            <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-2 text-emerald-400" />
            Loading EasyEBilling integration settings...
          </div>
        ) : (
          <form onSubmit={handleSaveEasyebilling} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">EasyEBilling Portal URL</label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={ebUrl}
                    onChange={(e) => setEbUrl(e.target.value)}
                    required
                    placeholder="https://catv.easyebilling.com"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">EasyEBilling Login Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={ebEmail}
                    onChange={(e) => setEbEmail(e.target.value)}
                    required
                    placeholder="your-easyebilling@gmail.com"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  EasyEBilling Password
                  {ebHasPassword && (
                    <span className="ml-1.5 text-[10px] text-emerald-400 font-normal">(Encrypted & Saved)</span>
                  )}
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={ebShowPassword ? 'text' : 'password'}
                    value={ebPassword}
                    onChange={(e) => setEbPassword(e.target.value)}
                    required={!ebHasPassword}
                    placeholder={ebHasPassword ? '•••••••• (leave blank to keep current)' : 'Enter EasyEBilling password'}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setEbShowPassword(!ebShowPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    {ebShowPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {isAdmin && (
              <label className="flex items-center space-x-2.5 text-xs text-slate-300 bg-slate-900/60 border border-slate-800 rounded-xl px-3.5 py-2.5 cursor-pointer hover:border-slate-700 transition">
                <input
                  type="checkbox"
                  checked={ebUseAsDefault}
                  onChange={(e) => setEbUseAsDefault(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-800 text-emerald-500 focus:ring-emerald-500"
                />
                <span>
                  Set as <strong className="text-white">Workspace Default</strong> for team members who haven&apos;t saved personal EasyEBilling credentials
                </span>
              </label>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-[11px] text-slate-400">
                Active Account: <span className="text-slate-200 font-semibold">{ebEffective.email || 'Not configured'}</span>
                <span className="mx-1.5 text-slate-600">•</span>
                <span>Source: <strong className="text-emerald-400 uppercase">{ebEffective.source}</strong></span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {ebIsConfigured && (
                  <button
                    type="button"
                    onClick={handleResetEasyebilling}
                    disabled={ebClearing || ebSaving || ebTesting}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/15 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-500/30 text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{ebClearing ? 'Clearing...' : 'Reset Override'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleTestEasyebilling}
                  disabled={ebTesting || ebSaving || !ebEmail}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer disabled:opacity-50"
                >
                  <Plug className={`w-3.5 h-3.5 ${ebTesting ? 'animate-pulse text-amber-400' : 'text-emerald-400'}`} />
                  <span>{ebTesting ? 'Testing Login...' : 'Test Connection'}</span>
                </button>

                <button
                  type="submit"
                  disabled={ebSaving || ebTesting || !ebEmail}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center space-x-1.5 shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{ebSaving ? 'Saving & Verifying...' : 'Save & Verify Credentials'}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* EasyEBilling Device Verification (OTP) Panel */}
        {ebVerification && (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start space-x-3">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 mt-0.5">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-amber-200">
                    {ebVerification.heading || 'EasyEBilling Device Verification Required'}
                  </h4>
                  <p className="text-xs text-amber-100/80 mt-0.5">
                    {ebVerification.subtitle || 'EasyEBilling detected a new device/session and requires a one-time OTP verification code.'}
                  </p>
                </div>
              </div>
            </div>

            {ebVerification.channels && ebVerification.channels.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                {ebVerification.channels.map((ch, idx) => (
                  <button
                    key={`${ch.channel}-${idx}`}
                    type="button"
                    onClick={() => handleSendEasyebillingOtp(ch.channel)}
                    disabled={ebSendingOtp || ebVerifyingOtp}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center space-x-2 shadow-lg shadow-amber-500/20 transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${ebSendingOtp ? 'animate-spin' : ''}`} />
                    <span>
                      {ebSendingOtp
                        ? 'Sending OTP...'
                        : `Send OTP (${ch.label}${ch.target ? `: ${ch.target}` : ''})`}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {(!ebVerification.channels || ebVerification.channels.length === 0) && ebVerification.step !== 'enter_code' && (
              <button
                type="button"
                onClick={() => handleSendEasyebillingOtp('sms')}
                disabled={ebSendingOtp || ebVerifyingOtp}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center space-x-2 transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${ebSendingOtp ? 'animate-spin' : ''}`} />
                <span>{ebSendingOtp ? 'Sending OTP...' : 'Send SMS OTP Code'}</span>
              </button>
            )}

            {ebVerification.step === 'enter_code' && (
              <form onSubmit={handleVerifyEasyebillingOtp} className="space-y-3 pt-1 border-t border-amber-500/20">
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-amber-200 mb-1.5">
                      Enter OTP Verification Code
                    </label>
                    <input
                      type="text"
                      value={ebOtpCode}
                      onChange={(e) => setEbOtpCode(e.target.value)}
                      required
                      autoFocus
                      placeholder="e.g. 123456"
                      className="w-full bg-slate-950/90 border border-amber-500/40 rounded-xl px-4 py-2.5 text-sm font-mono tracking-widest text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={ebVerifyingOtp || !ebOtpCode.trim()}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center space-x-1.5 shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{ebVerifyingOtp ? 'Verifying...' : 'Verify OTP & Connect'}</span>
                  </button>
                </div>

                <label className="flex items-center space-x-2 text-xs text-amber-100/90 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ebTrustDevice}
                    onChange={(e) => setEbTrustDevice(e.target.checked)}
                    className="rounded border-amber-500/40 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span>Trust this device in EasyEBilling so OTP isn&apos;t requested again</span>
                </label>
              </form>
            )}
          </div>
        )}
      </div>

      {/* 3. Role Privileges & Capabilities Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Active Role & Permissions Breakdown</h3>
            <p className="text-xs text-slate-400">Current authorization level and data governance status</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          
          <div className={`p-4 rounded-2xl border transition ${
            isAdmin
              ? 'bg-amber-500/10 border-amber-500/40 text-white shadow-lg shadow-amber-500/5'
              : 'bg-slate-900/40 border-slate-800 opacity-60 text-slate-400'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs uppercase text-amber-300">Admin</span>
              {isAdmin && <span className="text-[10px] bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full font-extrabold">Active</span>}
            </div>
            <p className="text-xs font-semibold mb-2 text-slate-200">Full System Governance</p>
            <ul className="text-[11px] space-y-1.5 text-slate-300">
              <li>✓ View all files uploaded by any user</li>
              <li>✓ Delete, restore, and force-purge records</li>
              <li>✓ Global customer search & audit exports</li>
              <li>✓ System-wide user directory & role management</li>
            </ul>
          </div>

          <div className={`p-4 rounded-2xl border transition ${
            isAuthority
              ? 'bg-blue-500/10 border-blue-500/40 text-white shadow-lg shadow-blue-500/5'
              : 'bg-slate-900/40 border-slate-800 opacity-60 text-slate-400'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs uppercase text-blue-300">Authority</span>
              {isAuthority && <span className="text-[10px] bg-blue-400 text-slate-950 px-2 py-0.5 rounded-full font-extrabold">Active</span>}
            </div>
            <p className="text-xs font-semibold mb-2 text-slate-200">Management Level Access</p>
            <ul className="text-[11px] space-y-1.5 text-slate-300">
              <li>✓ Personal Excel file processing & cleaning</li>
              <li>✓ Monthly collection logs & target reports</li>
              <li>✓ Customer ID fast editor & verification</li>
              <li>✓ Ready for custom authority modules</li>
            </ul>
          </div>

          <div className={`p-4 rounded-2xl border transition ${
            role === 'user'
              ? 'bg-indigo-500/10 border-indigo-500/40 text-white shadow-lg shadow-indigo-500/5'
              : 'bg-slate-900/40 border-slate-800 opacity-60 text-slate-400'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs uppercase text-indigo-300">User</span>
              {role === 'user' && <span className="text-[10px] bg-indigo-400 text-slate-950 px-2 py-0.5 rounded-full font-extrabold">Active</span>}
            </div>
            <p className="text-xs font-semibold mb-2 text-slate-200">Personal Workspace</p>
            <ul className="text-[11px] space-y-1.5 text-slate-300">
              <li>✓ Private upload history & data isolation</li>
              <li>✓ Excel file formatting & instant download</li>
              <li>✓ Personal monthly billing targets & comparison</li>
              <li>✓ Secure account password & profile management</li>
            </ul>
          </div>

        </div>
      </div>

      {/* 4. Admin Exclusive Section: System Users & Role Manager */}
      {isAdmin && (
        <div className="glass-card rounded-3xl p-6 sm:p-7 border border-amber-500/30 space-y-5 bg-gradient-to-b from-slate-900 via-slate-900/80 to-amber-950/10">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <span>System User Directory & Role Assignment</span>
                  <span className="px-2 py-0.5 text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full">
                    Admin Exclusive
                  </span>
                </h3>
                <p className="text-xs text-slate-400">View registered users and instantly promote or assign user roles</p>
              </div>
            </div>

            <div className="flex items-center space-x-2.5 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => {
                  setShowAddUserModal(true);
                  setCreateUserError(null);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/20 flex items-center space-x-1.5 transition cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add New User</span>
              </button>

              <button
                type="button"
                onClick={fetchAllUsers}
                disabled={loadingUsers}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 flex items-center space-x-1.5 transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {userRoleMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{userRoleMsg}</span>
            </div>
          )}

          {loadingUsers && allUsers.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-amber-400 mb-2" />
              Loading system users...
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 uppercase font-semibold text-[11px]">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Files Processed</th>
                    <th className="py-3 px-4">Registered Date</th>
                    <th className="py-3 px-4">Current Role</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-slate-900/30">
                  {allUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-bold text-white flex items-center space-x-2.5">
                        <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-indigo-400">
                          {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                          <span>{u.name}</span>
                          {u.id === user.id && (
                            <span className="ml-2 text-[10px] text-indigo-400 font-normal">(You)</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-300">{u.email}</td>

                      <td className="py-3 px-4 text-slate-300 font-semibold">
                        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px]">
                          <FileSpreadsheet className="w-3 h-3 text-indigo-400" />
                          <span>{u.processed_files_count || 0} files</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-400 text-[11px]">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getRoleBadgeStyle(u.role)}`}>
                          {u.role || 'user'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <select
                            value={u.role || 'user'}
                            disabled={updatingUserId === u.id}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:border-amber-500 cursor-pointer disabled:opacity-50"
                          >
                            <option value="user">User</option>
                            <option value="authority">Authority</option>
                            <option value="admin">Admin</option>
                          </select>

                          {u.id !== user.id && (
                            <button
                              type="button"
                              disabled={deletingUserId === u.id}
                              onClick={() => handleDeleteUser(u)}
                              title={`Remove ${u.name}`}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/20 text-rose-400 hover:text-rose-300 transition cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </div>
      )}

      {/* 5. Admin Modal: Add New User */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 sm:p-7 border border-amber-500/40 shadow-2xl relative bg-slate-900">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Create New User</h3>
                  <p className="text-xs text-slate-400">Add a new authorized account to the workspace</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddUserModal(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createUserError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{createUserError}</span>
              </div>
            )}

            <form onSubmit={handleCreateUser} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={newUserData.name}
                    onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                    placeholder="e.g. Rafiqul Islam"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={newUserData.email}
                    onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                    placeholder="user@cclcatv.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Initial Password (min 6 characters)</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    value={newUserData.password}
                    onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Role Permission</label>
                <div className="relative">
                  <Shield className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                  <select
                    value={newUserData.role}
                    onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500 cursor-pointer transition"
                  >
                    <option value="user">User (Standard Workspace Access)</option>
                    <option value="authority">Authority (Management Access)</option>
                    <option value="admin">Admin (Full Administrative Access)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="flex-1 py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-bold rounded-xl shadow-lg shadow-amber-500/25 transition cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                  {creatingUser ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Creating User...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Create Account</span>
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
