import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User } from "firebase/auth";
import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  onSnapshot, 
  query,
  where
} from "firebase/firestore";
import { auth, db, OperationType, handleFirestoreError, logout as fbLogout } from "../firebase";
import { Doctor, Patient, Feedback, StaffMember, StaffActivity } from "../types";
import { 
  INITIAL_DOCTORS, 
  INITIAL_PATIENTS, 
  INITIAL_FEEDBACKS, 
  COMPLETED_HISTORY_SAMPLE 
} from "../data";

export interface UserRecord {
  uid: string;
  name: string;
  email: string;
  role: "admin" | "doctor" | "staff" | "patient";
  clinicId: string;
  active: boolean;
}

export interface ClinicRecord {
  clinicId: string;
  clinicName: string;
  city: string;
  subscriptionStatus: "trial" | "active" | "suspended";
}

interface ClinicContextType {
  user: UserRecord | null;
  clinic: ClinicRecord | null;
  loading: boolean;
  isSandbox: boolean;
  patients: Patient[];
  doctors: Doctor[];
  feedbacks: Feedback[];
  staffMembers: StaffMember[];
  staffActivities: StaffActivity[];
  revenue: number;
  activeBroadcast: { message: string; severity: "info" | "warning" | "error"; id: string } | null;
  setActiveBroadcast: (broadcast: any) => void;
  setRevenue: (rev: number) => void;
  setClinics: (clinics: any[]) => void;
  setDoctors: (docs: Doctor[]) => void;
  setStaffMembers: (staff: StaffMember[]) => void;
  setPendingDoctors: (docs: any[]) => void;
  setSupportTickets: (tickets: any[]) => void;
  setAuditLogs: (logs: any[]) => void;
  
  // Database Operations
  onboardNewClinic: (clinicName: string, city: string, userName: string) => Promise<void>;
  registerPatient: (patientData: Omit<Patient, "id" | "tokenNumber" | "status" | "entryTime" | "medications" | "diagnosis" | "notes"> & {
    status?: Patient["status"];
    tokenNumber?: number;
  }) => Promise<Patient>;
  updatePatientStatus: (patientId: string, status: Patient["status"], additionalFields?: Partial<Patient>) => Promise<void>;
  modifyMedications: (patientId: string, meds: any[]) => Promise<void>;
  collectPayment: (patientId: string, amount: number, method: "Cash" | "UPI") => Promise<void>;
  announceDelay: (minutes: number, customMessage?: string) => Promise<void>;
  addFeedback: (review: Omit<Feedback, "id">) => Promise<void>;
  leaveQueue: (patientId: string) => Promise<void>;
  inviteDoctorOrStaff: (name: string, email: string, role: "doctor" | "staff", specialty?: string) => Promise<void>;
  logout: () => Promise<void>;
  enterSandbox: () => void;
}

const ClinicContext = createContext<ClinicContextType | undefined>(undefined);

export const useClinic = () => {
  const context = useContext(ClinicContext);
  if (!context) throw new Error("useClinic must be used within a ClinicProvider");
  return context;
};

