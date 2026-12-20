import { useState, useRef } from 'react';
import { UploadCloud, X, AlertCircle } from 'lucide-react';
import { CATEGORIES } from '../../utils/constants.js';

export default function ComplaintForm({
  initialValues = null,
  onSubmit,
  submitting = false,
  submitLabel = 'Submit Complaint',
}) {
  const [form, setForm] = useState({
    title: initialValues?.title || '',
    category: initialValues?.category || CATEGORIES[0],
    area: initialValues?.area || '',
    address: initialValues?.address || '',
    description: initialValues?.description || '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(initialValues?.imageUrl || '');
  const [clientError, setClientError] = useState('');
  const fileInputRef = useRef(null);

  const handleField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (clientError) setClientError('');
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setClientError('Only JPEG, PNG, and WebP images are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setClientError('Image must be 5 MB or smaller.');
      return;
    }

    setClientError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setPreviewUrl(initialValues?.imageUrl || '');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 5) {
      setClientError('Title must be at least 5 characters.');
      return;
    }
    if (form.description.trim().length < 15) {
      setClientError('Description must be at least 15 characters.');
      return;
    }
    if (form.area.trim().length < 2 || form.address.trim().length < 5) {
      setClientError('Please provide both an area name and specific street address.');
      return;
    }

    const payload = new FormData();
    payload.append('title', form.title.trim());
    payload.append('category', form.category);
    payload.append('area', form.area.trim());
    payload.append('address', form.address.trim());
    payload.append('description', form.description.trim());
    if (imageFile) {
      payload.append('image', imageFile);
    }

    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="card-surface p-6 sm:p-8 space-y-6">
      {clientError && (
        <div
          id="complaint-form-error"
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{clientError}</span>
        </div>
      )}

      <div>
        <label htmlFor="title" className="block text-sm font-semibold text-slate-800 mb-1.5">
          Issue Title <span className="text-rose-600">*</span>
        </label>
        <input
          id="title"
          type="text"
          required
          minLength={5}
          maxLength={140}
          aria-invalid={Boolean(clientError)}
          aria-describedby={clientError ? 'complaint-form-error' : undefined}
          value={form.title}
          onChange={(e) => handleField('title', e.target.value)}
          placeholder="e.g., Broken streetlight on Oak Avenue near Ward 4 Park"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600/20 focus:border-forest-600"
        />
      </div>

      <fieldset>
        <legend className="block text-sm font-semibold text-slate-800 mb-2">
          Category <span className="text-rose-600">*</span>
        </legend>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {CATEGORIES.map((category) => {
            const active = form.category === category;
            return (
              <label
                key={category}
                className={`relative px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer focus-within:ring-2 focus-within:ring-forest-600 focus-within:ring-offset-2 ${
                  active
                    ? 'bg-forest-700 text-white border-forest-700 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-forest-400'
                }`}
              >
                <input
                  type="radio"
                  name="category"
                  value={category}
                  checked={active}
                  onChange={() => handleField('category', category)}
                  className="sr-only"
                />
                {category}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="area" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Area / Neighborhood <span className="text-rose-600">*</span>
          </label>
          <input
            id="area"
            type="text"
            required
            minLength={2}
            maxLength={120}
            aria-invalid={Boolean(clientError)}
            aria-describedby={clientError ? 'complaint-form-error' : undefined}
            value={form.area}
            onChange={(e) => handleField('area', e.target.value)}
            placeholder="e.g., Green Park, Sector 7"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600/20 focus:border-forest-600"
          />
        </div>

        <div>
          <label htmlFor="address" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Exact Address / Landmark <span className="text-rose-600">*</span>
          </label>
          <input
            id="address"
            type="text"
            required
            minLength={5}
            maxLength={300}
            aria-invalid={Boolean(clientError)}
            aria-describedby={clientError ? 'complaint-form-error' : undefined}
            value={form.address}
            onChange={(e) => handleField('address', e.target.value)}
            placeholder="e.g., 142 Main Street, opposite Public Library"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600/20 focus:border-forest-600"
          />
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-semibold text-slate-800 mb-1.5">
          Detailed Description <span className="text-rose-600">*</span>
        </label>
        <textarea
          id="description"
          rows={4}
          required
          minLength={15}
          maxLength={2000}
          aria-invalid={Boolean(clientError)}
          aria-describedby={clientError ? 'complaint-form-error' : undefined}
          value={form.description}
          onChange={(e) => handleField('description', e.target.value)}
          placeholder="Describe the severity, how long the issue has persisted, and any safety hazards..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600/20 focus:border-forest-600 resize-y"
        />
        <p className="text-xs text-slate-600 mt-1 text-right" aria-live="polite">
          {form.description.length} / 2000 characters
        </p>
      </div>

      <div>
        <span className="block text-sm font-semibold text-slate-800 mb-1.5">
          Photo Evidence <span className="text-slate-600 font-normal">(Optional, JPEG/PNG/WebP up to 5 MB)</span>
        </span>
        {previewUrl ? (
          <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 max-w-md">
            <img
              src={previewUrl}
              alt="Complaint preview"
              className="w-full h-52 object-cover"
            />
            {imageFile && (
              <button
                type="button"
                onClick={clearImage}
                aria-label="Remove selected image"
                className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-slate-900/75 text-white hover:bg-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-6 cursor-pointer hover:border-forest-500 hover:bg-forest-50/30 transition-colors">
            <UploadCloud className="w-8 h-8 text-forest-600 mb-2" />
            <span className="text-sm font-semibold text-slate-700">
              Click to upload a photograph
            </span>
            <span className="text-xs text-slate-500 mt-0.5">
              Clear daylight photos help departments resolve issues faster
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              className="hidden"
            />
          </label>
        )}
        {previewUrl && !imageFile && (
          <label className="inline-block mt-2.5 text-xs font-semibold text-forest-700 hover:text-forest-900 cursor-pointer">
            Replace photo
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              className="hidden"
            />
          </label>
        )}
      </div>

      <div className="pt-2 flex items-center justify-end gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800 transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
