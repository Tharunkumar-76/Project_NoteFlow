'use client';

import { useState, useEffect } from 'react';
import { Users, Search, Edit2, ShieldAlert, CheckCircle2, Download, Trash2, X, Activity } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

interface ActivityLog {
  id: number;
  action_type: string;
  created_at: string;
}

interface User {
  id: number;
  user_id: string;
  email: string;
  name: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  department: string | null;
  reputation_points: number;
  current_streak: number;
  created_at: string;
  activity_log: ActivityLog[];
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;
  
  // Bulk Actions
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  
  // Profile Slide-out
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editRole, setEditRole] = useState<'STUDENT' | 'TEACHER' | 'ADMIN'>('STUDENT');
  const [editReputation, setEditReputation] = useState(0);

  // Add User State
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [newUser, setNewUser] = useState({
    user_id: '', name: '', email: '', password: '', role: 'STUDENT' as 'STUDENT' | 'TEACHER' | 'ADMIN', department: '',
  });
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (data.users) setUsers(data.users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (e: React.MouseEvent, user: User) => {
    e.stopPropagation();
    setEditingId(user.id);
    setEditRole(user.role);
    setEditReputation(user.reputation_points);
  };

  const handleSave = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    try {
      await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, role: editRole, reputation_points: editReputation })
      });
      setEditingId(null);
      fetchUsers(); // Refresh
    } catch (err) {
      console.error('Failed to update user', err);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add user');
      
      setIsAddingUser(false);
      setNewUser({ user_id: '', name: '', email: '', password: '', role: 'STUDENT', department: '' });
      fetchUsers();
    } catch (err: unknown) {
      setAddError(err instanceof Error ? err.message : 'Failed to add user');
    } finally {
      setAddLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedIds.size} users? This cannot be undone.`)) return;

    try {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) })
      });
      if (res.ok) {
        setSelectedIds(new Set());
        fetchUsers();
      }
    } catch (err) {
       console.error('Bulk delete failed', err);
    }
  };

  const exportCSV = () => {
    if (users.length === 0) return;
    const headers = ['ID', 'User ID', 'Name', 'Email', 'Role', 'Department', 'Reputation', 'Joined Date'];
    const rows = users.map(u => [
       u.id, u.user_id, `"${u.name}"`, `"${u.email || ''}"`, u.role, `"${u.department || ''}"`, u.reputation_points, new Date(u.created_at).toLocaleDateString()
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `noteflow_users_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleSelect = (id: number) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === currentUsers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(currentUsers.map(u => u.id)));
    }
  };

  const filteredUsers = users.filter(u => 
    (u.name || '').toLowerCase().includes(search.toLowerCase()) || 
    (u.user_id || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase())
  );

  // Pagination
  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  return (
    <div className="fade-in space-y-6 relative h-full flex flex-col">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-3">
             <Users className="w-8 h-8 text-blue-500" />
             User Management Console
          </h1>
          <p className="text-(--muted-fg)">Advanced directory tools to view, export, and moderate users.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-(--muted-fg)" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, ID, or email..."
                  className="py-2.5 pl-[2.75rem] pr-4 w-[260px] rounded-xl bg-(--card) border border-(--border-color) focus:border-blue-500 outline-none transition-all text-[15px] shadow-sm text-(--fg)"
                />
            </div>
            
            <button onClick={exportCSV} className="py-2.5 px-4 rounded-xl bg-(--card) border border-(--border-color) text-(--fg) font-semibold flex items-center gap-2 hover:bg-(--muted) transition-colors shadow-sm text-sm">
               <Download className="w-4 h-4" /> Export CSV
            </button>
            <button
              onClick={() => setIsAddingUser(true)}
              className="py-2.5 px-4 rounded-xl bg-blue-600 text-white font-semibold flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-sm text-sm"
            >
              Add User
            </button>
        </div>
      </div>
      
      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
         <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center justify-between animate-in slide-in-from-top-4">
            <span className="text-red-500 font-bold ml-2">{selectedIds.size} user(s) selected</span>
            <button onClick={handleBulkDelete} className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg shadow flex items-center gap-2 hover:bg-red-700">
               <Trash2 className="w-4 h-4" /> Delete Selected
            </button>
         </div>
      )}

      <div className="glass-card transform-none! overflow-hidden border border-(--border-color) shadow-lg flex-1 flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left align-middle" aria-label="Users Table">
            <thead className="text-xs uppercase bg-(--muted)/50 text-(--muted-fg) border-b border-(--border-color)">
              <tr>
                <th scope="col" className="px-6 py-4 w-10">
                   <input 
                     type="checkbox" 
                     className="w-4 h-4 rounded border-(--border-color) bg-(--bg) cursor-pointer accent-blue-600"
                     checked={currentUsers.length > 0 && selectedIds.size === currentUsers.length}
                     onChange={toggleSelectAll}
                     aria-label="Select all users on this page"
                   />
                </th>
                <th scope="col" className="px-6 py-4">User</th>
                <th scope="col" className="px-6 py-4">Role</th>
                <th scope="col" className="px-6 py-4">Reputation</th>
                <th scope="col" className="px-6 py-4">Department</th>
                <th scope="col" className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--border-color)">
              {loading ? (
                <tr>
                   <td colSpan={6} className="px-6 py-12 text-center text-(--muted-fg)">Loading users database...</td>
                </tr>
              ) : currentUsers.map((user) => (
                <tr 
                   key={user.id} 
                   className="hover:bg-(--muted)/30 transition-colors cursor-pointer"
                   onClick={() => setViewingUser(user)}
                >
                  <td className="px-6 py-4" onClick={e => e.stopPropagation()}>
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-(--border-color) cursor-pointer accent-blue-600"
                      checked={selectedIds.has(user.id)}
                      onChange={() => toggleSelect(user.id)}
                      aria-label={`Select user ${user.name}`}
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                       <div className="w-9 h-9 rounded-full bg-(--muted) border border-(--border-color) flex items-center justify-center font-bold text-sm shadow-sm">
                         {(user.name || 'U').charAt(0).toUpperCase()}
                       </div>
                       <div>
                         <div className="font-semibold text-(--fg)">{user.name}</div>
                         <div className="text-xs text-(--muted-fg) font-mono mt-0.5">{user.user_id} • {user.email || 'No Email'}</div>
                       </div>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4" onClick={e => e.stopPropagation()}>
                     {editingId === user.id ? (
                        <select 
                          value={editRole} 
                          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setEditRole(e.target.value as 'STUDENT' | 'TEACHER' | 'ADMIN')}
                          className="bg-(--bg) border border-(--border-color) rounded px-2 py-1 outline-none focus:border-blue-500"
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="TEACHER">TEACHER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                     ) : (
                       <span className={user.role === 'TEACHER' ? 'badge-teacher' : user.role === 'ADMIN' ? 'bg-red-500/10 text-red-500 border border-red-500/20 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase' : 'badge-student'}>
                         {user.role}
                       </span>
                     )}
                  </td>
                  
                  <td className="px-6 py-4" onClick={e => e.stopPropagation()}>
                     {editingId === user.id ? (
                        <input 
                          type="number" 
                          value={editReputation}
                          onChange={(e) => setEditReputation(Number(e.target.value))}
                          className="w-20 bg-(--bg) border border-(--border-color) rounded px-2 py-1 outline-none focus:border-blue-500"
                        />
                     ) : (
                        <span className="font-bold text-orange-500">{user.reputation_points} pts</span>
                     )}
                  </td>
                  
                  <td className="px-6 py-4 text-(--muted-fg)">
                     {user.department || '—'}
                  </td>
                  
                  <td className="px-6 py-4 text-right" onClick={e => e.stopPropagation()}>
                     {editingId === user.id ? (
                        <button onClick={(e) => handleSave(e, user.id)} className="text-emerald-500 hover:text-emerald-400 p-2 bg-emerald-500/10 rounded-lg transition-colors flex items-center gap-1 ml-auto">
                           <CheckCircle2 className="w-4 h-4" /> Save
                        </button>
                     ) : (
                        <button onClick={(e) => handleEditClick(e, user)} className="text-(--muted-fg) hover:text-blue-500 p-2 hover:bg-blue-500/10 rounded-lg transition-colors inline-block" aria-label="Edit User">
                           <Edit2 className="w-4 h-4" />
                        </button>
                     )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {!loading && currentUsers.length === 0 && (
             <div className="text-center py-16 flex flex-col items-center">
                <ShieldAlert className="w-12 h-12 text-(--muted-fg) opacity-30 mb-3" />
                <p className="text-(--muted-fg)">No users found matching query.</p>
             </div>
          )}
        </div>
        
        {/* Pagination Console */}
        {!loading && totalPages > 1 && (
           <div className="border-t border-(--border-color) p-4 flex items-center justify-between bg-(--muted)/20 mt-auto">
              <span className="text-sm text-(--muted-fg)">Showing {indexOfFirstUser + 1} to {Math.min(indexOfLastUser, filteredUsers.length)} of {filteredUsers.length} entries</span>
              <div className="flex gap-1">
                 <button 
                   onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                   disabled={currentPage === 1}
                   className="px-3 py-1.5 border border-(--border-color) rounded bg-(--card) hover:bg-(--muted) disabled:opacity-50 text-sm font-medium"
                 >
                   Prev
                 </button>
                 <button 
                   onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                   disabled={currentPage === totalPages}
                   className="px-3 py-1.5 border border-(--border-color) rounded bg-(--card) hover:bg-(--muted) disabled:opacity-50 text-sm font-medium"
                 >
                   Next
                 </button>
              </div>
           </div>
        )}
      </div>

      {/* Profile Slide-out Dashboard */}
      {viewingUser && (
         <>
           <div className="fixed inset-0 bg-black/20 z-40" onClick={() => setViewingUser(null)}></div>
           <div className="fixed inset-y-0 right-0 w-[400px] bg-(--card) border-l border-(--border-color) shadow-2xl z-50 animate-in slide-in-from-right duration-300 flex flex-col">
              <div className="p-6 border-b border-(--border-color) flex items-center justify-between">
                 <h2 className="text-lg font-bold flex items-center gap-2">User Profile</h2>
                 <button onClick={() => setViewingUser(null)} className="p-2 hover:bg-(--muted) rounded-lg transition-colors">
                    <X className="w-5 h-5" />
                 </button>
              </div>
              
              <div className="p-6 overflow-y-auto flex-1 space-y-8">
                 <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-500 text-white flex items-center justify-center text-2xl font-black shadow-lg">
                       {viewingUser.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                       <h3 className="text-xl font-bold leading-tight">{viewingUser.name}</h3>
                       <p className="text-(--muted-fg) text-sm mt-0.5">{viewingUser.email || 'No email registered'}</p>
                       <span className={`inline-block mt-2 ${viewingUser.role === 'TEACHER' ? 'badge-teacher' : viewingUser.role === 'ADMIN' ? 'bg-red-500/10 text-red-500 px-2 py-0.5 text-xs font-bold rounded' : 'badge-student'}`}>{viewingUser.role}</span>
                    </div>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4">
                    <div className="bg-(--muted)/50 p-4 rounded-xl border border-(--border-color)">
                       <p className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mb-1">Reputation</p>
                       <p className="text-2xl font-black text-orange-500">{viewingUser.reputation_points}</p>
                    </div>
                    <div className="bg-(--muted)/50 p-4 rounded-xl border border-(--border-color)">
                       <p className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mb-1">Current Streak</p>
                       <p className="text-2xl font-black text-blue-500">{viewingUser.current_streak || 0}</p>
                    </div>
                 </div>
                 
                 <div className="space-y-2">
                    <p className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider">Identifiers</p>
                    <div className="bg-(--bg) p-3 rounded-lg border border-(--border-color) font-mono text-sm">
                       ID: {viewingUser.user_id}
                    </div>
                    <div className="bg-(--bg) p-3 rounded-lg border border-(--border-color) font-mono text-sm text-(--muted-fg)">
                       Joined: {new Date(viewingUser.created_at).toLocaleDateString()}
                    </div>
                 </div>

                 {viewingUser.activity_log && viewingUser.activity_log.length > 0 && (
                    <div className="pt-4 border-t border-(--border-color)">
                       <p className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mb-4 flex items-center gap-2">
                          <Activity className="w-4 h-4" /> Recent Activity
                       </p>
                       <div className="space-y-4">
                          {viewingUser.activity_log.map(log => (
                             <div key={log.id} className="relative pl-4 border-l-2 border-(--border-color)">
                                <div className="absolute w-2 h-2 rounded-full bg-emerald-500 -left-[5px] top-1.5"></div>
                                <p className="text-sm font-semibold text-(--fg)">{log.action_type.replace(/_/g, ' ')}</p>
                                <p className="text-xs text-(--muted-fg)">{formatRelativeTime(log.created_at)}</p>
                             </div>
                          ))}
                       </div>
                    </div>
                 )}
              </div>
              
              <div className="p-6 border-t border-(--border-color) bg-(--muted)/20 flex justify-end gap-3">
                 <button onClick={() => alert('Feature coming soon: Impersonate user')} className="px-4 py-2 border border-(--border-color) bg-(--card) font-medium text-sm rounded-lg hover:bg-(--muted)">
                    Impersonate
                 </button>
                 <button onClick={() => {
                   if (confirm('Ban user?')) alert('Feature implementation required.');
                 }} className="px-4 py-2 bg-red-600 text-white font-medium text-sm rounded-lg hover:bg-red-700">
                    Ban User
                 </button>
              </div>
           </div>
         </>
      )}

      {/* Add User Modal */}
      {isAddingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          {/* Form details unchanged */}
          <div className="bg-(--card) border border-(--border-color) rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
             {/* ...existing code... */}
             <h2 className="text-xl font-bold mb-4">Add New User</h2>
             <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input required type="text" value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} className="w-full px-3 py-2 rounded-lg bg-(--bg) border border-(--border-color) focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">User ID</label>
                <input required type="text" value={newUser.user_id} onChange={e => setNewUser({...newUser, user_id: e.target.value})} className="w-full px-3 py-2 rounded-lg bg-(--bg) border border-(--border-color) focus:border-blue-500 outline-none" placeholder="e.g. VTU123" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email (Optional)</label>
                <input type="email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} className="w-full px-3 py-2 rounded-lg bg-(--bg) border border-(--border-color) focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Password</label>
                <input required type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} className="w-full px-3 py-2 rounded-lg bg-(--bg) border border-(--border-color) focus:border-blue-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Role</label>
                  <select value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value as 'STUDENT' | 'TEACHER' | 'ADMIN'})} className="w-full px-3 py-2 rounded-lg bg-(--bg) border border-(--border-color) focus:border-blue-500 outline-none">
                    <option value="STUDENT">STUDENT</option>
                    <option value="TEACHER">TEACHER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Department</label>
                  <input type="text" value={newUser.department} onChange={e => setNewUser({...newUser, department: e.target.value})} className="w-full px-3 py-2 rounded-lg bg-(--bg) border border-(--border-color) focus:border-blue-500 outline-none" placeholder="e.g. CSE" />
                </div>
              </div>
              
              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-(--border-color)">
                <button type="button" onClick={() => setIsAddingUser(false)} className="px-4 py-2 text-sm font-medium text-(--muted-fg) hover:text-(--fg)">Cancel</button>
                <button type="submit" disabled={addLoading} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50">
                  {addLoading ? 'Adding...' : 'Add User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
