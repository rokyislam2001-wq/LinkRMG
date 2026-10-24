import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Factory, 
  Supplier, 
  BuyerRequest, 
  Quotation, 
  Inquiry, 
  Job, 
  JobApplication, 
  NotificationItem, 
  VerificationStatus,
  AuditLog
} from '../types';
import { StorageRepository } from '../lib/storage';
import { useAuth } from './AuthContext';

interface DataContextType {
  factories: Factory[];
  suppliers: Supplier[];
  buyerRequests: BuyerRequest[];
  quotations: Quotation[];
  inquiries: Inquiry[];
  jobs: Job[];
  applications: JobApplication[];
  notifications: NotificationItem[];
  savedFactoryIds: string[];
  compareFactoryIds: string[];
  auditLogs: AuditLog[];
  
  // Factory actions
  addFactory: (factory: Omit<Factory, 'id' | 'createdAt' | 'updatedAt'>) => Factory;
  updateFactory: (factory: Factory) => void;
  updateFactoryVerification: (factoryId: string, status: VerificationStatus, auditNote?: string) => void;
  
  // Supplier actions
  addSupplier: (supplier: Omit<Supplier, 'id' | 'createdAt'>) => Supplier;
  updateSupplierVerification: (supplierId: string, status: VerificationStatus) => void;

  // RFQ actions
  submitRFQ: (rfq: Omit<BuyerRequest, 'id' | 'createdAt' | 'quotationCount'>) => BuyerRequest;
  submitQuotation: (quote: Omit<Quotation, 'id' | 'createdAt' | 'status'>) => Quotation;
  updateQuotationStatus: (quoteId: string, status: Quotation['status']) => void;

  // Inquiry actions
  sendInquiry: (inquiry: Omit<Inquiry, 'id' | 'createdAt' | 'status'>) => Inquiry;
  updateInquiryStatus: (inquiryId: string, status: Inquiry['status']) => void;

  // Saved & Compare
  toggleSaveFactory: (factoryId: string) => void;
  toggleCompareFactory: (factoryId: string) => boolean;
  clearComparison: () => void;

  // Jobs
  postJob: (job: Omit<Job, 'id' | 'createdAt' | 'status'>) => Job;
  applyForJob: (application: Omit<JobApplication, 'id' | 'createdAt' | 'status'>) => JobApplication;

  // Notifications
  markNotificationRead: (notificationId: string) => void;

  // Admin / Reset
  resetToInitialData: () => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();

