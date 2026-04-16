export type Role = "citizen" | "staff" | "officer";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  ward: string;
};

export type Complaint = {
  _id: string;
  title: string;
  description: string;
  category: "pothole" | "garbage" | "streetlight" | "drainage";
  image: string;
  location: { lat: number; lng: number };
  ward: string;
  status: "Reported" | "Assigned" | "In Progress" | "Resolved";
  createdBy: string | User;
  assignedTo?: string | User | null;
  createdAt: string;
  updatedAt: string;
};

export type DashboardSummary = {
  ward: string;
  totals: {
    totalComplaints: number;
    resolvedComplaints: number;
    pendingComplaints: number;
  };
  byStatus: Array<{ status: string; count: number }>;
  byWard: Array<{ ward: string; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
};
