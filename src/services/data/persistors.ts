// The cache singletons registerPersistors() makes at launch (frontend/lib/utilities/
// start_services.dart): one DataPersistor per cached model, never cleared.
// DataPersistor<User> and <Firmware> are not ported: User has a stand-in (userPersistor.ts),
// Firmware's is read by nothing (accepted difference, the developer's decision 2026-12-17, PARITY_ISSUES P60).

import type { Device } from '../../models/device';
import type { Results } from '../../models/event';
import type { Location } from '../../models/location';
import type { Sensor } from '../../models/sensor';
import { DataPersistor } from './dataPersistor';

export const devicePersistor = new DataPersistor<Device>();
export const sensorPersistor = new DataPersistor<Sensor>();
export const locationPersistor = new DataPersistor<Location>();
export const resultsPersistor = new DataPersistor<Results>();