  const [factories, setFactories] = useState<Factory[]>(() => StorageRepository.getFactories());
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => StorageRepository.getSuppliers());
  const [buyerRequests, setBuyerRequests] = useState<BuyerRequest[]>(() => StorageRepository.getRFQs());
  const [quotations, setQuotations] = useState<Quotation[]>(() => StorageRepository.getQuotations());
  const [inquiries, setInquiries] = useState<Inquiry[]>(() => StorageRepository.getInquiries());
  const [jobs, setJobs] = useState<Job[]>(() => StorageRepository.getJobs());
  const [applications, setApplications] = useState<JobApplication[]>(() => StorageRepository.getApplications());
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => StorageRepository.getNotifications());
  const [savedFactoryIds, setSavedFactoryIds] = useState<string[]>([]);
  const [compareFactoryIds, setCompareFactoryIds] = useState<string[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => StorageRepository.getAuditLogs());

  // Load saved factories for current user
  useEffect(() => {
    if (currentUser) {
      setSavedFactoryIds(StorageRepository.getSavedFactoryIds(currentUser.id));
    } else {
      setSavedFactoryIds([]);
    }
  }, [currentUser]);

  // Persist helpers
  const saveAllFactories = (updated: Factory[]) => {
    setFactories(updated);
    StorageRepository.saveFactories(updated);
  };

  const saveAllSuppliers = (updated: Supplier[]) => {
    setSuppliers(updated);
    StorageRepository.saveSuppliers(updated);
  };

  const saveAllRFQs = (updated: BuyerRequest[]) => {
    setBuyerRequests(updated);
    StorageRepository.saveRFQs(updated);
  };

  const saveAllQuotations = (updated: Quotation[]) => {
    setQuotations(updated);
    StorageRepository.saveQuotations(updated);
  };

  const saveAllInquiries = (updated: Inquiry[]) => {
    setInquiries(updated);
    StorageRepository.saveInquiries(updated);
  };

  const saveAllJobs = (updated: Job[]) => {
    setJobs(updated);
    StorageRepository.saveJobs(updated);
  };

  const saveAllApplications = (updated: JobApplication[]) => {
    setApplications(updated);
    StorageRepository.saveApplications(updated);
  };

  const saveAllNotifications = (updated: NotificationItem[]) => {
    setNotifications(updated);
    StorageRepository.saveNotifications(updated);
  };

  // Factory Handlers
  const addFactory = (data: Omit<Factory, 'id' | 'createdAt' | 'updatedAt'>): Factory => {
    const newFactory: Factory = {
      ...data,
      id: `fac-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const updated = [newFactory, ...factories];
    saveAllFactories(updated);

    // Add audit log
    const log = StorageRepository.addAuditLog({
      actorId: currentUser?.id || 'unknown',
      actorName: currentUser?.fullName || 'Anonymous',
      action: 'Registered New Factory Profile',
      entityType: 'factory',
      entityId: newFactory.id,
      details: `Factory "${newFactory.name}" submitted in ${newFactory.district}.`
    });
    setAuditLogs(prev => [log, ...prev]);

    return newFactory;
  };

  const updateFactory = (factory: Factory) => {
    const updated = factories.map(f => f.id === factory.id ? { ...factory, updatedAt: new Date().toISOString() } : f);
    saveAllFactories(updated);
  };

  const updateFactoryVerification = (factoryId: string, status: VerificationStatus, auditNote?: string) => {
    const target = factories.find(f => f.id === factoryId);
    if (!target) return;

    const updated = factories.map(f => f.id === factoryId ? { ...f, verificationStatus: status, updatedAt: new Date().toISOString() } : f);
    saveAllFactories(updated);

    // Audit log
    const log = StorageRepository.addAuditLog({
      actorId: currentUser?.id || 'user-admin-1',
      actorName: currentUser?.fullName || 'Administrator',
      action: `Factory Verification Status Changed to: ${status.toUpperCase()}`,
      entityType: 'factory',
      entityId: factoryId,
      details: auditNote || `Status updated for ${target.name}.`
    });
    setAuditLogs(prev => [log, ...prev]);

    // Send notification to factory owner
    if (target.ownerId) {
      const notif: NotificationItem = {
        id: `notif-${Date.now()}`,
        userId: target.ownerId,
        title: `Factory Verification Update: ${status}`,
        message: `Your factory profile "${target.name}" has been marked as ${status}.${auditNote ? ` Note: ${auditNote}` : ''}`,
        notificationType: 'verification',
        linkUrl: '/dashboard/factory',
        createdAt: new Date().toISOString()
      };
      saveAllNotifications([notif, ...notifications]);
    }
  };

  // Supplier Handlers
  const addSupplier = (data: Omit<Supplier, 'id' | 'createdAt'>): Supplier => {
    const newSupplier: Supplier = {
      ...data,
      id: `sup-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    saveAllSuppliers([newSupplier, ...suppliers]);
    return newSupplier;
  };

  const updateSupplierVerification = (supplierId: string, status: VerificationStatus) => {
    const updated = suppliers.map(s => s.id === supplierId ? { ...s, verificationStatus: status } : s);
    saveAllSuppliers(updated);
  };

  // RFQ Handlers
  const submitRFQ = (rfqData: Omit<BuyerRequest, 'id' | 'createdAt' | 'quotationCount'>): BuyerRequest => {
    const newRfq: BuyerRequest = {
      ...rfqData,
      id: `rfq-${Date.now()}`,
      quotationCount: 0,
      createdAt: new Date().toISOString()
    };
    saveAllRFQs([newRfq, ...buyerRequests]);

    // Notify registered factories
    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: 'user-factory-1',
      title: 'New RFQ Submitted in Your Category',
      message: `${newRfq.buyerCompany} submitted an RFQ for ${newRfq.quantity.toLocaleString()} pcs ${newRfq.productType}.`,
      notificationType: 'rfq',
      linkUrl: '/dashboard/factory',
      createdAt: new Date().toISOString()
    };
    saveAllNotifications([notif, ...notifications]);

    return newRfq;
  };

  const submitQuotation = (quoteData: Omit<Quotation, 'id' | 'createdAt' | 'status'>): Quotation => {
    const newQuote: Quotation = {
      ...quoteData,
      id: `quote-${Date.now()}`,
      status: 'submitted',
      createdAt: new Date().toISOString()
    };
    saveAllQuotations([newQuote, ...quotations]);

    // Increment RFQ quote count
    const updatedRFQs = buyerRequests.map(r => {
      if (r.id === quoteData.buyerRequestId) {
        return { ...r, quotationCount: (r.quotationCount || 0) + 1 };
      }
      return r;
    });
    saveAllRFQs(updatedRFQs);

    // Notify buyer
    const targetRFQ = buyerRequests.find(r => r.id === quoteData.buyerRequestId);
    if (targetRFQ) {
      const notif: NotificationItem = {
        id: `notif-${Date.now()}`,
        userId: targetRFQ.buyerId,
        title: 'New Quotation Received',
        message: `${newQuote.factoryName} submitted a quote of ${newQuote.quotedPrice} ${newQuote.currency}/pc for your RFQ.`,
        notificationType: 'quotation',
        linkUrl: '/dashboard/buyer',
        createdAt: new Date().toISOString()
      };
      saveAllNotifications([notif, ...notifications]);
    }

    return newQuote;
  };

  const updateQuotationStatus = (quoteId: string, status: Quotation['status']) => {
    const updated = quotations.map(q => q.id === quoteId ? { ...q, status } : q);
    saveAllQuotations(updated);
  };

  // Inquiry Handlers
  const sendInquiry = (inqData: Omit<Inquiry, 'id' | 'createdAt' | 'status'>): Inquiry => {
    const newInquiry: Inquiry = {
      ...inqData,
      id: `inq-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    saveAllInquiries([newInquiry, ...inquiries]);

    // Notify recipient
    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: newInquiry.recipientId,
      title: 'New Business Inquiry Received',
      message: `${newInquiry.senderName} (${newInquiry.senderCompany || 'Buyer'}): "${newInquiry.subject}"`,
      notificationType: 'inquiry',
      linkUrl: newInquiry.recipientId === 'user-factory-1' ? '/dashboard/factory' : '/dashboard/buyer',
      createdAt: new Date().toISOString()
    };
    saveAllNotifications([notif, ...notifications]);

    return newInquiry;
  };

  const updateInquiryStatus = (inquiryId: string, status: Inquiry['status']) => {
    const updated = inquiries.map(i => i.id === inquiryId ? { ...i, status } : i);
    saveAllInquiries(updated);
  };

  // Saved factories
  const toggleSaveFactory = (factoryId: string) => {
    if (!currentUser) return;
    const updated = StorageRepository.toggleSavedFactory(currentUser.id, factoryId);
    setSavedFactoryIds(updated);
  };

  // Compare factories
  const toggleCompareFactory = (factoryId: string): boolean => {
    if (compareFactoryIds.includes(factoryId)) {
      setCompareFactoryIds(prev => prev.filter(id => id !== factoryId));
      return false;
    } else {
      if (compareFactoryIds.length >= 4) {
        return false; // limit reached
      }
      setCompareFactoryIds(prev => [...prev, factoryId]);
      return true;
    }
  };

  const clearComparison = () => {
    setCompareFactoryIds([]);
  };

  // Jobs
  const postJob = (data: Omit<Job, 'id' | 'createdAt' | 'status'>): Job => {
    const newJob: Job = {
      ...data,
      id: `job-${Date.now()}`,
      status: 'active',
      createdAt: new Date().toISOString()
    };
    saveAllJobs([newJob, ...jobs]);
    return newJob;
  };

  const applyForJob = (data: Omit<JobApplication, 'id' | 'createdAt' | 'status'>): JobApplication => {
    const newApp: JobApplication = {
      ...data,
      id: `app-${Date.now()}`,
      status: 'submitted',
      createdAt: new Date().toISOString()
    };
    saveAllApplications([newApp, ...applications]);

    // Notify employer
    const targetJob = jobs.find(j => j.id === data.jobId);
    if (targetJob) {
      const notif: NotificationItem = {
        id: `notif-${Date.now()}`,
        userId: targetJob.employerId,
        title: 'New Job Application Submitted',
        message: `${newApp.applicantName} applied for "${targetJob.title}".`,
        notificationType: 'job',
        linkUrl: '/dashboard/factory',
        createdAt: new Date().toISOString()
      };
      saveAllNotifications([notif, ...notifications]);
    }

    return newApp;
  };

  const markNotificationRead = (notificationId: string) => {
    const updated = notifications.map(n => n.id === notificationId ? { ...n, readAt: new Date().toISOString() } : n);
    saveAllNotifications(updated);
  };

  const resetToInitialData = () => {
    StorageRepository.resetAllData();
    setFactories(StorageRepository.getFactories());
    setSuppliers(StorageRepository.getSuppliers());
    setBuyerRequests(StorageRepository.getRFQs());
    setQuotations(StorageRepository.getQuotations());
    setInquiries(StorageRepository.getInquiries());
    setJobs(StorageRepository.getJobs());
    setApplications(StorageRepository.getApplications());
    setNotifications(StorageRepository.getNotifications());
    setAuditLogs(StorageRepository.getAuditLogs());
    setCompareFactoryIds([]);
  };

  return (
    <DataContext.Provider
      value={{
        factories,
        suppliers,
        buyerRequests,
        quotations,
        inquiries,
        jobs,
        applications,
        notifications,
        savedFactoryIds,
        compareFactoryIds,
        auditLogs,
        addFactory,
        updateFactory,
        updateFactoryVerification,
        addSupplier,
        updateSupplierVerification,
        submitRFQ,
        submitQuotation,
        updateQuotationStatus,
        sendInquiry,
        updateInquiryStatus,
        toggleSaveFactory,
        toggleCompareFactory,
        clearComparison,
        postJob,
        applyForJob,
        markNotificationRead,
        resetToInitialData
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
