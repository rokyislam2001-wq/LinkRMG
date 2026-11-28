import {
  Factory,
  Supplier,
  BuyerRequest,
  Quotation,
  Inquiry,
  Job,
  JobApplication,
  NotificationItem,
  IndustryInsight,
  UserProfile,
} from '../types';
import seedData from './seedData.json';

export const initialProfiles = seedData.profiles as UserProfile[];
export const initialFactories = seedData.factories as Factory[];
export const initialSuppliers = seedData.suppliers as Supplier[];
export const initialBuyerRequests = seedData.buyerRequests as BuyerRequest[];
export const initialQuotations = seedData.quotations as Quotation[];
export const initialInquiries = seedData.inquiries as Inquiry[];
export const initialJobs = seedData.jobs as Job[];
export const initialApplications = seedData.applications as JobApplication[];
export const initialNotifications = seedData.notifications as NotificationItem[];
export const initialInsights = seedData.insights as IndustryInsight[];
