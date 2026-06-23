/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Doctor, Patient, Medication, Feedback } from "./types";

export const INITIAL_DOCTORS: Doctor[] = [
  {
    id: "doc-sharma",
    name: "Dr. Arpit Sharma",
    hindiName: "डॉ. अर्पित शर्मा",
    specialty: "General Physician",
    status: "Available",
    waitTimeMin: 0,
    fee: 500,
    photoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuA5UwGXnNB_qJIxB4B02zZv9lk9WOw0_gc2-TbR1HxLqYlYSAepROoFdN3BmL3J1-awtlyJ9Vqcicw3BL9cBNzwu1myf7Zh5L3V59u4yHskQ3oIQO6kqzV1JXvjpgC6fBBYrBB5dWIG-TCr7qUhhAIxTQqC9jlbPXdZJ3Z22Zl_zePr2otZuHkC12Kml63Lao9QIb21iM4_h7a56fd8rDXNHIPATRXneuyKhCwdpc7U9cWops56t_rux4ALM4YmMObmJ2zou-04QM2f"
  },
  {
    id: "doc-rao",
    name: "Dr. Sunita Rao",
    hindiName: "डॉ. सुनीता राव",
    specialty: "Pediatrician",
    status: "Busy",
    waitTimeMin: 15,
    fee: 600,
    photoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuAtlJWxoBKGg0D6XtD3qN5zh-0fLGSlFDLAZIPRRN2QxlbBg25lOlqcQohfRVsPj7OHvtAlIJDa9ZXAjOLaTSrRZxgc24dk72ck0F4fMdla5bpSggp0pSA_Bzrk6GbePU9MGySIC9D_eaRrxB-lSUDsKoltz0d-a9-Uz5ylwcgd-_zxVe8v6KI0dolvg3nmBRAVYbWHn11IM99mtZoGJOkyPM5-QiMJZUkcFXyqwFPFiOs2_D7n4LnPRy1MgkSo9EdkYPiPd0Hu-hMW"
  },
  {
    id: "doc-deshmukh",
    name: "Dr. Anil Deshmukh",
    hindiName: "डॉ. अनिल देशमुख",
    specialty: "Orthopedics",
    status: "Offline",
    waitTimeMin: 0,
    fee: 500,
    photoUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCvxcUN_56w5E0V5uI8fN1T63N-cZ-kvJU04r-6-pI9tVf56XA2Y3BiywF2my5JDXR4k0hdtIVnDy-fjMGiXPzjX2vvOi_1l_3URoAKGXqQQATYulSSnZjR9pDiqsUvhFiPhWcuBRKL6xGjaxXxkM7_AuvOonos9D3UVAMb4huySJ6ZgvwNj3HiS6oYKy4RyynwEVQtqwRu1zqqLekG1uYu8jZpI1aZpa6kcjtxorgXCONGHdWpSkwmKZ-BxXnNahjQONDRNvj7Zajb"
  }
];

export const INITIAL_PATIENTS: Patient[] = [
  {
    id: "pat-rajesh",
    tokenNumber: 14,
    name: "Rajesh Kumar",
    hindiName: "राजेश कुमार",
    phone: "9876543210",
    age: 38,
    gender: "Male",
    status: "in-chamber",
    reason: "Fever & Cold",
    diagnosis: ["Viral Fever"],
    medications: [
      {
        id: "med-1",
        name: "Paracetamol 500mg",
        dosage: "1-0-1",
        duration: "3 Days",
        instruction: "After Food",
        category: "Generic"
      },
      {
        id: "med-2",
        name: "Ambroxol Syrup",
        dosage: "5ml (TDS)",
        duration: "5 Days",
        instruction: "Anytime",
        category: "Cough Suppressant",
        status: "pending"
      }
    ],
    notes: "Patient complained of mild throat soreness and body strength loss since 2 days. Advised complete bed rest.",
    entryTime: "10:15 AM",
    estimatedWaitMin: 0,
    paymentAmount: 500,
    paymentMethod: "Pending"
  },
  {
    id: "pat-sunita",
    tokenNumber: 15,
    name: "Sunita Devi",
    hindiName: "सुनीता देवी",
    phone: "9812345678",
    age: 55,
    gender: "Female",
    status: "waiting",
    reason: "BP Check",
    diagnosis: ["Hypertension"],
    medications: [],
    notes: "",
    entryTime: "10:22 AM",
    estimatedWaitMin: 5,
    paymentAmount: 600,
    paymentMethod: "Pending"
  },
  {
    id: "pat-amit",
    tokenNumber: 16,
    name: "Amit Patel",
    hindiName: "अमित पटेल",
    phone: "9823456789",
    age: 28,
    gender: "Male",
    status: "waiting",
    reason: "General Checkup",
    diagnosis: [],
    medications: [],
    notes: "",
    entryTime: "10:25 AM",
    estimatedWaitMin: 15,
    paymentAmount: 500,
    paymentMethod: "Pending"
  },
  {
    id: "pat-kavita",
    tokenNumber: 17,
    name: "Kavita Singh",
    hindiName: "कविता सिंह",
    phone: "9734567890",
    age: 42,
    gender: "Female",
    status: "waiting",
    reason: "Headache",
    diagnosis: [],
    medications: [],
    notes: "",
    entryTime: "10:30 AM",
    estimatedWaitMin: 25,
    paymentAmount: 500,
    paymentMethod: "Pending"
  }
];

