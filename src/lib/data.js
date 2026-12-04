// One data API for the pages. Routes to Supabase when a user is signed in, otherwise to the local demo store.
import * as cloud from './db.js';
import * as local from './local.js';

let useCloud = false;
export const setCloud = v => { useCloud = !!v && cloud.dbEnabled; };
export const isCloud = () => useCloud;
/** Plain-words location of saved data, for UI messages. */
export const where = () => (useCloud ? 'your account' : 'this browser only (demo mode)');

const b = () => (useCloud ? cloud : local);
export const saveTrip = (...a) => b().saveTrip(...a);
export const listTrips = (...a) => b().listTrips(...a);
export const updateTrip = (...a) => b().updateTrip(...a);
export const deleteTrip = (...a) => b().deleteTrip(...a);
export const logSearch = (...a) => b().logSearch(...a);
export const listHistory = (...a) => b().listHistory(...a);
export const clearHistory = (...a) => b().clearHistory(...a);
export const createAlert = (...a) => b().createAlert(...a);
export const listAlerts = (...a) => b().listAlerts(...a);
export const addSnapshot = (...a) => b().addSnapshot(...a);
export const updateAlert = (...a) => b().updateAlert(...a);
export const deleteAlert = (...a) => b().deleteAlert(...a);
export const listBookings = (...a) => b().listBookings(...a);
export const listGroups = (...a) => b().listGroups(...a);
export const createGroup = (...a) => b().createGroup(...a);
export const deleteGroup = (...a) => b().deleteGroup(...a);
export const loadGroupMembers = (...a) => b().loadGroupMembers(...a);
export const saveMember = (...a) => b().saveMember(...a);
export const deleteMember = (...a) => b().deleteMember(...a);
export const saveDna = (...a) => b().saveDna(...a);
export const saveProfile = (...a) => b().saveProfile(...a);
export const getDna = () => b().getDna();
export const getProfile = () => b().getProfile();
export const { tripParams, makeReference } = cloud;
export async function createBooking(tripId, itineraryId, summary, trip, label) {
  return useCloud ? cloud.createBooking(tripId, itineraryId, summary, trip, label) : local.createBooking(tripId, itineraryId, summary, trip, label, cloud.makeReference());
}
