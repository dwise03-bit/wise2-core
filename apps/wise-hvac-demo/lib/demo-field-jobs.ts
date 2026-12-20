import type { FieldJob } from './field-data';

/** In-memory demo work orders for field / Ally / Pi hosting without WISE² API. */
export function createDemoFieldJobs(): FieldJob[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'demo-wo-001',
      technicianId: 'demo-tech',
      customerName: 'Apex Office Park — Bldg 2',
      customerPhone: '(555) 201-4400',
      customerEmail: 'facilities@apexoffice.demo',
      address: '1200 Industrial Blvd, Suite 200',
      appointmentAt: now,
      complaint: 'No cooling upstairs; outdoor unit buzzing and not starting.',
      status: 'ON_SITE',
      priority: 'HIGH',
      notes: '',
      accessNotes: 'Rooftop RTU. Gate code 4412#.',
      equipment: {
        manufacturer: 'Carrier',
        model: '48TCFD16A3A5A0A0A0',
        serial: 'RTU-2A-2019',
        tonnage: 15,
        installedAt: '2019-06-01',
        warranty: 'Expired',
        equipmentType: 'RTU',
        refrigerant: 'R-410A',
        voltage: '208-230',
        phase: '3',
        location: 'Rooftop',
      },
      serviceHistory: [],
      updatedAt: now,
    },
    {
      id: 'demo-wo-002',
      technicianId: 'demo-tech',
      customerName: 'Willow Creek Residence',
      customerPhone: '(555) 882-1190',
      customerEmail: 'homeowner@demo.local',
      address: '88 Willow Creek Dr',
      appointmentAt: now,
      complaint: 'Uneven cooling; master bedroom warm.',
      status: 'DISPATCHED',
      priority: 'NORMAL',
      notes: '',
      accessNotes: 'Dog in backyard — use side gate.',
      equipment: {
        manufacturer: 'Trane',
        model: 'XR16',
        serial: 'AHU-WC-8841',
        tonnage: 3.5,
        installedAt: '2021-03-15',
        warranty: 'Parts only',
        equipmentType: 'Split',
        refrigerant: 'R-410A',
        location: 'Crawlspace air handler',
      },
      serviceHistory: [],
      updatedAt: now,
    },
  ];
}