import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Job } from '../types';
import { Modal } from '../components/common/Modal';
import { 
  Briefcase, 
  MapPin, 
  Clock, 
  Search, 
  Plus, 
  CheckCircle2, 
  Send, 
  FileUp, 
  Check, 
  Building2 
} from 'lucide-react';
import { formatCurrency, formatDate } from '../lib/utils';

export const JobsPage: React.FC = () => {
  const { jobs, postJob, applyForJob, applications } = useData();
  const { currentUser } = useAuth();
  const [searchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('');

  // Modals
  const [isPostJobOpen, setIsPostJobOpen] = useState(false);
  const [applyingJob, setApplyingJob] = useState<Job | null>(null);

  // Application form state
  const [applicantName, setApplicantName] = useState(currentUser?.fullName || '');
  const [applicantEmail, setApplicantEmail] = useState(currentUser?.email || '');
  const [applicantPhone, setApplicantPhone] = useState(currentUser?.phone || '+880 1711-000000');
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeName, setResumeName] = useState('Apparel_Merchandiser_CV.pdf');
  const [submittingApp, setSubmittingApp] = useState(false);
  const [appSubmitted, setAppSubmitted] = useState(false);

  // Post Job form state
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState(currentUser?.companyName || 'Export Apparel Mills Ltd.');
  const [department, setDepartment] = useState<Job['department']>('Merchandising');
  const [location, setLocation] = useState('Gazipur, Dhaka');
  const [employmentType, setEmploymentType] = useState<Job['employmentType']>('Full-time');
  const [experienceRequired, setExperienceRequired] = useState('4 - 7 years');
  const [salaryMin, setSalaryMin] = useState<number>(65000);
  const [salaryMax, setSalaryMax] = useState<number>(90000);
  const [deadline, setDeadline] = useState('2026-12-15');
  const [description, setDescription] = useState('');
  const [requirementsText, setRequirementsText] = useState('B.Sc in Textile Engineering or Merchandising.\nStrong English communication with European buyers.\nProficiency with FastReact or ERP software.');

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;

    setSubmittingApp(true);
    setTimeout(() => {
      applyForJob({
        jobId: applyingJob.id,
        jobTitle: applyingJob.title,
        companyName: applyingJob.companyName,
        applicantId: currentUser?.id || 'user-pro-1',
        applicantName,
        applicantEmail,
        applicantPhone,
        resumeFileName: resumeName,
        coverLetter
      });

      setSubmittingApp(false);
      setAppSubmitted(true);
    }, 400);
  };

  const handlePostJobSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    postJob({
      employerId: currentUser?.id || 'user-factory-1',
      companyName,
      title: jobTitle,
      department,
      location,
      employmentType,
      experienceRequired,
      salaryMin,
      salaryMax,
      currency: 'BDT',
      deadline,
      description,
      requirements: requirementsText.split('\n').filter(Boolean)
    });

    setIsPostJobOpen(false);
    setJobTitle('');
    setDescription('');
  };

  const filteredJobs = useMemo(() => {
    return jobs.filter(j => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = j.title.toLowerCase().includes(q);
        const matchesCompany = j.companyName.toLowerCase().includes(q);
        const matchesDesc = j.description.toLowerCase().includes(q);
        if (!matchesTitle && !matchesCompany && !matchesDesc) return false;
      }
      if (selectedDept !== 'All' && j.department !== selectedDept) return false;
      if (selectedLocation && !j.location.toLowerCase().includes(selectedLocation.toLowerCase())) return false;
      return true;
    });
  }, [jobs, searchQuery, selectedDept, selectedLocation]);

  return (
    <div className="bg-surface-muted min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
              <span>Home</span>
              <span>/</span>
              <span className="text-gray-900 font-semibold">RMG Careers & Jobs</span>
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              Ready-Made Garments Career Opportunities
            </h1>
            <p className="text-sm text-gray-600 mt-1 max-w-2xl">
              Connect top export factories with experienced textile engineers, merchandisers, QA managers, and industrial engineers.
            </p>
          </div>

          <button
            onClick={() => setIsPostJobOpen(true)}
            className="px-5 py-3 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-colors"
          >
            <Plus className="w-4 h-4 text-lime-accent" />
            <span>Post RMG Job Opening</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm mb-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search job title, skills, or company..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                value={selectedDept}
                onChange={e => setSelectedDept(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 bg-white"
              >
                <option value="All">All Departments</option>
                <option value="Merchandising">Merchandising</option>
                <option value="Production & Planning">Production & Planning</option>
                <option value="Quality Assurance (QA/QC)">Quality Assurance (QA/QC)</option>
                <option value="IE & Work Study">IE & Work Study</option>
                <option value="Textile Engineering">Textile Engineering</option>
                <option value="Compliance & HR">Compliance & HR</option>
                <option value="CAD & Pattern">CAD & Pattern</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                value={selectedLocation}
                onChange={e => setSelectedLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 bg-white"
              >
                <option value="">All Locations</option>
                <option value="Gazipur">Gazipur</option>
                <option value="Narayanganj">Narayanganj</option>
                <option value="Dhaka">Dhaka / Savar</option>
                <option value="Chattogram">Chattogram</option>
              </select>
            </div>
          </div>
        </div>

        {/* Jobs List */}
        <div className="space-y-4">
          {filteredJobs.map(job => (
            <div
              key={job.id}
              className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-card-hover transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-rmg-100 text-rmg-800">
                    {job.department}
                  </span>
                  <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-medium">
                    {job.employmentType}
                  </span>
                  <span className="text-xs text-gray-500 font-medium flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Deadline {formatDate(job.deadline)}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-gray-900 leading-snug">
                  {job.title}
                </h3>

                <div className="text-xs font-semibold text-gray-700 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-rmg-800" />
                  <span>{job.companyName}</span>
                  <span className="text-gray-300">•</span>
                  <span className="text-gray-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {job.location}
                  </span>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed max-w-3xl line-clamp-2">
                  {job.description}
                </p>

                {job.requirements && job.requirements.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.requirements.slice(0, 3).map((req, i) => (
                      <span key={i} className="text-[11px] text-gray-600 bg-surface-muted px-2 py-0.5 rounded">
                        ✓ {req}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Side Compensation & Apply */}
              <div className="md:w-60 shrink-0 bg-surface-muted p-4 rounded-xl border border-gray-200/80 flex flex-col justify-between space-y-3">
                <div className="text-xs text-gray-600">
                  <span className="text-gray-400 font-medium block">Monthly Compensation:</span>
                  <strong className="text-base font-extrabold text-emerald-800">
                    {job.salaryMin && job.salaryMax
                      ? `${formatCurrency(job.salaryMin, job.currency)} - ${formatCurrency(job.salaryMax, job.currency)}`
                      : 'Negotiable'}
                  </strong>
                  <div className="text-[11px] text-gray-500 mt-0.5">
                    Experience: {job.experienceRequired}
                  </div>
                </div>

                <button
                  onClick={() => {
                    setApplyingJob(job);
                    setAppSubmitted(false);
                  }}
                  className="w-full py-2.5 px-3 bg-rmg-900 hover:bg-rmg-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm text-center"
                >
                  Apply for Position
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Apply Job Modal */}
      <Modal
        isOpen={!!applyingJob}
        onClose={() => setApplyingJob(null)}
        title={`Apply for ${applyingJob?.title}`}
        description={`Submit your profile to ${applyingJob?.companyName}.`}
        maxWidth="lg"
      >
        {appSubmitted ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-bold text-gray-900">Application Submitted!</h4>
            <p className="text-sm text-gray-600 max-w-sm mx-auto">
              Your resume and cover letter have been sent to <strong>{applyingJob?.companyName}</strong>. You will receive email notifications if shortlisted.
            </p>
            <div className="pt-2">
              <button
                onClick={() => setApplyingJob(null)}
                className="px-5 py-2.5 bg-rmg-900 text-white rounded-xl text-sm font-semibold hover:bg-rmg-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleApplySubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={e => setApplicantName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={applicantEmail}
                  onChange={e => setApplicantEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Contact Phone / WhatsApp
              </label>
              <input
                type="text"
                required
                value={applicantPhone}
                onChange={e => setApplicantPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Resume / Curriculum Vitae (PDF)
              </label>
              <div className="border border-dashed border-gray-300 rounded-xl p-3 text-center bg-surface-muted flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <FileUp className="w-4 h-4 text-rmg-800" />
                  <span>{resumeName}</span>
                </div>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">Attached</span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Cover Note / Relevant Sourcing Experience
              </label>
              <textarea
                required
                rows={4}
                value={coverLetter}
                onChange={e => setCoverLetter(e.target.value)}
                placeholder="Highlight your experience with apparel buyers, tech packs, fast-react scheduling, or factory QA audits..."
                className="w-full p-3 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800 leading-relaxed"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="px-4 py-2 rounded-xl font-semibold text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingApp}
                className="px-5 py-2.5 rounded-xl font-semibold bg-rmg-900 text-white hover:bg-rmg-800 disabled:opacity-50 text-xs flex items-center gap-1.5 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submittingApp ? 'Submitting...' : 'Submit Application'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Post Job Modal */}
      <Modal
        isOpen={isPostJobOpen}
        onClose={() => setIsPostJobOpen(false)}
        title="Post New RMG Career Opening"
        description="Reach thousands of certified merchandisers, QA specialists, and engineers across Bangladesh."
        maxWidth="xl"
      >
        <form onSubmit={handlePostJobSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Job Title
              </label>
              <input
                type="text"
                required
                value={jobTitle}
                onChange={e => setJobTitle(e.target.value)}
                placeholder="e.g. Senior Merchandiser (Knitwear)"
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Hiring Factory / Company Name
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={e => setCompanyName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-rmg-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={e => setDepartment(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white"
              >
                <option value="Merchandising">Merchandising</option>
                <option value="Production & Planning">Production & Planning</option>
                <option value="Quality Assurance (QA/QC)">Quality Assurance (QA/QC)</option>
                <option value="IE & Work Study">IE & Work Study</option>
                <option value="Textile Engineering">Textile Engineering</option>
                <option value="Compliance & HR">Compliance & HR</option>
                <option value="CAD & Pattern">CAD & Pattern</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Location
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={e => setLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Deadline
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Salary Range (Min - Max BDT)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={salaryMin}
                  onChange={e => setSalaryMin(Number(e.target.value))}
                  placeholder="Min"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                />
                <input
                  type="number"
                  value={salaryMax}
                  onChange={e => setSalaryMax(Number(e.target.value))}
                  placeholder="Max"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                Experience Required
              </label>
              <input
                type="text"
                value={experienceRequired}
                onChange={e => setExperienceRequired(e.target.value)}
                placeholder="e.g. 5+ years"
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Job Description
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Outline the core responsibilities, buyer account management, and factory coordination..."
              className="w-full p-3 rounded-xl border border-gray-200 text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
              Candidate Requirements (One per line)
            </label>
            <textarea
              rows={3}
              value={requirementsText}
              onChange={e => setRequirementsText(e.target.value)}
              className="w-full p-3 rounded-xl border border-gray-200 text-xs font-mono"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsPostJobOpen(false)}
              className="px-4 py-2 rounded-xl font-semibold text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl font-semibold bg-rmg-900 text-white hover:bg-rmg-800 text-xs flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-4 h-4 text-lime-accent" />
              <span>Publish Job Opening</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
