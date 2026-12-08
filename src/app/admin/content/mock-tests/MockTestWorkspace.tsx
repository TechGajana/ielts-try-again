'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAudioUploadUrl, getListeningPreviewUrl } from '@/app/admin/content/listening/actions';
import {
  createDefaultMockListeningParts,
  inferWordLimit,
  type MockGroupType,
  type MockListeningGroup,
  type MockListeningItem,
  type MockListeningPartDraft,
  uid,
} from '@/lib/mock-listening-builder';
import { MAX_LISTENING_PARTS, MAX_READING_PARTS, TOTAL_MOCKS } from '@/lib/mock-config';
import { deleteMockTest, getMockTestForEdit, saveMockTestAction, type MockTestStatus } from './actions';
import { MockPasteModal } from './MockPasteModal';

export interface Option {
  id: string;
  label: string;
}

export interface MockListItem {
  id: string;
  mockNumber: number;
  title: string;
  status: MockTestStatus;
  listeningCount: number;
  readingCount: number;
  listeningQuestionCount: number;
  listeningMode: 'custom' | 'library';
}

interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

interface Props {
  mocks: MockListItem[];
  listeningOptions: Option[];
  readingOptions: Option[];
  task1Options: Option[];
  task2Options: Option[];
}

const GROUP_TYPE_LABELS: Record<MockGroupType, string> = {
  form: 'Form Completion',
  note: 'Note Completion',
  mcq: 'Multiple Choice',
  matching: 'Matching',
  sentence: 'Sentence Completion',
  short_answer: 'Short Answer',
};

