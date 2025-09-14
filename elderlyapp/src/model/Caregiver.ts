export interface BaseUser {
    _id: string;
    username: string;
    dateOfBirth: string;
    gender: 'male' | 'female';
    email: string;
    phone: string;
    passwordHash: string;
    createdAt: string;
    inviteCode: string;
    role: "caregiver" | "elderly";
}

export interface Caregiver extends BaseUser {
    assignedElderly: string; 
}

export interface Elderly extends BaseUser {
    caregiverId: string; 
    healthConditions: string[];
    emergencyContact: string;
}