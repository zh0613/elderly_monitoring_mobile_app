import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
const BASE_URL = 'http://192.168.0.180:5000/api';


export const registerUser = async (formData: any) => {
  try {
    const res = await axios.post(`${BASE_URL}/auth/register`, formData);

    return res.data;
  } catch (err) {
      console.error("Register error:", err.response?.data || err.message);
    throw err;
  }
};

export const loginUser = (email: string, password: string) => {
    return axios.post(`${BASE_URL}/auth/login`, { email, password });
};

export const fetchUserProfile = async (userId: string) => {
  try {
    const res = await axios.get(`${BASE_URL}/users/${userId}`);
    return res.data;
  } catch (err) {
    console.error("Fetch user profile error:", err.response?.data || err.message);
    throw err;
  }
};

export const fetchUserFromToken = async (token: string) => {
  try {
    console.log("Token being sent:", token);
    const res = await axios.get(`${BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return res.data; 
  } catch (err) {
    console.log("fetchUserFromToken error:", err);
    return { user: null };
  }
};

export const updateUserProfile = async (updatedData: any) => {
  try {
    const authData = await AsyncStorage.getItem("authData");
    const user = authData ? JSON.parse(authData) : null;

    if (!user) {
      console.log("No user logged in");
      return;
    }

    const res = await axios.put(
      `${BASE_URL}/users/${user._id}`,
      updatedData
    );

    await AsyncStorage.setItem("authData", JSON.stringify(res.data));

    return res.data;
    
  } catch (err) {
    console.error("Update failed:", err);

  }
};

export const getReminders = async (elderlyId: string) => {
  const res = await fetch(`${BASE_URL}/reminders/${elderlyId}`);
  return res.json();
};

export const addReminder = async (reminder: any) => {
  const res = await fetch(`${BASE_URL}/reminders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reminder),
  });
  console.log("Add reminder response:", res);
  return res.json();
};

export const updateReminder = async (id: string, reminder: any) => {
  const res = await fetch(`${BASE_URL}/reminders/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reminder),
  });
  return res.json();
};

export const deleteReminder = async (id: string) => {
  const res = await fetch(`${BASE_URL}/reminders/${id}`, { method: "DELETE" });
  return res.json();
};


export async function getRecord(elderlyId: string) {
  const res = await fetch(`${BASE_URL}/records/${elderlyId}`);
  if (!res.ok) {
    return res; 
  }
  return res.json();
}

export const createRecord = async (record: any) => {
  const res = await fetch(`${BASE_URL}/records`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(record),
  });
  if (!res.ok) throw new Error("Failed to create record");
  return res.json();
};

export const updateRecord = async (
  elderlyId: string,
  field: string,
  value: any,
  overwrite: boolean = false
) => {
  const res = await fetch(`${BASE_URL}/records/${elderlyId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ field, value, overwrite }), 
  });

  if (!res.ok) {
    throw new Error(`Failed to update record: ${res.statusText}`);
  }

  return res.json();
};

export const deleteRecordItem = async (elderlyId: string, section: string, itemId: string) => {
  const res = await fetch(`${BASE_URL}/records/${elderlyId}/${section}/${itemId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete record item");
  return res.json();
};

export const searchElderly = async (email?: string, code?: string) => {
  const query = new URLSearchParams();
  if (email) query.append("email", email);
  if (code) query.append("code", code);

  const res = await fetch(`${BASE_URL}/auth/search-elderly?${query.toString()}`);
  if (!res.ok) throw new Error("Elderly not found");
  return res.json();
};

export const sendInvitation = async (caregiverId: string, elderlyId: string) => {
  const res = await fetch(`${BASE_URL}/auth/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ caregiverId, elderlyId }),
  });

  const data = await res.json();
  console.log("Send invitation response data:", data);
  return { ok: res.ok, ...data };
};

export const getPendingInvites = async (elderlyId: string) => {
  const res = await fetch(`${BASE_URL}/auth/pending-invites/${elderlyId}`);
  if (!res.ok) throw new Error("Failed to fetch invites");
  return res.json();
};

export const acceptInvitation = async (inviteId: string, action: "accept" | "reject") => {
  const res = await fetch(`${BASE_URL}/auth/accept/${inviteId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action })
  });
  if (!res.ok) throw new Error("Failed to respond to invitation");
  return res.json();
};

export const updateUserLocation = async (userId: string, latitude: number, longitude: number) => {
  try {
    const res = await axios.put(`${BASE_URL}/users/${userId}/location`, {
      latitude,
      longitude,
    }, {
      headers: { "Content-Type": "application/json" }
    });

    return res.data;
  } catch (err: any) {
    console.error("❌ Update failed:", err.response?.data || err.message);
  }
};

export const getElderlyLocation = async (caregiverId: string, elderlyId: string) => {
  try {
    const res = await axios.get(`${BASE_URL}/users/${caregiverId}/${elderlyId}/location`);
    return res.data; 
  } catch (err: any) {
    throw err.response?.data || err.message;
  }
};

export const getFallsByElderly = async (elderlyId: string) => {
  const res = await fetch(`${BASE_URL}/falls/elderly/${elderlyId}`);
  if (!res.ok) throw new Error("Failed to fetch falls data");
  return res.json();
};

export const markFalseAlert = async (fallId: string, falseAlert: boolean) => {
  const res = await fetch(`${BASE_URL}/falls/${fallId}/false-alert`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ falseAlert }),
  });

   if (!res.ok) {
    console.error("Error response:", res);
    const errorText = await res.text();   // 👈 to see actual backend error
    throw new Error(errorText || "Failed to update false alert");
  }
  return await res.json();
};

export const markReminderAsComplete = async (reminderId: string) => {
  try {
    const res = await axios.put(`${BASE_URL}/${reminderId}/complete`);
    return res.data;
  } catch (err) {
    console.error("Error marking reminder complete:", err);
    throw err;
  }
};

export const updateLocationFunction = async (userId: string, enabled: boolean) => {
  try {
    const res = await fetch(`${BASE_URL}/users/elderly/location-function`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, enabled }),
    });

    const text = await res.text();
    try {
      const data = JSON.parse(text);

      if (!res.ok) {
        throw new Error(data.error || "Failed to update location function");
      }

      return data; // returns { message, elderly }
    } catch {
      throw new Error("Failed to parse server response: " + text);
    }
  } catch (err) {
    console.error("Error updating location function:", err);
    throw err;
  }
}
