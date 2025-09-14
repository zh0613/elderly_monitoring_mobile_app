
export type ActivityType = 'medication' | 'checkin' | 'location' | 'emergency_call';

export interface Activity {
    _id: string;
    elderlyId: string;
    type: ActivityType;
    timestamp: string;
    status: string;
    details: Record<string, any>; 
}