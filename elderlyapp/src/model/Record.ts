
export interface Vital {
    date?: string;        
    bloodPressure?: string;
    heartRate?: number;
    bloodSugar?: number;
    weight?: number;
    others?: string;
}

export interface DoctorNote {
    date?: string;
    doctorName?: string;
    visitReason?: string;
    notes?: string;
    diagnosis?: string;
}
export interface Prescription {
    date?: string;
    medicationName?: string;
    dosage?: string;
    frequency?: string;
    duration?: string;
    instructions?: string;
}

export type RecordForm = Vital | DoctorNote | Prescription;



export const recordFields = {
  vitals: [
    { name: "bloodPressure", label: "Blood Pressure", type: "text" },
    { name: "heartRate", label: "Heart Rate", type: "number" },
    { name: "bloodSugar", label: "Blood Sugar", type: "number" },
    { name: "weight", label: "Weight", type: "number" },
    { name: "others", label: "Others", type: "text" },
  ] as const,

  notes: [
    { name: "doctorName", label: "Doctor Name", type: "text" },
    { name: "visitReason", label: "Visit Reason", type: "text" },
    { name: "notes", label: "Notes", type: "text" },
    { name: "diagnosis", label: "Diagnosis", type: "text" },
  ] as const,

  prescriptions: [
    { name: "medicationName", label: "Medication Name", type: "text" },
    { name: "dosage", label: "Dosage", type: "text" },
    { name: "frequency", label: "Frequency", type: "text" },
    { name: "duration", label: "Duration", type: "text" },
    { name: "instructions", label: "Instructions", type: "text" },
  ] as const,
};