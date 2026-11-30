import freeCoursesSeed from './freeCourses.seed.json' with { type: 'json' };

export const FREE_DRIVE_ROOT_URL = freeCoursesSeed.driveRootUrl;
export const FREE_EBOOK_ROOT_URL = freeCoursesSeed.ebookRootUrl;
export const FREE_OVERVIEW_SHEET_ID = freeCoursesSeed.overviewSheetId;
export const FREE_OVERVIEW_SHEET_URL = freeCoursesSeed.overviewSheetUrl;

export const FREE_SUBJECTS = freeCoursesSeed.subjects.map((subject) => ({
  ...subject,
  folderUrl: `https://drive.google.com/drive/folders/${subject.folderId}`,
  courses: freeCoursesSeed.courses.filter((course) => course.subjectId === subject.id),
}));

export const FREE_COURSE_COUNT = FREE_SUBJECTS.reduce(
  (total, subject) => total + subject.courses.length,
  0,
);

export function getFreeCourseKey(subjectId, course, index) {
  return `${subjectId}-${course?.id || index}`;
}

export function buildFreeFolderUrl(folderId) {
  if (!folderId) return FREE_DRIVE_ROOT_URL;
  return `https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}`;
}

export function buildFreeFolderEmbedUrl(folderId) {
  if (!folderId) return '';
  return `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`;
}

export function getSheetGid(course) {
  const gidMatch = course?.sheetUrl?.match(/[?#&]gid=([^&#]+)/);
  return gidMatch ? decodeURIComponent(gidMatch[1]) : '0';
}

export function buildFreeSheetEmbedUrl(course, refreshToken = '') {
  if (!course?.sheetId) return '';
  const gid = getSheetGid(course);
  const cacheBuster = refreshToken ? `&_=${encodeURIComponent(refreshToken)}` : '';
  return `https://docs.google.com/spreadsheets/d/${course.sheetId}/preview?gid=${encodeURIComponent(gid)}&widget=true&headers=false${cacheBuster}#gid=${encodeURIComponent(gid)}`;
}

export function buildFreeEmbedUrl(course, refreshToken = '') {
  if (!course) return '';
  if (course.sheetId) {
    return buildFreeSheetEmbedUrl(course, refreshToken);
  }
  return buildFreeFolderEmbedUrl(course.folderId);
}

export function buildFreePrimaryOpenUrl(course) {
  if (!course) return FREE_DRIVE_ROOT_URL;
  if (course.sheetUrl) return course.sheetUrl;
  if (course.sheetId) {
    const gid = getSheetGid(course);
    return `https://docs.google.com/spreadsheets/d/${course.sheetId}/edit?gid=${encodeURIComponent(gid)}#gid=${encodeURIComponent(gid)}`;
  }
  return buildFreeFolderUrl(course.folderId);
}
