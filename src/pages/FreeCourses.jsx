import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useStudyTracker } from '../hooks/useStudyTracker';
import { getLevelAccent, formatStudyTime } from '../utils/levelHelper';
import {
  FREE_DRIVE_ROOT_URL,
  FREE_EBOOK_ROOT_URL,
  FREE_OVERVIEW_SHEET_URL,
  FREE_SUBJECTS,
  FREE_COURSE_COUNT,
  getFreeCourseKey,
  buildFreeFolderUrl,
  buildFreeFolderEmbedUrl,
  buildFreeSheetEmbedUrl,
  buildFreePrimaryOpenUrl,
} from '../config/freeCourses';
import ArenaButton from '../components/ui/ArenaButton';
import SubjectCard from '../components/ui/SubjectCard';
import ProgressBar from '../components/ui/ProgressBar';
import SessionBar from '../components/ui/SessionBar';
import RankSeal from '../components/ui/RankSeal';
import AdScripts from '../components/AdScripts';

const IFRAME_STALL_MS = 9000;

function normalizeViSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export default function FreeCourses() {
  const { user, profile, refreshProfile } = useAuth();

  const [selectedSubjectId, setSelectedSubjectId] = useState(FREE_SUBJECTS[0]?.id || 'TOAN');
  const [selectedCourseIndex, setSelectedCourseIndex] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('auto'); // 'auto' | 'sheet' | 'drive'
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [loadedEmbedUrl, setLoadedEmbedUrl] = useState('');
  const [stalledEmbedUrl, setStalledEmbedUrl] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const viewerSectionRef = useRef(null);

  const selectedSubject = useMemo(
    () => FREE_SUBJECTS.find((subject) => subject.id === selectedSubjectId) || FREE_SUBJECTS[0],
    [selectedSubjectId],
  );

  const filteredCourses = useMemo(() => {
    const keyword = normalizeViSearch(searchTerm);
    const courses = selectedSubject?.courses || [];
    if (!keyword) return courses;
    return courses.filter((course) => {
      const hay = normalizeViSearch(`${course.teacher} ${course.title} ${course.note || ''}`);
      return hay.includes(keyword);
    });
  }, [selectedSubject, searchTerm]);

  const activeCourse =
    filteredCourses[selectedCourseIndex] ||
    filteredCourses[0] ||
    selectedSubject?.courses?.[0] ||
    null;

  const hasSheet = Boolean(activeCourse?.sheetId);
  const resolvedMode =
    viewMode === 'drive' || !hasSheet ? 'drive' : 'sheet';

  const embedUrl = useMemo(() => {
    if (!activeCourse) return '';
    if (resolvedMode === 'sheet' && activeCourse.sheetId) {
      return buildFreeSheetEmbedUrl(activeCourse, String(refreshSeed || ''));
    }
    return buildFreeFolderEmbedUrl(activeCourse.folderId);
  }, [activeCourse, resolvedMode, refreshSeed]);

  const primaryOpenUrl = activeCourse ? buildFreePrimaryOpenUrl(activeCourse) : FREE_DRIVE_ROOT_URL;
  const folderOpenUrl = activeCourse
    ? buildFreeFolderUrl(activeCourse.folderId)
    : FREE_DRIVE_ROOT_URL;

  const isFrameLoading = Boolean(embedUrl) && loadedEmbedUrl !== embedUrl;
  const isFrameStalled = isFrameLoading && stalledEmbedUrl === embedUrl;

  const study = useStudyTracker({
    enabled: Boolean(user && activeCourse),
    subjectId: selectedSubject?.id ?? null,
    sheetId: activeCourse?.sheetId || activeCourse?.folderId || null,
    initialExp: profile?.exp,
    initialStudySeconds: profile?.study_seconds,
    initialStreak: profile?.study_streak,
    onSync: refreshProfile,
  });

  const {
    levelInfo,
    streak,
    studySeconds,
    todayMinutes = 0,
    isAccruing,
    flash,
    clearFlash,
    idleReason = 'none',
    checkinPrompt = null,
    checkinRemainingSec = 0,
    submitCheckin,
  } = study;

  const levelAccent = getLevelAccent(levelInfo.level);
  const sessionStatus = study.sessionStatus ?? study.status ?? (isAccruing ? 'active' : 'idle');
  const sessionSeconds = study.sessionSeconds ?? 0;
  const sessionFallback = Boolean(study.isFallback ?? study.fallback ?? study.legacyMode);

  const callStudy = useCallback((fn, arg) => {
    if (typeof fn !== 'function') return;
    try {
      fn(arg);
    } catch {
      /* tracker lỗi không làm gián đoạn luồng học */
    }
  }, []);

  const handleStartSession = useCallback(
    () => callStudy(study.startSession),
    [callStudy, study.startSession],
  );
  const handleEndSession =
    typeof study.endSession === 'function' ? () => callStudy(study.endSession) : undefined;
  const handleConfirmContinue =
    typeof study.confirmContinue === 'function'
      ? () => callStudy(study.confirmContinue)
      : undefined;
  const handleSubmitCheckin =
    typeof submitCheckin === 'function'
      ? (symbol) => callStudy(submitCheckin, symbol)
      : undefined;

  useEffect(() => {
    if (!flash) return undefined;
    const timeoutId = window.setTimeout(clearFlash, 3600);
    return () => window.clearTimeout(timeoutId);
  }, [flash, clearFlash]);

  useEffect(() => {
    if (!isFrameLoading || !embedUrl) return undefined;
    const timer = window.setTimeout(() => {
      setStalledEmbedUrl(embedUrl);
    }, IFRAME_STALL_MS);
    return () => window.clearTimeout(timer);
  }, [embedUrl, isFrameLoading]);

  useEffect(() => {
    if (!isFullscreen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  const handleSelectSubject = (subjectId) => {
    setSelectedSubjectId(subjectId);
    setSelectedCourseIndex(0);
    setSearchTerm('');
    setViewMode('auto');
    handleStartSession();
  };

  const handleSelectCourse = (idx) => {
    setSelectedCourseIndex(idx);
    setViewMode('auto');
    handleStartSession();
    if (viewerSectionRef.current) {
      viewerSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const expInCurrentLevel = levelInfo.expInLevel ?? levelInfo.expIntoLevel ?? 0;
  const expRequiredCurrentLevel = levelInfo.expForNext ?? levelInfo.expForThisLevel ?? 100;

  return (
    <div className="min-h-full bg-background text-foreground pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* ═══ HERO BENTO HEADER ═══ */}
        <section
          aria-label="Tổng quan Khoá học Free"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4"
        >
          <div className="imperial-frame relative overflow-hidden p-5 sm:p-7 lg:col-span-8 flex flex-col justify-between gap-5">
            <span
              aria-hidden="true"
              className="hanzi-watermark absolute -top-2 right-4 text-8xl font-bold text-accent/8 select-none pointer-events-none"
            >
              免費
            </span>

            <div className="relative space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <RankSeal size="sm" icon="school" label="Khoá học Free · Mở tự do" />
                <span className="paper-chip tabular">
                  <span className="material-symbols-outlined text-sm text-accent" aria-hidden="true">
                    groups
                  </span>
                  {FREE_COURSE_COUNT} khoá / giáo viên · {FREE_SUBJECTS.length} nhóm
                </span>
                <span className="paper-chip bg-jade-soft text-jade border-jade-border">
                  Miễn phí 100%
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight text-foreground">
                Khoá học Free theo từng môn &amp; giáo viên
              </h1>
              <p className="text-sm sm:text-base text-secondary-text max-w-2xl leading-relaxed">
                Tổng hợp đầy đủ bài giảng, Google Sheet lộ trình và kho Ebook theo từng môn Toán,
                Lý, Hoá, Sinh, Anh, Văn, Sử, Địa, ĐGNL &amp; ĐGTD. Mở học trực tiếp ngay trên web
                hoặc qua Google Drive gốc.
              </p>
            </div>

            <div className="relative flex flex-wrap items-center gap-2.5 pt-2 border-t border-border">
              {activeCourse && (
                <ArenaButton
                  variant="primary"
                  icon="fullscreen"
                  onClick={() => {
                    handleStartSession();
                    setIsFullscreen(true);
                  }}
                >
                  Học toàn khung
                </ArenaButton>
              )}

              <ArenaButton
                as="a"
                href={FREE_DRIVE_ROOT_URL}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                size="sm"
                icon="folder_open"
              >
                Mở trọn bộ Drive gốc
              </ArenaButton>

              <ArenaButton
                as="a"
                href={FREE_OVERVIEW_SHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                variant="ghost"
                size="sm"
                icon="open_in_new"
              >
                Bảng tổng hợp khóa
              </ArenaButton>

              <ArenaButton
                as="a"
                href={FREE_EBOOK_ROOT_URL}
                target="_blank"
                rel="noopener noreferrer"
                variant="ghost"
                size="sm"
                icon="menu_book"
              >
                Kho Ebook 2K8
              </ArenaButton>
            </div>
          </div>

          {/* Right column: EXP progress or Quick info + Selected Subject */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            <div className="paper-card p-5 flex flex-col justify-between gap-3">
              {user ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-secondary-text">
                        Công lực tu luyện
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="font-display tabular text-2xl font-extrabold text-foreground">
                          Cấp {levelInfo.level}
                        </p>
                        <span
                          className={`tabular text-[11px] font-extrabold px-2 py-0.5 rounded-full border ${levelAccent.badge}`}
                        >
                          Lv.{levelInfo.level}
                        </span>
                      </div>
                    </div>
                    <span className="paper-chip tabular bg-gold-soft text-gold-dark border-gold">
                      <span className="material-symbols-outlined text-base text-accent" aria-hidden="true">
                        bolt
                      </span>
                      {levelInfo.totalExp.toLocaleString('vi-VN')} EXP
                    </span>
                  </div>

                  <ProgressBar
                    value={expInCurrentLevel}
                    max={expRequiredCurrentLevel}
                    tone="jade"
                    label={`Tiến trình lên Cấp ${levelInfo.level + 1}`}
                    sublabel={`${expInCurrentLevel.toLocaleString('vi-VN')}/${expRequiredCurrentLevel.toLocaleString('vi-VN')} EXP`}
                  />

                  <div className="flex items-center justify-between text-xs text-secondary-text pt-1.5 border-t border-border">
                    <span>
                      Đã học:{' '}
                      <strong className="tabular text-foreground">
                        {formatStudyTime(studySeconds)}
                      </strong>
                    </span>
                    <span>
                      Chuỗi:{' '}
                      <strong className="tabular text-accent">
                        {streak > 0 ? `${streak} ngày` : '—'}
                      </strong>
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-accent">
                      Mở miễn phí cho mọi sĩ tử
                    </p>
                    <p className="font-display text-lg font-bold text-foreground">
                      Học ngay không cần đăng ký gói
                    </p>
                    <p className="text-xs text-secondary-text leading-relaxed">
                      Đăng nhập tài khoản để tích luỹ +10 EXP/phút lên bảng vàng và lưu tiến độ
                      học mỗi ngày.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      to="/auth?next=%2Fkhoa-hoc-free"
                      className="btn-arena btn-arena-primary btn-arena-sm"
                    >
                      <span className="material-symbols-outlined text-base" aria-hidden="true">
                        login
                      </span>
                      <span>Đăng nhập lưu EXP</span>
                    </Link>
                    <Link
                      to="/hoc-online"
                      className="btn-arena btn-arena-gold btn-arena-sm"
                    >
                      <span>Kho 2K9 VIP</span>
                    </Link>
                  </div>
                </>
              )}
            </div>

            <div className="paper-card p-5 flex items-center gap-3.5 bg-paper">
              <div
                aria-hidden="true"
                className={`flex h-12 w-12 no-shrink items-center justify-center rounded-xl border shadow-xs subject-solid-${selectedSubject?.id || 'DEFAULT'}`}
              >
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                  {selectedSubject?.icon || 'menu_book'}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-secondary-text">
                  Môn đang chọn
                </p>
                <p className="font-display text-lg font-bold text-foreground truncate">
                  {selectedSubject?.label}
                </p>
                <a
                  href={selectedSubject?.folderUrl || FREE_DRIVE_ROOT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline mt-0.5"
                >
                  <span>{selectedSubject?.courses?.length || 0} giáo viên · Mở folder môn</span>
                  <span className="material-symbols-outlined text-xs" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ═══ LIVE STUDY SESSION BAR ═══ */}
        {user && !isFullscreen && (
          <SessionBar
            status={sessionStatus}
            fallback={sessionFallback}
            sessionSeconds={sessionSeconds}
            todayMinutes={todayMinutes}
            idleReason={idleReason}
            checkinPrompt={checkinPrompt}
            checkinRemainingSec={checkinRemainingSec}
            subjectLabel={selectedSubject?.shortLabel}
            teacherTitle={activeCourse?.teacher}
            flashExp={flash}
            onStartSession={handleStartSession}
            onConfirmContinue={handleConfirmContinue}
            onSubmitCheckin={handleSubmitCheckin}
            onEndSession={handleEndSession}
          />
        )}

        {/* ═══ STEP 1: SUBJECT PICKER ═══ */}
        <section aria-labelledby="free-subjects-heading" className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="free-subjects-heading"
              className="font-display text-lg sm:text-xl font-bold text-foreground"
            >
              1. Chọn môn học &amp; chuyên mục
            </h2>
            <span className="tabular text-xs text-secondary-text">
              {FREE_SUBJECTS.length} danh mục
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5">
            {FREE_SUBJECTS.map((subject) => (
              <SubjectCard
                key={subject.id}
                subject={subject}
                count={subject.courses.length}
                active={subject.id === selectedSubject.id}
                onSelect={() => handleSelectSubject(subject.id)}
                unitLabel={subject.id === 'EBOOK' ? 'thư mục Ebook' : 'giáo viên · khóa'}
              />
            ))}
          </div>
        </section>

        {/* ═══ STEP 2: TEACHER / COURSE PICKER ═══ */}
        <section aria-labelledby="free-courses-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2
                id="free-courses-heading"
                className="font-display text-lg sm:text-xl font-bold text-foreground"
              >
                2. Chọn giáo viên · {selectedSubject?.label}
              </h2>
              <p className="text-xs sm:text-sm text-secondary-text">
                Chọn thầy/cô để xem trực tiếp bảng bài giảng hoặc thư mục tài liệu ngay bên dưới.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-lg text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                search
              </span>
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSelectedCourseIndex(0);
                }}
                placeholder={`Tìm giáo viên trong ${selectedSubject?.shortLabel || 'môn này'}...`}
                aria-label="Tìm giáo viên hoặc tên khoá học free"
                className="w-full min-h-[44px] rounded-xl bg-surface border border-border-strong pl-10 pr-10 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCourseIndex(0);
                  }}
                  aria-label="Xoá từ khoá tìm kiếm"
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-alt transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    close
                  </span>
                </button>
              )}
            </div>
          </div>

          {filteredCourses.length === 0 ? (
            <div className="paper-card p-8 text-center space-y-2">
              <span
                className="material-symbols-outlined text-3xl text-muted-foreground"
                aria-hidden="true"
              >
                search_off
              </span>
              <p className="text-sm font-semibold text-foreground">
                Không tìm thấy giáo viên phù hợp với từ khoá &ldquo;{searchTerm}&rdquo;.
              </p>
              <p className="text-xs text-secondary-text">
                Thử gõ tên không dấu ngắn gọn hoặc xoá bộ lọc để xem toàn bộ danh sách.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredCourses.map((course, index) => {
                const isSelected = activeCourse && course.id === activeCourse.id;
                const badgeNum = String(index + 1).padStart(2, '0');
                const courseFolderUrl = buildFreeFolderUrl(course.folderId);

                return (
                  <article
                    key={getFreeCourseKey(selectedSubject.id, course, index)}
                    className={`paper-card paper-card-interactive flex flex-col justify-between gap-4 p-4 sm:p-5 ${
                      isSelected
                        ? 'ring-2 ring-primary border-primary/50 bg-primary-soft/35'
                        : 'hover:border-border-strong'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        aria-hidden="true"
                        className={`font-display tabular flex h-12 w-12 no-shrink items-center justify-center rounded-xl text-base font-extrabold border shadow-xs subject-solid-${selectedSubject.id}`}
                      >
                        {badgeNum}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                          <span className={`paper-chip border subject-badge-${selectedSubject.id}`}>
                            {selectedSubject.shortLabel}
                          </span>
                          <span className="paper-chip">
                            <span
                              className="material-symbols-outlined text-sm text-jade"
                              aria-hidden="true"
                            >
                              {course.sheetId ? 'verified' : 'folder'}
                            </span>
                            {course.sheetId ? 'Sheet + Drive' : 'Google Drive'}
                          </span>
                          {isSelected && (
                            <span className="paper-chip bg-jade-soft text-jade border-jade-border">
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-jade animate-pulse"
                                aria-hidden="true"
                              />
                              Đang mở
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-base sm:text-lg font-bold leading-snug text-foreground line-clamp-2">
                          {course.teacher}
                        </h3>
                        <p className="mt-1 text-xs sm:text-sm text-secondary-text line-clamp-2 leading-relaxed">
                          {course.note || course.title}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                      <a
                        href={courseFolderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-secondary-text hover:text-primary transition-colors"
                      >
                        <span className="material-symbols-outlined text-sm" aria-hidden="true">
                          folder_open
                        </span>
                        <span>Drive gốc</span>
                      </a>

                      <ArenaButton
                        variant={isSelected ? 'jade' : 'primary'}
                        size="sm"
                        icon={isSelected ? 'visibility' : 'play_circle'}
                        onClick={() => handleSelectCourse(index)}
                        aria-pressed={Boolean(isSelected)}
                      >
                        {isSelected ? 'Đang xem' : 'Vào học'}
                      </ArenaButton>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <AdScripts enabled={!isFullscreen} scripts={['abscloud']} containerClassName="py-1" />

        {/* ═══ STEP 3: EMBEDDED COURSE VIEWER ═══ */}
        <section
          ref={viewerSectionRef}
          aria-labelledby="free-viewer-heading"
          className="paper-card overflow-hidden"
        >
          <div className="p-4 sm:p-5 border-b border-border bg-paper flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div
                aria-hidden="true"
                className={`w-11 h-11 rounded-xl flex items-center justify-center no-shrink border shadow-xs subject-solid-${selectedSubject?.id || 'DEFAULT'}`}
              >
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                  {selectedSubject?.icon || 'grid_view'}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span className="paper-chip bg-jade-soft text-jade border-jade-border">
                    <span className="h-1.5 w-1.5 rounded-full bg-jade" aria-hidden="true" />
                    3. Đang xem học liệu Free
                  </span>
                  <span className="paper-chip">{selectedSubject?.label}</span>
                </div>
                <h2
                  id="free-viewer-heading"
                  className="font-display text-base sm:text-lg font-bold text-foreground break-words"
                >
                  {activeCourse?.title || 'Chưa chọn khoá học'}
                </h2>
              </div>
            </div>

            {activeCourse && (
              <div className="flex flex-wrap items-center gap-2 no-shrink">
                {hasSheet && (
                  <div
                    role="group"
                    aria-label="Chế độ xem"
                    className="inline-flex rounded-xl border border-border bg-surface p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode('sheet')}
                      aria-pressed={resolvedMode === 'sheet'}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        resolvedMode === 'sheet'
                          ? 'bg-primary text-on-primary'
                          : 'text-secondary-text hover:text-foreground'
                      }`}
                    >
                      Bảng Sheet
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('drive')}
                      aria-pressed={resolvedMode === 'drive'}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        resolvedMode === 'drive'
                          ? 'bg-primary text-on-primary'
                          : 'text-secondary-text hover:text-foreground'
                      }`}
                    >
                      Thư mục Drive
                    </button>
                  </div>
                )}

                <ArenaButton
                  variant="ghost"
                  size="sm"
                  icon="refresh"
                  onClick={() => setRefreshSeed((prev) => prev + 1)}
                >
                  Tải lại
                </ArenaButton>

                <ArenaButton
                  variant="secondary"
                  size="sm"
                  icon="fullscreen"
                  onClick={() => {
                    handleStartSession();
                    setIsFullscreen(true);
                  }}
                >
                  Toàn khung
                </ArenaButton>

                <ArenaButton
                  as="a"
                  href={primaryOpenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="primary"
                  size="sm"
                  icon="open_in_new"
                  onClick={handleStartSession}
                >
                  {hasSheet ? 'Mở Sheet mới' : 'Mở Drive mới'}
                </ArenaButton>
              </div>
            )}
          </div>

          {activeCourse && !isFullscreen ? (
            <div className="relative bg-surface min-h-[560px] lg:min-h-[700px]">
              {isFrameLoading && (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute inset-0 z-10 bg-paper/95 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-6 text-center"
                >
                  <div className="w-12 h-12 rounded-2xl bg-primary-soft border border-primary/30 flex items-center justify-center">
                    <span
                      className="material-symbols-outlined text-2xl text-primary animate-spin"
                      aria-hidden="true"
                    >
                      progress_activity
                    </span>
                  </div>
                  <p className="font-display text-base font-bold text-foreground">
                    Đang tải {resolvedMode === 'sheet' ? 'bảng bài giảng Google Sheets' : 'thư mục Google Drive'}...
                  </p>
                  <p className="text-xs text-secondary-text max-w-md">
                    {isFrameStalled
                      ? 'Trình duyệt có thể đang chặn nhúng bên thứ ba. Hãy bấm nút bên dưới để mở trực tiếp!'
                      : 'Nếu mạng chậm hoặc trình duyệt chặn iframe, bấm “Mở tab mới” để học trực tiếp.'}
                  </p>
                  {isFrameStalled && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <ArenaButton
                        as="a"
                        href={primaryOpenUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="primary"
                        size="sm"
                        icon="open_in_new"
                        onClick={handleStartSession}
                      >
                        Mở trực tiếp
                      </ArenaButton>
                      <ArenaButton
                        as="a"
                        href={folderOpenUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="secondary"
                        size="sm"
                        icon="folder_open"
                      >
                        Mở thư mục Drive
                      </ArenaButton>
                    </div>
                  )}
                </div>
              )}

              <iframe
                key={`${activeCourse.id}-${resolvedMode}-${refreshSeed}`}
                src={embedUrl}
                title={activeCourse.title}
                className="w-full h-[640px] lg:h-[740px] border-0 bg-surface"
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                onLoad={() => setLoadedEmbedUrl(embedUrl)}
              />
            </div>
          ) : !activeCourse ? (
            <div className="p-10 text-center text-secondary-text">
              Chọn một môn học và giáo viên ở phía trên để bắt đầu.
            </div>
          ) : (
            <div className="p-8 text-center text-secondary-text text-sm bg-surface-alt">
              Đang mở khoá học ở chế độ tập trung toàn khung...
            </div>
          )}

          <div className="px-4 py-3 bg-paper border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-secondary-text">
            <span>
              Lưu ý từ kho gốc: Video bài giảng thường gắn link YouTube trong Bảng Sheet — ưu tiên
              xem qua tab &ldquo;Bảng Sheet&rdquo; hoặc mở Folder Drive để lấy tài liệu PDF.
            </span>
            <a
              href={folderOpenUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline no-shrink"
            >
              <span>Mở thư mục thầy/cô trên Drive</span>
              <span className="material-symbols-outlined text-xs" aria-hidden="true">
                open_in_new
              </span>
            </a>
          </div>
        </section>
      </div>

      {/* Quảng cáo chỉ hiển thị cho người chưa đăng ký khoá chính */}
      <AdScripts enabled={!isFullscreen} scripts={['bauval']} />

      {/* ═══ FULLSCREEN FOCUS MODAL ═══ */}
      {isFullscreen && activeCourse && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Chế độ toàn khung: ${activeCourse.title}`}
          className="fixed inset-0 z-[100] bg-background text-foreground flex flex-col safe-top safe-bottom"
        >
          <div className="no-shrink px-3 sm:px-5 py-2.5 bg-paper border-b border-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="paper-chip bg-jade-soft text-jade border-jade-border no-shrink">
                {selectedSubject?.shortLabel || selectedSubject?.label}
              </span>
              <h2 className="font-display font-bold text-sm sm:text-base text-foreground truncate">
                {activeCourse.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 no-shrink">
              {user && (
                <span
                  className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold border tabular ${levelAccent.badge}`}
                >
                  <span className="material-symbols-outlined text-sm" aria-hidden="true">
                    bolt
                  </span>
                  Lv.{levelInfo.level} · {levelInfo.totalExp.toLocaleString('vi-VN')} EXP
                </span>
              )}

              <ArenaButton
                variant="ghost"
                size="sm"
                icon="refresh"
                onClick={() => setRefreshSeed((prev) => prev + 1)}
              >
                Tải lại
              </ArenaButton>

              <ArenaButton
                as="a"
                href={primaryOpenUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                size="sm"
                icon="open_in_new"
                onClick={handleStartSession}
              >
                Tab mới
              </ArenaButton>

              <ArenaButton
                variant="primary"
                size="sm"
                icon="fullscreen_exit"
                onClick={() => setIsFullscreen(false)}
              >
                Thu nhỏ
              </ArenaButton>
            </div>
          </div>

          {user && (
            <div className="no-shrink px-3 sm:px-5 py-2 bg-surface border-b border-border">
              <SessionBar
                status={sessionStatus}
                fallback={sessionFallback}
                sessionSeconds={sessionSeconds}
                todayMinutes={todayMinutes}
                idleReason={idleReason}
                checkinPrompt={checkinPrompt}
                checkinRemainingSec={checkinRemainingSec}
                subjectLabel={selectedSubject?.shortLabel}
                teacherTitle={activeCourse.teacher}
                flashExp={flash}
                onStartSession={handleStartSession}
                onConfirmContinue={handleConfirmContinue}
                onSubmitCheckin={handleSubmitCheckin}
                onEndSession={handleEndSession}
              />
            </div>
          )}

          <div className="relative flex-1 min-h-0 bg-surface">
            {isFrameLoading && (
              <div
                role="status"
                aria-live="polite"
                className="absolute inset-0 z-10 bg-paper/95 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-6 text-center"
              >
                <div className="w-12 h-12 rounded-2xl bg-primary-soft border border-primary/30 flex items-center justify-center">
                  <span
                    className="material-symbols-outlined text-2xl text-primary animate-spin"
                    aria-hidden="true"
                  >
                    progress_activity
                  </span>
                </div>
                <p className="font-display text-base font-bold text-foreground">
                  Đang mở học liệu ở chế độ toàn khung...
                </p>
                {isFrameStalled && (
                  <ArenaButton
                    as="a"
                    href={primaryOpenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="primary"
                    size="sm"
                    icon="open_in_new"
                    onClick={handleStartSession}
                  >
                    Mở trực tiếp
                  </ArenaButton>
                )}
              </div>
            )}

            <iframe
              key={`fs-${activeCourse.id}-${resolvedMode}-${refreshSeed}`}
              src={embedUrl}
              title={`Toàn khung: ${activeCourse.title}`}
              className="w-full h-full border-0 bg-surface"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => setLoadedEmbedUrl(embedUrl)}
            />
          </div>
        </div>
      )}

      {/* ═══ EXP FLASH PILL ═══ */}
      {flash && (
        <div
          key={flash.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 sm:bottom-6 right-4 z-[90]"
        >
          {flash.type === 'levelup' ? (
            <div className="imperial-frame bg-paper px-5 py-3.5 flex items-center gap-3 shadow-lg">
              <div className="w-10 h-10 rounded-xl bg-gold-soft border border-gold text-accent flex items-center justify-center no-shrink">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                  military_tech
                </span>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gold-dark">
                  Đột phá Công lực!
                </p>
                <p className="font-display text-base font-extrabold text-foreground tabular">
                  Thăng Cấp {flash.level}
                </p>
              </div>
            </div>
          ) : (
            <div className="paper-card border-jade-border bg-surface-tint-jade px-4 py-2.5 flex items-center gap-2 shadow-md">
              <span className="material-symbols-outlined text-lg text-jade" aria-hidden="true">
                bolt
              </span>
              <span className="font-display text-sm font-extrabold text-foreground tabular">
                +{flash.amount} EXP Công lực
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
