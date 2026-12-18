
export type UserRole = 'Admin' | 'Editor';

export type FormStatus = 'draft' | 'published' | 'archived';

export type FieldType =
  | 'text'
  | 'email'
  | 'mobile'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'textarea'
  | 'consent checkbox';

export interface SessionUser {
  id: string | number;
  displayName: string;
  role: UserRole;
}

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  options?: Array<{
    label: string;
    value: string;
  }>;
  consentText?: string;
}

export interface FormDefinition {
  heading: string;
  body: string;
  ctaText: string;
  thankYouMessage: string;
  bannerImageUrl?: string;
  fields: FormField[];
}

export interface FormSummary {
  id: string;
  name: string;
  brand: string;
  market: string;
  brandMarketSlug: string;
  campaignSlug: string;
  status: FormStatus;
  updatedAt: string;
  createdAt?: string;
  createdBy?: string;
  draftVersion?: number;
  publishedVersion?: number;
  definition?: FormDefinition;
  deletedAt?: string | null;
}

export interface CreateFormPayload {
  name: string;
  brand: string;
  market: string;
  brandMarketSlug: string;
  campaignSlug: string;
  definition: FormDefinition;
}

export interface FormsResponse {
  success: boolean;
  forms: FormSummary[];
}

export interface FormResponse {
  success: boolean;
  form: FormSummary;
}

export interface SaveFormResponse {
  success: boolean;
  message: string;
  formId: string;
  draftVersion: number;
}

export interface ApiMessageResponse {
  success: boolean;
  message: string;
}

export interface SubmissionsResponse {
  success: boolean;
  submissions: Array<{
    id: string;
    formId: string;
    formVersion: number;
    answers: Record<string, unknown>;
    utm?: Record<string, string> | null;
    createdAt: string;
    campaignName?: string;
    definition?: FormDefinition;
    campaignDeleted?: boolean;
  }>;
}

export interface ApiError {
  code?: string;
  message: string;
  fieldErrors?: Record<string, string>;
}
