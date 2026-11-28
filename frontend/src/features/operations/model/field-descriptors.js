export const f = (key, label, type = 'text', options) => ({ key, label, type, options });
export const lookup = (key, label, source) => f(key, label, 'lookup', source);
export const student = lookup('enrollmentId', 'Student', 'students');
export const employee = lookup('employeeId', 'Employee', 'employees');
