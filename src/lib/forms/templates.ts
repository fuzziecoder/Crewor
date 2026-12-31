export type FormFieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "multiselect"
  | "boolean"
  | "date"
  | "file"
  | "photo";

export type FormFieldGroup =
  | "Personal Information"
  | "Education & Skills"
  | "Physical Information"
  | "Documents & Photographs"
  | "Availability"
  | "Custom Questions";

export interface FormFieldConfig {
  fieldKey: string;
  label: string;
  group: FormFieldGroup;
  fieldType: FormFieldType;
  required: boolean;
  description?: string;
  placeholder?: string;
  options?: string[];
  reason?: string;
  maxFiles?: number;
  displayOrder: number;
  isCustom?: boolean;
}

export const DRESS_CODE_PRESETS = [
  "Black formal shirt, Black formal pants, Black formal shoes",
  "Black Business Formals, Black Blazer, Black Formal Shoes",
] as const;

export const DEFAULT_APPLICATION_FIELDS: Omit<FormFieldConfig, "displayOrder">[] = [
  // Personal Information
  { fieldKey: "full_name", label: "Full Name", group: "Personal Information", fieldType: "text", required: true, placeholder: "Enter your full name" },
  { fieldKey: "age", label: "Age (18+)", group: "Personal Information", fieldType: "number", required: true, placeholder: "e.g. 22", description: "Must be 18 or older at launch." },
  { fieldKey: "gender", label: "Gender", group: "Personal Information", fieldType: "select", required: false, options: ["Female", "Male", "Non-binary", "Prefer not to say"], reason: "Required for role costume or hospitality team assignment." },
  { fieldKey: "current_location", label: "Current Location", group: "Personal Information", fieldType: "text", required: true, placeholder: "City" },
  { fieldKey: "area_locality", label: "Area / Locality", group: "Personal Information", fieldType: "text", required: false, placeholder: "e.g. Guindy, Adyar" },
  { fieldKey: "phone_number", label: "Phone Number", group: "Personal Information", fieldType: "text", required: false, placeholder: "Hidden until selected and you consent", description: "Kept private until you are selected and explicitly agree." },
  { fieldKey: "email_address", label: "Email Address", group: "Personal Information", fieldType: "text", required: false, placeholder: "you@example.com" },

  // Education & Skills
  { fieldKey: "qualification", label: "Qualification", group: "Education & Skills", fieldType: "text", required: false, placeholder: "e.g. B.Tech, B.Com, Diploma" },
  { fieldKey: "college", label: "College / Institution", group: "Education & Skills", fieldType: "text", required: false, placeholder: "Institution name" },
  { fieldKey: "current_occupation", label: "Current Occupation", group: "Education & Skills", fieldType: "text", required: false, placeholder: "Student / Freelancer / Working" },
  { fieldKey: "skills", label: "Skills", group: "Education & Skills", fieldType: "multiselect", required: false, options: ["Hospitality", "Registration Desk", "Ushering", "Catering", "Tech Support", "Stage Crew", "Logistics", "Crowd Management", "Photography"] },
  { fieldKey: "languages", label: "Languages Known", group: "Education & Skills", fieldType: "multiselect", required: false, options: ["Tamil", "English", "Hindi", "Telugu", "Kannada", "Malayalam", "Other"] },
  { fieldKey: "previous_experience", label: "Previous Experience", group: "Education & Skills", fieldType: "textarea", required: false, placeholder: "Briefly describe past events or roles" },
  { fieldKey: "years_of_experience", label: "Years of Experience", group: "Education & Skills", fieldType: "number", required: false, placeholder: "e.g. 2" },

  // Physical Information
  { fieldKey: "height_cm", label: "Height (cm)", group: "Physical Information", fieldType: "number", required: false, placeholder: "e.g. 170", reason: "Requested only for role-specific hospitality/stage uniform fitting." },
  { fieldKey: "weight_kg", label: "Weight (kg)", group: "Physical Information", fieldType: "number", required: false, placeholder: "e.g. 65", reason: "Requested only when strictly required for safety/equipment." },

  // Documents & Photographs (NEVER Aadhaar or PAN)
  { fieldKey: "recent_photo", label: "Recent Photograph", group: "Documents & Photographs", fieldType: "photo", required: false, maxFiles: 1, reason: "For event accreditation badge and check-in verification." },
  { fieldKey: "multiple_photos", label: "Three Recent Photographs", group: "Documents & Photographs", fieldType: "photo", required: false, maxFiles: 3, reason: "For hospitality/ushering role confirmation (stored privately)." },
  { fieldKey: "resume_cv", label: "Resume / CV", group: "Documents & Photographs", fieldType: "file", required: false, maxFiles: 1, description: "PDF only, max 5 MB. Stored privately." },
  { fieldKey: "photo_id_check", label: "Carry Photo ID (In-person check only)", group: "Documents & Photographs", fieldType: "boolean", required: false, description: "No Aadhaar/PAN copies are ever uploaded or stored. Confirm you can carry a valid ID on event day." },

  // Availability
  { fieldKey: "available_full_event", label: "Available for the full event?", group: "Availability", fieldType: "boolean", required: true },
  { fieldKey: "available_selected_shift", label: "Available for the selected shift?", group: "Availability", fieldType: "boolean", required: true },
  { fieldKey: "has_previous_event_exp", label: "Previous event experience?", group: "Availability", fieldType: "boolean", required: false },
  { fieldKey: "can_travel", label: "Can travel to the venue?", group: "Availability", fieldType: "boolean", required: false },
];

export interface FormTemplate {
  id: string;
  name: string;
  subtitle: string;
  fieldKeys: string[];
}

export const APPLICATION_FORM_TEMPLATES: FormTemplate[] = [
  {
    id: "general",
    name: "General Volunteer",
    subtitle: "Name, age, location, languages, experience, recent photo",
    fieldKeys: [
      "full_name",
      "age",
      "current_location",
      "languages",
      "previous_experience",
      "recent_photo",
    ],
  },
  {
    id: "wedding",
    name: "Wedding / Hospitality Crew",
    subtitle: "Name, age, height, location, languages, experience, 3 photos",
    fieldKeys: [
      "full_name",
      "age",
      "height_cm",
      "current_location",
      "languages",
      "previous_experience",
      "multiple_photos",
    ],
  },
  {
    id: "tech",
    name: "Technical Event Volunteer",
    subtitle: "Name, age, qualification, college, skills, languages, exp, photo",
    fieldKeys: [
      "full_name",
      "age",
      "qualification",
      "college",
      "skills",
      "languages",
      "has_previous_event_exp",
      "recent_photo",
    ],
  },
  {
    id: "catering",
    name: "Catering Crew",
    subtitle: "Name, age, location, experience, languages, availability, photo",
    fieldKeys: [
      "full_name",
      "age",
      "current_location",
      "previous_experience",
      "languages",
      "available_selected_shift",
      "recent_photo",
    ],
  },
];

export function buildFieldsFromTemplate(templateId: string): FormFieldConfig[] {
  const tpl = APPLICATION_FORM_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return [];
  return tpl.fieldKeys
    .map((key, idx) => {
      const def = DEFAULT_APPLICATION_FIELDS.find((f) => f.fieldKey === key);
      if (!def) return null;
      return { ...def, displayOrder: idx, required: true };
    })
    .filter((f): f is FormFieldConfig => f !== null);
}

export const BANNED_DOC_PATTERN = /(aadhaar|aadhar|\bpan\b|pan_card|pan_number)/i;
