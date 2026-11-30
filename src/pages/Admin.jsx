import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/ToastProvider';
import { assertSafeExternalUrl } from '../utils/urlSecurity';
import RankSeal from '../components/ui/RankSeal';
import AdminLibrary from '../components/admin/AdminLibrary';
import AdminCollaborator from '../components/admin/AdminCollaborator';
import AdminThongSoai from '../components/admin/AdminThongSoai';

const ADMIN_FALLBACK_SELECT =
  'id, display_name, full_name, email, avatar_url, role, is_vip, vip_expired_at, is_approved_bang_chu';

const normalizeDirectoryRow = (row) => ({
  id: row?.id ?? null,
  email: row?.email ?? null,
  display_name: row?.display_name ?? null,
  full_name: row?.full_name ?? null,
  avatar_url: row?.avatar_url ?? null,
  role: row?.role ?? 'user',
  is_vip: Boolean(row?.is_vip),
  vip_expired_at: row?.vip_expired_at ?? null,
  is_approved_bang_chu: Boolean(row?.is_approved_bang_chu),
});

export default function Admin() {
  const { user, profile, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('library'); // 'library' | 'users' | 'thongsoai'

  // Tab 1: Library & Reports State
  const [documents, setDocuments] = useState([]);
  const [reports, setReports] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [loadingReports, setLoadingReports] = useState(false);
  const [docId, setDocId] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [educationLevel, setEducationLevel] = useState('thpt');
  const [category, setCategory] = useState('toan');
  const [major, setMajor] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [publishDate, setPublishDate] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Tab 2: User Directory & Collaborator State
  const [collabSearchTerm, setCollabSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const [loadingCollabs, setLoadingCollabs] = useState(false);
  const [directoryWarning, setDirectoryWarning] = useState('');

  // Tab 3: Thong Soai & Bang Chu State
  const [candidates, setCandidates] = useState([]);
  const [approvedBangChuList, setApprovedBangChuList] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);

  // -------------------------------------------------------------
  // TAB 1: LIBRARY & REPORTS
  // -------------------------------------------------------------
  const fetchDocuments = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const { data, error } = await supabase
        .from('documents')
        .select(
          'id, title, description, category, category_id, education_level, major, author_name, file_url, file_type, file_size, is_public, is_featured, uploaded_by, created_at, uploaded_at, publish_date',
        )
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (err) {
      console.error('Lỗi tải tài liệu:', err.message);
      showToast('Lỗi tải kho tài liệu: ' + err.message, 'error');
    } finally {
      setLoadingDocs(false);
    }
  }, [showToast]);

  const fetchReports = useCallback(async () => {
    setLoadingReports(true);
    try {
      const { data, error } = await supabase
        .from('document_reports')
        .select(
          'id, document_id, reported_by, reason, created_at, documents(id, title, author_name)',
        )
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (err) {
      console.error('Lỗi tải báo cáo:', err.message);
    } finally {
      setLoadingReports(false);
    }
  }, []);

  const handleResetDocForm = () => {
    setDocId(null);
    setTitle('');
    setDescription('');
    setAuthorName('');
    setEducationLevel('thpt');
    setCategory('toan');
    setMajor('');
    setFileUrl('');
    setIsFeatured(false);
    setIsPublic(true);
    setPublishDate('');
  };

  const handleEditDocument = (doc) => {
    setDocId(doc.id);
    setTitle(doc.title || '');
    setDescription(doc.description || '');
    setAuthorName(doc.author_name || '');
    setEducationLevel(doc.education_level || 'thpt');
    setCategory(doc.category || 'toan');
    setMajor(doc.major || '');
    setFileUrl(doc.file_url || '');
    setIsFeatured(Boolean(doc.is_featured));
    setIsPublic(doc.is_public !== false);
    setPublishDate(doc.publish_date || '');
  };

  const handleSaveDocument = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Vui lòng nhập tiêu đề tài liệu!', 'warning');
      return;
    }

    let safeUrl = '';
    try {
      safeUrl = assertSafeExternalUrl(fileUrl, 'URL tài liệu không hợp lệ!');
    } catch (urlErr) {
      showToast(urlErr.message, 'warning');
      return;
    }

    setIsUploading(true);
    try {
      // ONLY valid columns for public.documents
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        category_id: category,
        education_level: educationLevel,
        major: major.trim(),
        author_name: authorName.trim() || profile?.display_name || 'Khuyết danh',
        file_url: safeUrl,
        is_featured: isFeatured,
        is_public: isPublic,
        publish_date: publishDate || null,
        uploaded_by: user.id,
      };

      if (docId) {
        const { error } = await supabase
          .from('documents')
          .update(payload)
          .eq('id', docId);

        if (error) throw error;
        showToast('Đã cập nhật tài liệu thành công!', 'success');
      } else {
        const { error } = await supabase.from('documents').insert([payload]);
        if (error) throw error;
        showToast('Đã thêm tài liệu mới vào Thư viện!', 'success');
      }

      handleResetDocForm();
      fetchDocuments();
    } catch (err) {
      showToast('Lỗi lưu tài liệu: ' + err.message, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocument = async (targetDocId) => {
    try {
      const { error } = await supabase.from('documents').delete().eq('id', targetDocId);
      if (error) throw error;
      showToast('Đã xóa tài liệu khỏi hệ thống', 'info');
      fetchDocuments();
      fetchReports();
    } catch (err) {
      showToast('Lỗi khi xóa tài liệu: ' + err.message, 'error');
    }
  };

  const handleResolveReport = async (reportId) => {
    try {
      const { error } = await supabase
        .from('document_reports')
        .delete()
        .eq('id', reportId);

      if (error) throw error;
      showToast('Đã giải quyết báo cáo sự cố', 'success');
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (err) {
      showToast('Lỗi xử lý báo cáo: ' + err.message, 'error');
    }
  };

  // -------------------------------------------------------------
  // TAB 2: USER DIRECTORY & COLLABORATOR
  // -------------------------------------------------------------
  const fetchCollaborators = useCallback(async () => {
    setLoadingCollabs(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(ADMIN_FALLBACK_SELECT)
        .eq('role', 'collaborator')
        .order('display_name', { ascending: true });

      if (error) throw error;
      setCollaborators((data || []).map(normalizeDirectoryRow));
    } catch (err) {
      console.error('Lỗi tải danh sách CTV:', err);
    } finally {
      setLoadingCollabs(false);
    }
  }, []);

  const handleSearchUsers = async (e) => {
    if (e) e.preventDefault();
    const queryTerm = collabSearchTerm.trim();
    if (!queryTerm) return;

    setLoadingCollabs(true);
    setDirectoryWarning('');
    try {
      // 1. Try RPC admin_user_directory first
      const { data, error } = await supabase.rpc('admin_user_directory', {
        p_search: queryTerm,
        p_limit: 25,
      });

      if (!error && Array.isArray(data)) {
        setSearchResults(data.map(normalizeDirectoryRow));
        return;
      }
      throw error || new Error('RPC returned empty');
    } catch (rpcErr) {
      // 2. Fallback to profiles query
      console.warn('admin_user_directory rpc failed, fallback to profiles query:', rpcErr);
      setDirectoryWarning('Đang tìm kiếm dự phòng qua bảng profiles.');
      try {
        const { data: fallbackData, error: fallbackErr } = await supabase
          .from('profiles')
          .select(ADMIN_FALLBACK_SELECT)
          .or(`display_name.ilike.%${queryTerm}%,full_name.ilike.%${queryTerm}%,email.ilike.%${queryTerm}%`)
          .limit(25);

        if (!fallbackErr && fallbackData) {
          setSearchResults(fallbackData.map(normalizeDirectoryRow));
        }
      } catch (fErr) {
        showToast('Lỗi tìm kiếm: ' + fErr.message, 'error');
      }
    } finally {
      setLoadingCollabs(false);
    }
  };

  const handleSetUserRole = async (userId, newRole, name) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) throw error;

      showToast(
        newRole === 'collaborator'
          ? `Đã sắc phong Truyền Đạo Sư cho ${name}!`
          : `Đã thu hồi quyền Truyền Đạo Sư của ${name}!`,
        'success',
      );

      // Refresh both lists
      fetchCollaborators();
      setSearchResults((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)),
      );
    } catch (err) {
      showToast('Lỗi cập nhật phân quyền: ' + err.message, 'error');
    }
  };

  // -------------------------------------------------------------
  // TAB 3: THONG SOAI & BANG CHU
  // -------------------------------------------------------------
  const fetchThongSoaiData = useCallback(async () => {
    setLoadingCandidates(true);
    try {
      // 1. Fetch Candidates via RPC
      try {
        const { data, error } = await supabase.rpc('admin_get_thongsoai_candidates', {
          p_min_completed: 50,
        });
        if (!error && data) {
          setCandidates(
            data.map((r) => ({
              ...r,
              completedCount: Number(r.completed_count) || 0,
            })),
          );
        }
      } catch (rpcErr) {
        console.warn('RPC admin_get_thongsoai_candidates error:', rpcErr);
      }

      // 2. Fetch existing approved Bang Chu from profiles
      const { data: bangChuData, error: bcError } = await supabase
        .from('profiles')
        .select(ADMIN_FALLBACK_SELECT)
        .eq('is_approved_bang_chu', true);

      if (!bcError && bangChuData) {
        setApprovedBangChuList(bangChuData.map(normalizeDirectoryRow));
      }
    } catch (err) {
      console.error('Lỗi tải dữ liệu Thống Soái:', err);
    } finally {
      setLoadingCandidates(false);
    }
  }, []);

  const handleToggleBangChu = async (userId, currentStatus, name) => {
    const nextStatus = !currentStatus;
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_approved_bang_chu: nextStatus })
        .eq('id', userId);

      if (error) throw error;

      showToast(
        nextStatus
          ? `Đã sắc phong Bang Chủ cho ${name}!`
          : `Đã thu hồi danh hiệu Bang Chủ của ${name}!`,
        'success',
      );

      fetchThongSoaiData();
    } catch (err) {
      showToast('Lỗi sắc phong Bang Chủ: ' + err.message, 'error');
    }
  };

  // Trigger loads based on active tab
  useEffect(() => {
    if (!isAdmin) return;
    if (activeTab === 'library') {
      fetchDocuments();
      fetchReports();
    } else if (activeTab === 'users') {
      fetchCollaborators();
    } else if (activeTab === 'thongsoai') {
      fetchThongSoaiData();
    }
  }, [
    activeTab,
    isAdmin,
    fetchDocuments,
    fetchReports,
    fetchCollaborators,
    fetchThongSoaiData,
  ]);

  if (!isAdmin) {
    return (
      <div className="min-h-full bg-background flex items-center justify-center p-6">
        <div className="imperial-frame p-8 max-w-md text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-3xl" aria-hidden="true">
              admin_panel_settings
            </span>
          </div>
          <h2 className="font-display font-bold text-xl text-foreground">
            Khu vực Quản trị Quân Sư
          </h2>
          <p className="text-xs text-secondary-text leading-relaxed">
            Trang này chỉ dành riêng cho Ban Quản trị hệ thống Đấu Trường Học Tập.
          </p>
          <Link to="/" className="btn-arena btn-arena-primary inline-flex">
            <span>Về trang chủ</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background font-sans text-foreground min-h-full pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Header */}
        <header className="imperial-frame p-5 sm:p-7 mb-6 relative overflow-hidden">
          <span
            aria-hidden="true"
            className="hanzi-watermark absolute top-2 right-6 text-8xl font-bold text-accent/8"
          >
            政務
          </span>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <div className="mb-2">
                <RankSeal size="sm" icon="admin_panel_settings" label="Nội Các Triều Đình" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-foreground">
                Trung Tâm Quản Trị Hệ Thống
              </h1>
              <p className="text-xs sm:text-sm text-secondary-text mt-1">
                Điều phối kho tàng học liệu, duyệt Bang Chủ &amp; danh bạ sĩ tử
              </p>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="relative z-10 flex gap-2 overflow-x-auto pt-3 border-t border-border no-scrollbar">
            {[
              { id: 'library', label: 'Quản lý Thư viện', icon: 'menu_book' },
              { id: 'users', label: 'Danh bạ & Truyền Đạo Sư', icon: 'groups' },
              { id: 'thongsoai', label: 'Sắc phong Bang Chủ', icon: 'workspace_premium' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all border cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-surface border-border text-secondary-text hover:text-foreground hover:border-border-strong'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </header>

        {/* Tab Content */}
        <main>
          {activeTab === 'library' && (
            <AdminLibrary
              documents={documents}
              reports={reports}
              loadingDocs={loadingDocs}
              loadingReports={loadingReports}
              docId={docId}
              title={title}
              setTitle={setTitle}
              description={description}
              setDescription={setDescription}
              authorName={authorName}
              setAuthorName={setAuthorName}
              educationLevel={educationLevel}
              setEducationLevel={setEducationLevel}
              category={category}
              setCategory={setCategory}
              major={major}
              setMajor={setMajor}
              fileUrl={fileUrl}
              setFileUrl={setFileUrl}
              isFeatured={isFeatured}
              setIsFeatured={setIsFeatured}
              isPublic={isPublic}
              setIsPublic={setIsPublic}
              publishDate={publishDate}
              setPublishDate={setPublishDate}
              isUploading={isUploading}
              onSaveDocument={handleSaveDocument}
              onEditDocument={handleEditDocument}
              onResetForm={handleResetDocForm}
              onDeleteDocument={handleDeleteDocument}
              onResolveReport={handleResolveReport}
            />
          )}

          {activeTab === 'users' && (
            <AdminCollaborator
              collaborators={collaborators}
              searchResults={searchResults}
              collabSearchTerm={collabSearchTerm}
              setCollabSearchTerm={setCollabSearchTerm}
              loadingCollabs={loadingCollabs}
              directoryWarning={directoryWarning}
              onSearchUsers={handleSearchUsers}
              onSetUserRole={handleSetUserRole}
            />
          )}

          {activeTab === 'thongsoai' && (
            <AdminThongSoai
              candidates={candidates}
              approvedBangChuList={approvedBangChuList}
              loadingCandidates={loadingCandidates}
              onToggleBangChu={handleToggleBangChu}
            />
          )}
        </main>
      </div>
    </div>
  );
}
