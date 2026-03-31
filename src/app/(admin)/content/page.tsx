'use client';

import { useState, useEffect } from 'react';
import { FileText, Search, Trash2, ShieldAlert, Eye, MessageCircleQuestion, Lightbulb, Download, X } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import Link from 'next/link';

interface ContentItem {
  id: number;
  title: string;
  created_at: string;
  author: string;
  type: 'NOTE' | 'DOUBT' | 'IDEA';
  preview: string;
  subject: string;
  file_path?: string;
}

export default function AdminContentPage() {
  const [content, setContent] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [previewItem, setPreviewItem] = useState<ContentItem | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    try {
      const res = await fetch('/api/admin/content');
      const data = await res.json();
      if (data.content) setContent(data.content);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItems.size === 0) return;
    if (!confirm(`Permanently delete ${selectedItems.size} items?`)) return;

    const itemsToDelete = Array.from(selectedItems).map(key => {
       const [type, id] = key.split('-');
       return { type, id: parseInt(id) };
    });

    try {
      const res = await fetch('/api/admin/content', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: itemsToDelete })
      });
      if (res.ok) {
        setSelectedItems(new Set());
        fetchContent();
        setPreviewItem(null);
      }
    } catch (err) {
      console.error('Failed to delete content', err);
    }
  };
  
  const exportCSV = () => {
    if (content.length === 0) return;
    const headers = ['Type', 'ID', 'Title', 'Author', 'Subject', 'Created At'];
    const rows = content.map(c => [
       c.type, c.id, `"${c.title.replace(/"/g, '""')}"`, `"${c.author}"`, `"${c.subject}"`, new Date(c.created_at).toLocaleDateString()
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `noteflow_content_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleSelect = (key: string) => {
    const next = new Set(selectedItems);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelectedItems(next);
  };

  const filteredContent = content.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase()) || 
                          item.author.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = typeFilter === 'ALL' || item.type === typeFilter;
    return matchesSearch && matchesFilter;
  });

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredContent.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredContent.length / itemsPerPage);

  // Reset page when search/filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter]);
  
  const toggleSelectAll = () => {
    if (selectedItems.size === currentItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(currentItems.map(i => `${i.type}-${i.id}`)));
    }
  };

  const getTypeIcon = (type: string) => {
    if (type === 'NOTE') return <FileText className="w-4 h-4 text-purple-500" />;
    if (type === 'DOUBT') return <MessageCircleQuestion className="w-4 h-4 text-amber-500" />;
    return <Lightbulb className="w-4 h-4 text-emerald-500" />;
  };

  return (
    <div className="fade-in space-y-6 relative h-full flex flex-col">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-3">
             <ShieldAlert className="w-8 h-8 text-indigo-500" />
             Content Moderation
          </h1>
          <p className="text-(--muted-fg)">Monitor, review, and manage all platform content.</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-(--muted-fg)" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title or author..."
                  className="py-2.5 pl-[2.75rem] pr-4 w-[240px] rounded-xl bg-(--card) border border-(--border-color) focus:border-indigo-500 outline-none transition-all text-[15px] shadow-sm text-(--fg)"
                />
            </div>
            <select 
              value={typeFilter} 
              onChange={(e) => setTypeFilter(e.target.value)}
              className="py-2.5 px-4 rounded-xl bg-(--card) border border-(--border-color) focus:border-indigo-500 outline-none transition-all text-[15px] shadow-sm text-(--fg) cursor-pointer"
            >
              <option value="ALL">All Types</option>
              <option value="NOTE">Notes</option>
              <option value="DOUBT">Doubts</option>
              <option value="IDEA">Ideas</option>
            </select>
            <button onClick={exportCSV} className="py-2.5 px-4 rounded-xl bg-(--card) border border-(--border-color) text-(--fg) font-semibold flex items-center gap-2 hover:bg-(--muted) transition-colors shadow-sm text-sm">
               <Download className="w-4 h-4" /> CSV
            </button>
        </div>
      </div>
      
      {/* Bulk Actions Bar */}
      {selectedItems.size > 0 && (
         <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center justify-between animate-in slide-in-from-top-4">
            <span className="text-red-500 font-bold ml-2">{selectedItems.size} item(s) selected</span>
            <button onClick={handleBulkDelete} className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg shadow flex items-center gap-2 hover:bg-red-700">
               <Trash2 className="w-4 h-4" /> Delete Selected
            </button>
         </div>
      )}

      <div className="glass-card transform-none! overflow-hidden border border-(--border-color) shadow-lg flex-1 flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase bg-(--muted)/50 text-(--muted-fg) border-b border-(--border-color)">
              <tr>
                <th scope="col" className="px-6 py-4 w-10">
                   <input 
                     type="checkbox" 
                     className="w-4 h-4 rounded border-(--border-color) bg-(--bg) cursor-pointer accent-indigo-600"
                     checked={currentItems.length > 0 && selectedItems.size === currentItems.length}
                     onChange={toggleSelectAll}
                   />
                </th>
                <th className="px-6 py-4">Title</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Author</th>
                <th className="px-6 py-4">Subject</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                   <td colSpan={6} className="px-6 py-12 text-center text-(--muted-fg)">Scanning platform content...</td>
                </tr>
              ) : currentItems.map((item) => {
                const itemKey = `${item.type}-${item.id}`;
                return (
                <tr key={itemKey} className="border-b border-(--border-color) hover:bg-(--muted)/30 transition-colors cursor-pointer" onClick={() => setPreviewItem(item)}>
                  <td className="px-6 py-4" onClick={e => e.stopPropagation()}>
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-(--border-color) cursor-pointer accent-indigo-600"
                      checked={selectedItems.has(itemKey)}
                      onChange={() => toggleSelect(itemKey)}
                    />
                  </td>
                  <td className="px-6 py-4 font-medium text-(--fg) max-w-xs truncate">
                    {item.title}
                  </td>
                  <td className="px-6 py-4">
                     <span className="flex items-center gap-1.5 px-2 py-1 rounded bg-(--muted) border border-(--border-color) text-xs font-bold font-mono w-max">
                        {getTypeIcon(item.type)} {item.type}
                     </span>
                  </td>
                  <td className="px-6 py-4 font-semibold">
                     {item.author}
                  </td>
                  <td className="px-6 py-4 text-(--muted-fg) text-xs">
                     {item.subject}
                  </td>
                  <td className="px-6 py-4 text-right" onClick={e => e.stopPropagation()}>
                    <button onClick={() => setPreviewItem(item)} className="text-(--muted-fg) hover:text-indigo-500 p-2 hover:bg-indigo-500/10 rounded-lg transition-colors inline-block" title="Preview Content">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => {
                        setSelectedItems(new Set([itemKey]));
                        setTimeout(handleBulkDelete, 50);
                    }} className="text-(--muted-fg) hover:text-red-500 p-2 hover:bg-red-500/10 rounded-lg transition-colors inline-block ml-1" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
          
          {!loading && currentItems.length === 0 && (
             <div className="text-center py-12 flex flex-col items-center">
                <ShieldAlert className="w-12 h-12 text-(--muted-fg) opacity-20 mb-3" />
                <p className="text-(--muted-fg)">No content found matching criteria.</p>
             </div>
          )}
        </div>

        {/* Pagination Console */}
        {!loading && totalPages > 1 && (
           <div className="border-t border-(--border-color) p-4 flex items-center justify-between bg-(--muted)/20 mt-auto">
              <span className="text-sm text-(--muted-fg)">Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredContent.length)} of {filteredContent.length} entries</span>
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

      {/* Content Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in" onClick={() => setPreviewItem(null)}>
          <div className="bg-(--card) border border-(--border-color) rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
             <div className="p-6 border-b border-(--border-color) flex justify-between items-start bg-(--muted)/30">
                <div>
                   <div className="flex items-center gap-2 mb-2">
                       <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-(--background) border border-(--border-color) text-[10px] font-bold font-mono tracking-wider">
                          {getTypeIcon(previewItem.type)} {previewItem.type}
                       </span>
                       <span className="text-xs text-(--muted-fg) font-mono">{formatRelativeTime(previewItem.created_at)}</span>
                   </div>
                   <h2 className="text-2xl font-bold leading-tight text-(--fg)">{previewItem.title}</h2>
                   <p className="text-sm font-medium text-(--muted-fg) mt-2">By <span className="text-(--primary)">{previewItem.author}</span> in {previewItem.subject}</p>
                </div>
                <button onClick={() => setPreviewItem(null)} className="p-2 bg-(--background) border border-(--border-color) hover:bg-(--muted) rounded-xl transition-colors shrink-0">
                  <X className="w-5 h-5" />
                </button>
             </div>
             
             <div className="p-6 overflow-y-auto bg-(--background) flex-1">
                <h3 className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mb-3">Content Body</h3>
                <div className="p-4 rounded-xl border border-(--border-color) bg-(--card) text-sm leading-relaxed whitespace-pre-wrap">
                   {previewItem.preview}
                </div>

                {previewItem.type === 'NOTE' && previewItem.file_path && (
                   <div className="mt-6 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                         <div className="p-2 bg-blue-500/20 text-blue-500 rounded-lg"><FileText className="w-5 h-5" /></div>
                         <div>
                            <p className="font-semibold text-sm text-blue-100">Attached Document</p>
                            <p className="text-xs text-blue-300 font-mono truncate max-w-[200px]">{previewItem.file_path.split('/').pop()}</p>
                         </div>
                      </div>
                      <Link href={previewItem.file_path} target="_blank" className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg shadow transition-colors">
                         View File
                      </Link>
                   </div>
                )}
             </div>
             
             <div className="p-4 border-t border-(--border-color) bg-(--card) flex justify-end gap-3 shrink-0">
                <button onClick={() => setPreviewItem(null)} className="px-5 py-2 border border-(--border-color) font-medium text-sm rounded-xl hover:bg-(--muted) transition-colors">
                   Close
                </button>
                <button onClick={() => {
                   setSelectedItems(new Set([`${previewItem.type}-${previewItem.id}`]));
                   setTimeout(handleBulkDelete, 50);
                }} className="px-5 py-2 bg-red-600 text-white font-semibold text-sm rounded-xl hover:bg-red-700 shadow flex items-center gap-2 transition-colors">
                   <Trash2 className="w-4 h-4" /> Delete Content
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
