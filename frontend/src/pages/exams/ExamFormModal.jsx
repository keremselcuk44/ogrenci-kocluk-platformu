// Sorumlu: Kerem — Deneme ekleme formu (K2)
// Dersler ve soru sayıları backend'deki NetCalculator stratejisinden gelir:
//   GET /api/exams/subjects?type=TYT → { wrong_per_correct, subjects: [{ subject, questions }] }
// Net önizlemesi istemcide aynı formülle hesaplanır (doğru - yanlış / wrong_per_correct);
// kayıtta asıl hesap yine backend'de yapılır: POST /api/exams
import { useEffect, useMemo, useState } from 'react';
import api, { errorMessage } from '../../api/client';
import { Button, Input, Loading, Modal } from '../../components';
import './exams.css';

const EXAM_TYPES = ['TYT', 'AYT', 'LGS'];

// Yerel saate göre bugünün tarihi (toISOString UTC verir, gece yarısı kayar)
const today = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const isBlank = (v) => v === '' || v === undefined;
const toCount = (v) => (isBlank(v) ? 0 : Number(v));
const isValidCount = (v) => isBlank(v) || (Number.isInteger(Number(v)) && Number(v) >= 0);

// Bir ders satırının durumunu çıkarır: girildi mi, hatası var mı, neti kaç
function evaluateRow({ questions }, value = {}, wrongPerCorrect) {
  const { correct = '', wrong = '', empty = '' } = value;
  const entered = !isBlank(correct) || !isBlank(wrong) || !isBlank(empty);
  if (!entered) return { entered: false, error: '', net: null, remaining: questions };

  if (![correct, wrong, empty].every(isValidCount)) {
    return { entered, error: 'Sayılar 0 veya pozitif tam sayı olmalı', net: null, remaining: null };
  }
  const c = toCount(correct);
  const w = toCount(wrong);
  const used = c + w + (isBlank(empty) ? 0 : Number(empty));
  if (used > questions) {
    return { entered, error: `Toplam ${questions} soruyu geçemez`, net: null, remaining: null };
  }
  const net = Number((c - w / wrongPerCorrect).toFixed(2));
  return { entered, error: '', net, remaining: questions - c - w };
}

export default function ExamFormModal({ open, onClose, onSaved }) {
  const [type, setType] = useState('TYT');
  const [name, setName] = useState('');
  const [date, setDate] = useState(today());
  const [meta, setMeta] = useState(null); // { wrong_per_correct, subjects }
  const [values, setValues] = useState({}); // { 'Türkçe': { correct, wrong, empty } }
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Modal her açıldığında formu sıfırla
  useEffect(() => {
    if (!open) return;
    setName('');
    setDate(today());
    setValues({});
    setError('');
  }, [open]);

  // Sınav türü değişince o türün derslerini getir
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingMeta(true);
    setMeta(null);
    setValues({});
    api
      .get('/exams/subjects', { params: { type } })
      .then(({ data }) => !cancelled && setMeta(data))
      .catch((err) => !cancelled && setError(errorMessage(err, 'Dersler alınamadı')))
      .finally(() => !cancelled && setLoadingMeta(false));
    return () => {
      cancelled = true;
    };
  }, [open, type]);

  const rows = useMemo(
    () =>
      (meta?.subjects || []).map((s) => ({
        ...s,
        ...evaluateRow(s, values[s.subject], meta.wrong_per_correct),
      })),
    [meta, values]
  );

  const enteredRows = rows.filter((r) => r.entered);
  const hasError = rows.some((r) => r.error);
  const totalNet = Number(enteredRows.reduce((sum, r) => sum + (r.net || 0), 0).toFixed(2));

  const setField = (subject, field, value) =>
    setValues((prev) => ({ ...prev, [subject]: { ...prev[subject], [field]: value } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (enteredRows.length === 0) return setError('En az bir dersin sonucunu girmelisin.');
    if (hasError) return setError('Kırmızı işaretli satırları düzelt.');

    const results = enteredRows.map((r) => {
      const v = values[r.subject] || {};
      const result = { subject: r.subject, correct: toCount(v.correct), wrong: toCount(v.wrong) };
      if (!isBlank(v.empty)) result.empty = Number(v.empty); // boş bırakılırsa backend kalan soruları boş sayar
      return result;
    });

    setSaving(true);
    try {
      const { data } = await api.post('/exams', { type, name: name.trim() || undefined, date, results });
      onSaved?.(data.deneme);
    } catch (err) {
      setError(errorMessage(err, 'Deneme kaydedilemedi'));
    } finally {
      setSaving(false);
    }
  };

  const formId = 'exam-form';

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title="➕ Deneme Ekle"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Vazgeç
          </Button>
          <Button type="submit" form={formId} loading={saving} disabled={loadingMeta || !meta || hasError}>
            Kaydet
          </Button>
        </>
      }
    >
      <form id={formId} className="exam-form" onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="exam-form-head">
          <Input label="Sınav türü" id="exam-type" as="select" value={type} onChange={(e) => setType(e.target.value)} disabled={saving}>
            {EXAM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Input>
          <Input
            label="Deneme adı"
            id="exam-name"
            placeholder={`Örn. Özdebir ${type}-3`}
            maxLength={150}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={saving}
          />
          <Input label="Tarih" id="exam-date" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} disabled={saving} />
        </div>

        {loadingMeta && <Loading text="Dersler yükleniyor..." />}

        {meta && (
          <>
            <p className="text-muted exam-form-hint">
              Sadece çözdüğün derslerin satırlarını doldur. Boş alanı boş bırakırsan kalan sorular boş sayılır.
              {` ${meta.wrong_per_correct} yanlış 1 doğruyu götürür.`}
            </p>

            <table className="exam-form-table">
              <thead>
                <tr>
                  <th>Ders</th>
                  <th>Doğru</th>
                  <th>Yanlış</th>
                  <th>Boş</th>
                  <th>Net</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.subject} className={r.error ? 'has-error' : undefined}>
                    <td>
                      <div className="exam-form-subject">{r.subject}</div>
                      <small className={r.error ? 'form-error' : 'text-muted'}>{r.error || `${r.questions} soru`}</small>
                    </td>
                    {['correct', 'wrong', 'empty'].map((field) => (
                      <td key={field}>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={r.questions}
                          className="form-input"
                          aria-label={`${r.subject} ${field === 'correct' ? 'doğru' : field === 'wrong' ? 'yanlış' : 'boş'}`}
                          aria-invalid={Boolean(r.error)}
                          placeholder={field === 'empty' && r.entered && r.remaining != null ? String(r.remaining) : ''}
                          value={values[r.subject]?.[field] ?? ''}
                          onChange={(e) => setField(r.subject, field, e.target.value)}
                          disabled={saving}
                        />
                      </td>
                    ))}
                    <td className="exam-form-net">{r.net ?? '–'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>Toplam net</td>
                  <td className="exam-form-net">{enteredRows.length ? totalNet : '–'}</td>
                </tr>
              </tfoot>
            </table>
          </>
        )}
      </form>
    </Modal>
  );
}
