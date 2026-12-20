import { VALID_STATUS_TRANSITIONS } from '../config/constants.js';

export function getAllowedNextStatuses(currentStatus) {
  return VALID_STATUS_TRANSITIONS[currentStatus] || [];
}

export function isValidStatusTransition(currentStatus, nextStatus) {
  if (!currentStatus || !nextStatus) {
    return false;
  }
  if (currentStatus === nextStatus) {
    return false;
  }
  const allowed = getAllowedNextStatuses(currentStatus);
  return allowed.includes(nextStatus);
}
