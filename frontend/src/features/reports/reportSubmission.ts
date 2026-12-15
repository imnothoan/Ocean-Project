import { uploadBatch } from '../../lib/photoBatch';
import type { UploadBody } from '../../lib/storage';
import { buildEvidencePath, type ReportDraft, validateReportDraft } from './reportValidation';

type User = { id: string };
type ReportRecord = {
  id: string;
  owner_id: string;
  category: ReportDraft['category'];
  title: string;
  location: string;
  status: string;
  created_at: string;
};

export type EvidencePayload = { type: string; size: number; payload?: UploadBody };
export type ReportSubmissionDeps = {
  getUser: () => Promise<{ user: User | null; error: Error | null }>;
  createReport: (report: ReportRecord) => Promise<{ data: ReportRecord | null; error: Error | null }>;
  readEvidence: (uri: string, mime?: string) => Promise<{ blob: EvidencePayload; error: Error | null }>;
  uploadEvidence: (path: string, blob: EvidencePayload) => Promise<Error | null>;
  saveEvidence: (record: {
    report_id: string;
    owner_id: string;
    storage_path: string;
    content_type: string;
    byte_size: number;
  }) => Promise<Error | null>;
  removeEvidence: (path: string) => Promise<void>;
  deleteReport: (id: string, ownerId: string) => Promise<void>;
  createId: () => string;
};

export async function submitReport(draft: ReportDraft, deps: ReportSubmissionDeps) {
  const validationError = validateReportDraft(draft);
  if (validationError) return { data: null, error: new Error(validationError) };

  const { user, error: userError } = await deps.getUser();
  if (userError || !user)
    return { data: null, error: userError ?? new Error('You must be signed in to submit a report.') };

  const reportId = deps.createId();
  const record = {
    id: reportId,
    owner_id: user.id,
    category: draft.category,
    title: draft.title.trim(),
    location: draft.location.trim(),
    status: 'submitted',
    ...(draft.shareMapPin ? {share_map_pin:true} : {}),
    ...(draft.details ? { details: draft.details } : {}),
    created_at: new Date().toISOString(),
  };
  const { data: report, error: reportError } = await deps.createReport(record);
  if (reportError || !report)
    return { data: null, error: reportError ?? new Error('Report could not be created.') };

  const uploadedPaths: string[] = [];
  const photos =
    draft.photos ?? (draft.photoUri ? [{ uri: draft.photoUri, mime: draft.photoMime }] : []);
  try {
    const evidence = await uploadBatch(photos, async (photo, index) => {
      const { blob, error: readError } = await deps.readEvidence(photo.uri, photo.mime);
      if (readError) throw readError;
      if (
        !['image/jpeg', 'image/png', 'image/webp'].includes(blob.type) ||
        blob.size === 0 ||
        blob.size > 10 * 1024 * 1024
      ) {
        throw new Error('Evidence must be JPG, PNG or WebP and smaller than 10 MB.');
      }
      const uploadedPath = buildEvidencePath(
        user.id,
        reportId,
        `capture.${blob.type.split('/')[1]}`,
        index,
      );
      const uploadError = await deps.uploadEvidence(uploadedPath, blob);
      if (uploadError) throw uploadError;
      uploadedPaths[index] = uploadedPath;
      return {
        report_id: reportId,
        owner_id: user.id,
        storage_path: uploadedPath,
        content_type: blob.type,
        byte_size: blob.size,
      };
    });
    // Persist metadata in capture order, regardless of which transfer finished first.
    for (const record of evidence) {
      const evidenceError = await deps.saveEvidence(record);
      if (evidenceError) throw evidenceError;
    }
    return { data: { ...report, evidencePaths: uploadedPaths }, error: null };
  } catch (error) {
    const cleanup = await Promise.allSettled([
      ...uploadedPaths.filter(Boolean).map((path) => deps.removeEvidence(path)),
      deps.deleteReport(reportId, user.id),
    ]);
    if (cleanup.some((operation) => operation.status === 'rejected')) {
      return {
        data: null,
        error: new Error(
          'Gửi ảnh thất bại. Kiểm tra báo cáo ' + reportId + ' trong lịch sử trước khi thử lại.',
        ),
      };
    }
    return {
      data: null,
      error: error instanceof Error ? error : new Error('Report submission failed.'),
    };
  }
}
