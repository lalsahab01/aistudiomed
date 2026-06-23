/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  duration: string;
  instruction: string;
  category: string; // e.g. Generic, Cough Suppressant
  status?: "active" | "pending";
}

export type PatientStatus = "waiting" | "in-chamber" | "completed" | "absent" | "unpaid-online";

export interface Patient {
  id: string;
  clinicId?: string;
  tokenNumber: number;
  name: string;
  hindiName?: string;
  phone: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  status: PatientStatus;
  reason: string;
  diagnosis: string[];
  medications: Medication[];
  notes: string;
  entryTime: string;
  estimatedWaitMin?: number;
  paymentAmount: number;
  paymentMethod?: "Cash" | "UPI" | "Pending";
}

export type DoctorStatus = "Available" | "Busy" | "Offline";

export interface Doctor {
  id: string;
  name: string;
  hindiName: string;
  specialty: string;
  status: DoctorStatus;
  waitTimeMin: number;
  fee: number;
  photoUrl: string;
  clinicId?: string;
}

export interface Feedback {
  id: string;
  patientName: string;
  doctorRating: number;
  waitTimeRating: number;
  facilityRating: number;
  comments: string;
}

export interface ClinicReport {
  totalPatientsSeen: number;
  revenueCash: number;
  revenueUPI: number;
  avgWaitTimeMin: number;
  peakHours: string;
}

export interface StaffActivity {
  id: string;
  timestamp: string;
  operatorName: string;
  action: string;
  details: string;
  approved: boolean;
  patientId?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  username?: string;
  password?: string;
  role: string;
  clinicId: string;
  clinicName: string;
  permissions: string[];
  activeStatus: boolean;
  joinedDate: string;
}