export function MockTestWorkspace({
  mocks,
  listeningOptions,
  readingOptions,
  task1Options,
  task2Options,
}: Props) {
  const router = useRouter();
  const toastSeq = useRef(0);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [view, setView] = useState<'list' | 'editor'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [mockNumber, setMockNumber] = useState<number>(1);
  const [title, setTitle] = useState('');
  const [mockStatus, setMockStatus] = useState<MockTestStatus>('Draft');
  const [listeningMode, setListeningMode] = useState<'custom' | 'library'>('custom');
  const [listeningIds, setListeningIds] = useState<string[]>(Array(MAX_LISTENING_PARTS).fill(''));
  const [customParts, setCustomParts] = useState<MockListeningPartDraft[]>(() =>
    createDefaultMockListeningParts(),
  );
  const [activePartNum, setActivePartNum] = useState<1 | 2 | 3 | 4>(1);
  const [readingIds, setReadingIds] = useState<string[]>(Array(MAX_READING_PARTS).fill(''));
  const [writingTask1Id, setWritingTask1Id] = useState('');
  const [writingTask2Id, setWritingTask2Id] = useState('');

  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [uploadingPart, setUploadingPart] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const pushToast = (type: 'success' | 'error', message: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const resetForNewMock = () => {
    const used = new Set(mocks.map((m) => m.mockNumber));
    const nextNum =
      Array.from({ length: TOTAL_MOCKS }, (_, i) => i + 1).find((n) => !used.has(n)) ?? 1;
    setEditingId(null);
    setMockNumber(nextNum);
    setTitle(`Mock Test ${nextNum}`);
    setMockStatus('Draft');
    setListeningMode('custom');
    setListeningIds(Array(MAX_LISTENING_PARTS).fill(''));
    setCustomParts(createDefaultMockListeningParts());
    setActivePartNum(1);
    setReadingIds(Array(MAX_READING_PARTS).fill(''));
    setWritingTask1Id('');
    setWritingTask2Id('');
    setView('editor');
  };

  const handleEditMock = async (id: string) => {
    setLoadingEditId(id);
    const res = await getMockTestForEdit(id);
    setLoadingEditId(null);
    if (!res.ok) {
      pushToast('error', res.error);
      return;
    }
    const d = res.data;
    setEditingId(d.mockId);
    setMockNumber(d.mockNumber);
    setTitle(d.title);
    setMockStatus(d.status);
    setListeningMode(d.listeningMode);
    setListeningIds(
      Array.from({ length: MAX_LISTENING_PARTS }, (_, i) => d.listeningIds[i] ?? ''),
    );
    setCustomParts(
      d.customListeningParts.length > 0
        ? d.customListeningParts
        : createDefaultMockListeningParts(),
    );
    setActivePartNum(1);
    setReadingIds(Array.from({ length: MAX_READING_PARTS }, (_, i) => d.readingIds[i] ?? ''));
    setWritingTask1Id(d.writingTask1Id);
    setWritingTask2Id(d.writingTask2Id);
    setView('editor');
  };

  const handleDeleteMock = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteMockTest(id);
      setConfirmDeleteId(null);
      pushToast('success', 'Mock test deleted.');
      router.refresh();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeletingId(null);
    }
  };

  const activePart = customParts.find((p) => p.partNumber === activePartNum) ?? customParts[0];

  const updatePart = (partNum: 1 | 2 | 3 | 4, updater: (p: MockListeningPartDraft) => MockListeningPartDraft) => {
    setCustomParts((prev) => prev.map((p) => (p.partNumber === partNum ? updater(p) : p)));
  };

  const updateGroup = (
    partNum: 1 | 2 | 3 | 4,
    groupId: string,
    updater: (g: MockListeningGroup) => MockListeningGroup,
  ) => {
    updatePart(partNum, (p) => ({
      ...p,
      groups: p.groups.map((g) => (g.id === groupId ? updater(g) : g)),
    }));
  };

  const handleAudioUpload = async (partNum: 1 | 2 | 3 | 4, file: File) => {
    setUploadingPart(partNum);
    try {
      const contentType = file.type || 'audio/mpeg';
      const { uploadUrl, key } = await getAudioUploadUrl(file.name, contentType);
      const putRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Upload failed (${putRes.status})`);
      }
      const previewUrl = await getListeningPreviewUrl(key);
      updatePart(partNum, (p) => ({
        ...p,
        audioKey: key,
        audioUrl: previewUrl,
        audioFileName: file.name,
      }));
      pushToast('success', `Part ${partNum} audio uploaded.`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadingPart(null);
    }
  };

  const handleApplyPasted = (result: { title: string; parts: MockListeningPartDraft[] }) => {
    if (result.title && (!title || /^Mock Test \d+$/i.test(title))) {
      setTitle(result.title);
    }
    setCustomParts((prev) =>
      result.parts.map((parsedPart) => {
        const existing = prev.find((p) => p.partNumber === parsedPart.partNumber);
        return {
          ...parsedPart,
          audioKey: existing?.audioKey ?? '',
          audioUrl: existing?.audioUrl ?? '',
          audioFileName: existing?.audioFileName ?? '',
        };
      }),
    );
    setListeningMode('custom');
    setActivePartNum(1);
    pushToast('success', 'Parsed listening questions applied to Parts 1–4.');
  };

  const handleSave = async (targetStatus: MockTestStatus) => {
    setSaving(true);
    const res = await saveMockTestAction({
      ...(editingId ? { mockId: editingId } : {}),
      mockNumber,
      title,
      status: targetStatus,
      listeningMode,
      listeningIds,
      customListeningParts: customParts,
      readingIds,
      writingTask1Id,
      writingTask2Id,
    });
    setSaving(false);
    if (!res.ok) {
      pushToast('error', res.error);
      return;
    }
    setMockStatus(targetStatus);
    if (targetStatus === 'Draft') {
      setEditingId(res.id);
      pushToast('success', 'Draft saved. Only admins can see drafts.');
    } else {
      pushToast('success', editingId ? 'Mock test updated & published.' : 'Mock test published.');
      setView('list');
      setEditingId(null);
    }
    router.refresh();
  };

  const totalCustomQuestions = customParts.reduce(
    (sum, p) => sum + p.groups.reduce((gs, g) => gs + g.items.length, 0),
    0,
  );
  const totalAnswersFilled = customParts.reduce(
    (sum, p) =>
      sum +
      p.groups.reduce(
        (gs, g) => gs + g.items.filter((it) => it.answers.some((a) => a.trim().length > 0)).length,
        0,
      ),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Toasts */}
      {toasts.length > 0 && (
        <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl border px-4 py-2.5 text-sm font-medium shadow-lg ${
                t.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}

      <MockPasteModal
        open={pasteModalOpen}
        onClose={() => setPasteModalOpen(false)}
        onApply={handleApplyPasted}
      />

      {view === 'list' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">Mock Tests ({mocks.length}/{TOTAL_MOCKS})</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Build full 4-part IELTS Listening mocks (40 questions) with Reading Passages 1–3 and Writing Tasks 1–2.
              </p>
            </div>
            <button
              type="button"
              onClick={resetForNewMock}
              className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              + New Mock Test
            </button>
          </div>

          {mocks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
              No mock tests yet. Click <strong>+ New Mock Test</strong> to create Mock Test 1.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              <ul className="divide-y divide-zinc-200">
                {mocks.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-700">
                          Mock #{m.mockNumber}
                        </span>
                        <span className="font-medium text-zinc-900">{m.title}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            m.status === 'Draft'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {m.status}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            m.listeningMode === 'custom'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {m.listeningMode === 'custom' ? '4-Part Builder' : 'Library'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-500">
                        {m.listeningCount} listening parts ({m.listeningQuestionCount} questions) ·{' '}
                        {m.readingCount} reading passages · 2 writing tasks
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={loadingEditId === m.id}
                        onClick={() => handleEditMock(m.id)}
                        className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                      >
                        {loadingEditId === m.id ? 'Loading…' : 'Edit'}
                      </button>
                      {confirmDeleteId === m.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === m.id}
                            onClick={() => handleDeleteMock(m.id)}
                            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            {deletingId === m.id ? 'Deleting…' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(m.id)}
                          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Editor Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setView('list');
                  setEditingId(null);
                }}
                className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                ← Back to List
              </button>
              <h2 className="text-base font-semibold text-zinc-900">
                {editingId ? `Edit Mock Test ${mockNumber}` : 'Create Mock Test'}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  mockStatus === 'Draft'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {mockStatus}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('Draft')}
                className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save as Draft'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('Published')}
                className="rounded-xl bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                {saving ? 'Saving…' : mockStatus === 'Published' && editingId ? 'Save & Publish' : 'Publish Mock Test'}
              </button>
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:grid-cols-3">
            <div>
              <label htmlFor="mockNumber" className="block text-xs font-medium text-zinc-700">
                Mock Number (1–{TOTAL_MOCKS})
              </label>
              <select
                id="mockNumber"
                value={mockNumber}
                onChange={(e) => setMockNumber(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
              >
                {Array.from({ length: TOTAL_MOCKS }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    Mock {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="mockTitle" className="block text-xs font-medium text-zinc-700">
                Mock Test Title
              </label>
              <input
                id="mockTitle"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`Mock Test ${mockNumber}`}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Listening Section */}
          <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">Listening (Parts 1–4)</h3>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Use the 4-Part Builder to paste full 40-question PDF mock tests or pick existing library tasks.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setListeningMode('custom')}
                    className={`rounded-lg px-3 py-1.5 ${
                      listeningMode === 'custom'
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Custom 4-Part Builder
                  </button>
                  <button
                    type="button"
                    onClick={() => setListeningMode('library')}
                    className={`rounded-lg px-3 py-1.5 ${
                      listeningMode === 'library'
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Pick from Library
                  </button>
                </div>

                {listeningMode === 'custom' && (
                  <button
                    type="button"
                    onClick={() => setPasteModalOpen(true)}
                    className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    Paste Listening Mock Test
                  </button>
                )}
              </div>
            </div>

            {listeningMode === 'library' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: MAX_LISTENING_PARTS }, (_, i) => (
                  <div key={i}>
                    <label className="block text-xs font-medium text-zinc-700">
                      Listening Part {i + 1} {i === 0 ? '' : '(optional)'}
                    </label>
                    <select
                      value={listeningIds[i] ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setListeningIds((prev) => prev.map((x, idx) => (idx === i ? val : x)));
                      }}
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
                    >
                      <option value="">{i === 0 ? 'Choose a task…' : 'None'}</option>
                      {listeningOptions.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Summary & Part Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {customParts.map((part) => {
                      const qCount = part.groups.reduce((s, g) => s + g.items.length, 0);
                      const isActive = part.partNumber === activePartNum;
                      return (
                        <button
                          key={part.partNumber}
                          type="button"
                          onClick={() => setActivePartNum(part.partNumber)}
                          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                            isActive
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              part.audioKey ? 'bg-emerald-400' : 'bg-amber-400'
                            }`}
                            title={part.audioKey ? 'Audio uploaded' : 'Audio missing'}
                          />
                          <span>Part {part.partNumber}</span>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                              isActive ? 'bg-zinc-700 text-zinc-100' : 'bg-zinc-200 text-zinc-700'
                            }`}
                          >
                            {qCount} Q
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-3 py-1 font-medium ${
                        totalCustomQuestions === 40
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      {totalCustomQuestions} / 40 questions
                    </span>
                    <span className="rounded-full bg-zinc-100 px-3 py-1 font-medium text-zinc-700">
                      {totalAnswersFilled} / {totalCustomQuestions} answers filled
                    </span>
                  </div>
                </div>

                {/* Active Part Editor */}
                {activePart && (
                  <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
                    {/* Audio Upload Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-3.5">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-zinc-800">
                          Part {activePart.partNumber} Audio (R2)
                        </div>
                        <div className="mt-0.5 truncate text-xs text-zinc-500">
                          {activePart.audioKey
                            ? activePart.audioFileName || activePart.audioKey
                            : 'No audio uploaded yet (.mp3, .wav, .m4a, .ogg)'}
                        </div>
                        {activePart.audioUrl && (
                          <audio controls src={activePart.audioUrl} className="mt-2 h-8 w-full max-w-md" />
                        )}
                      </div>
                      <label className="cursor-pointer rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100">
                        {uploadingPart === activePart.partNumber
                          ? 'Uploading…'
                          : activePart.audioKey
                            ? 'Replace Audio'
                            : 'Upload Audio'}
                        <input
                          type="file"
                          accept="audio/mpeg,audio/wav,audio/mp4,audio/ogg,.mp3,.wav,.m4a,.ogg"
                          className="hidden"
                          disabled={uploadingPart === activePart.partNumber}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleAudioUpload(activePart.partNumber, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {/* Question Groups */}
                    <div className="space-y-4">
                      {activePart.groups.map((grp, gIdx) => (
                        <div key={grp.id} className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                              Group {gIdx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updatePart(activePart.partNumber, (p) => ({
                                  ...p,
                                  groups: p.groups.filter((g) => g.id !== grp.id),
                                }))
                              }
                              className="text-xs text-red-600 hover:underline"
                            >
                              Remove Group
                            </button>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-3">
                            <div>
                              <label className="block text-[11px] font-medium text-zinc-600">
                                Range Label
                              </label>
                              <input
                                type="text"
                                value={grp.rangeLabel}
                                onChange={(e) =>
                                  updateGroup(activePart.partNumber, grp.id, (g) => ({
                                    ...g,
                                    rangeLabel: e.target.value,
                                  }))
                                }
                                placeholder="Questions 1 to 5"
                                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-900"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-zinc-600">
                                Question Type
                              </label>
                              <select
                                value={grp.groupType}
                                onChange={(e) =>
                                  updateGroup(activePart.partNumber, grp.id, (g) => ({
                                    ...g,
                                    groupType: e.target.value as MockGroupType,
                                  }))
                                }
                                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                              >
                                {Object.entries(GROUP_TYPE_LABELS).map(([k, label]) => (
                                  <option key={k} value={k}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-zinc-600">
                                Stem / Heading (optional)
                              </label>
                              <input
                                type="text"
                                value={grp.stem ?? ''}
                                onChange={(e) =>
                                  updateGroup(activePart.partNumber, grp.id, (g) => ({
                                    ...g,
                                    stem: e.target.value,
                                  }))
                                }
                                placeholder="e.g. SALSA CLASS INFORMATION"
                                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-900"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-zinc-600">
                              Instructions
                            </label>
                            <input
                              type="text"
                              value={grp.instructions}
                              onChange={(e) =>
                                updateGroup(activePart.partNumber, grp.id, (g) => ({
                                  ...g,
                                  instructions: e.target.value,
                                }))
                              }
                              placeholder="Write ONE WORD AND/OR A NUMBER for each answer."
                              className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-900"
                            />
                          </div>

                          {/* Items */}
                          <div className="space-y-2 pt-1">
                            {grp.items.map((item, itIdx) => (
                              <div
                                key={item.id}
                                className="grid grid-cols-1 gap-2 rounded-lg border border-zinc-100 bg-zinc-50 p-2.5 sm:grid-cols-12 sm:items-start"
                              >
                                <div className="sm:col-span-1">
                                  <label className="block text-[10px] text-zinc-500">Q#</label>
                                  <input
                                    type="number"
                                    value={item.n}
                                    onChange={(e) => {
                                      const n = Number(e.target.value) || 1;
                                      updateGroup(activePart.partNumber, grp.id, (g) => ({
                                        ...g,
                                        items: g.items.map((x, idx) =>
                                          idx === itIdx ? { ...x, n, id: `q${n}` } : x,
                                        ),
                                      }));
                                    }}
                                    className="mt-0.5 w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                                  />
                                </div>

                                <div className="sm:col-span-6">
                                  <label className="block text-[10px] text-zinc-500">
                                    Prompt {grp.groupType === 'mcq' ? '& Options (one per line below)' : ''}
                                  </label>
                                  <input
                                    type="text"
                                    value={item.prompt}
                                    onChange={(e) => {
                                      const prompt = e.target.value;
                                      updateGroup(activePart.partNumber, grp.id, (g) => ({
                                        ...g,
                                        items: g.items.map((x, idx) =>
                                          idx === itIdx ? { ...x, prompt } : x,
                                        ),
                                      }));
                                    }}
                                    className="mt-0.5 w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                                  />
                                  {(grp.groupType === 'mcq' || grp.groupType === 'matching') && (
                                    <textarea
                                      rows={2}
                                      value={(item.options ?? []).join('\n')}
                                      onChange={(e) => {
                                        const opts = e.target.value
                                          .split('\n')
                                          .map((s) => s.trim())
                                          .filter(Boolean);
                                        updateGroup(activePart.partNumber, grp.id, (g) => ({
                                          ...g,
                                          items: g.items.map((x, idx) =>
                                            idx === itIdx ? { ...x, options: opts } : x,
                                          ),
                                        }));
                                      }}
                                      placeholder="A. Option 1&#10;B. Option 2&#10;C. Option 3"
                                      className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-2 py-1 font-mono text-[11px] text-zinc-700"
                                    />
                                  )}
                                </div>

                                <div className="sm:col-span-4">
                                  <label className="block text-[10px] text-zinc-500">
                                    Answer(s) (separate alternatives with /)
                                  </label>
                                  <input
                                    type="text"
                                    value={item.answers.join(' / ')}
                                    onChange={(e) => {
                                      const answers = e.target.value.split('/').map((s) => s.trim());
                                      updateGroup(activePart.partNumber, grp.id, (g) => ({
                                        ...g,
                                        items: g.items.map((x, idx) =>
                                          idx === itIdx ? { ...x, answers } : x,
                                        ),
                                      }));
                                    }}
                                    placeholder={
                                      grp.groupType === 'mcq' || grp.groupType === 'matching'
                                        ? 'e.g. A'
                                        : 'e.g. Taylor / taylor'
                                    }
                                    className="mt-0.5 w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                                  />
                                </div>

                                <div className="flex justify-end sm:col-span-1 sm:pt-4">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateGroup(activePart.partNumber, grp.id, (g) => ({
                                        ...g,
                                        items: g.items.filter((_, idx) => idx !== itIdx),
                                      }))
                                    }
                                    className="rounded px-2 py-1 text-xs text-zinc-400 hover:bg-red-50 hover:text-red-600"
                                    title="Delete question"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ))}

                            <button
                              type="button"
                              onClick={() => {
                                const allNums = activePart.groups.flatMap((g) => g.items.map((i) => i.n));
                                const nextN =
                                  allNums.length > 0
                                    ? Math.max(...allNums) + 1
                                    : (activePart.partNumber - 1) * 10 + 1;
                                const newItem: MockListeningItem = {
                                  id: `q${nextN}`,
                                  n: nextN,
                                  prompt: '',
                                  answers: [''],
                                  ...(grp.groupType !== 'mcq' && grp.groupType !== 'matching'
                                    ? { wordLimit: inferWordLimit(grp.instructions) }
                                    : {}),
                                };
                                updateGroup(activePart.partNumber, grp.id, (g) => ({
                                  ...g,
                                  items: [...g.items, newItem],
                                }));
                              }}
                              className="rounded-lg border border-dashed border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-zinc-400 hover:text-zinc-900"
                            >
                              + Add Question
                            </button>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          updatePart(activePart.partNumber, (p) => ({
                            ...p,
                            groups: [
                              ...p.groups,
                              {
                                id: uid('grp'),
                                rangeLabel: `Questions ${(p.partNumber - 1) * 10 + 1} to ${p.partNumber * 10}`,
                                groupType: 'note',
                                instructions:
                                  'Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.',
                                stem: '',
                                items: [],
                              },
                            ],
                          }))
                        }
                        className="w-full rounded-xl border border-dashed border-zinc-300 bg-white py-2.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50"
                      >
                        + Add Question Group to Part {activePart.partNumber}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Reading Section */}
          <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">Reading (Passages 1–3)</h3>
              <p className="mt-0.5 text-xs text-zinc-500">
                Select up to {MAX_READING_PARTS} published reading tasks.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {Array.from({ length: MAX_READING_PARTS }, (_, i) => (
                <div key={i}>
                  <label className="block text-xs font-medium text-zinc-700">
                    Passage {i + 1} {i === 0 ? '' : '(optional)'}
                  </label>
                  <select
                    value={readingIds[i] ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setReadingIds((prev) => prev.map((x, idx) => (idx === i ? val : x)));
                    }}
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
                  >
                    <option value="">{i === 0 ? 'Choose a passage…' : 'None'}</option>
                    {readingOptions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Writing Section */}
          <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">Writing (Task 1 &amp; Task 2)</h3>
              <p className="mt-0.5 text-xs text-zinc-500">
                Select one Writing Task 1 prompt and one Writing Task 2 prompt.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700">Writing Task 1</label>
                <select
                  value={writingTask1Id}
                  onChange={(e) => setWritingTask1Id(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
                >
                  <option value="">Choose Task 1…</option>
                  {task1Options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Writing Task 2</label>
                <select
                  value={writingTask2Id}
                  onChange={(e) => setWritingTask2Id(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
                >
                  <option value="">Choose Task 2…</option>
                  {task2Options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
