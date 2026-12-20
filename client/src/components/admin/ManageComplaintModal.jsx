import { useState, useEffect, useRef } from 'react';
import { X, Building2, RefreshCw, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { DEPARTMENTS, VALID_STATUS_TRANSITIONS } from '../../utils/constants.js';
import { adminService } from '../../services/adminService.js';
import { extractErrorMessage } from '../../services/api.js';
import StatusBadge from '../common/StatusBadge.jsx';
import StatusTimeline from '../complaints/StatusTimeline.jsx';

export default function ManageComplaintModal({ complaint, onClose, onUpdated }) {
  const allowedNext =
    complaint?.allowedNextStatuses || VALID_STATUS_TRANSITIONS[complaint?.status] || [];

  const [department, setDepartment] = useState(complaint?.department || '');
  const [nextStatus, setNextStatus] = useState(allowedNext[0] || '');
  const [resolutionNotes, setResolutionNotes] = useState(complaint?.resolutionNotes || '');
  const [rejectionReason, setRejectionReason] = useState(complaint?.rejectionReason || '');
  const [note, setNote] = useState('');
  const [savingDept, setSavingDept] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const onCloseRef = useRef(onClose);

  onCloseRef.current = onClose;

  useEffect(() => {
    if (!complaint) return;
    const nextOptions =
      complaint.allowedNextStatuses || VALID_STATUS_TRANSITIONS[complaint.status] || [];
    setDepartment(complaint.department || '');
    setNextStatus(nextOptions[0] || '');
    setResolutionNotes(complaint.resolutionNotes || '');
    setRejectionReason(complaint.rejectionReason || '');
    setNote('');
  }, [complaint]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) return;

      const focusable = dialogRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  if (!complaint) return null;

  const isTerminal = allowedNext.length === 0;

  const handleAssignDepartment = async (e) => {
    e.preventDefault();
    if (!department.trim()) {
      toast.error('Please select a department to assign.');
      return;
    }
    setSavingDept(true);
    try {
      const data = await adminService.assignDepartment(complaint.id, {
        department: department.trim(),
        note: note.trim(),
      });
      toast.success(data.message || 'Department assigned.');
      onUpdated(data.complaint);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to assign department.'));
    } finally {
      setSavingDept(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!nextStatus) {
      toast.error('No valid status transitions available.');
      return;
    }
    if (nextStatus === 'Rejected' && rejectionReason.trim().length < 10) {
      toast.error('Please enter a rejection reason of at least 10 characters.');
      return;
    }
    if (nextStatus === 'Assigned' && !department.trim()) {
      toast.error('Please choose a department when moving to Assigned.');
      return;
    }

    setSavingStatus(true);
    try {
      const data = await adminService.updateComplaintStatus(complaint.id, {
        status: nextStatus,
        department: department.trim() || undefined,
        resolutionNotes: resolutionNotes.trim() || undefined,
        rejectionReason: nextStatus === 'Rejected' ? rejectionReason.trim() : undefined,
        note: note.trim() || undefined,
      });
      toast.success(data.message || 'Status updated.');
      onUpdated(data.complaint);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update complaint status.'));
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 overflow-y-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-complaint-title"
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-gradient-to-r from-brand-50/70 to-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <StatusBadge status={complaint.status} size="md" />
              <span className="text-xs font-medium text-slate-500">{complaint.category}</span>
            </div>
            <h2 id="manage-complaint-title" className="text-lg font-bold text-slate-900 mt-1 truncate">
              {complaint.title}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Location</p>
              <p className="font-medium text-slate-800 mt-0.5">{complaint.area}</p>
              <p className="text-xs text-slate-600">{complaint.address}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Reporter</p>
              <p className="font-medium text-slate-800 mt-0.5">{complaint.reporterName}</p>
              {complaint.reporterEmail && (
                <p className="text-xs text-slate-600">{complaint.reporterEmail}</p>
              )}
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold text-slate-500 uppercase">Description</p>
              <p className="text-slate-700 mt-0.5 leading-relaxed">{complaint.description}</p>
            </div>
          </div>

          {!isTerminal ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <form
                onSubmit={handleAssignDepartment}
                className="p-4 rounded-xl border border-slate-200 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Building2 className="w-4 h-4 text-forest-700" />
                  Assign Department
                </div>
                <label htmlFor="assign-department" className="sr-only">
                  Department to assign
                </label>
                <select
                  id="assign-department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-forest-600"
                >
                  <option value="">Select municipal department...</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500">
                  Assigning a department to a Submitted or Under Review issue automatically moves it to Assigned.
                </p>
                <button
                  type="submit"
                  disabled={savingDept}
                  className="w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {savingDept ? 'Assigning...' : 'Save Department Assignment'}
                </button>
              </form>

              <form
                onSubmit={handleStatusUpdate}
                className="p-4 rounded-xl border border-forest-200 bg-forest-50/30 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <RefreshCw className="w-4 h-4 text-forest-700" />
                  Transition Status
                </div>

                <div>
                  <label htmlFor="next-valid-status" className="block text-xs font-semibold text-slate-700 mb-1">
                    Next Valid Status
                  </label>
                  <select
                    id="next-valid-status"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-forest-600"
                  >
                    {allowedNext.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {nextStatus === 'Rejected' ? (
                  <div>
                    <label htmlFor="rejection-reason" className="block text-xs font-semibold text-rose-700 mb-1">
                      Mandatory Rejection Reason *
                    </label>
                    <textarea
                      id="rejection-reason"
                      rows={3}
                      required
                      minLength={10}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Explain clearly why this complaint cannot be processed (min 10 chars)..."
                      className="w-full px-3 py-2 rounded-lg border border-rose-300 text-sm bg-white focus:outline-none focus:border-rose-500"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="progress-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                      Resolution / Progress Notes
                    </label>
                    <textarea
                      id="progress-notes"
                      rows={3}
                      value={nextStatus === 'Resolved' ? resolutionNotes : note}
                      onChange={(e) =>
                        nextStatus === 'Resolved'
                          ? setResolutionNotes(e.target.value)
                          : setNote(e.target.value)
                      }
                      placeholder={
                        nextStatus === 'Resolved'
                          ? 'Summarize the completed repair or resolution work...'
                          : 'Add an internal or citizen-visible status update note...'
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-forest-600"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingStatus}
                  className={`w-full py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-60 cursor-pointer ${
                    nextStatus === 'Rejected'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-forest-700 hover:bg-forest-800'
                  }`}
                >
                  {savingStatus ? 'Updating...' : `Update Status to ${nextStatus}`}
                </button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>
                This complaint is in a terminal state (<strong>{complaint.status}</strong>) and cannot transition further.
              </span>
            </div>
          )}

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">Complete Status History</h3>
            <StatusTimeline history={complaint.statusHistory} />
          </div>
        </div>
      </div>
    </div>
  );
}