export const ClinicProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [clinic, setClinic] = useState<ClinicRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSandbox, setIsSandbox] = useState(false);
  const [activeBroadcast, setActiveBroadcast] = useState<{ message: string; severity: "info" | "warning" | "error"; id: string } | null>(null);

  // Synced States (Real DB or Sandbox Local)
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [staffActivities, setStaffActivities] = useState<StaffActivity[]>([]);
  const [revenue, setRevenue] = useState(0);

  // --- Sandbox Initializer ---
  const enterSandbox = () => {
    setIsSandbox(true);
    setLoading(false);
    setUser({
      uid: "sandbox-admin",
      name: "Demo Operator",
      email: "demo@medikue.com",
      role: "admin",
      clinicId: "clinic-apollo",
      active: true
    });
    setClinic({
      clinicId: "clinic-apollo",
      clinicName: "Apollo Clinic (Sandbox)",
      city: "Bengaluru",
      subscriptionStatus: "trial"
    });
    setPatients(INITIAL_PATIENTS);
    setDoctors(INITIAL_DOCTORS);
    setFeedbacks(INITIAL_FEEDBACKS);
    setRevenue(6500);
  };

  // --- Real-time Firestore Sync ---
  useEffect(() => {
    // Check if we already have a selected sandbox mode in sessionStorage
    const sandboxSession = sessionStorage.getItem("medikue_sandbox_mode");
    if (sandboxSession === "true") {
      enterSandbox();
      return;
    }

    const unsubscribeAuth = auth.onAuthStateChanged(async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, "users", firebaseUser.uid);
          const userSnap = await getDoc(userDocRef);

          if (userSnap.exists()) {
            const userData = userSnap.data() as UserRecord;
            setUser(userData);

            // Fetch Clinic details
            if (userData.clinicId) {
              const clinicDocRef = doc(db, "clinics", userData.clinicId);
              const clinicSnap = await getDoc(clinicDocRef);
              if (clinicSnap.exists()) {
                setClinic(clinicSnap.data() as ClinicRecord);
              }
            }
            setIsSandbox(false);
          } else {
            // Logged in but profile record doesn't exist yet (needs onboarding)
            setUser({
              uid: firebaseUser.uid,
              name: firebaseUser.displayName || "Operator",
              email: firebaseUser.email || "",
              role: "admin", // defaults to admin for setup
              clinicId: "",
              active: true
            });
            setClinic(null);
            setIsSandbox(false);
          }
        } catch (error) {
          console.error("Error retrieving user profile record:", error);
          setIsSandbox(true); // fall back gracefully
        }
      } else {
        setUser(null);
        setClinic(null);
      }
      setLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // --- Firestore Real-time Collections Sync ---
  useEffect(() => {
    if (isSandbox || !user || !user.clinicId) return;

    const clinicId = user.clinicId;

    // 1. Sync Patients
    const patientsPath = `clinics/${clinicId}/patients`;
    const unsubPatients = onSnapshot(
      collection(db, "clinics", clinicId, "patients"),
      (snapshot) => {
        const list: Patient[] = [];
        snapshot.forEach((doc) => {
          list.push(doc.data() as Patient);
        });
        // Sort by tokenNumber
        list.sort((a, b) => a.tokenNumber - b.tokenNumber);
        setPatients(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, patientsPath);
      }
    );

    // 2. Sync Doctors
    const doctorsPath = `clinics/${clinicId}/doctors`;
    const unsubDoctors = onSnapshot(
      collection(db, "clinics", clinicId, "doctors"),
      (snapshot) => {
        const list: Doctor[] = [];
        snapshot.forEach((doc) => {
          list.push(doc.data() as Doctor);
        });
        setDoctors(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, doctorsPath);
      }
    );

    return () => {
      unsubPatients();
      unsubDoctors();
    };
  }, [isSandbox, user?.clinicId]);

  // --- Onboard New Clinic & Admin ---
  const onboardNewClinic = async (clinicName: string, city: string, userName: string) => {
    if (isSandbox) return;
    if (!auth.currentUser) throw new Error("Must be logged in to onboard");

    const clinicId = "cln-" + Date.now();
    const uid = auth.currentUser.uid;

    const clinicPayload: ClinicRecord = {
      clinicId,
      clinicName,
      city,
      subscriptionStatus: "trial"
    };

    const userPayload: UserRecord = {
      uid,
      name: userName,
      email: auth.currentUser.email || "",
      role: "admin",
      clinicId,
      active: true
    };

    try {
      // 1. Create Clinic record
      await setDoc(doc(db, "clinics", clinicId), clinicPayload);

      // 2. Create User record
      await setDoc(doc(db, "users", uid), userPayload);

      // Seed initial doctors & patients for clinic so the app isn't empty!
      for (const d of INITIAL_DOCTORS) {
        const docId = `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        await setDoc(doc(db, "clinics", clinicId, "doctors", docId), {
          ...d,
          id: docId,
          clinicId
        });
      }

      for (const p of INITIAL_PATIENTS) {
        const patId = `pat-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        await setDoc(doc(db, "clinics", clinicId, "patients", patId), {
          ...p,
          id: patId,
          clinicId
        });
      }

      setUser(userPayload);
      setClinic(clinicPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `clinics/${clinicId}`);
    }
  };

  // --- Register Patient ---
  const registerPatient = async (patientData: Omit<Patient, "id" | "tokenNumber" | "status" | "entryTime" | "medications" | "diagnosis" | "notes"> & {
    status?: Patient["status"];
    tokenNumber?: number;
  }) => {
    const nextToken = patientData.tokenNumber !== undefined
      ? patientData.tokenNumber
      : (patients.length > 0 ? Math.max(...patients.map(p => p.tokenNumber)) + 1 : 1);

    const patId = "pat-" + Date.now();
    const newPatient: Patient = {
      ...patientData,
      id: patId,
      clinicId: user?.clinicId || "clinic-apollo",
      tokenNumber: nextToken,
      status: patientData.status || "waiting",
      entryTime: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      medications: [],
      diagnosis: [],
      notes: ""
    };

    if (isSandbox) {
      setPatients(prev => [...prev, newPatient]);
      return newPatient;
    }

    if (!user?.clinicId) throw new Error("No associated clinic profile found");

    const writePath = `clinics/${user.clinicId}/patients/${patId}`;
    try {
      await setDoc(doc(db, "clinics", user.clinicId, "patients", patId), newPatient);
      return newPatient;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, writePath);
      throw error;
    }
  };

  // --- Update Patient Status ---
  const updatePatientStatus = async (patientId: string, status: Patient["status"], additionalFields?: Partial<Patient>) => {
    if (isSandbox) {
      setPatients(prev =>
        prev.map(p => {
          if (p.id === patientId) {
            if (status === "completed" && p.status !== "completed") {
              const fee = doctors[0]?.fee || 500;
              setRevenue(prevRev => prevRev + fee);
              return { ...p, status, paymentMethod: "UPI" as const, paymentAmount: fee, ...additionalFields };
            }
            return { ...p, status, ...additionalFields };
          }
          if (status === "in-chamber" && p.status === "in-chamber") {
            return { ...p, status: "completed", paymentMethod: "Cash" as const };
          }
          return p;
        })
      );
      return;
    }

    if (!user?.clinicId) throw new Error("Clinic configuration error");

    const writePath = `clinics/${user.clinicId}/patients/${patientId}`;
    try {
      // Find original patient
      const p = patients.find(pat => pat.id === patientId);
      if (!p) return;

      const payload: Partial<Patient> = { status, ...additionalFields };
      if (status === "completed" && p.status !== "completed") {
        const fee = doctors[0]?.fee || 500;
        payload.paymentMethod = "UPI";
        payload.paymentAmount = fee;
        setRevenue(prev => prev + fee);
      }

      await updateDoc(doc(db, "clinics", user.clinicId, "patients", patientId), payload);

      // If one enters chamber, auto-complete previous in-chamber patients
      if (status === "in-chamber") {
        const prevChamber = patients.find(pat => pat.status === "in-chamber" && pat.id !== patientId);
        if (prevChamber) {
          await updateDoc(doc(db, "clinics", user.clinicId, "patients", prevChamber.id), {
            status: "completed",
            paymentMethod: "Cash"
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, writePath);
    }
  };

  // --- Modify Medications ---
  const modifyMedications = async (patientId: string, meds: any[]) => {
    if (isSandbox) {
      setPatients(prev => prev.map(p => p.id === patientId ? { ...p, medications: meds } : p));
      return;
    }

    if (!user?.clinicId) return;
    const writePath = `clinics/${user.clinicId}/patients/${patientId}`;
    try {
      await updateDoc(doc(db, "clinics", user.clinicId, "patients", patientId), { medications: meds });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, writePath);
    }
  };

  // --- Collect Payment ---
  const collectPayment = async (patientId: string, amount: number, method: "Cash" | "UPI") => {
    setRevenue(prev => prev + amount);

    if (isSandbox) {
      setPatients(prev => prev.map(p => p.id === patientId ? { ...p, paymentAmount: amount, paymentMethod: method } : p));
      return;
    }

    if (!user?.clinicId) return;
    const writePath = `clinics/${user.clinicId}/patients/${patientId}`;
    try {
      await updateDoc(doc(db, "clinics", user.clinicId, "patients", patientId), {
        paymentAmount: amount,
        paymentMethod: method
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, writePath);
    }
  };

  // --- Announce Delay ---
  const announceDelay = async (minutes: number, customMessage?: string) => {
    if (isSandbox) {
      setDoctors(prev => prev.map(d => d.id === "doc-sharma" ? { ...d, waitTimeMin: d.waitTimeMin + minutes, status: "Busy" } : d));
      setActiveBroadcast({
        id: "broadcast-" + Date.now(),
        severity: "warning",
        message: customMessage || `Consult cabin schedule updated. Extended wait list: +${minutes} minutes.`
      });
      return;
    }

    if (!user?.clinicId) return;

    // Find and update first available doctor waitTimeMin in Firestore
    if (doctors.length > 0) {
      const docToUpdate = doctors[0];
      const writePath = `clinics/${user.clinicId}/doctors/${docToUpdate.id}`;
      try {
        await updateDoc(doc(db, "clinics", user.clinicId, "doctors", docToUpdate.id), {
          waitTimeMin: docToUpdate.waitTimeMin + minutes,
          status: "Busy"
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, writePath);
      }
    }

    setActiveBroadcast({
      id: "broadcast-" + Date.now(),
      severity: "warning",
      message: customMessage || `Clinic scheduling delay broadcast. Expected waiting waitlist offset: +${minutes} mins.`
    });
  };

  // --- Leave Queue ---
  const leaveQueue = async (patientId: string) => {
    if (isSandbox) {
      setPatients(prev => prev.filter(p => p.id !== patientId));
      return;
    }

    if (!user?.clinicId) return;
    const writePath = `clinics/${user.clinicId}/patients/${patientId}`;
    try {
      await updateDoc(doc(db, "clinics", user.clinicId, "patients", patientId), {
        status: "absent"
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, writePath);
    }
  };

  // --- Invite Doctor or Staff Member ---
  const inviteDoctorOrStaff = async (name: string, email: string, role: "doctor" | "staff", specialty?: string) => {
    if (isSandbox) {
      // Local simulation
      if (role === "doctor") {
        const mockDoc: Doctor = {
          id: "doc-" + Date.now(),
          clinicId: "clinic-apollo",
          name,
          hindiName: `डॉ. ${name}`,
          specialty: specialty || "General OPD",
          status: "Available",
          waitTimeMin: 15,
          fee: 500,
          photoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCvxcUN_56w5E0V5uI8fN1T63N-cZ-kvJU04r-6-pI9tVf56XA2Y3BiywF2my5JDXR4k0hdtIVnDy-fjMGiXPzjX2vvOi_1l_3URoAKGXqQQATYulSSnZjR9pDiqsUvhFiPhWcuBRKL6xGjaxXxkM7_AuvOonos9D3UVAMb4huySJ6ZgvwNj3HiS6oYKy4RyynwEVQtqwRu1zqqLekG1uYu8jZpI1aZpa6kcjtxorgXCONGHdWpSkwmKZ-BxXnNahjQONDRNvj7Zajb"
        };
        setDoctors(prev => [...prev, mockDoc]);
      } else {
        const mockStaff: StaffMember = {
          id: "staff-" + Date.now(),
          name,
          username: email.split("@")[0],
          role: "Receptionist",
          clinicId: "clinic-apollo",
          clinicName: "Apollo Clinic",
          permissions: ["Queue Mgmt", "Billing"],
          activeStatus: true,
          joinedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
        };
        setStaffMembers(prev => [...prev, mockStaff]);
      }
      return;
    }

    if (!user?.clinicId) return;

    // Create a pending invitation / user record in firestore with inactive status
    const inviteUid = "invite-" + Date.now();
    const writeUserPath = `users/${inviteUid}`;
    try {
      await setDoc(doc(db, "users", inviteUid), {
        uid: inviteUid,
        name,
        email,
        role,
        clinicId: user.clinicId,
        active: true
      });

      if (role === "doctor") {
        const docId = "doc-" + Date.now();
        await setDoc(doc(db, "clinics", user.clinicId, "doctors", docId), {
          id: docId,
          clinicId: user.clinicId,
          name,
          hindiName: `डॉ. ${name}`,
          specialty: specialty || "General Physician",
          status: "Available",
          waitTimeMin: 10,
          fee: 500,
          photoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCvxcUN_56w5E0V5uI8fN1T63N-cZ-kvJU04r-6-pI9tVf56XA2Y3BiywF2my5JDXR4k0hdtIVnDy-fjMGiXPzjX2vvOi_1l_3URoAKGXqQQATYulSSnZjR9pDiqsUvhFiPhWcuBRKL6xGjaxXxkM7_AuvOonos9D3UVAMb4huySJ6ZgvwNj3HiS6oYKy4RyynwEVQtqwRu1zqqLekG1uYu8jZpI1aZpa6kcjtxorgXCONGHdWpSkwmKZ-BxXnNahjQONDRNvj7Zajb"
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, writeUserPath);
    }
  };

  const addFeedback = async (review: Omit<Feedback, "id">) => {
    const feedbackObj: Feedback = {
      ...review,
      id: "feed-" + Date.now()
    };
    setFeedbacks(prev => [feedbackObj, ...prev]);
  };

  const logout = async () => {
    setIsSandbox(false);
    sessionStorage.removeItem("medikue_sandbox_mode");
    await fbLogout();
    setUser(null);
    setClinic(null);
  };

  return (
    <ClinicContext.Provider value={{
      user,
      clinic,
      loading,
      isSandbox,
      patients,
      doctors,
      feedbacks,
      staffMembers,
      staffActivities,
      revenue,
      activeBroadcast,
      setActiveBroadcast,
      setRevenue,
      onboardNewClinic,
      registerPatient,
      updatePatientStatus,
      modifyMedications,
      collectPayment,
      announceDelay,
      addFeedback,
      leaveQueue,
      inviteDoctorOrStaff,
      logout,
      enterSandbox,
      // Pass-through setters for Super Admin compatibility
      setClinics: () => {},
      setDoctors,
      setStaffMembers: () => {},
      setPendingDoctors: () => {},
      setSupportTickets: () => {},
      setAuditLogs: () => {}
    }}>
      {children}
    </ClinicContext.Provider>
  );
};
