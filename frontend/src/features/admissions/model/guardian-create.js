export function validateGuardian(form) {
  const payload = Object.fromEntries(['fullName','email','phone','occupation'].map(key => [key, String(form[key] ?? '').trim()]));
  payload.email = payload.email.toLowerCase();
  payload.relationship = form.relationship;
  payload.primaryContact = form.primaryContact === true;
  let error = '';
  if (payload.fullName.length < 2 || payload.fullName.length > 120) error = 'Enter the guardian name (2–120 characters).';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) || payload.email.length > 254) error = 'Enter a valid guardian email address.';
  else if (!/^[0-9+()\s-]+$/.test(payload.phone) || payload.phone.length > 25 || payload.phone.length < 7 || payload.phone.replace(/\D/g, '').length < 7) error = 'Enter a valid guardian phone number with at least 7 digits.';
  else if (payload.occupation.length > 120) error = 'Occupation must not exceed 120 characters.';
  else if (!['FATHER','MOTHER','LEGAL_GUARDIAN','OTHER'].includes(payload.relationship)) error = 'Select a valid relationship.';
  return {error,payload};
}
export function guardianSaveError(err) {
  const status = err?.response?.status;
  const info = err?.response?.data?.error;
  if (!status) return 'No confirmation received. Check the student’s linked guardians before retrying, in case the save succeeded.';
  const message = info?.message || `Unable to save guardian (HTTP ${status}).`;
  return `${message}${info?.code === 'ACCOUNT_EXISTS' ? ' Search under Existing guardian access instead of creating a duplicate.' : ''}${info?.requestId ? ` (Request ID: ${info.requestId})` : ''}`;
}
