# Medikue+ Security Specification

## 1. Data Invariants
1. **Clinic Isolation**: A user (Doctor, Staff, Admin) can only access documents (`patients`, `doctors`, `staff`) belonging to their own `clinicId`.
2. **Role Immutability**: A user cannot modify their own `role` or `clinicId` fields directly. Role/clinic linkage is system-managed during onboarding and invitations.
3. **Write Schema Validation**:
   - Every patient record must have a valid `tokenNumber`, `name`, `status`, `phone`, and `clinicId` matching the parent path.
   - Every doctor record must contain a valid `name`, `specialty`, and `status`.
4. **Verified Auth**: Users writing to clinic collections must have a verified Google or Auth session where `email_verified` is true, and their stored user profile matches their active session UID.

---

## 2. The "Dirty Dozen" Payloads (Exploit Verification)

| Exploit ID | Target Path | Actor Role | Payload / Attack Attempt | Expected Result |
|---|---|---|---|---|
| **EXP-01** | `/users/victim_uid` | Malicious User | Attempt to write or overwrite another user's profile role to 'admin' | `PERMISSION_DENIED` |
| **EXP-02** | `/users/my_uid` | Clinic Staff | Attempt to change own profile `role` to 'admin' or `clinicId` to another clinic | `PERMISSION_DENIED` |
| **EXP-03** | `/clinics/clinic-a/patients/pat-1` | Doctor (Clinic B) | Attempt to read patient records belonging to Clinic A | `PERMISSION_DENIED` |
| **EXP-04** | `/clinics/clinic-a/patients/pat-1` | Staff (Clinic B) | Attempt to modify patient status or details in Clinic A | `PERMISSION_DENIED` |
| **EXP-05** | `/clinics/clinic-a/doctors/doc-1` | Anonymous | Attempt to write a doctor profile with fee of ₹1,000,000 to waste storage | `PERMISSION_DENIED` |
| **EXP-06** | `/clinics/clinic-a` | Clinic Staff | Attempt to modify clinic subscription status from "trial" to "active" | `PERMISSION_DENIED` |
| **EXP-07** | `/clinics/clinic-a/patients/pat-2` | Clinic Staff | Attempt to write patient record without a matching `clinicId` in fields | `PERMISSION_DENIED` |
| **EXP-08** | `/clinics/clinic-a/patients/pat-3` | Clinic Staff | Attempt to write patient record with inject-block characters as patientId | `PERMISSION_DENIED` |
| **EXP-09** | `/clinics/clinic-a/patients/pat-4` | Clinic Staff | Injecting a 1MB payload into `notes` field to perform a Denial of Wallet attack | `PERMISSION_DENIED` |
| **EXP-10** | `/clinics/clinic-b` | Anonymous | Attempt to list all clinics in the ecosystem without verification | `PERMISSION_DENIED` |
| **EXP-11** | `/clinics/clinic-a/patients/pat-5` | Patient | Attempt to list all patient checkups in a clinic without authentication | `PERMISSION_DENIED` |
| **EXP-12** | `/users/some_uid` | Authenticated | Attempt to create user record with `email_verified: false` | `PERMISSION_DENIED` |

---

## 3. Security Test Scenarios

The Security Rules will mandate that:
- Every `users/{userId}` record creation requires `request.auth.uid == userId`.
- Every `users/{userId}` update blocks any modification to `role` or `clinicId`.
- Every document write to `/clinics/{clinicId}/...` verifies the logged-in user's profile document `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.clinicId == clinicId`.
- Subcollections enforce schema validation helpers (`isValidPatient`, `isValidDoctor`, etc.) ensuring strict key checks and preventing shadow fields.
