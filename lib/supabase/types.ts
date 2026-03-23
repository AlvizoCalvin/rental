export type CustomerTier = "Elite Platinum" | "Preferred" | "Standard";
export type ReservationStatus = "In Progress" | "Confirmed" | "Action Required" | "Completed" | "Cancelled";
export type VehicleStatus = "AVAILABLE" | "RENTED" | "MAINTENANCE";
export type VehicleClass = "Luxury Sedan" | "Electric / Hybrid" | "SUVs & Vans" | "Compact" | "Sports";

export type DbCustomer = {
  id: string;
  customer_code: string;
  name: string;
  city: string | null;
  email: string | null;
  phone: string | null;
  rentals: number;
  tier: CustomerTier;
  member_since: string | null;
  last_rental: string | null;
  revenue_contributed: string | null;
  preferred_vehicle_class: string[];
  avatar_url: string | null;
  created_at: string;
};

export type DbReservation = {
  id: string;
  reservation_code: string;
  customer_id: string | null;
  customer_name: string;
  customer_code: string | null;
  vehicle: string;
  start_date: string | null;
  end_date: string | null;
  pickup_at?: string | null;
  return_at?: string | null;
  status: ReservationStatus;
  amount_cents?: number;
  image_url: string | null;
  created_at: string;
};

export type DbVehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  license_plate: string;
  class: VehicleClass;
  status: VehicleStatus;
  daily_rate_cents: number;
  mileage: number;
  fuel_level_percent: number | null;
  battery_level_percent: number | null;
  image_url: string | null;
  maintenance_alert: string | null;
  created_at: string;
};
