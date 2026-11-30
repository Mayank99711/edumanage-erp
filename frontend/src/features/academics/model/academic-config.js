

export const modules = {
  categories: {
    title: "Categories",
    fields: ["type", "description", "parentId"],
    immutable: ["type", "parentId"]
  },
  "academic-sessions": {
    title: "Academic Sessions",
    fields: ["startDate", "endDate"]
  },
  classes: {
    title: "Classes",
    fields: ["sessionId"],
    immutable: ["sessionId"]
  },
  sections: {
    title: "Sections",
    fields: ["classId", "capacity"],
    immutable: ["classId"]
  },
  subjects: {
    title: "Subjects",
    fields: ["description"]
  },
  courses: {
    title: "Courses",
    fields: ["description", "durationDays", "categoryId"]
  },
  batches: {
    title: "Batches",
    fields: ["courseId", "sessionId", "startDate", "endDate", "capacity"],
    immutable: ["courseId", "sessionId"]
  }
};

export const singular = { categories: "Category", "academic-sessions": "Academic Session", classes: "Class", sections: "Section", subjects: "Subject", courses: "Course", batches: "Batch" };

export const types = [
  "COURSE", "EXAM", "TRAINING", "ACTIVITY",
  "EXPENSE", "DOCUMENT", "ENQUIRY_SOURCE", "LIBRARY_BOOK"
];

export const typeLabels = { COURSE: "Course Management", EXAM: "Examinations", TRAINING: "Training", ACTIVITY: "Student Activities", EXPENSE: "Expenses & Accounting", DOCUMENT: "Documents", ENQUIRY_SOURCE: "Admission Enquiry", LIBRARY_BOOK: "Library Books" };

export const guidance = { categories: "Organize records by their purpose. Course categories are available when creating courses.", "academic-sessions": "Create an academic period before adding classes or batches.", classes: "Create a class within an academic session, then configure its sections.", sections: "Manage class-wise student sections, academic sessions and enrollment capacity.", subjects: "Create subjects, then assign them to a class or course.", courses: "Create a course, classify it, then open Course Content to add curriculum, videos and books.", batches: "Choose an existing course and open academic session. Batch dates must fall within that session." };

export const references = {
  parentId: "categories",
  categoryId: "categories",
  sessionId: "academic-sessions",
  classId: "classes",
  courseId: "courses"
};

export const labels = {
  name: "Name",
  code: "Code",
  type: "Applicable module",
  categoryId: "Course category",
  description: "Description",
  parentId: "Parent category",
  sessionId: "Academic session",
  classId: "Class",
  courseId: "Course",
  startDate: "Start date",
  endDate: "End date",
  capacity: "Capacity",
  durationDays: "Duration in days"
};

export const message = error =>
  error.response?.data?.error?.message ||
  error.message || "Request failed";
