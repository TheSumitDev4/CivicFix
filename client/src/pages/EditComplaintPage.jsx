import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintService } from '../services/complaintService.js';
import { extractErrorMessage } from '../services/api.js';
import ComplaintForm from '../components/complaints/ComplaintForm.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

export default function EditComplaintPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await complaintService.getComplaintById(id);
        if (!active) return;
        const c = res.complaint;
        if (!c.isOwner) {
          toast.error('You can only edit your own complaints.');
          navigate(`/complaints/${id}`, { replace: true });
          return;
        }
        if (c.status !== 'Submitted') {
          toast.error('Only complaints in "Submitted" status can be edited.');
          navigate(`/complaints/${id}`, { replace: true });
          return;
        }
        setComplaint(c);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Unable to load complaint.'));
        if (active) navigate('/my-complaints', { replace: true });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await complaintService.updateComplaint(id, formData);
      toast.success('Complaint updated successfully.');
      navigate(`/complaints/${id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update complaint.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your complaint..." fullScreen />;
  }

  if (!complaint) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <Link
          to={`/complaints/${id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-forest-800 mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Complaint Details
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Edit Your Report</h1>
        <p className="text-sm text-slate-500 mt-1">
          Reports can be updated while they are still in Submitted status.
        </p>
      </div>

      <ComplaintForm
        initialValues={complaint}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Save Changes"
      />
    </div>
  );
}
