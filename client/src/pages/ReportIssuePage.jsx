import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintService } from '../services/complaintService.js';
import { extractErrorMessage } from '../services/api.js';
import ComplaintForm from '../components/complaints/ComplaintForm.jsx';

export default function ReportIssuePage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      const res = await complaintService.createComplaint(formData);
      toast.success('Civic issue submitted successfully!');
      navigate(`/complaints/${res.complaint.id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit complaint.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <Link
          to="/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-forest-800 mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Public Issues
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Report a Civic Issue
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Provide accurate location details and an optional photograph so municipal teams can inspect and resolve the problem quickly.
        </p>
      </div>

      <ComplaintForm
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Submit Civic Report"
      />
    </div>
  );
}