export const COMPLETED_HISTORY_SAMPLE = [
  {
    date: "Oct 12, 2023",
    diagnosis: "Acute Gastritis",
    doctorName: "Dr. Arpit Sharma",
    notes: "Complained of abdominal bloating and heartburn. Avoid spicy foods.",
    medications: "Pantoprazole, Antacids"
  },
  {
    date: "Aug 05, 2023",
    diagnosis: "Regular Check-up / Hypertension",
    doctorName: "Dr. Arpit Sharma",
    notes: "BP 145/90. Advised low salt diet and regular daily walking.",
    medications: "Amlodipine 5mg"
  },
  {
    date: "May 20, 2023",
    diagnosis: "Seasonal Flu",
    doctorName: "Dr. Sunita Rao",
    notes: "Temprature 101F. Prescribed paracetamol.",
    medications: "Paracetamol 650mg"
  }
];

export const INITIAL_FEEDBACKS: Feedback[] = [
  {
    id: "f-1",
    patientName: "Aarav Sharma",
    doctorRating: 5,
    waitTimeRating: 4,
    facilityRating: 4,
    comments: "Great consultation and extremely patient-centered care by Dr. Sharma!"
  },
  {
    id: "f-2",
    patientName: "Meera Nair",
    doctorRating: 4,
    waitTimeRating: 3,
    facilityRating: 5,
    comments: "Very clean clinic structure, but waiting time was slightly longer than expected."
  }
];

export const ABSTRACT_BG_IMAGE = "https://lh3.googleusercontent.com/aida-public/AB6AXuBZ8jmGRSa4KzcVhfCqf7isJVRzmVD8_kys2kSbucanCi-25D8i6fE_5OxQoUzKnM8oATwpjv1TQ-kfxOfADeDQ0w0Es66WDONND8yqJrKPlj-6n3oFRy1TtbGI6YDWW3Turnm-5Ha6IECmJVfExCtZt-JulJbaZjP7vC0SP-eVmmV53dOrOYOdbL6G6bCCTf4q4g1tVVwLH5YDFWB9XXv0D99N07R2uiwjNcn_IL5aB-fC78DXIUQqGRDdNafvqIJ8SyMHiUSkx-Fi";
export const DR_PROFILE_ICON = "https://lh3.googleusercontent.com/aida-public/AB6AXuCJkg6kJoENLP_8BCzEEl32Wf6pdPLUeimARWdE_EMmI2wFKC5DdDeR1XimLgR6pXIWY3bZ9gTjkconlPyfyqonPlbL23Pj1RgfzTJF1I_oZ7LEEx1PLhqhfzsTXHygicWIA_ByqFmva_IVsEmv8wZK9NS6VcAsaeXdo5TP23b6Uwh3S-4sFLFDGmzGxvOxuFY0HoGwA2glj1SRee3BzIoqmJ02u_EzodUfCx5bFnSlNwbtHE01HExowpQFTf878LZT1-QOqAXo-bpF";
