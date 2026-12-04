export interface User { id: string; full_name: string; email: string; role: string; preferred_language: string; is_active: boolean; organizations?: {id:string;name:string;org_type:string;approval_status:string}[] }
export interface Contact { id: string; contact_type: string; value: string; masked_value: string|null; verification_status: string; is_primary: boolean }
export interface CaseItem {
  id: string; case_type: string; case_id: string; full_name: string|null; father_name: string|null; mother_name: string|null;
  gender: string; estimated_age: number|null; city: string|null; province: string|null; district: string|null;
  tehsil: string|null; town: string|null; village: string|null; event_date: string|null; status: string;
  clothing: string|null; description: string|null; identifying_marks: string|null; field_status: Record<string,string>;
  contacts?: Contact[]; [key: string]: unknown;
}
export interface MatchItem {
  id: string; missing_case_id: string; found_case_id: string; missing_case_ref?: string; found_case_ref?: string;
  final_score: number; per_field_scores: Record<string,{similarity:number;points:number;weight:number}>;
  available_fields: string[]; missing_fields: string[]; conflicting_fields: string[]; status: string;
  algorithm_version: string; version: number; calculated_at: string;
  missing_case?: CaseItem; found_case?: CaseItem; reviews?: {id:string;decision:string;notes:string|null;reviewed_at:string}[];
}
export interface NotificationItem { id: string; title: string; body: string; status: string; created_at: string; related_entity_type: string|null; related_entity_id: string|null }
export interface Paged<T> { items: T[]; total: number; page: number; page_size: number }
export interface MatchesPayload { matches: MatchItem[]; count: number; threshold: number; message?: string }
