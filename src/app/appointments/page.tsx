import { AppointmentsClient } from "@/components/appointments/AppointmentsClient";
import { listAppointments } from "@/lib/repositories/appointments-repo";
import { listVehicles } from "@/lib/repositories/vehicles-repo";

export const dynamic = "force-dynamic";

export default async function AppointmentsPage() {
  const [appointments, vehicles] = await Promise.all([
    listAppointments(),
    listVehicles(),
  ]);

  return (
    <AppointmentsClient
      initialAppointments={appointments}
      vehicles={vehicles}
    />
  );
}
